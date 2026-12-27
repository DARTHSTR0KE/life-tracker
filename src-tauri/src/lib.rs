//! Life Tracker for Windows (Phase 3).
//!
//! Two windows from `tauri.conf.json`:
//! - `main`: the app (same web build as the phone browser). Closing it hides it to the tray.
//! - `panel`: the pop-up, always on top (`panel.html` → `#/panel`): frameless,
//!   transparent, not in the taskbar, draggable, remembers its position.
//!
//! Plus: tray menu, global shortcut Ctrl+Shift+Space (show the panel, focus brain dump),
//! start with Windows, Windows toasts (sent from the panel's web code), single instance.

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::window::Color;
use tauri::{AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, Theme, WebviewWindow, WindowEvent};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_window_state::{AppHandleExt, StateFlags};

/// Passed by the autostart entry, so a start with Windows opens only the panel.
const AUTOSTART_ARG: &str = "--autostart";
/// "Pause nudges 1 h" in the tray.
const PAUSE_NUDGES_MIN: u64 = 60;
/// Window state the app remembers between runs (never "visible": the panel decides that itself).
const STATE_FLAGS: StateFlags = StateFlags::POSITION.union(StateFlags::SIZE).union(StateFlags::MAXIMIZED);
/// The app window's first size (logical px). Same as src-tauri/tauri.conf.json.
const MAIN_SIZE: (f64, f64) = (1280.0, 820.0);
/// The pop-up's open size (logical px). Same as panelBox in src/rules/panel.ts and tauri.conf.json.
const PANEL_OPEN: (f64, f64) = (390.0, 622.0);

#[derive(Default)]
struct PanelState {
    /// Bumped whenever the panel is shown, so a pending "come back after ×" timer knows to stand down.
    hide_generation: AtomicU64,
    /// Throttles saving the panel position while it is dragged.
    last_save: Mutex<Option<Instant>>,
    /// Bumped on every move; a short timer saves the final position once the moves stop.
    move_generation: AtomicU64,
    /// Where the pop-up is (y) and how far up it was moved to get there, to fit on the screen or to
    /// make room above the strip. The next change of size brings it back, unless he moved it since.
    lifted: Mutex<Option<(f64, f64)>>,
    /// Bumped on every change of focus: those that follow each other quickly count once.
    focus_generation: AtomicU64,
    seen: Mutex<Seen>,
}

/// Whether the pop-up is on the screen, and why not. Windows itself hides and shows it (appear), so
/// that it comes back without taking the keyboard from the window he is in.
#[derive(Default, Clone, Copy)]
struct Seen {
    /// The app's own window is in front.
    front: bool,
    /// It is made small: the strip, or what the mentor says on it.
    small: bool,
    /// × was pressed.
    away: bool,
}
impl Seen {
    /// While the app is in front, the strip would only say again what is there already. The pop-up he opened stays.
    fn shows(self) -> bool {
        !self.away && !(self.front && self.small)
    }
    /// `main`, `panel`: which of the two windows is in front now. A tap on the pop-up isn't leaving the app.
    fn in_front(self, main: bool, panel: bool) -> bool {
        main || (panel && self.front)
    }
}
/// Changes of focus within this time count once.
const SETTLED: Duration = Duration::from_millis(300);

/// The app window waits for the page's first colours (title_bar) before it is shown, so that it never
/// flashes white. False once it was shown, and when Windows itself started the app (only the panel).
#[derive(Default)]
struct WaitsForColours(AtomicBool);
/// Should the page never call: show the window anyway.
const SHOW_ANYWAY: Duration = Duration::from_secs(4);

fn panel(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window("panel")
}

fn main_window(app: &AppHandle) -> Option<WebviewWindow> {
    app.get_webview_window("main")
}

/// Changes what is known, and shows or hides the pop-up if that makes a difference.
fn see(app: &AppHandle, change: impl FnOnce(&mut Seen)) {
    let state = app.state::<PanelState>();
    let mut seen = state.seen.lock().unwrap_or_else(|e| e.into_inner());
    let before = seen.shows();
    change(&mut seen);
    let now = seen.shows();
    drop(seen);
    if before != now {
        appear(app, now);
    }
}

fn appear(app: &AppHandle, on: bool) {
    let Some(p) = panel(app) else { return };
    #[cfg(windows)]
    if let Ok(hwnd) = p.hwnd() {
        use windows::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_HIDE, SW_SHOWNOACTIVATE};
        // SAFETY: a plain Win32 call on our own live window. Tauri's own show() would take the focus.
        let _ = unsafe { ShowWindow(hwnd, if on { SW_SHOWNOACTIVATE } else { SW_HIDE }) };
    }
    #[cfg(not(windows))]
    let _ = if on { p.show() } else { p.hide() };
    let _ = app.emit_to("panel", if on { "panel:shown" } else { "panel:hidden" }, ());
}

/// The window in front, asked of Windows: the web page inside a window has the focus itself, which
/// would look like leaving it.
fn is_front(w: Option<WebviewWindow>) -> bool {
    let Some(w) = w else { return false };
    #[cfg(windows)]
    {
        // SAFETY: a plain Win32 call without arguments.
        w.hwnd().is_ok_and(|h| h == unsafe { windows::Win32::UI::WindowsAndMessaging::GetForegroundWindow() })
    }
    #[cfg(not(windows))]
    w.is_focused().unwrap_or(false)
}

/// Another window came to the front, or the app was minimised or closed: looked at once it has settled.
fn focus_changed(app: &AppHandle) {
    let generation = app.state::<PanelState>().focus_generation.fetch_add(1, Ordering::SeqCst) + 1;
    let handle = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(SETTLED);
        if handle.state::<PanelState>().focus_generation.load(Ordering::SeqCst) != generation {
            return;
        }
        let (main, panel) = (is_front(main_window(&handle)), is_front(panel(&handle)));
        see(&handle, |x| x.front = x.in_front(main, panel));
    });
}

/// × no longer counts.
fn back_from_away(app: &AppHandle) {
    app.state::<PanelState>().hide_generation.fetch_add(1, Ordering::SeqCst);
    see(app, |x| x.away = false);
}

/// He asked for it himself (tray, Settings): all of it, so it stays also while the app is in front.
fn show_panel_window(app: &AppHandle) {
    let _ = size_panel(app, PANEL_OPEN.0, PANEL_OPEN.1, 0.0);
    app.state::<PanelState>().hide_generation.fetch_add(1, Ordering::SeqCst);
    see(app, |x| (x.away, x.small) = (false, false));
    if let Some(p) = panel(app) {
        let _ = p.set_always_on_top(true);
    }
    let _ = app.emit_to("panel", "panel:open", ());
}

fn show_main_window(app: &AppHandle) {
    if let Some(w) = main_window(app) {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// Shown for the first time, once.
fn show_if_waiting(app: &AppHandle) {
    if app.state::<WaitsForColours>().0.swap(false, Ordering::SeqCst) {
        show_main_window(app);
    }
}

/// "#rrggbb" as its three parts.
fn rgb(hex: &str) -> Option<(u8, u8, u8)> {
    let n = u32::from_str_radix(hex.strip_prefix('#').filter(|h| h.len() == 6)?, 16).ok()?;
    Some(((n >> 16) as u8, (n >> 8) as u8, n as u8))
}
/// The way Windows counts colours: blue first.
#[cfg_attr(not(windows), allow(dead_code))]
fn colorref((r, g, b): (u8, u8, u8)) -> u32 {
    u32::from(b) << 16 | u32::from(g) << 8 | u32::from(r)
}

/// The real bar of Windows in the page's colours (src/theme/titleBar.ts). Windows 11 only; Windows 10
/// answers with an error, which is fine: there the bar is light or dark (set_theme).
#[cfg(windows)]
fn colour_bar(w: &WebviewWindow, bg: u32, ink: u32) {
    use windows::Win32::Graphics::Dwm::{DwmSetWindowAttribute, DWMWA_BORDER_COLOR, DWMWA_CAPTION_COLOR, DWMWA_TEXT_COLOR};
    let Ok(hwnd) = w.hwnd() else { return };
    for (what, colour) in [(DWMWA_CAPTION_COLOR, bg), (DWMWA_TEXT_COLOR, ink), (DWMWA_BORDER_COLOR, bg)] {
        // SAFETY: a plain Win32 call on our own live window with a pointer to a local u32.
        let _ = unsafe { DwmSetWindowAttribute(hwnd, what, std::ptr::from_ref(&colour).cast(), 4) };
    }
}

/// The page says its colours whenever the world, the light or the picture on top changes.
#[tauri::command]
fn title_bar(app: AppHandle, bg: String, ink: String, night: bool) -> Result<(), String> {
    let (Some(back), Some(words)) = (rgb(&bg), rgb(&ink)) else { return Err("not a colour".into()) };
    let w = main_window(&app).ok_or("no main window")?;
    // The three buttons of the bar are white or black with this.
    let _ = w.set_theme(Some(if night { Theme::Dark } else { Theme::Light }));
    let _ = w.set_background_color(Some(Color(back.0, back.1, back.2, 255)));
    #[cfg(windows)]
    colour_bar(&w, colorref(back), colorref(words));
    #[cfg(not(windows))]
    let _ = words;
    show_if_waiting(&app);
    Ok(())
}

fn save_state(app: &AppHandle) {
    let _ = app.save_window_state(STATE_FLAGS);
}

/// First run (nothing remembered yet): put the panel near the top-right corner of the screen.
fn place_panel_first_time(app: &AppHandle) {
    let remembered = app
        .path()
        .app_config_dir()
        .map(|d| d.join(tauri_plugin_window_state::DEFAULT_FILENAME).exists())
        .unwrap_or(false);
    if remembered {
        return;
    }
    if let (Some(p), Ok(Some(monitor))) = (panel(app), app.primary_monitor()) {
        let scale = monitor.scale_factor();
        let size = monitor.size().to_logical::<f64>(scale);
        let _ = p.set_position(LogicalPosition::new((size.width - PANEL_OPEN.0 - 24.0).max(0.0), 72.0));
    }
}

/// The app window opens wide (1280×820, or what fits the screen). Once per machine: older versions
/// remembered a phone-sized window, which would hide the laptop layout. After that your own size
/// is remembered.
fn widen_main_once(app: &AppHandle) {
    let Ok(dir) = app.path().app_config_dir() else { return };
    let marker = dir.join("main-window-wide");
    if marker.exists() {
        return;
    }
    if let (Some(w), Ok(Some(monitor))) = (main_window(app), app.primary_monitor()) {
        let screen = monitor.size().to_logical::<f64>(monitor.scale_factor());
        let size = LogicalSize::new(MAIN_SIZE.0.min(screen.width - 40.0).max(380.0), MAIN_SIZE.1.min(screen.height - 90.0).max(640.0));
        let _ = w.set_size(size);
        let _ = w.center();
    }
    let _ = std::fs::create_dir_all(&dir);
    let _ = std::fs::write(marker, b"");
}

#[tauri::command]
fn show_panel(app: AppHandle) {
    show_panel_window(&app);
}

/// Set once per change of what the pop-up shows (panelBox in src/rules/panel.ts says how big), never
/// while its content changes. `above`: so much of the new height belongs above the strip, which stays
/// where it is on the screen. Answers whether there was room for that.
/// `small`: it is the strip now, which hides while the app is in front.
#[tauri::command]
fn panel_resize(app: AppHandle, width: f64, height: f64, above: f64, small: bool) -> Result<bool, String> {
    let room = size_panel(&app, width, height, above);
    see(&app, |x| x.small = small);
    room
}

/// How far up the pop-up goes for its new height, and whether what belongs above the strip is there.
/// Without room above it grows downwards. It never goes past the edges of the screen.
fn lift_for(y: f64, height: f64, above: f64, top: f64, bottom: f64) -> (f64, bool) {
    if above > 0.0 && y - above >= top {
        return (above, true);
    }
    ((y + height - bottom).max(0.0).min((y - top).max(0.0)), false)
}

fn size_panel(app: &AppHandle, width: f64, height: f64, above: f64) -> Result<bool, String> {
    let p = panel(app).ok_or("no panel window")?;
    let size = LogicalSize::new(width.clamp(200.0, 480.0), height.clamp(56.0, 960.0));
    let scale = p.scale_factor().map_err(|e| e.to_string())?;
    let at = p.outer_position().map_err(|e| e.to_string())?.to_logical::<f64>(scale);
    let current = p.inner_size().map_err(|e| e.to_string())?.to_logical::<f64>(scale);
    let (top, bottom) = match p.current_monitor() {
        Ok(Some(m)) => {
            let area = m.work_area();
            let top = f64::from(area.position.y) / scale;
            (top, top + f64::from(area.size.height) / scale)
        }
        _ => (f64::MIN, f64::MAX),
    };
    let state = app.state::<PanelState>();
    let mut lifted = state.lifted.lock().unwrap_or_else(|e| e.into_inner());
    // Where it belongs: back down from the last time, if it is still where that put it.
    let home = match *lifted {
        Some((y, by)) if (at.y - y).abs() < 2.0 => at.y + by,
        _ => at.y,
    };
    let (by, over) = lift_for(home, size.height, above, top, bottom);
    let y = home - by;
    *lifted = if by > 0.0 { Some((y, by)) } else { None };
    drop(lifted);
    if (y - at.y).abs() >= 0.5 {
        p.set_position(LogicalPosition::new(at.x, y)).map_err(|e| e.to_string())?;
    }
    // Skip a no-op resize, so a repeated request never makes Windows redraw.
    if (current.width - size.width).abs() >= 0.5 || (current.height - size.height).abs() >= 0.5 {
        p.set_size(size).map_err(|e| e.to_string())?;
    }
    Ok(over)
}

/// × on the panel: hide it, then bring it back as a pill after `minutes` (unless shown before that).
#[tauri::command]
fn hide_panel_for(app: AppHandle, minutes: u64) -> Result<(), String> {
    see(&app, |x| x.away = true);
    let generation = app.state::<PanelState>().hide_generation.fetch_add(1, Ordering::SeqCst) + 1;
    let handle = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(minutes.clamp(1, 240) * 60));
        if handle.state::<PanelState>().hide_generation.load(Ordering::SeqCst) != generation {
            return;
        }
        let _ = handle.emit_to("panel", "panel:pill", ());
        back_from_away(&handle);
    });
    Ok(())
}

/// Open a route in the main window (the panel's "Break it up" opens the task's steps editor).
#[tauri::command]
fn open_main(app: AppHandle, path: String) -> Result<(), String> {
    show_main_window(&app);
    app.emit_to("main", "main:navigate", path).map_err(|e| e.to_string())
}

fn capture_shortcut() -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::Space)
}

/// Ro's face at the size Windows draws small icons (title bar, tray) on this screen, so it is
/// never shrunk from a bigger picture. The taskbar has its own (set_taskbar_icon), and the
/// shortcuts use the versioned copy of icons/icon.ico (windows/hooks.nsh).
fn small_icon(app: &AppHandle) -> Option<tauri::image::Image<'static>> {
    let scale = app.primary_monitor().ok().flatten().map_or(1.0, |m| m.scale_factor());
    let png: &[u8] = if scale < 1.2 {
        include_bytes!("../icons/tray-16.png")
    } else if scale < 1.45 {
        include_bytes!("../icons/tray-20.png")
    } else if scale < 1.9 {
        include_bytes!("../icons/tray-24.png")
    } else {
        include_bytes!("../icons/tray-32.png")
    };
    tauri::image::Image::from_bytes(png).ok()
}

/// The taskbar's icon. Tauri only sets the small one (title bar); without a big one Windows falls
/// back to its own cached copy of the exe's icon, which can be an old one or none at all. Taken
/// from the exe (icons/icon.ico, resource 32512) in the size this screen needs. The handle is
/// never freed: the window uses it until the app quits.
#[cfg(windows)]
fn set_taskbar_icon(w: &WebviewWindow) -> Result<(), String> {
    use windows::core::PCWSTR;
    use windows::Win32::Foundation::{LPARAM, WPARAM};
    use windows::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows::Win32::UI::HiDpi::{GetDpiForWindow, GetSystemMetricsForDpi};
    use windows::Win32::UI::WindowsAndMessaging::{LoadImageW, SendMessageW, ICON_BIG, IMAGE_ICON, LR_DEFAULTCOLOR, SM_CXICON, WM_SETICON};

    let hwnd = w.hwnd().map_err(|e| e.to_string())?;
    // SAFETY: plain Win32 calls on our own live window and module; errors are returned.
    unsafe {
        let exe = GetModuleHandleW(None).map_err(|e| e.to_string())?;
        let size = GetSystemMetricsForDpi(SM_CXICON, GetDpiForWindow(hwnd));
        let icon = LoadImageW(Some(exe.into()), PCWSTR(32512 as *const u16), IMAGE_ICON, size, size, LR_DEFAULTCOLOR).map_err(|e| e.to_string())?;
        SendMessageW(hwnd, WM_SETICON, Some(WPARAM(ICON_BIG as usize)), Some(LPARAM(icon.0 as isize)));
    }
    Ok(())
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show_panel", "Show panel", true, None::<&str>)?;
    let open = MenuItem::with_id(app, "open_app", "Open app", true, None::<&str>)?;
    let pause = MenuItem::with_id(app, "pause_nudges", "Pause nudges 1 h", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&show, &open, &pause, &separator, &quit])?;

    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("Life Tracker")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show_panel" => show_panel_window(app),
            "open_app" => show_main_window(app),
            "pause_nudges" => {
                let _ = app.emit_to("panel", "nudges:pause", PAUSE_NUDGES_MIN);
            }
            "quit" => {
                save_state(app);
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show_panel_window(tray.app_handle());
            }
        });
    if let Some(icon) = small_icon(app) {
        if let Some(w) = main_window(app) {
            let _ = w.set_icon(icon.clone());
        }
        tray = tray.icon(icon);
    }
    tray.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Must come first: a second launch just brings the app forward.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main_window(app)))
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec![AUTOSTART_ARG])))
        .plugin(tauri_plugin_notification::init())
        // "Open in Calendar": Google Calendar in the browser, and nothing else (capabilities/default.json).
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().with_state_flags(STATE_FLAGS).build())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() == ShortcutState::Pressed && shortcut == &capture_shortcut() {
                        // Open it before showing, so there is no in-between size; the web side
                        // then draws the open view with the field to jot something down.
                        show_panel_window(app);
                        if let Some(p) = panel(app) {
                            let _ = p.set_focus();
                        }
                        let _ = app.emit_to("panel", "panel:capture", ());
                    }
                })
                .build(),
        )
        .manage(PanelState::default())
        .manage(WaitsForColours::default())
        .invoke_handler(tauri::generate_handler![show_panel, panel_resize, hide_panel_for, open_main, title_bar])
        .setup(|app| {
            let handle = app.handle().clone();
            // Another app may own the shortcut; the panel still works without it.
            if let Err(e) = handle.global_shortcut().register(capture_shortcut()) {
                eprintln!("Ctrl+Shift+Space is not available: {e}");
            }
            build_tray(&handle)?;
            #[cfg(windows)]
            if let Some(Err(e)) = main_window(&handle).map(|w| set_taskbar_icon(&w)) {
                eprintln!("The taskbar icon could not be set: {e}");
            }
            place_panel_first_time(&handle);
            widen_main_once(&handle);
            // Only the position is remembered for the panel; the size is always a fixed one
            // (the web side shrinks it to the strip once on load if that was the last mode).
            let _ = size_panel(&handle, PANEL_OPEN.0, PANEL_OPEN.1, 0.0);
            if let Some(p) = panel(&handle) {
                let _ = p.set_always_on_top(true);
            }
            // Started with Windows: only the panel. Started by hand: the app too.
            if !std::env::args().any(|a| a == AUTOSTART_ARG) {
                handle.state::<WaitsForColours>().0.store(true, Ordering::SeqCst);
                std::thread::spawn(move || {
                    std::thread::sleep(SHOW_ANYWAY);
                    show_if_waiting(&handle);
                });
            }
            Ok(())
        })
        .on_window_event(|window, event| match event {
            // Closing the app window hides it to the tray; the panel and sync keep running.
            WindowEvent::CloseRequested { api, .. } => {
                api.prevent_close();
                let _ = window.hide();
                focus_changed(window.app_handle());
            }
            WindowEvent::Focused(_) => focus_changed(window.app_handle()),
            WindowEvent::Moved(_) if window.label() == "panel" => {
                let app = window.app_handle();
                let state = app.state::<PanelState>();
                let mut last = state.last_save.lock().unwrap_or_else(|e| e.into_inner());
                if last.map_or(true, |t| t.elapsed() > Duration::from_millis(800)) {
                    *last = Some(Instant::now());
                    drop(last);
                    save_state(app);
                }
                // Always save where the drag ended (the throttle above can skip the last move).
                let generation = state.move_generation.fetch_add(1, Ordering::SeqCst) + 1;
                let handle = app.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(600));
                    if handle.state::<PanelState>().move_generation.load(Ordering::SeqCst) == generation {
                        save_state(&handle);
                    }
                });
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running Life Tracker");
}

#[cfg(test)]
mod tests {
    use super::{colorref, lift_for, rgb, Seen};

    #[test]
    fn the_strip_is_gone_while_the_app_is_in_front() {
        let strip = Seen { small: true, ..Seen::default() };
        assert!(strip.shows());
        assert!(!Seen { front: true, ..strip }.shows());
        // The pop-up he opened stays.
        assert!(Seen { front: true, small: false, away: false }.shows());
        // × counts whatever is in front.
        assert!(!Seen { away: true, ..strip }.shows());
        assert!(!Seen { away: true, ..Seen::default() }.shows());
    }
    #[test]
    fn a_tap_on_the_pop_up_is_not_leaving_the_app() {
        let app = Seen { front: true, ..Seen::default() };
        assert!(app.in_front(false, true));
        assert!(!app.in_front(false, false));
        assert!(!Seen::default().in_front(false, true));
        assert!(Seen::default().in_front(true, false));
    }

    #[test]
    fn colours_as_windows_counts_them() {
        assert_eq!(rgb("#fdf0e5"), Some((0xfd, 0xf0, 0xe5)));
        assert_eq!(rgb("#fdf0e5").map(colorref), Some(0x00e5f0fd));
        assert_eq!([rgb("fdf0e5"), rgb("#fdf"), rgb("#gg0000")], [None, None, None]);
    }

    #[test]
    fn the_strip_stays_when_something_is_said_above_it() {
        assert_eq!(lift_for(700.0, 270.0, 156.0, 0.0, 1040.0), (156.0, true));
    }
    #[test]
    fn at_the_top_of_the_screen_it_grows_downwards() {
        assert_eq!(lift_for(72.0, 270.0, 156.0, 0.0, 1040.0), (0.0, false));
    }
    #[test]
    fn opened_at_the_bottom_it_moves_up_as_far_as_it_must() {
        assert_eq!(lift_for(900.0, 622.0, 0.0, 0.0, 1040.0), (482.0, false));
        assert_eq!(lift_for(100.0, 622.0, 0.0, 0.0, 500.0), (100.0, false));
        assert_eq!(lift_for(72.0, 622.0, 0.0, 0.0, 1040.0), (0.0, false));
    }
}

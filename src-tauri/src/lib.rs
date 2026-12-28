//! Life Tracker for Windows (Phase 3).
//!
//! Two windows from `tauri.conf.json`:
//! - `main`: the app (same web build as the phone browser). Closing it hides it to the tray.
//! - `panel`: the pop-up, always on top (`panel.html` → `#/panel`): frameless,
//!   transparent, not in the taskbar, draggable, remembers its place on each screen (popup.rs),
//!   never takes the keyboard by itself.
//!
//! Plus: tray menu, two keys of his (add something, show or hide the pop-up), start with Windows,
//! Windows toasts (sent from the panel's web code), single instance.

mod popup;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::window::Color;
use tauri::{AppHandle, Emitter, LogicalSize, Manager, Monitor, Theme, WebviewWindow, WindowEvent};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};
use tauri_plugin_window_state::{AppHandleExt, StateFlags};

use popup::{near, place_of, window_at, Area, Places};

/// Passed by the autostart entry, so a start with Windows opens only the panel.
const AUTOSTART_ARG: &str = "--autostart";
/// "Pause nudges 1 h" in the tray.
const PAUSE_NUDGES_MIN: u64 = 60;
/// What the app remembers of its own window between runs. The pop-up has its own places (popup.rs).
const STATE_FLAGS: StateFlags = StateFlags::POSITION.union(StateFlags::SIZE).union(StateFlags::MAXIMIZED);
/// The app window's first size (logical px). Same as src-tauri/tauri.conf.json.
const MAIN_SIZE: (f64, f64) = (1280.0, 820.0);
/// The pop-up's size until the page says it (logical px): the small one. Same as tauri.conf.json.
const PANEL_FIRST: (f64, f64) = (376.0, 96.0);
/// Hidden with its key: as long as with ×.
const HIDE_MIN: u64 = 30;
/// Where the pop-up stands on each screen, in the app's config folder.
const PLACES: &str = "pop-up.json";

#[derive(Default)]
struct PanelState {
    /// Bumped whenever the panel is shown, so a pending "come back after ×" timer knows to stand down.
    hide_generation: AtomicU64,
    /// Where it belongs on each screen, read when the app starts.
    places: Mutex<Places>,
    /// How big it is now (logical px).
    size: Mutex<Option<(f64, f64)>>,
    /// He is holding it: nothing else moves it.
    held: AtomicBool,
    /// Bumped on every change of focus: those that follow each other quickly count once.
    focus_generation: AtomicU64,
    seen: Mutex<Seen>,
    /// His keys: to add something, and to show or hide the pop-up.
    keys: Mutex<(Option<Shortcut>, Option<Shortcut>)>,
}

/// Whether the pop-up is on the screen, and why not. Windows itself hides and shows it (appear), so
/// that it comes back without taking the keyboard from the window he is in.
#[derive(Default, Clone, Copy)]
struct Seen {
    /// The app's own window is in front.
    front: bool,
    /// It is tiny or small, not open.
    small: bool,
    /// × was pressed.
    away: bool,
    /// He asked for it himself while the app is in front: it stays until he goes somewhere else.
    asked: bool,
}
impl Seen {
    /// While the app is in front, the strip would only say again what is there already. The pop-up he opened stays.
    fn shows(self) -> bool {
        !self.away && (self.asked || !(self.front && self.small))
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
    let was = *seen;
    change(&mut seen);
    if seen.front != was.front {
        seen.asked = false;
    }
    let now = *seen;
    drop(seen);
    if was.front != now.front {
        // Both pages hear it: whichever is in front asks (src/platform/desktop.ts useFront).
        let _ = app.emit("app:front", now.front);
    }
    if was.shows() != now.shows() {
        appear(app, now.shows());
    }
}

/// Is the app's own window in front? For a page that has just loaded.
#[tauri::command]
fn app_front(app: AppHandle) -> bool {
    app.state::<PanelState>().seen.lock().unwrap_or_else(|e| e.into_inner()).front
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

/// He asked for it himself (tray, Settings, its key): as big as it was, and it stays also while the app is in front.
fn show_panel_window(app: &AppHandle) {
    app.state::<PanelState>().hide_generation.fetch_add(1, Ordering::SeqCst);
    see(app, |x| (x.away, x.asked) = (false, true));
    if let Some(p) = panel(app) {
        let _ = p.set_always_on_top(true);
    }
    put_panel(app);
}

/// Its key: away when it is there, there when it is away.
fn toggle_panel(app: &AppHandle) {
    if app.state::<PanelState>().seen.lock().unwrap_or_else(|e| e.into_inner()).shows() {
        hide_until(app, now_ms() + HIDE_MIN * 60_000);
    } else {
        show_panel_window(app);
    }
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

/* ---- Where the pop-up stands (popup.rs) ---- */

fn places_file(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join(PLACES))
}
fn read_places(app: &AppHandle) -> Places {
    places_file(app).and_then(|f| std::fs::read(f).ok()).and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
}
fn save_places(app: &AppHandle, all: &Places) {
    if let (Some(f), Ok(text)) = (places_file(app), serde_json::to_vec(all)) {
        let _ = f.parent().map(std::fs::create_dir_all);
        let _ = std::fs::write(f, text);
    }
}

/// The part of a screen that isn't the taskbar.
fn desk_of(m: &Monitor) -> Area {
    let a = m.work_area();
    Area { x: f64::from(a.position.x), y: f64::from(a.position.y), w: f64::from(a.size.width), h: f64::from(a.size.height) }
}
fn name_of(m: &Monitor) -> String {
    m.name().cloned().unwrap_or_default()
}
/// The screen it belongs on: the one it was on, or the main one when that is gone.
fn screen_of(app: &AppHandle, places: &Places) -> Option<Monitor> {
    let mut all = app.available_monitors().ok()?;
    if all.is_empty() {
        return None;
    }
    let main = app.primary_monitor().ok().flatten().and_then(|m| all.iter().position(|x| x.position() == m.position())).unwrap_or(0);
    let names: Vec<String> = all.iter().map(name_of).collect();
    Some(all.swap_remove(places.screen(&names, main)))
}
fn window_area(p: &WebviewWindow) -> Option<Area> {
    let (at, size) = (p.outer_position().ok()?, p.outer_size().ok()?);
    Some(Area { x: f64::from(at.x), y: f64::from(at.y), w: f64::from(size.width), h: f64::from(size.height) })
}

/// Its new place and size in one go, so that the corner that stays doesn't move for a moment.
fn move_to(p: &WebviewWindow, a: Area) {
    if window_area(p) == Some(a) {
        return; // A request that changes nothing never makes Windows draw it again.
    }
    #[cfg(windows)]
    if let Ok(hwnd) = p.hwnd() {
        use windows::Win32::UI::WindowsAndMessaging::{SetWindowPos, SWP_NOACTIVATE, SWP_NOZORDER};
        // SAFETY: a plain Win32 call on our own live window.
        let _ = unsafe { SetWindowPos(hwnd, None, a.x as i32, a.y as i32, a.w as i32, a.h as i32, SWP_NOACTIVATE | SWP_NOZORDER) };
    }
    #[cfg(not(windows))]
    {
        let _ = p.set_position(tauri::PhysicalPosition::new(a.x, a.y));
        let _ = p.set_size(tauri::PhysicalSize::new(a.w, a.h));
    }
}

/// Puts it where it belongs, as big as it is. Answers which corner that is: (at the right, at the bottom).
fn put_panel(app: &AppHandle) -> (bool, bool) {
    let state = app.state::<PanelState>();
    let places = state.places.lock().unwrap_or_else(|e| e.into_inner()).clone();
    let size = state.size.lock().unwrap_or_else(|e| e.into_inner()).unwrap_or(PANEL_FIRST);
    let (Some(p), Some(m)) = (panel(app), screen_of(app, &places)) else { return (true, false) };
    let place = places.place(&name_of(&m));
    if !state.held.load(Ordering::SeqCst) {
        let to = window_at(place, size, desk_of(&m), m.scale_factor());
        // On a screen with other letters Windows changes its size on the way: said once more there.
        let other = p.scale_factor().is_ok_and(|s| (s - m.scale_factor()).abs() > 0.01);
        move_to(&p, to);
        if other {
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_millis(200));
                move_to(&p, to);
            });
        }
    }
    (place.right, place.bottom)
}

/// Is a button of the mouse down? He may have swapped them.
#[cfg(windows)]
fn holding() -> bool {
    use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON, VK_RBUTTON};
    // SAFETY: a plain Win32 call; it looks at the two buttons of the mouse and at nothing else.
    unsafe { GetAsyncKeyState(i32::from(VK_LBUTTON.0)) < 0 || GetAsyncKeyState(i32::from(VK_RBUTTON.0)) < 0 }
}

/// The window goes with the mouse for as long as he holds it. Windows' own way of moving a window only
/// shows it once he lets go when the window never comes to the front.
#[cfg(windows)]
fn follow_mouse(p: &WebviewWindow) {
    use windows::Win32::Foundation::POINT;
    use windows::Win32::UI::WindowsAndMessaging::{GetCursorPos, SetWindowPos, SWP_NOACTIVATE, SWP_NOSIZE, SWP_NOZORDER};
    let (Ok(hwnd), Some(at)) = (p.hwnd(), window_area(p)) else { return };
    let mouse = || {
        let mut m = POINT::default();
        // SAFETY: a plain Win32 call with a pointer to a local struct.
        unsafe { GetCursorPos(&mut m) }.is_ok().then_some(m)
    };
    let Some(from) = mouse() else { return };
    let mut last = from;
    while holding() {
        if let Some(m) = mouse().filter(|m| *m != last) {
            last = m;
            // SAFETY: a plain Win32 call on our own live window.
            let _ = unsafe { SetWindowPos(hwnd, None, at.x as i32 + m.x - from.x, at.y as i32 + m.y - from.y, 0, 0, SWP_NOACTIVATE | SWP_NOZORDER | SWP_NOSIZE) };
        }
        std::thread::sleep(Duration::from_millis(8));
    }
}

/// He pulls it. Where he lets go is its place on that screen, at the edge when it is close to one.
#[tauri::command]
fn panel_drag(app: AppHandle) -> Result<(), String> {
    let p = panel(&app).ok_or("no panel window")?;
    app.state::<PanelState>().held.store(true, Ordering::SeqCst);
    #[cfg(not(windows))]
    let _ = p.start_dragging();
    std::thread::spawn(move || {
        #[cfg(windows)]
        follow_mouse(&p);
        let state = app.state::<PanelState>();
        if let (Some(at), Ok(Some(m))) = (window_area(&p), p.current_monitor()) {
            let mut places = state.places.lock().unwrap_or_else(|e| e.into_inner());
            places.put(&name_of(&m), place_of(at, desk_of(&m), m.scale_factor()));
            save_places(&app, &places);
        }
        state.held.store(false, Ordering::SeqCst);
        let corner = put_panel(&app);
        let _ = app.emit_to("panel", "panel:placed", corner);
    });
    Ok(())
}

/// A screen that comes or goes, a taskbar that moves, other letters: looked at now and then.
fn watch_screens(app: AppHandle) {
    std::thread::spawn(move || {
        let look = |app: &AppHandle| app.available_monitors().map(|all| all.iter().map(|m| (name_of(m), desk_of(m), m.scale_factor())).collect::<Vec<_>>()).unwrap_or_default();
        let mut was = look(&app);
        loop {
            std::thread::sleep(Duration::from_secs(3));
            let now = look(&app);
            if now != was && !now.is_empty() {
                was = now;
                let corner = put_panel(&app);
                let _ = app.emit_to("panel", "panel:placed", corner);
            }
        }
    });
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

/// Set once per change of what the pop-up shows (measured by src/app/panel/usePanelWindow.tsx), never
/// while its content changes. Answers which corner it belongs to: (at the right, at the bottom).
/// `small`: tiny or small, which hides while the app is in front.
#[tauri::command]
fn panel_resize(app: AppHandle, width: f64, height: f64, small: bool) -> (bool, bool) {
    *app.state::<PanelState>().size.lock().unwrap_or_else(|e| e.into_inner()) = Some((width.clamp(48.0, 640.0), height.clamp(48.0, 1400.0)));
    let corner = put_panel(&app);
    see(&app, |x| x.small = small);
    corner
}

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

/// Gone until then (unless he shows it before). By the clock on the wall, so a laptop that slept in between is fine.
fn hide_until(app: &AppHandle, till: u64) {
    see(app, |x| x.away = true);
    let generation = app.state::<PanelState>().hide_generation.fetch_add(1, Ordering::SeqCst) + 1;
    let handle = app.clone();
    std::thread::spawn(move || {
        while now_ms() < till {
            std::thread::sleep(Duration::from_millis((till - now_ms().min(till)).clamp(50, 10_000)));
            if handle.state::<PanelState>().hide_generation.load(Ordering::SeqCst) != generation {
                return;
            }
        }
        back_from_away(&handle);
    });
}
/// "Hide it": 30 minutes, until his call, today. `till`: milliseconds, as JavaScript counts them.
#[tauri::command]
fn hide_panel(app: AppHandle, till: f64) {
    hide_until(&app, till.max(0.0) as u64);
}

/// How long he has neither typed nor clicked, in milliseconds. Windows says when the last input was,
/// not what it was. A question waits for it (src/rules/popup.ts mayCome).
#[tauri::command]
fn idle_ms() -> u32 {
    #[cfg(windows)]
    {
        use windows::Win32::System::SystemInformation::GetTickCount;
        use windows::Win32::UI::Input::KeyboardAndMouse::{GetLastInputInfo, LASTINPUTINFO};
        let mut last = LASTINPUTINFO { cbSize: std::mem::size_of::<LASTINPUTINFO>() as u32, dwTime: 0 };
        // SAFETY: plain Win32 calls with a pointer to a local struct of the size it says.
        unsafe {
            if GetLastInputInfo(&mut last).as_bool() {
                return GetTickCount().wrapping_sub(last.dwTime);
            }
        }
    }
    u32::MAX
}

/// Is the mouse close to it? Then it is not see-through.
#[tauri::command]
fn panel_near(app: AppHandle) -> bool {
    let Some(p) = panel(&app) else { return false };
    let (Some(at), Ok(mouse), Ok(scale)) = (window_area(&p), p.cursor_position(), p.scale_factor()) else { return false };
    near(at, (mouse.x, mouse.y), scale)
}

/// "Not seen when I share my screen". False: this Windows can't.
#[tauri::command]
fn panel_private(app: AppHandle, on: bool) -> bool {
    #[cfg(windows)]
    if let Some(Ok(hwnd)) = panel(&app).map(|p| p.hwnd()) {
        use windows::Win32::UI::WindowsAndMessaging::{SetWindowDisplayAffinity, WDA_EXCLUDEFROMCAPTURE, WDA_NONE};
        // What Tauri's set_content_protected does too, but that doesn't say whether it worked.
        // SAFETY: a plain Win32 call on our own live window.
        return unsafe { SetWindowDisplayAffinity(hwnd, if on { WDA_EXCLUDEFROMCAPTURE } else { WDA_NONE }) }.is_ok();
    }
    #[cfg(not(windows))]
    let _ = (app, on);
    false
}

/// A click never brings it in front; only while he writes in it does it have the keyboard.
#[tauri::command]
fn panel_keyboard(app: AppHandle, on: bool) {
    if let Some(p) = panel(&app) {
        let _ = p.set_focusable(on);
        if on {
            let _ = p.set_focus();
        }
    }
}

/// His two keys ("Ctrl+Shift+Space"), or none. Answers those that don't work: another program has them.
#[tauri::command]
fn set_keys(app: AppHandle, add: Option<String>, show: Option<String>) -> Vec<String> {
    let all = app.global_shortcut();
    let _ = all.unregister_all();
    let mut failed = Vec::new();
    let mut take = |key: Option<String>| {
        let key = key?;
        match key.parse::<Shortcut>().ok().filter(|s| all.register(*s).is_ok()) {
            None => {
                failed.push(key);
                None
            }
            some => some,
        }
    };
    let keys = (take(add), take(show));
    *app.state::<PanelState>().keys.lock().unwrap_or_else(|e| e.into_inner()) = keys;
    failed
}
fn key_pressed(app: &AppHandle, key: &Shortcut) {
    let (add, show) = *app.state::<PanelState>().keys.lock().unwrap_or_else(|e| e.into_inner());
    if add.as_ref() == Some(key) {
        show_panel_window(app);
        panel_keyboard(app.clone(), true);
        let _ = app.emit_to("panel", "panel:capture", ());
    } else if show.as_ref() == Some(key) {
        toggle_panel(app);
    }
}

/// Brings the app to the front. Without a path it stays on the page it was on.
#[tauri::command]
fn open_main(app: AppHandle, path: Option<String>) -> Result<(), String> {
    show_main_window(&app);
    path.map_or(Ok(()), |to| app.emit_to("main", "main:navigate", to)).map_err(|e| e.to_string())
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
    let show = MenuItem::with_id(app, "show_panel", "Show the pop-up", true, None::<&str>)?;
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
        .plugin(tauri_plugin_window_state::Builder::default().with_state_flags(STATE_FLAGS).with_denylist(&["panel"]).build())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        key_pressed(app, shortcut);
                    }
                })
                .build(),
        )
        .manage(PanelState::default())
        .manage(WaitsForColours::default())
        .invoke_handler(tauri::generate_handler![show_panel, panel_resize, panel_drag, panel_near, panel_private, panel_keyboard, hide_panel, idle_ms, set_keys, app_front, open_main, title_bar])
        .setup(|app| {
            let handle = app.handle().clone();
            build_tray(&handle)?;
            #[cfg(windows)]
            if let Some(Err(e)) = main_window(&handle).map(|w| set_taskbar_icon(&w)) {
                eprintln!("The taskbar icon could not be set: {e}");
            }
            widen_main_once(&handle);
            *handle.state::<PanelState>().places.lock().unwrap_or_else(|e| e.into_inner()) = read_places(&handle);
            put_panel(&handle);
            watch_screens(handle.clone());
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
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running Life Tracker");
}

#[cfg(test)]
mod tests {
    use super::{colorref, rgb, Seen};

    #[test]
    fn the_strip_is_gone_while_the_app_is_in_front() {
        let strip = Seen { small: true, ..Seen::default() };
        assert!(strip.shows());
        assert!(!Seen { front: true, ..strip }.shows());
        // The pop-up he opened stays.
        assert!(Seen { front: true, ..Seen::default() }.shows());
        // And the strip he asked for himself, until he goes somewhere else.
        assert!(Seen { front: true, asked: true, ..strip }.shows());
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
}

//! Where the pop-up stands (docs/FEATURE-ROUND-4.md § 7). Plain sums, no windows: tested below.
//!
//! It belongs to one corner of the work area: the one it is nearest to. A change of size keeps that
//! corner, so it opens away from its edge, and never past the work area. Kept for each screen.

use std::collections::HashMap;

use serde::{Deserialize, Serialize};

/// Room for the shadow round what is seen, in the window (`.stage` in src/app/panel/panel.module.css).
/// It is also how far what is seen stays from an edge.
const SHADOW: f64 = 8.0;
/// This near to an edge, and it goes to the edge.
const NEAR: f64 = 24.0;

/// A rectangle on the desk, in real pixels.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Area {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

/// How far the window is from its corner of the work area, in logical px.
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Place {
    pub right: bool,
    pub bottom: bool,
    dx: f64,
    dy: f64,
}
impl Default for Place {
    /// The first time: near the top right.
    fn default() -> Self {
        Place { right: true, bottom: false, dx: 16.0, dy: 64.0 }
    }
}

/// Where he let go of it: which corner is the nearest, and to the edge when it is close to one.
pub fn place_of(win: Area, desk: Area, scale: f64) -> Place {
    let right = win.x + win.w / 2.0 > desk.x + desk.w / 2.0;
    let bottom = win.y + win.h / 2.0 > desk.y + desk.h / 2.0;
    let off = |px: f64| {
        let d = px / scale;
        if d + SHADOW <= NEAR { 0.0 } else { d.round() }
    };
    Place {
        right,
        bottom,
        dx: off(if right { desk.x + desk.w - win.x - win.w } else { win.x - desk.x }),
        dy: off(if bottom { desk.y + desk.h - win.y - win.h } else { win.y - desk.y }),
    }
}

/// The window for something of this size (logical px): never past the work area.
pub fn window_at(p: Place, size: (f64, f64), desk: Area, scale: f64) -> Area {
    let w = (size.0 * scale).ceil().min(desk.w);
    let h = (size.1 * scale).ceil().min(desk.h);
    let x = if p.right { desk.x + desk.w - p.dx * scale - w } else { desk.x + p.dx * scale };
    let y = if p.bottom { desk.y + desk.h - p.dy * scale - h } else { desk.y + p.dy * scale };
    Area { x: x.clamp(desk.x, desk.x + desk.w - w).round(), y: y.clamp(desk.y, desk.y + desk.h - h).round(), w, h }
}

/// Is the mouse on it, or close?
pub fn near(win: Area, mouse: (f64, f64), scale: f64) -> bool {
    let by = 40.0 * scale;
    mouse.0 >= win.x - by && mouse.0 <= win.x + win.w + by && mouse.1 >= win.y - by && mouse.1 <= win.y + win.h + by
}

/// The places on all screens he has used it on, and the screen it was on last. A file next to the app's other state.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Places {
    last: Option<String>,
    on: HashMap<String, Place>,
}
impl Places {
    /// Which of the screens that are there now: the last one, or the main one when that is gone.
    pub fn screen(&self, there: &[String], main: usize) -> usize {
        self.last.as_ref().and_then(|l| there.iter().position(|s| s == l)).unwrap_or(main)
    }
    pub fn place(&self, screen: &str) -> Place {
        self.on.get(screen).copied().unwrap_or_default()
    }
    pub fn put(&mut self, screen: &str, p: Place) {
        self.last = Some(screen.to_owned());
        self.on.insert(screen.to_owned(), p);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const DESK: Area = Area { x: 0.0, y: 0.0, w: 1920.0, h: 1032.0 };
    /// A second screen to the left, higher up, with bigger letters, its taskbar at the left.
    const SECOND: Area = Area { x: -2500.0, y: -300.0, w: 2500.0, h: 1440.0 };
    const SMALL: (f64, f64) = (376.0, 96.0);
    const ALL: [(f64, f64); 6] = [(86.0, 100.0), SMALL, (376.0, 250.0), (376.0, 470.0), (376.0, 560.0), (433.0, 700.0)];

    fn inside(a: Area, desk: Area) -> bool {
        a.x >= desk.x && a.y >= desk.y && a.x + a.w <= desk.x + desk.w && a.y + a.h <= desk.y + desk.h
    }
    /// What is seen: the window without the room for its shadow.
    fn seen(a: Area, scale: f64) -> (f64, f64, f64, f64) {
        let s = SHADOW * scale;
        (a.x + s, a.y + s, a.x + a.w - s, a.y + a.h - s)
    }

    #[test]
    fn close_to_an_edge_it_stands_eight_px_from_it() {
        for (desk, scale) in [(DESK, 1.0), (SECOND, 1.5)] {
            let (w, h) = (SMALL.0 * scale, SMALL.1 * scale);
            // Let go 20 px from the left (seen), and 20 px from the bottom.
            let at = Area { x: desk.x + 12.0 * scale, y: desk.y + desk.h - h - 12.0 * scale, w, h };
            let p = place_of(at, desk, scale);
            assert_eq!((p.right, p.bottom), (false, true));
            let s = seen(window_at(p, SMALL, desk, scale), scale);
            assert_eq!((s.0 - desk.x, desk.y + desk.h - s.3), (8.0 * scale, 8.0 * scale));
            // Half past the right edge: back on the screen.
            let p = place_of(Area { x: desk.x + desk.w - 100.0, ..at }, desk, scale);
            assert_eq!(seen(window_at(p, SMALL, desk, scale), scale).2, desk.x + desk.w - 8.0 * scale);
        }
        // Further away it stays where he put it.
        let at = Area { x: 700.0, y: 300.0, w: 376.0, h: 96.0 };
        assert_eq!(window_at(place_of(at, DESK, 1.0), SMALL, DESK, 1.0), at);
    }

    #[test]
    fn it_opens_away_from_its_edge() {
        let low = place_of(Area { x: 1540.0, y: 930.0, w: 376.0, h: 96.0 }, DESK, 1.0);
        let (small, open) = (window_at(low, SMALL, DESK, 1.0), window_at(low, (376.0, 560.0), DESK, 1.0));
        // At the bottom upwards: its lower edge stays. At the right leftwards.
        assert_eq!((small.y + small.h, small.x + small.w), (open.y + open.h, open.x + open.w));
        let tiny = window_at(low, (86.0, 100.0), DESK, 1.0);
        assert_eq!(tiny.x + tiny.w, open.x + open.w);
        let high = place_of(Area { x: 2.0, y: 3.0, w: 376.0, h: 96.0 }, DESK, 1.0);
        let (small, open) = (window_at(high, SMALL, DESK, 1.0), window_at(high, (376.0, 560.0), DESK, 1.0));
        assert_eq!((small.x, small.y), (open.x, open.y));
    }

    #[test]
    fn every_size_at_every_edge_of_two_screens_is_inside() {
        for (desk, scale) in [(DESK, 1.0), (DESK, 1.25), (SECOND, 1.5), (Area { w: 1366.0, h: 728.0, ..DESK }, 1.0), (Area { w: 1280.0, h: 672.0, ..DESK }, 1.5)] {
            for size in ALL {
                let (w, h) = (size.0 * scale, size.1 * scale);
                for fx in [-0.2, 0.0, 0.3, 0.5, 0.8, 1.0, 1.2] {
                    for fy in [-0.2, 0.0, 0.3, 0.5, 0.8, 1.0, 1.2] {
                        let p = place_of(Area { x: desk.x + fx * (desk.w - w), y: desk.y + fy * (desk.h - h), w, h }, desk, scale);
                        for to in ALL {
                            assert!(inside(window_at(p, to, desk, scale), desk), "{size:?} at {fx} {fy}, then {to:?}, scale {scale}");
                        }
                    }
                }
            }
        }
    }

    #[test]
    fn each_screen_has_its_own_place_and_one_that_is_gone_leads_to_the_main_one() {
        let (a, b) = ("one".to_owned(), "two".to_owned());
        let mut all = Places::default();
        assert_eq!(all.screen(&[a.clone(), b.clone()], 1), 1);
        assert_eq!(all.place("one"), Place::default());
        let low = Place { right: false, bottom: true, dx: 0.0, dy: 40.0 };
        all.put("one", low);
        all.put("two", Place { right: false, ..Place::default() });
        assert_eq!(all.screen(&[a.clone(), b], 0), 1);
        assert_eq!(all.screen(&[a], 0), 0);
        assert_eq!(all.place("one"), low);
        let text = serde_json::to_string(&all).unwrap();
        assert_eq!(serde_json::from_str::<Places>(&text).unwrap(), all);
    }

    #[test]
    fn near_the_mouse() {
        let w = Area { x: 100.0, y: 100.0, w: 376.0, h: 96.0 };
        assert!(near(w, (70.0, 120.0), 1.0));
        assert!(!near(w, (40.0, 120.0), 1.0));
        assert!(near(w, (45.0, 120.0), 1.5));
    }
}

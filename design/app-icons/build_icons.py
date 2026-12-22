"""App icon ideas: three concepts x four themes, occasion variants, home-screen preview."""
import json, re, sys
sys.path.insert(0, "/home/claude/design2")
import chars_vec as C

OUT = "/home/claude/design2/project/"
_n = [0]


def uid():
    _n[0] += 1
    return f"i{_n[0]}"


# ---------- theme backgrounds (inside a 200x200 viewBox) ----------
def bg(theme, u):
    if theme == "vice":
        return (f'<defs><linearGradient id="{u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C5FCA"/><stop offset=".45" stop-color="#CC46A0"/>'
                f'<stop offset=".75" stop-color="#F76685"/><stop offset="1" stop-color="#FFA948"/></linearGradient></defs><rect width="200" height="200" fill="url(#{u}g)"/>')
    if theme == "fl":
        return (f'<defs><radialGradient id="{u}g" cx=".75" cy=".15" r=".9"><stop offset="0" stop-color="#9A5A22"/><stop offset=".45" stop-color="#2A1C12"/>'
                f'<stop offset="1" stop-color="#0E0B09"/></radialGradient></defs><rect width="200" height="200" fill="url(#{u}g)"/>')
    if theme == "sky":
        return ('<rect width="200" height="200" fill="#0A1A22"/><rect width="200" height="54" fill="#D3283F"/>'
                + "".join(f'<path d="M{x} 0 V200 M0 {x} H200" stroke="#32D2EE" stroke-opacity=".08"/>' for x in range(20, 200, 20)))
    return ('<rect width="200" height="200" fill="#121212"/>'
            + "".join(f'<path d="M{x} 0 L{x - 80} 200" stroke="#FFFFFF" stroke-opacity=".03" stroke-width="2"/>' for x in range(0, 300, 9))
            + '<rect x="16" y="16" width="168" height="168" rx="28" fill="none" stroke="#F2EFE9" stroke-opacity=".5" stroke-width="2"/>')


ACC = {"vice": "#FFF1DC", "fl": "#E7A85A", "sky": "#32D2EE", "fro": "#C4262E"}
TRACK = {"vice": "rgba(29,0,46,.35)", "fl": "#3A342D", "sky": "#174250", "fro": "#333333"}
INK = {"vice": "#1D002E", "fl": "#F1ECE4", "sky": "#EAFBFF", "fro": "#F2EFE9"}
NAMES = {"vice": "Vice Nights", "fl": "First Light", "sky": "Skyline", "fro": "Frontier"}


def ring(theme, pct=0.75, r=70, w=16):
    c = 2 * 3.14159 * r
    return (f'<circle cx="100" cy="100" r="{r}" fill="none" stroke="{TRACK[theme]}" stroke-width="{w}"/>'
            f'<circle cx="100" cy="100" r="{r}" fill="none" stroke="{ACC[theme]}" stroke-width="{w}" stroke-linecap="round" '
            f'stroke-dasharray="{c * pct:.1f} {c:.1f}" transform="rotate(-90 100 100)"/>')


def grid(theme):
    on, off = ACC[theme], INK[theme]
    sq = [(72, 72, on, 1), (104, 72, off, .35), (72, 104, off, .35), (104, 104, off, .35)]
    return "".join(f'<rect x="{x}" y="{y}" width="26" height="26" rx="{7 if theme == "vice" else 3}" fill="{c}" fill-opacity="{o}"/>' for x, y, c, o in sq)


def icon(inner, size=120, rad=None):
    rad = rad if rad is not None else size * 0.24
    return (f'<div style="width: {size}px; height: {size}px; border-radius: {rad}px; overflow: hidden; box-shadow: 0 6px 18px rgba(0,0,0,.35); flex: none">'
            f'<svg width="{size}" height="{size}" viewBox="0 0 200 200" aria-hidden="true">{inner}</svg></div>')


def crop(svg, x=20, y=26, w=160, h=174, vb="44 36 112 122"):
    return re.sub(r'^<svg[^>]*>', f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="{vb}">', svg)


CHAR = {"vice": ("rio", "mia"), "fl": ("ash", "noor"), "sky": ("kai", "zara"), "fro": ("cole", "rose")}


def concept_a(theme):
    u = uid()
    return bg(theme, u) + ring(theme) + grid(theme)


def concept_b(theme):
    u = uid()
    m = C.CHARS[CHAR[theme][0]](w=200).replace('class="br"', '')
    return bg(theme, u) + ring(theme, 0.75, 84, 10) + crop(m)


def concept_c(theme):
    u = uid()
    font = {"vice": "Anton", "fl": "Rajdhani", "sky": "Saira", "fro": "Zilla Slab"}[theme]
    wt = {"vice": 400, "fl": 700, "sky": 700, "fro": 700}[theme]
    style = "italic" if theme == "sky" else "normal"
    return (bg(theme, u) + f'<text x="100" y="128" text-anchor="middle" font-family="{font}" font-weight="{wt}" font-style="{style}" font-size="92" fill="{INK[theme] if theme != "fl" else "#F1ECE4"}">LT</text>'
            f'<path d="M58 150 h84" stroke="{ACC[theme]}" stroke-width="8" stroke-linecap="round"/>'
            f'<circle cx="150" cy="58" r="10" fill="{ACC[theme]}"/>')


# ---------- occasion symbols (centre 100,100, ~70 px) ----------
OUT_C = "#1A1418"
HEART = '<path d="M100 138 C70 116 60 102 60 86 A20 20 0 0 1 100 76 A20 20 0 0 1 140 86 C140 102 130 116 100 138Z" fill="{c}" stroke="#1A1418" stroke-width="3"/>'
SYM = {
    "date": lambda c: HEART.format(c="#F76685") + '<path d="M78 86 q4 -8 12 -8" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round"/>',
    "movie": lambda c: ('<path d="M74 92 h52 l-6 50 h-40z" fill="#FFFFFF" stroke="#1A1418" stroke-width="3"/><path d="M84 92 l3 50 M100 92 v50 M116 92 l-3 50" stroke="#D3283F" stroke-width="7"/>'
                        + "".join(f'<circle cx="{x}" cy="{y}" r="9" fill="#FFF1B8" stroke="#1A1418" stroke-width="2"/>' for x, y in [(80, 88), (94, 80), (108, 82), (121, 88), (100, 70)])),
    "bday": lambda c: ('<rect x="66" y="104" width="68" height="36" rx="6" fill="#F76685" stroke="#1A1418" stroke-width="3"/><rect x="74" y="86" width="52" height="20" rx="5" fill="#FFF1DC" stroke="#1A1418" stroke-width="3"/>'
                       '<path d="M66 118 q8 8 17 0 q8 8 17 0 q8 8 17 0 q8 8 17 0" stroke="#FFF1DC" stroke-width="4" fill="none"/><rect x="97" y="68" width="6" height="18" fill="#4C5FCA"/>'
                       '<path d="M100 54 q8 8 0 14 q-8 -6 0 -14z" fill="#FFA948" stroke="#1A1418" stroke-width="2"/>'),
    "friend": lambda c: ('<ellipse cx="86" cy="84" rx="18" ry="22" fill="#4C9BFF" stroke="#1A1418" stroke-width="3"/><ellipse cx="116" cy="90" rx="18" ry="22" fill="#FFC84D" stroke="#1A1418" stroke-width="3"/>'
                         '<path d="M86 106 q-4 16 10 36 M116 112 q6 14 -10 30" stroke="#1A1418" stroke-width="2.5" fill="none"/><path d="M80 76 q4 -6 10 -6" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round"/>'),
    "anniv": lambda c: ('<circle cx="88" cy="104" r="22" fill="none" stroke="#FFC84D" stroke-width="9"/><circle cx="112" cy="104" r="22" fill="none" stroke="#FFE39A" stroke-width="9"/>'
                        '<path d="M106 62 l6 10 l-6 8 l-6 -8z" fill="#BFF3FB" stroke="#1A1418" stroke-width="2"/>'),
    "streak": lambda c: ('<path d="M100 56 C118 76 132 88 128 112 C124 134 108 142 100 142 C88 142 72 132 72 112 C72 98 82 92 86 80 C92 92 96 94 100 92 C104 80 98 68 100 56Z" fill="#FFA948" stroke="#1A1418" stroke-width="3"/>'
                         '<text x="100" y="130" text-anchor="middle" font-family="Anton" font-size="30" fill="#1D002E">100</text>'),
    "diwali": lambda c: ('<path d="M66 116 q34 30 68 0 z" fill="#C9783C" stroke="#1A1418" stroke-width="3"/><path d="M62 114 h76" stroke="#1A1418" stroke-width="3"/>'
                         '<path d="M100 66 q16 22 0 44 q-16 -22 0 -44z" fill="#FFC84D" stroke="#1A1418" stroke-width="2.5"/><path d="M100 82 q6 10 0 22 q-6 -12 0 -22z" fill="#FF7A2E"/>'
                         + "".join(f'<circle cx="{x}" cy="{y}" r="3" fill="#FFE39A"/>' for x, y in [(70, 72), (134, 70), (60, 94), (142, 96)])),
    "holi": lambda c: "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}" fill-opacity=".92"/>' for x, y, r, col in
                              [(84, 88, 22, "#E9639B"), (118, 86, 20, "#FFC84D"), (100, 116, 22, "#2BB5A8"), (74, 120, 12, "#4C5FCA"), (128, 120, 12, "#FF7A2E")]),
    "xmas": lambda c: ('<path d="M100 58 l30 40 h-14 l22 30 h-76 l22 -30 h-14z" fill="#2E8B57" stroke="#1A1418" stroke-width="3"/><rect x="93" y="128" width="14" height="14" fill="#8A5A2B" stroke="#1A1418" stroke-width="2"/>'
                       '<path d="M100 46 l4 8 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1z" fill="#FFC84D"/>'
                       + "".join(f'<circle cx="{x}" cy="{y}" r="4" fill="{col}"/>' for x, y, col in [(92, 92, "#D3283F"), (110, 104, "#4C9BFF"), (88, 116, "#FFC84D"), (114, 120, "#D3283F")])),
    "newyear": lambda c: ("".join(f'<path d="M100 92 L{100 + 38 * __import__("math").cos(a / 57.3):.0f} {92 + 38 * __import__("math").sin(a / 57.3):.0f}" stroke="{col}" stroke-width="4" stroke-linecap="round"/>'
                                  for a, col in zip(range(0, 360, 30), ["#FFC84D", "#E9639B", "#32D2EE"] * 4))
                          + '<text x="100" y="152" text-anchor="middle" font-family="Anton" font-size="30" fill="#FFF1DC">2027</text>'),
}
OCC = [("date", "Date day", "Morning of a date day, back next day"), ("movie", "Movie night", "From 17:00 on a movie night"),
       ("bday", "Coony's birthday", "The whole day"), ("friend", "A friend's birthday", "The day itself"),
       ("anniv", "Anniversary", "17 May and 18 Oct"), ("streak", "Streak milestone", "100, 200, 365 days"),
       ("diwali", "Diwali", "Festival days (optional)"), ("holi", "Holi", "Festival day (optional)"),
       ("xmas", "Christmas", "24–25 Dec (optional)"), ("newyear", "New Year", "31 Dec–1 Jan (optional)")]


def occasion_icon(theme, key):
    u = uid()
    inner = bg(theme, u) + ring(theme, 1.0 if key in ("streak", "anniv") else 0.75, 80, 10) + SYM[key](ACC[theme])
    return inner


def couple_icon(theme):
    u = uid()
    m, d = CHAR[theme]
    a = C.CHARS[m](w=200).replace('class="br"', '')
    b = C.CHARS[d](w=200).replace('class="br"', '')
    return (bg(theme, u) + crop(a, 0, 40, 120, 130) + f'<g transform="translate(200 0) scale(-1 1)">{crop(b, 0, 40, 120, 130)}</g>'
            + f'<g transform="translate(70 -6) scale(.6)">{HEART.format(c="#F76685")}</g>')


def page(title, body, w, h):
    fonts = "family=Anton&family=Rajdhani:wght@600;700&family=Saira:ital,wght@0,700;1,700&family=Zilla+Slab:wght@700&family=Inter:wght@400;500;600;700"
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?{fonts}&display=swap" rel="stylesheet">
<style>body{{margin:0}}</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
"""


def lab(t, c="#C9C4BC", s=13, wt=500):
    return f'<span style="font-family: Inter; font-size: {s}px; font-weight: {wt}; color: {c}; line-height: 1.4">{t}</span>'


def concepts_board():
    rows = ""
    for key, name, desc, fn in [("A", "Daily ring", "Today's progress ring around the 2×2 task boxes, with Do first lit. Simple, reads at any size, says what the app does.", concept_a),
                                ("B", "Companion", "The theme's companion looks out from inside the ring. The most personal and playful; detail gets small on the home screen.", concept_b),
                                ("C", "Monogram", "LT in the theme's own font with a streak dot. Clean and grown-up, but the least game-like.", concept_c)]:
        icons = "".join(f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px">{icon(fn(t))}{lab(NAMES[t], "#9C97A8", 12)}</div>' for t in ["vice", "fl", "sky", "fro"])
        rows += (f'<div style="display: flex; gap: 28px; align-items: center"><div style="width: 300px; display: flex; flex-direction: column; gap: 6px">'
                 f'<span style="font-family: Inter; font-weight: 700; font-size: 22px; color: #F4F1EA">{key} · {name}</span>{lab(desc, "#C9C4BC", 14)}</div>'
                 f'<div style="display: flex; gap: 22px">{icons}</div></div>')
    body = (f'<div style="width: 1240px; height: 720px; box-sizing: border-box; background: #15141B; padding: 34px 40px; display: flex; flex-direction: column; gap: 26px">'
            f'<span style="font-family: Inter; font-weight: 700; font-size: 30px; color: #F4F1EA">App icon: three ideas, each in all four themes</span>{rows}'
            f'{lab("The icon follows the chosen theme. Android also gets a plain one-colour version for Samsung themed icons.", "#9C97A8", 14)}</div>')
    return page("App icon concepts", body, 1240, 720)


def occasions_board():
    cells = ""
    themes = ["vice", "fl", "sky", "fro", "vice", "fl", "sky", "fro", "vice", "fl"]
    for (key, name, when), t in zip(OCC, themes):
        cells += (f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px; width: 150px; text-align: center">{icon(occasion_icon(t, key), 110)}'
                  f'<span style="font-family: Inter; font-weight: 700; font-size: 15px; color: #F4F1EA">{name}</span>{lab(when, "#9C97A8", 12)}</div>')
    couples = "".join(f'<div style="display: flex; flex-direction: column; align-items: center; gap: 8px">{icon(couple_icon(t), 110)}{lab(NAMES[t], "#9C97A8", 12)}</div>' for t in ["vice", "fl", "sky", "fro"])
    body = (f'<div style="width: 1240px; height: 820px; box-sizing: border-box; background: #15141B; padding: 34px 40px; display: flex; flex-direction: column; gap: 22px">'
            f'<span style="font-family: Inter; font-weight: 700; font-size: 30px; color: #F4F1EA">Occasion icons (built on idea A)</span>'
            f'{lab("The ring stays, the centre changes for the day. Shown across the four themes; each occasion works in every theme.", "#C9C4BC", 15)}'
            f'<div style="display: flex; flex-wrap: wrap; gap: 26px 30px">{cells}</div>'
            f'<div style="display: flex; gap: 40px; align-items: center; margin-top: 6px"><div style="width: 300px; display: flex; flex-direction: column; gap: 6px">'
            f'<span style="font-family: Inter; font-weight: 700; font-size: 20px; color: #F4F1EA">Or: the couple on date days</span>'
            f'{lab("Using idea B on date days and Coony\'s birthday: both characters and a heart.", "#C9C4BC", 14)}</div><div style="display: flex; gap: 22px">{couples}</div></div></div>')
    return page("Occasion icons", body, 1240, 820)


def homescreen_board():
    others = [("#4285F4", "Maps"), ("#25D366", "Chat"), ("#FF0000", "Video"), ("#1DB954", "Music"), ("#6E6E73", "Camera"), ("#0A84FF", "Mail"), ("#FFB800", "Notes")]
    def app(inner, name):
        return f'<div style="display: flex; flex-direction: column; align-items: center; gap: 6px; width: 72px">{inner}<span style="font-family: Inter; font-size: 12px; color: #FFFFFF">{name}</span></div>'
    def plain(col):
        return f'<div style="width: 58px; height: 58px; border-radius: 16px; background: {col}; opacity: .9"></div>'
    def screen(label, main_icon, bgc):
        row1 = app(icon(main_icon, 58, 16), "Life Tracker") + "".join(app(plain(c), n) for c, n in others[:3])
        row2 = "".join(app(plain(c), n) for c, n in others[3:])
        return (f'<div style="display: flex; flex-direction: column; gap: 10px; align-items: center">'
                f'<div style="width: 340px; height: 300px; border-radius: 28px; background: {bgc}; padding: 26px 20px; box-sizing: border-box; display: flex; flex-direction: column; gap: 22px">'
                f'<div style="display: flex; justify-content: space-between">{row1}</div><div style="display: flex; justify-content: space-between">{row2}</div></div>'
                f'{lab(label, "#C9C4BC", 14, 600)}</div>')
    mono = ('<rect width="200" height="200" fill="#DCE3EC"/><circle cx="100" cy="100" r="70" fill="none" stroke="#3A4A5C" stroke-opacity=".3" stroke-width="16"/>'
            '<circle cx="100" cy="100" r="70" fill="none" stroke="#3A4A5C" stroke-width="16" stroke-linecap="round" stroke-dasharray="330 440" transform="rotate(-90 100 100)"/>'
            + "".join(f'<rect x="{x}" y="{y}" width="26" height="26" rx="4" fill="#3A4A5C" fill-opacity="{o}"/>' for x, y, o in [(72, 72, 1), (104, 72, .35), (72, 104, .35), (104, 104, .35)]))
    body = (f'<div style="width: 1240px; height: 470px; box-sizing: border-box; background: #15141B; padding: 34px 40px; display: flex; flex-direction: column; gap: 22px">'
            f'<span style="font-family: Inter; font-weight: 700; font-size: 30px; color: #F4F1EA">On the home screen</span>'
            f'<div style="display: flex; gap: 30px">'
            f'{screen("Every day (Vice Nights)", concept_a("vice"), "linear-gradient(160deg, #2B3A55, #12182A)")}'
            f'{screen("Date day (couple)", couple_icon("vice"), "linear-gradient(160deg, #3A2B55, #1A1230)")}'
            f'{screen("Samsung themed icons on", mono, "linear-gradient(160deg, #C8D3E0, #8FA0B5)")}</div></div>')
    return page("App icon on the home screen", body, 1240, 470)


def main(canvas_path):
    c = json.load(open(canvas_path))
    for key in [b for b in c["boards"] if c["boards"][b].get("page") == "icons"]:
        del c["boards"][key]
    if not any(p["id"] == "icons" for p in c["pages"]):
        c["pages"].insert(0, {"id": "icons", "name": "App icon"})
    y = 0
    names = []
    for f, html, w, h in [("IconConcepts.dc.html", concepts_board(), 1240, 720), ("IconOccasions.dc.html", occasions_board(), 1240, 820),
                          ("IconHome.dc.html", homescreen_board(), 1240, 470)]:
        open(OUT + f, "w").write(html)
        names.append(f)
        c["boards"][f] = dict(x=0, y=y, w=w, h=h, page="icons", title=f.replace(".dc.html", ""))
        if f not in c["order"]:
            c["order"].append(f)
        y += h + 100
    c["launch"] = {"view": "canvas", "page": "icons"}
    out = {"v": c.pop("v")}

    def srt(o):
        if isinstance(o, dict):
            return {k: srt(o[k]) for k in sorted(o)}
        if isinstance(o, list):
            return [srt(v) for v in o]
        return o
    out.update(srt(c))
    open(OUT + "canvas.json", "w").write(json.dumps(out, indent=2, ensure_ascii=False))
    print(names)


if __name__ == "__main__":
    main(sys.argv[1])

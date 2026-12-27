import os, sys
from lap import *
import alts as A
OUT = "/home/claude/design3/project/"; os.makedirs(OUT, exist_ok=True)
BG, INK, SUB = "#F2EFF7", "#1A1230", "#574E70"
def page(title, body, w, h, bg=BG):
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
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Rajdhani:wght@700&family=Saira:wght@700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>body{{margin:0}}{CSS}</style>
</helmet>
<div style="width: {w}px; height: {h}px; box-sizing: border-box; background: {bg}; position: relative; overflow: hidden; font-family: Inter, sans-serif">{body}</div>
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
def tt(x, y, s, size=17, w=400, col=SUB, wd=None, **k): return AT(x, y, wd, None, s, font_size=f"{size}px", font_weight=w, color=col, line_height="1.4", **k)
def head(a, b, wd=1370): return tt(48, 36, a, 32, 700, INK) + tt(48, 82, b, 17, wd=wd)
def fsvg(inner, x, y, w, h, vb, **k): return AT(x, y, w, h, f'<svg width="{w}" height="{h}" viewBox="{vb}" style="display:block;overflow:visible">{inner}</svg>', **k)
NM = {"vice": "Vice Nights", "sky": "Skyline", "fl": "First Light"}; PB = {"vice": ("#FFC2A6", "#FF9FB6"), "sky": ("#BDE7F6", "#8FD0E8"), "fl": ("#EBD6B4", "#D9B988")}
ORD = ("vice", "sky", "fl"); PAIRS = [("rio", "mia"), ("kai", "zara"), ("ash", "noor")]
def b_cast():
    o = head("Three new casts, drawn from a blank page", "Same six people, three ways of drawing them. Big glasses in all three.")
    rows = [("A", "Lens", "The lenses are the face. Eyes light up inside tinted glass, so the glasses can show a mood, a heart or a timer. My pick: it still reads at icon size.", lambda c: L.fig(c), "0 0 200 320", 260), ("B", "Lanky", "Tall, loose and deadpan. The most fashion, the least cute. The glasses get small in widgets.", A.lanky, "0 0 260 440", 300), ("C", "Cut", "Flat, sharp shapes like a cut-paper poster. Strong as still art, stiffer when it moves.", A.cut, "0 -4 260 440", 300)]
    y = 140
    for l, n, d, f, vb, h in rows:
        o += tt(48, y+20, f"{l}. {n}", 26, 700, INK) + tt(48, y+62, d, 16, wd=250)
        for i, (t, pr) in enumerate(zip(ORD, PAIRS)):
            x = 330 + i*396; dk_ = l == "A"
            o += AT(x, y, 380, 336, "", background=({"vice": "#2B1656", "sky": "#0B3046", "fl": "#3C2A1C"}[t] if dk_ else f"linear-gradient({PB[t][0]}, {PB[t][1]})"), border_radius="24px")
            vw, vh = [float(q) for q in vb.split()[2:]]
            for j, c in enumerate(pr): o += fsvg(f(c), x+(24 if l == "A" else 14)+j*(170 if l == "A" else 172), y+(40 if l == "A" else 20), round(h*vw/vh), h, vb)
            if l == "A": o += tt(x+20, y+14, f"{c1[pr[0]]} and {c1[pr[1]]}", 15, 600, "#FFFFFF")
        y += 356
    return o
c1 = {"rio": "Rio", "mia": "Mia", "kai": "Kai", "zara": "Zara", "ash": "Ash", "noor": "Noor"}
def b_lens():
    o = head("Cast A up close", "One set of glasses, many readings. Everything here is drawn in code, so it stays sharp at any size and can move.")
    fs = [("rio", "open", "smile", "Just here"), ("mia", "happy", "open", "You did it"), ("kai", "tick", "smile", "Task ticked"), ("noor", "ring", "flat", "Focus timer"), ("ash", "play", "smirk", "Watching"), ("zara", "heart", "smile", "Date day"), ("rio", "sun", "smile", "Sunset, no plans"), ("kai", "star", "open", "New high"), ("mia", "wow", "o", "Found a secret"), ("ash", "sleep", "flat", "Goodnight")]
    for i, (c, m, mo, l) in enumerate(fs):
        x = 48 + (i % 5)*262; y = 140 + (i//5)*262; t = L.W[c]["t"]
        o += AT(x, y, 244, 206, f'<svg width="244" height="206" viewBox="16 14 172 145" preserveAspectRatio="xMidYMid slice" style="display:block">{L.fig(c, "stand", m, mouth=mo, shadow=False)}</svg>', background={"vice": "#3B1F6B", "sky": "#0F4258", "fl": "#4A3421"}[t], border_radius="20px", overflow="hidden") + tt(x+4, y+212, l, 15, 600, INK)
    o += tt(48, 676, "They have knees and elbows now, so walking, dancing and climbing look right", 20, 700, INK)
    ps = [("rio", "w0", "open"), ("mia", "dance", "happy"), ("kai", dict(la=(172, 4), ra=(176, -4), ll=(20, 30), rl=(-16, 40)), "wow"), ("zara", "cheer", "star"), ("ash", "cool", "side"), ("noor", "wave", "wink"), ("rio", "cheer", "happy"), ("kai", "w2", "open")]
    for i, (c, p, m) in enumerate(ps): o += fsvg(L.fig(c, p, m), 40+i*164, 722, 156, 250, "0 0 200 320")
    return o
# ---- widgets
def wall(x, y, w, h, inner, r=34): return AT(x, y, w, h, inner, background="linear-gradient(160deg, #8FB6D4, #5B86A8 45%, #C9B08A)", border_radius=f"{r}px", overflow="hidden")
WR = {"vice": "26px", "sky": "26px", "fl": "26px"}
def w_big(t, w=324, h=372):
    k = TK[t]; sh = 160; vw = w/sh*350
    md = lambda i, a, b, f: D(cover(i, 40, 57) + D(Tx(t, a, 13, None, 600, white_space="nowrap") + Tx(t, b, 12, k["mu"], margin="1px 0 6px", white_space="nowrap") + bar(t, f, 5), flex="1", min_width="0"), display="flex", gap="10px", align_items="center", flex="1", min_width="0")
    return D(D(f'<svg width="{w}" height="{sh}" viewBox="0 {44 if t != "sky" else 24} {vw:.0f} 350" preserveAspectRatio="xMidYMax slice" style="display:block">{h_home(t, round(vw), .56, 215)}</svg>', position="relative") + D(habits(t, 38), padding="12px 8px 0") + D(D(Tx(t, "Edit the event reel", 15, None, 600) + Tx(t, "Now, step 3 of 4", 12, k["mu"]), flex="1") + check(t, False, 34), margin="8px 12px 0", padding="8px 12px", background=k["s"], display="flex", align_items="center", **shape(t, False)) + D(md(2, "Paper Moons", "11 hrs", .45, ) + md(3, "The Long Tide", "Page 148", .46), display="flex", gap="12px", padding="11px 14px 0"), width=f"{w}px", height=f"{h}px", background=k["bg"], border_radius=WR[t], overflow="hidden")
def w_wide(t, inner, a, b, w=324, h=166, right="", dark=True, vw=780):
    k = TK[t]
    return D(f'<svg width="{w}" height="{h}" viewBox="0 0 {vw} 400" preserveAspectRatio="xMidYMax slice" style="display:block">{inner}</svg>' + (D("", position="absolute", inset="0", background="linear-gradient(to right, rgba(8,6,20,.8), rgba(8,6,20,0) 66%)" if dark != "top" else "linear-gradient(to bottom, rgba(8,6,20,.78), rgba(8,6,20,0) 52%)") if dark else "") + D(H(t, a, 24, text_shadow=SH) + Tx(t, b, 13, "#FFF", 500, margin_top="5px", text_shadow=SH), position="absolute", left="16px", top="16px", width="180px") + right, position="relative", width=f"{w}px", height=f"{h}px", border_radius=WR[t], overflow="hidden", background=k["bg"])
def b_today():
    o = head("Today widget, with the games in it", "The layout you approved, with Ro in it. The scenery scrolls past while Ro walks. Rare things turn up now and then.")
    ex = {"vice": "A dog on a jet ski, flamingos, an alligator in a sunhat, a police helicopter light, the painted egg on the radio tower", "sky": "A small spider on a thread, a web in the corner, pigeons, a pizza left on the ledge, the train going by", "fl": "A silver coupé, the casino, a drone, a forgotten briefcase, and an orange scan line that sweeps the scene"}
    for i, t in enumerate(ORD):
        x = 48 + i*400
        o += wall(x, 140, 372, 640, AT(24, 26, 324, 372, w_big(t), border_radius="26px", box_shadow="0 10px 30px rgba(10,8,30,.35)") + AT(24, 426, 324, 166, w_wide(t, h_home(t, 780, .74, 230), "Edit the<br>event reel", "Now, step 3 of 4", right=AT(16, 116, 34, 34, check(t, False, 34))), border_radius="26px", box_shadow="0 10px 30px rgba(10,8,30,.35)"))
        o += tt(x+4, 794, NM[t], 20, 700, INK) + tt(x+4, 824, ex[t], 15, wd=360)
    return o
def bubble(t, s, x, y, w): return AT(x, y, w, None, Tx(t, s, 13, "#1A1230", 600), background="#FFF", border_radius="14px 14px 4px 14px", padding="7px 11px", box_sizing="border-box")
def b_date():
    o = head("Date day widget: full picture, words on top", "What it shows depends on the day. The same widget moves through all of these by itself.")
    st = [("Date booked", "Counts down over a picture of the two of them", lambda t: w_wide(t, d_date(t, 780, 545, 260), "Date day<br>in 5 days", "Sunday, 17:00")),
          ("Nothing booked", "The normal home scene, with Ro on his own", lambda t: w_wide(t, h_home(t, 780, .7, 235), "219 days", "together", dark=True)),
          ("Now and then", "Ar leans in and checks on you. Tap to pick a day", lambda t: w_wide(t, h_peek(t, 780, .52, 235, True), "219 days", "together", right=bubble(t, "Free on Sunday?", 178, 18, 128))),
          ("Date day, happening now", "Fireworks, dancing, lights. Tasks go quiet", lambda t: w_wide(t, d_date(t, 780, 500, 270), "Date day", "Enjoy it")),
          ("Movie night, together", "Ro and Ar watch a film until you end it", lambda t: w_wide(t, d_movie(t, 780), "Movie night", "Phone away", dark="top")),
          ("Movie night, apart", "Two rooms, same glow, both watching", lambda t: w_wide(t, d_apart(t, 780), "Movie night", "Enjoy the film", dark="top"))]
    for i, t in enumerate(ORD): o += tt(300 + i*350, 138, NM[t], 18, 700, INK)
    for j, (a, b, f) in enumerate(st):
        y = 176 + j*186; o += tt(48, y+44, a, 19, 700, INK, wd=230) + tt(48, y+44+(54 if len(a) > 21 else 28), b, 15, wd=220)
        for i, t in enumerate(ORD): o += AT(300+i*350, y, 324, 166, f(t))
    return o
def b_acts():
    o = head("What Ro does all day, and where you see it", "Changes with the time and with what you are doing. One set of drawings, used all over the app.")
    ac = [("Walking", "Morning and daytime", lambda t: h_home(t, 640, .5, 200)), ("Working", "When a focus timer runs", a_work), ("Reading", "When you log pages", a_read), ("Gaming", "When a game session runs", a_game), ("Asleep", "After you say goodnight", a_sleep)]
    for i, (a, b, f) in enumerate(ac):
        x = 48 + i*276; o += tt(x, 130, a, 18, 700, INK) + tt(x, 154, b, 14)
        for j, t in enumerate(ORD): o += AT(x, 188+j*178, 262, 164, frame(f(t), 640, 400, 262, 164), border_radius="16px", overflow="hidden")
    o += tt(48, 744, "Where they show up", 24, 700, INK)
    us = [("Today widget", "Top of your home screen"), ("Top of Today", "Phone and laptop"), ("Focus screen", "Works beside you"), ("Floating panel", "On the laptop"), ("Shelf, Us and Me", "The room he lives in"), ("Goodnight", "Falls asleep with you"), ("Notifications", "A still picture")]
    for i, (a, b) in enumerate(us): o += tt(48+i*197, 788, a, 16, 600, INK, wd=185) + tt(48+i*197, 812, b, 14, wd=185)
    return o
# ---- icons
SQ = 'M54,0 C92,0 108,16 108,54 C108,92 92,108 54,108 C16,108 0,92 0,54 C0,16 16,0 54,0Z'
def sun_bg(): d, g = lin([(0, "#4B1FA8"), (.55, "#E0428F"), (1, "#FFB36B")]); return d + R(0, 0, 108, 108, 0, g)
def face(c, x, y, s, mood="open", rot=0, mouth="smile", pose="stand"): return f'<g transform="translate({x} {y}) rotate({rot}) scale({s}) translate(-102 -100)">{L.fig(c, pose, mood, mouth=mouth, shadow=False)}</g>'
def lensglass(x, y, r, frame_, w, inner=""):
    d, g = lin([(0, "#5A22C8"), (.5, "#E0318C"), (1, "#FFA04D")]); u = uid("l"); return d + f'<defs><clipPath id="{u}"><circle cx="{x}" cy="{y}" r="{r}"/></clipPath></defs>' + C(x, y, r, g) + f'<g clip-path="url(#{u})">{inner}</g>' + S(f"M{x-r*.62:.1f},{y-r*.22:.1f} A{r*.7:.1f},{r*.7:.1f} 0 0 1 {x-r*.1:.1f},{y-r*.68:.1f}", "#FFF", r*.15, 'opacity=".6"') + f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{frame_}" stroke-width="{w}"/>'
def mini(x, y, s): return C(x, y-2*s, 9*s, "#FFE08A") + P(f"M{x-30*s},{y+6*s} H{x+30*s} V{y+40*s} H{x-30*s}Z", "#3B1D78") + R(x-9*s, y+9*s, 18*s, 2.4*s, 1, "#FFE08A") + R(x-6*s, y+14*s, 12*s, 2.4*s, 1, "#FFE08A")
def pal(x, y, h): return T(palm(0, 0, h, "#1C0F45", "#2B1656").replace('class="swayb"', 'transform="scale(.42)"').replace('stroke-width="8"', 'stroke-width="4.5"'), x, y)
ICONS = [
 ("1", "Face on", "The classic close-up. Friendly, clear, and it matches the characters.", lambda: sun_bg() + face("rio", 54, 58, .63), lambda c: C(38, 57, 17, "none", f'stroke="{c}" stroke-width="6"') + C(76, 57, 17, "none", f'stroke="{c}" stroke-width="6"') + R(34, 51, 7, 13, 3.5, c) + R(72, 51, 7, 13, 3.5, c) + P("M22,44 C20,18 60,8 84,18 C96,26 94,38 90,46 C78,30 40,34 22,44Z", c) + S("M50,84 q7,6 14,0", c, 4.5)),
 ("2", "Peeking up", "Looks over the edge, as if checking on you. The most playful.", lambda: R(0, 0, 108, 108, 0, "#FFB14E") + face("rio", 54, 82, .72, "open", mouth="none"), lambda c: C(35, 80, 20, "none", f'stroke="{c}" stroke-width="6.5"') + C(79, 80, 20, "none", f'stroke="{c}" stroke-width="6.5"') + R(31, 72, 8, 16, 4, c) + R(75, 72, 8, 16, 4, c) + P("M16,66 C12,32 60,22 88,34 C102,44 100,56 96,66 C80,48 40,50 16,66Z", c)),
 ("3", "Just the glasses", "No face at all, with a sunset in the lenses. Simplest and boldest.", lambda: R(0, 0, 108, 108, 0, "#FF5C97") + S("M49,46 Q54,41 59,46", "#FFF3E2", 7) + lensglass(30, 54, 22, "#FFF3E2", 7, mini(30, 54, .8)) + lensglass(78, 54, 22, "#FFF3E2", 7, mini(78, 54, .8)), lambda c: C(30, 54, 21, "none", f'stroke="{c}" stroke-width="7"') + C(78, 54, 21, "none", f'stroke="{c}" stroke-width="7"') + S("M50,48 Q54,44 58,48", c, 6) + S("M18,58 H42 M66,58 H90", c, 5)),
 ("4", "One lens", "So close it is a single lens with a palm and a sunset inside. My pick if you want something less cartoon.", lambda: R(0, 0, 108, 108, 0, "#1C0F45") + lensglass(54, 54, 38, "#FFF3E2", 9, mini(54, 54, 1.45) + pal(37, 82, 40) + pal(76, 86, 30)), lambda c: C(54, 54, 36, "none", f'stroke="{c}" stroke-width="8"') + C(54, 50, 11, c) + R(26, 64, 56, 5, 2.5, c) + R(38, 74, 32, 5, 2.5, c)),
 ("5", "Task and tick", "One lens is a progress ring, the other a tick. Says what the app does.", lambda: sun_bg() + face("rio", 54, 58, .63, "mix"), lambda c: C(32, 54, 20, "none", f'stroke="{c}" stroke-width="7"') + C(77, 54, 20, "none", f'stroke="{c}" stroke-width="7"') + S("M68,54 l6,7 l12,-13", c, 6) + C(32, 54, 7, c) + S("M52,48 h5", c, 6)),
 ("6", "Leaning in", "Half a face from the side of the icon, winking. Good movement in a row of still icons.", lambda: R(0, 0, 108, 108, 0, "#2FC7B5") + face("rio", 72, 64, .74, "wink", rot=-14), lambda c: C(50, 66, 19, "none", f'stroke="{c}" stroke-width="6.5"') + C(94, 54, 19, "none", f'stroke="{c}" stroke-width="6.5"') + R(46, 59, 8, 15, 4, c) + S("M86,56 q8,-8 15,-2", c, 5.5) + P("M26,58 C18,26 60,4 96,10 L108,24 C80,18 44,34 26,58Z", c)),
 ("7", "The two of you", "Rio and Mia cheek to cheek. Sweet, but busy when small.", lambda: R(0, 0, 108, 108, 0, "#7C5CFF") + face("mia", 77, 62, .5, "happy", rot=8) + face("rio", 34, 62, .5, "happy", rot=-6), lambda c: "".join(C(x, 58, 10.5, "none", f'stroke="{c}" stroke-width="5"') for x in (20, 43, 66, 89)) + S("M31,55 h1.5 M77,55 h1.5", c, 5) + P("M54,98 C38,86 45,74 54,82 C63,74 70,86 54,98Z", c)),
 ("8", "Night drive", "Face on, but lit from the dashboard, with the road in his lenses.", lambda: R(0, 0, 108, 108, 0, "#150F2B") + C(54, 60, 50, "#3B1F6B") + face("rio", 54, 58, .63, "road"), lambda c: C(32, 54, 20, "none", f'stroke="{c}" stroke-width="7"') + C(77, 54, 20, "none", f'stroke="{c}" stroke-width="7"') + "".join(P(f"M{x-4},44 h8 l7,21 h-22z", c) for x in (32, 77)) + S("M52,48 h5", c, 6)),
]
def icon(i, s, r=None):
    u = uid("i"); return f'<svg width="{s}" height="{s}" viewBox="0 0 108 108" style="display:block;flex:none"><defs><clipPath id="{u}"><path d="{SQ}"/></clipPath></defs><g clip-path="url(#{u})">{ICONS[i][3]()}</g></svg>'
def mono(i, s, bg="#CFE0F2", fg="#1F3A56"): return f'<svg width="{s}" height="{s}" viewBox="0 0 108 108" style="display:block;flex:none"><path d="{SQ}" fill="{bg}"/><g transform="translate(10.8 10.8) scale(.8)">{ICONS[i][4](fg)}</g></svg>'
def b_icons():
    o = head("Eight close-up icons", "Each one large, then at the sizes you will really see: phone, Windows taskbar, tray, and Samsung’s one-colour themed icons.")
    for i, (n, a, b, _, _) in enumerate(ICONS):
        x = 48 + (i % 4)*330; y = 144 + (i//4)*344
        o += AT(x, y, 156, 156, icon(i, 156)) + AT(x+176, y+4, 60, 60, icon(i, 60)) + AT(x+176, y+80, 32, 32, icon(i, 32)) + AT(x+222, y+88, 18, 18, icon(i, 18)) + AT(x+252, y+4, 48, 60, mono(i, 48))
        o += tt(x, y+170, f"{n}. {a}", 19, 700, INK) + tt(x, y+198, b, 15, wd=296)
    ap = ["#25A55A", "#E7EAF0", "#1F5FD0", "#F2B33D", "#16161C", "#E0413D"]
    dock = lambda i, col: D("".join(f'<svg width="52" height="52" viewBox="0 0 108 108" style="display:block"><path d="{SQ}" fill="{c}"/></svg>' for c in ap[:2]) + icon(i, 52) + "".join(f'<svg width="52" height="52" viewBox="0 0 108 108" style="display:block"><path d="{SQ}" fill="{c}"/></svg>' for c in ap[2:3]), display="flex", gap="14px", padding="16px 18px", background="linear-gradient(120deg, #7FA6C4, #C9B08A)", border_radius="28px")
    tb = lambda i: D("".join(R_(c) for c in ap[:3]) + icon(i, 28) + "".join(R_(c) for c in ap[3:5]), display="flex", gap="16px", align_items="center", padding="10px 18px", background="#20242E", border_radius="10px")
    o += tt(48, 838, "In a row with other apps", 20, 700, INK)
    for j, i in enumerate((0, 1, 3, 4)): o += AT(48+j*330, 880, None, None, dock(i, 0)) + AT(48+j*330, 984, None, None, tb(i)) + tt(48+j*330, 1044, f"Icon {i+1}", 15)
    return o
def R_(c): return D("", width="26px", height="26px", border_radius="6px", background=c)
# ---- eggs
def b_eggs():
    o = head("Little secrets in each world", "Nothing here copies a character or a logo. They are nods to things you do in each game. You find them by living your day; the Me page counts them.")
    sc = {"vice": [("The painted egg", "Sits on top of the radio tower. Tap it at sunset.", lambda: vice(420).replace('class="far"', "") , "150 20 260 170"), ("Two in the morning", "Open the app at 2 am and something is over the bay.", lambda: vice(460, night=True), "20 10 260 170"), ("Dog on a jet ski", "Crosses the bay on days you finish everything by 18:00.", lambda: R(0, 0, 260, 170, 0, "#E24C93") + R(0, 90, 260, 90, 0, "#7A3AA0") + T(jetdog(), 60, 104, sc=1.6), "0 0 260 170"), ("Secret station", "Hold the car on the route and a radio pops up. Turn the dial.", lambda: R(0, 0, 260, 170, 0, "#150F2B") + R(30, 40, 200, 92, 18, "#352A62") + R(52, 58, 156, 24, 6, "#0D0920") + S("M62,70 H198", "#FF6AA2", 2, 'stroke-dasharray="2 8"') + R(148, 60, 4, 20, 2, "#FFB14E") + C(72, 108, 13, "#FFB14E") + C(188, 108, 13, "#FFB14E") + S("M72,108 l6,-7 M188,108 l-6,-7", "#150F2B", 3) + "".join(R(104+q*14, 114-h_, 7, h_, 2, "#5BE3B4") for q, h_ in enumerate((10, 18, 8, 16))), "0 0 260 170"), ("The alligator’s hat", "It has a different hat every week.", lambda: R(0, 0, 260, 170, 0, "#FF9A5E") + R(0, 118, 260, 60, 0, "#F3B58E") + T(gator(), 130, 124, sc=1.5), "0 0 260 170")],
          "sky": [("Spider on a thread", "Drops down when you pause too long. Tap and it waves.", lambda: R(0, 0, 260, 170, 0, "#0B3046") + T(web(90), 0, 0) + T(spider(24).replace('class="drop"', ''), 140, 0, sc=2.1), "0 0 260 170"), ("Upside down", "Finish a task on the last day and he hangs from the ceiling.", lambda: R(0, 0, 260, 170, 0, "#127A93") + S("M130,0 V40", "#CFF7FF", 2.5) + f'<g transform="translate(192 172) rotate(180) scale(.62)">{L.fig("kai", dict(la=(20, -90), ra=(-20, 90), ll=(20, -40), rl=(-20, 40)), "happy", shadow=False)}</g>', "0 0 260 170"), ("Photo of the day", "He snaps a picture when you hit a high. It goes on his wall.", lambda: R(0, 0, 260, 170, 0, "#0F2F3C") + T(R(0, 0, 118, 128, 4, "#FFF") + f'<svg x="9" y="9" width="100" height="88" viewBox="0 60 380 330" preserveAspectRatio="xMidYMax slice">{h_home("sky", 380, .5, 230)}</svg>', 70, 24, -6), "0 0 260 170"), ("Pizza on the ledge", "Still warm if you get there before 13:00. Lunch reminder.", lambda: R(0, 0, 260, 170, 0, "#127A93") + R(0, 128, 260, 50, 0, "#2E7D95") + T(pizza(), 128, 126, sc=2.4), "0 0 260 170"), ("Two of them", "On date days a second shadow swings past behind the towers.", lambda: sky(420, eggs=False) + "".join(f'<g transform="translate({x} {y}) scale(.3)">{S("M150,20 L320,-300", "#CFF7FF", 5)}{L.fig(c, "swing", "happy", shadow=False)}</g>' for c, x, y in (("kai", 110, 70), ("zara", 190, 96))), "60 20 260 170")],
          "fl": [("The briefcase", "Appears once a week in a new place. A small treat inside.", lambda: R(0, 0, 260, 170, 0, "#8E5A2C") + R(0, 124, 260, 50, 0, "#2E251D") + T(case(), 130, 126, sc=2.5), "0 0 260 170"), ("Scan mode", "Hold the watch and the page turns to outlines, with what matters in orange.", lambda: R(0, 0, 260, 170, 0, "#14100C") + "".join(R(24, 22+i*34, 212, 24, 2, "none", f'stroke="{"#E7A85A" if i == 1 else "#5B4732"}" stroke-width="2"') + R(34, 31+i*34, (90, 130, 70, 110)[i], 6, 1, "#E7A85A" if i == 1 else "#5B4732") for i in range(4)) + R(150, 0, 2.5, 170, 0, "#FFD79A"), "0 0 260 170"), ("Laser hallway", "Loading screen. He slides under it.", lambda: R(0, 0, 260, 170, 0, "#1D1610") + "".join(S(d, "#FF5A4A", 2.4, 'class="blink"') for d in ("M0,20 L260,70", "M0,70 L260,24", "M0,104 L260,84")) + f'<g transform="translate(22 176) rotate(-78) scale(.58)">{L.fig("ash", "stand", "side", mouth="smirk", shadow=False)}</g>', "0 0 260 170"), ("Dressed up", "The bow tie comes loose after 20:00.", lambda: R(0, 0, 260, 170, 0, "#4A3421") + face("ash", 130, 70, .95, "wink", mouth="smirk"), "0 0 260 170"), ("The getaway car", "Finish the hardest task first and the coupé pulls up.", lambda: R(0, 0, 260, 170, 0, "#E7A85A") + R(0, 112, 260, 60, 0, "#2E251D") + T(coupe(), 24, 136), "0 0 260 170")]}
    for j, t in enumerate(ORD):
        y = 150 + j*286; o += tt(48, y-4, NM[t], 22, 700, INK)
        for i, (a, b, f, vb) in enumerate(sc[t]):
            x = 48 + i*278; o += AT(x, y+34, 262, 150, f'<svg width="262" height="150" viewBox="{vb}" preserveAspectRatio="xMidYMid slice" style="display:block">{f()}</svg>', border_radius="14px", overflow="hidden") + tt(x+2, y+192, a, 16, 600, INK) + tt(x+2, y+214, b, 14, wd=254)
    return o
def b_phone(t):
    fs = [("Today", p_today), ("Focus", p_focus), ("Tasks", p_tasks), ("Shelf", p_shelf), ("Us", p_us), ("Me", p_me), ("Goodnight", p_night), ("Date day, live", p_live), ("Movie night, live", p_movie)]
    o = tt(48, 32, NM[t], 32, 700, INK)
    for i, (n, f) in enumerate(fs): o += tt(52+i*426, 92, n, 18, 600, INK) + AT(48+i*426, 126, 390, 844, f(t))
    return o
def b_panel():
    o = head("Floating panel and the tiny version", "Sits above your other windows. Shrinks to one line while you work.")
    for i, t in enumerate(ORD): o += AT(48+i*360, 140, None, None, panel(t))
    return o
def lp(f, t): return lambda: f(t)
B = [("S1Cast", "Three new casts", b_cast, 1530, 1220, "s1", 0, 0, BG), ("S1Lens", "Cast A up close", b_lens, 1400, 1000, "s1", 1590, 0, BG),
     ("S2Today", "Today widget", b_today, 1268, 930, "s2", 0, 0, BG), ("S2Date", "Date day widget", b_date, 1370, 1310, "s2", 1330, 0, BG), ("S2Acts", "Activities and where they appear", b_acts, 1460, 860, "s2", 0, 960-60+60, BG),
     ("S3Icons", "Close-up icons", b_icons, 1380, 1090, "s3", 0, 0, BG)] + [(f"S4{t.capitalize()}", f"Phone, {NM[t]}", lp(b_phone, t), 3894, 1010, "s4", 0, i*1070, BG) for i, t in enumerate(ORD)] + [
     ("S5TodayVice", "Laptop, Today, Vice Nights", lp(l_today, "vice"), 1440, 900, "s5", 0, 0, "transparent"), ("S5TodaySky", "Laptop, Today, Skyline", lp(l_today, "sky"), 1440, 900, "s5", 1520, 0, "transparent"), ("S5TodayFl", "Laptop, Today, First Light", lp(l_today, "fl"), 1440, 900, "s5", 3040, 0, "transparent"),
     ("S5Shelf", "Laptop, Shelf", lp(l_shelf, "vice"), 1440, 900, "s5", 0, 980, "transparent"), ("S5Tasks", "Laptop, Tasks", lp(l_tasks, "sky"), 1440, 900, "s5", 1520, 980, "transparent"), ("S5Us", "Laptop, Us", lp(l_us, "fl"), 1440, 900, "s5", 3040, 980, "transparent"),
     ("S5Plan", "Laptop, morning plan", lp(l_plan, "sky"), 1440, 900, "s5", 0, 1960, "transparent"), ("S5Panel", "Floating panel", b_panel, 1140, 660, "s5", 1520, 1960, BG), ("S6Eggs", "Secrets", b_eggs, 1470, 1020, "s6", 0, 0, BG)]
if __name__ == "__main__":
    import re, prev
    for n, ti, f, w, h, *_ , bg in B:
        if sys.argv[1:] and n not in sys.argv[1:]: continue
        body = f(); s = page(ti, body, w, h, bg); assert "{{" not in body and "}}" not in body, n
        s = s.replace("replace('class", "")
        open(OUT+n+".dc.html", "w").write(s); print(n, len(s)//1024, "KB")
        prev.show(f'<style>{CSS}</style><div style="width:{w}px;height:{h}px;box-sizing:border-box;background:{bg};position:relative;overflow:hidden;font-family:Inter">{body}</div>', w, h, f"/tmp/flchk/{n}.png")

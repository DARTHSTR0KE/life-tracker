"""Cast 'Lens': the glasses are the face. Tinted lenses with glowing eyes that can show anything. 200 x 320, ground at 306."""
from core import *
RIM = {"vice": "#FF7FC4", "fl": "#FFB45C", "sky": "#5BE3FF"}
LENS = {"vice": [(0, "#6A2BD9"), (.55, "#E0318C"), (1, "#FF9A4D")], "fl": [(0, "#1B1410"), (.6, "#5A3310"), (1, "#E89A3C")], "sky": [(0, "#0B1E4A"), (.6, "#1766B8"), (1, "#36D6F2")]}
W = {
 "rio": dict(t="vice", skin="#A9683F", hair="#D9D7DA", frame="#FFF3E2", top="#FFF3E2", tee="#FF4F8B", pant="#F7E6D2", shoe="#FF4F8B", sole="#FFFFFF"),
 "mia": dict(t="vice", skin="#D2935F", hair="#4B1D3F", frame="#FFC23D", top="#FF7A3D", tee="#FF7A3D", pant="#7C5CFF", shoe="#FFFFFF", sole="#FF4F8B", f=1),
 "ash": dict(t="fl", skin="#C48A5E", hair="#CFCBC6", frame="#0F0E16", top="#1B1E33", tee="#FBF7EF", pant="#15172A", shoe="#0B0B12", sole="#2B2A36"),
 "noor": dict(t="fl", skin="#8F5C3B", hair="#17101A", frame="#E9B45C", top="#0F6B57", tee="#0F6B57", pant="#0F6B57", shoe="#E9B45C", sole="#C98F3A", f=1),
 "kai": dict(t="sky", skin="#A9683F", hair="#DCDDE4", frame="#E4304A", top="#223056", tee="#E4304A", pant="#4A6FB0", shoe="#FFFFFF", sole="#E4304A"),
 "zara": dict(t="sky", skin="#D2935F", hair="#1C1B33", frame="#FFFFFF", top="#E4304A", tee="#12162B", pant="#1D2140", shoe="#36D6F2", sole="#FFFFFF", f=1),
}
def vol(c, rim, k=.34, cx=.36, cy=.36, r=.78):
    return rad([(0, lt(c, .12)), (.55, c), (.88, dk(c, k * .7)), (.96, mix(dk(c, .15), rim, .4)), (1, mix(c, rim, .7))], cx, cy, r)
def eyes(kind, x1, x2, y, col="#FFF8E8"):
    out = ""
    for i, x in enumerate((x1, x2)):
        if kind == "happy": out += S(f"M{x-10},{y+4} Q{x},{y-11} {x+10},{y+4}", col, 6.5)
        elif kind == "sleep": out += S(f"M{x-10},{y} Q{x},{y+9} {x+10},{y}", col, 6)
        elif kind == "heart": out += P(f"M{x},{y+12} C{x-18},{y} {x-12},{y-13} {x},{y-5} C{x+12},{y-13} {x+18},{y} {x},{y+12}Z", "#FF5C8A" if col != "#FFF" else col)
        elif kind == "wink" and i: out += S(f"M{x-10},{y+1} Q{x},{y-8} {x+10},{y+1}", col, 6.5)
        elif kind == "focus": out += R(x-7, y-4, 14, 9, 4.5, col)
        elif kind == "wow": out += C(x, y, 11, col) + C(x, y, 5, "#1A1030")
        elif kind == "star": out += P("M" + " L".join(f"{x + (13 if k % 2 == 0 else 5.6) * math.sin(k * math.pi / 5):.1f},{y - (13 if k % 2 == 0 else 5.6) * math.cos(k * math.pi / 5):.1f}" for k in range(10)) + "Z", "#FFE27A")
        elif kind == "mix": out += (f'<circle cx="{x}" cy="{y}" r="12" fill="none" stroke="{col}" stroke-width="7" opacity=".35"/>' + S(f"M{x},{y-12} A12,12 0 1 1 {x-11.4:.1f},{y+4}", col, 7)) if not i else S(f"M{x-11},{y} L{x-3},{y+9} L{x+12},{y-9}", col, 8)
        elif kind == "road": out += P(f"M{x-3},{y-10} H{x+3} L{x+13},{y+20} H{x-13}Z", "#1C0F45") + S(f"M{x},{y-6} v4 M{x},{y+3} v5 M{x},{y+13} v5", "#FFE08A", 2.6) + C(x, y-15, 6, "#FFE08A")
        elif kind == "tick": out += S(f"M{x-10},{y} L{x-3},{y+8} L{x+11},{y-8}", "#B9FF7A" if i else col, 6.5)
        elif kind == "ring": out += f'<circle cx="{x}" cy="{y}" r="13" fill="none" stroke="{col}" stroke-width="6" opacity=".3"/>' + S(f"M{x},{y-13} A13,13 0 1 1 {x-12.4:.1f},{y+4}", col, 6)
        elif kind == "play": out += P(f"M{x-6},{y-11} L{x+12},{y} L{x-6},{y+11}Z", col, 'stroke-linejoin="round"')
        elif kind == "sun": out += C(x, y+4, 11, "#FFD98A") + R(x-20, y+9, 40, 3.4, 1.7, "#FFF1DC")
        elif kind == "side": out += R(x+1, y-10, 11, 20, 5.5, col)
        else: out += R(x-5.5, y-11, 11, 22, 5.5, col)
    return out
def specs(t, frame, x1, x2, y, r, mood, w=8):
    d, g = lin(LENS[t]); s = d
    for x in (x1, x2):
        s += C(x, y, r, g) + S(f"M{x-r*.62:.1f},{y-r*.2:.1f} A{r*.7:.1f},{r*.7:.1f} 0 0 1 {x-r*.1:.1f},{y-r*.68:.1f}", "#FFFFFF", 5, 'opacity=".55"')
    s += eyes(mood, x1 + 2, x2 + 2, y + 2)
    for x in (x1, x2): s += f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{frame}" stroke-width="{w}"/>'
    s += S(f"M{x1+r-1},{y-7} Q{(x1+x2)/2},{y-15} {x2-r+1},{y-7}", frame, w)
    return s
# ---- hair, head centre (100,96) r 52 ----
def hair(c, k, rim):
    d, g = vol(k["hair"], rim, .3); hi = lt(k["hair"], .5)
    if c == "rio":
        return "", d + P("M50,88 C40,56 52,26 86,24 C98,6 140,6 150,30 C166,40 162,72 152,88 C150,70 140,58 122,60 C100,66 74,56 62,66 C54,72 52,80 50,88Z", g) + S("M72,46 C90,36 112,42 134,32", hi, 5, 'opacity=".8"') + S("M84,30 C98,22 116,24 128,20", hi, 4, 'opacity=".6"')
    if c == "ash":
        return "", d + P("M48,92 C42,50 60,30 96,30 C132,24 158,44 153,92 C150,76 146,66 134,60 C112,64 88,58 76,48 C68,60 54,68 48,92Z", g) + S("M84,44 C104,48 126,42 140,50", hi, 4.5, 'opacity=".75"') + P("M58,120 Q64,146 100,150 Q136,146 143,120 Q140,158 101,160 Q62,158 58,120Z", mix(k["skin"], k["hair"], .45), 'opacity=".75"')
    if c == "kai":
        return "", d + P("M50,86 C46,70 52,60 60,56 C54,30 78,34 82,22 C96,30 104,8 122,12 C124,22 150,18 148,38 C162,46 158,72 152,84 C146,70 136,64 128,66 C122,54 108,64 104,58 C94,68 82,56 74,66 C64,64 54,72 50,86Z", g) + S("M84,40 C92,34 98,36 104,30 M116,30 C126,28 132,32 136,38", hi, 4.5, 'opacity=".75"')
    if c == "mia":
        return d + P("M100,28 C160,24 168,78 166,112 C176,138 164,158 176,186 C184,212 160,232 138,218 C120,226 112,206 92,214 C70,230 44,222 40,196 C28,176 44,160 36,136 C28,112 34,30 100,28Z", g), d + P("M46,104 C40,60 60,28 104,30 C144,30 160,62 155,104 C150,84 142,72 128,62 C104,78 70,74 58,78 C50,86 48,94 46,104Z", g) + S("M70,50 C88,40 108,42 122,48", hi, 4.5, 'opacity=".45"')
    if c == "noor":
        return d + P("M98,30 C150,24 164,66 158,110 C158,140 170,176 158,214 C148,244 118,240 122,212 C126,184 118,166 112,150 L58,146 C40,130 40,36 98,30Z", g), d + P("M47,110 C38,58 62,30 100,31 C146,30 160,66 154,108 C152,86 142,66 116,54 C98,74 74,82 58,84 C50,92 49,100 47,110Z", g) + S("M112,44 C132,52 142,68 145,84", hi, 4, 'opacity=".4"')
    b, bg = lin([(0, "#36D6F2"), (1, "#158FB8")])
    br = "".join(E(48 - (3 if i % 2 else 0), 130 + i * 15, 10.5, 9.5, g) for i in range(6)) + "".join(E(153 + (3 if i % 2 else 0), 130 + i * 15, 10.5, 9.5, g) for i in range(6))
    return d + br + R(42, 214, 11, 8, 3, "#E4304A") + R(149, 214, 11, 8, 3, "#E4304A"), d + P("M47,104 C46,80 60,66 100,66 C140,66 154,80 154,104 C146,88 130,80 100,80 C70,80 56,88 47,104Z", g) + b + P("M46,76 C42,30 70,20 100,20 C130,20 158,30 154,76 C130,64 70,64 46,76Z", bg) + R(43, 64, 114, 17, 8.5, "#7FEBFB") + S("M66,42 C78,32 90,30 100,30", "#FFF", 4, 'opacity=".5"')
STAND = dict(la=(8, -10), ra=(-8, 10), ll=(3, 0), rl=(-3, 0))
POSES = {
 "stand": STAND, "cool": dict(la=(26, -78), ra=(-10, 14), ll=(6, 0), rl=(-8, 4)), "wave": dict(la=(10, -14), ra=(-128, -34), ll=(3, 0), rl=(-3, 0)),
 "cheer": dict(la=(142, 24), ra=(-142, -24), ll=(12, -10), rl=(-12, 10), bob=-10), "w0": dict(la=(-30, -24), ra=(30, -30), ll=(-26, 4), rl=(24, 22)), "w1": dict(la=(-12, -20), ra=(12, -24), ll=(-8, 2), rl=(4, 40), bob=-4),
 "w2": dict(la=(30, -30), ra=(-30, -24), ll=(24, 22), rl=(-26, 4)), "w3": dict(la=(12, -24), ra=(-12, -20), ll=(4, 40), rl=(-8, 2), bob=-4),
 "hold": dict(la=(18, -104), ra=(-18, 104), ll=(3, 0), rl=(-3, 0)), "sit": dict(la=(18, -80), ra=(-18, 80), ll=(-74, 74), rl=(-86, 86)), "reach": dict(la=(8, -10), ra=(-96, 6), ll=(8, 0), rl=(-6, 0)),
 "swing": dict(la=(168, 6), ra=(150, 30), ll=(26, 46), rl=(-34, 60)), "dl": dict(la=(8, -10), ra=(-78, -14), ll=(8, 4), rl=(-14, 16)), "dl2": dict(la=(14, -20), ra=(-70, -20), ll=(16, -4), rl=(-6, 22)), "slump": dict(la=(14, -96), ra=(-14, 96), ll=(3, 0), rl=(-3, 0)), "dance": dict(la=(110, 40), ra=(-60, -50), ll=(18, 10), rl=(-22, 30), bob=-3), "hands": dict(la=(8, -10), ra=(-44, 10), ll=(3, 0), rl=(-3, 0)),
}
def fig(c, pose="stand", mood="open", turn=5, tilt=0, item="", shadow=True, mouth="smile", legs=True):
    k = W[c]; t = k["t"]; rim = RIM[t]; p = {**STAND, **(POSES[pose] if isinstance(pose, str) else pose)}; bob = p.get("bob", 0)
    out = E(102, 307, 46, 6, "#000", 'opacity=".28"') if shadow else ""
    ds, skin = vol(k["skin"], rim, .3); dt, top = vol(k["top"], rim); dp, pant = lin([(0, k["pant"]), (1, dk(k["pant"], .22))]); out += ds + dt + dp
    long_ = c in ("noor",)
    def leg(x, a, far):
        g = dk(k["pant"], .3) if far else pant
        if c == "noor": g = dk(k["skin"], .28) if far else k["skin"]
        flare = 25 if c == "mia" else 17
        sh = P("M-11,-6 L10,-6 Q26,0 27,11 L-12,11Z", dk(k["shoe"], .18) if far else k["shoe"]) + R(-13, 9, 41, 5, 2.5, k["sole"])
        if c == "mia": sh = P("M-11,-14 L9,-14 L11,-4 Q25,0 25,8 L-12,8Z", dk(k["shoe"], .1) if far else k["shoe"]) + C(-5, 13, 5.5, k["sole"]) + C(18, 13, 5.5, k["sole"])
        if c == "noor": sh = P("M-7,0 L6,0 Q20,5 23,12 L-7,12Z", k["shoe"]) if not far else ""
        return T(seg(36, 22, 19, g) + T(seg(32, 19, flare if c != "noor" else 12, g) + T(sh, 0, 36, -a[1] - a[0]), 0, 36, a[1]), x, 222 + bob, a[0])
    def arm(x, a, far):
        g = dk(k["top"], .25) if far else k["top"]
        sk = dk(k["skin"], .2) if far else k["skin"]
        if c == "mia": g = sk
        lower = sk if c in ("rio", "mia") else ("#F6EBD6" if c == "zara" else g)
        if c == "noor": g, lower = sk, dk("#0F6B57", .15)
        cuff = {"ash": R(-8, 20, 16, 6, 2, "#FBF7EF"), "rio": R(-9.5, -3, 19, 6, 3, dk(k["top"], .1)), "kai": R(-9, 18, 18, 7, 3, k["tee"]), "zara": R(-9, 18, 18, 7, 3, k["top"])}.get(c, "")
        return T(seg(28, 21, 18, g) + T(seg(24, 17, 14, lower) + cuff + C(0, 31, 9.5, dk("#0F6B57", .15) if c == "noor" else sk), 0, 28, a[1]), x, 166 + bob, a[0])
    if legs: out += leg(91, p["ll"], True) + leg(111, p["rl"], False)
    out += arm(68, p["la"], True)
    b = ""
    body = "M66,164 Q68,150 84,148 H118 Q134,150 136,164 L132,232 Q100,240 70,232Z"
    if c == "rio": b = P("M80,148 H122 L118,230 H82Z", k["tee"]) + P("M84,148 Q101,166 118,148 L114,146 H88Z", skin) + S("M88,152 Q101,172 114,152", "#FFC23D", 3) + P("M84,148 Q66,150 66,166 L68,236 Q80,240 90,236 L86,186Z M118,148 Q136,150 136,166 L134,236 Q122,240 112,236 L117,186Z", top) + P("M84,147 L76,172 L90,192Z M118,147 L127,172 L112,192Z", lt(k["top"], .5))
    elif c == "mia": b = P("M74,152 Q101,144 128,152 L126,192 Q101,200 76,192Z", top) + P("M76,192 Q101,200 126,192 L125,206 H77Z", skin) + P("M74,204 Q101,198 128,204 L130,236 Q101,244 72,236Z", pant) + R(74, 203, 54, 7, 3, "#FFC23D") + P("M88,150 Q101,162 114,150Z", skin)
    elif c == "ash": b = P(body, top) + P("M86,147 L101,206 L116,147Z", "#FBF7EF") + P("M86,146 Q74,166 100,212 L88,160Z M116,146 Q128,166 102,212 L114,160Z", "#2E3352") + P("M101,158 L86,150 V167Z M101,158 L116,150 V167Z", "#0B0B12") + C(101, 158, 4, "#0B0B12") + C(101, 176, 1.8, "#C9A35A") + C(101, 188, 1.8, "#C9A35A") + P("M118,176 l10,-3 l1,6 l-10,3z", "#E89A3C") + C(101, 218, 2.4, "#C9A35A")
    elif c == "noor":
        dg, gd = lin([(0, "#17907A"), (.6, "#0F6B57"), (1, "#083E38")]); b = dg + P("M76,150 Q101,166 126,150 L130,176 Q128,198 126,206 Q148,250 160,303 Q138,310 120,307 L109,244 Q106,280 100,308 Q66,311 44,303 Q58,246 76,206 Q72,190 72,176Z", gd) + P("M76,204 Q101,212 126,204 L126,211 Q101,220 76,211Z", "#E9B45C") + S("M84,156 Q101,168 118,156", "#E9B45C", 2.5)
    elif c == "kai": b = P("M68,162 Q70,148 86,147 H116 Q132,148 134,162 L131,232 Q100,240 71,232Z", k["tee"]) + P("M72,150 Q101,178 130,150 Q124,138 101,140 Q78,138 72,150Z", dk(k["tee"], .25)) + P("M66,166 Q66,150 78,149 L90,176 L88,234 Q76,238 69,232Z M136,166 Q136,150 124,149 L112,176 L114,234 Q126,238 133,232Z", top) + S("M68,186 H88 M68,206 H88 M114,186 H134 M114,206 H134", lt(k["top"], .16), 2.5) + S("M78,150 Q84,196 100,206 Q118,196 124,150", "#0D1126", 4) + R(87, 200, 27, 19, 4, "#0D1126") + C(100.5, 209.5, 6.5, "#36D6F2") + C(100.5, 209.5, 3, "#0B1E4A") + S("M66,150 Q101,126 136,150", "#36D6F2", 7) + R(60, 144, 13, 20, 6, "#36D6F2") + R(129, 144, 13, 20, 6, "#36D6F2")
    else: b = P("M62,168 Q64,150 84,148 H118 Q138,150 140,168 L138,214 Q101,222 64,214Z", top) + P("M88,148 H114 L112,216 H90Z", k["tee"]) + P("M66,208 Q101,216 136,208 L136,218 Q101,226 66,218Z", "#12162B") + S("M66,213 Q101,221 136,213", "#FFF", 2) + P("M84,147 Q101,160 118,147 L122,154 Q101,172 80,154Z", "#12162B") + P("M72,218 Q101,226 130,218 L130,236 Q101,242 72,236Z", pant) + T(P("M0,-9 L2.6,-3 L9,-2.6 L4,1.6 L5.8,8 L0,4.4 L-5.8,8 L-4,1.6 L-9,-2.6 L-2.6,-3Z", "#FFF"), 126, 180)
    out += T(b, 0, bob)
    hb, hf = hair(c, k, rim)
    mo = {"smile": S(f"M{94+turn},134 Q{103+turn},143 {112+turn},133", "#3A1420", 4.5), "open": P(f"M{92+turn},131 H{114+turn} Q{113+turn},147 {103+turn},147 Q{93+turn},147 {92+turn},131Z", "#3A1420") + P(f"M{96+turn},142 Q{103+turn},137 {110+turn},142 Q{107+turn},147 {103+turn},147 Q{99+turn},147 {96+turn},142Z", "#FF6F7D"), "flat": S(f"M{96+turn},136 H{109+turn}", "#3A1420", 4.5), "o": E(103+turn, 137, 4.5, 6, "#3A1420"), "smirk": S(f"M{94+turn},136 Q{106+turn},140 {113+turn},130", "#3A1420", 4.5), "none": ""}[mouth]
    if k.get("f") and mouth in ("smile", "smirk"): mo = P(f"M{92+turn},133 Q{98+turn},128 {103+turn},131 Q{108+turn},128 {114+turn},132 Q{108+turn},144 {103+turn},144 Q{97+turn},144 {92+turn},133Z", "#C9304F" if t != "vice" else "#E0318C")
    ear = E(49, 102, 8, 11, dk(k["skin"], .15)) + E(152, 102, 7, 10, k["skin"])
    er = {"mia": f'<circle cx="150" cy="126" r="9" fill="none" stroke="#FFC23D" stroke-width="3.5"/>', "noor": C(151, 118, 4, "#E9B45C") + P("M148,122 h6 l-3,14z", "#E9B45C")}.get(c, "")
    head = ear + P("M50,92 C50,58 72,42 101,42 C130,42 152,58 152,92 C152,128 132,152 102,154 C70,152 50,128 50,92Z", skin) + S(f"M{104+turn},112 q7,8 -2,10", dk(k["skin"], .35), 3.5) + mo + E(66+turn, 134, 9, 5, "#FF5C6E", 'opacity=".28"') + E(136+turn*.4, 134, 8, 5, "#FF5C6E", 'opacity=".28"')
    H = hb + head + hf.replace("%%", "") if c == "x" else hb
    out = out.replace("%%", "")
    front = head + er + specs(t, k["frame"], 72 + turn, 132 + turn, 100, 29, mood)
    hd = T(front + hf, 0, bob, tilt, 101, 150)
    # long hair sits behind the body
    out = T(hb, 0, bob, tilt, 101, 150) + out if hb else out
    return out + hd + arm(134, p["ra"], False) + item

"""Style A wardrobe. Same lens face, swappable hair, glasses, clothes and proportions. 200 x 320, ground at 306 for the standard build."""
from core import *
import lens as L
from lens import vol, eyes, LENS, RIM, POSES, STAND
SK = {"m1": "#A9683F", "m2": "#C48A5E", "f1": "#D2935F", "f2": "#8F5C3B"}
# ---------------- glasses
def rim_d(sh, x, y, r):
    if sh == "square": a, b, q = r*1.02, r*.86, 11; return f"M{x-a+q},{y-b} H{x+a-q} Q{x+a},{y-b} {x+a},{y-b+q} V{y+b-q} Q{x+a},{y+b} {x+a-q},{y+b} H{x-a+q} Q{x-a},{y+b} {x-a},{y+b-q} V{y-b+q} Q{x-a},{y-b} {x-a+q},{y-b}Z"
    if sh == "hex": return "M" + " L".join(f"{x+r*1.06*math.cos(i*math.pi/3):.1f},{y+r*1.02*math.sin(i*math.pi/3):.1f}" for i in range(6)) + "Z"
    return f"M{x-r},{y} A{r},{r} 0 1 1 {x+r},{y} A{r},{r} 0 1 1 {x-r},{y}Z"
def specs(t, sh, frame, x1, x2, y, r, mood, w=8, lens=None):
    d, g = lin(lens or LENS[t]); s = d; out = ""
    for i, x in enumerate((x1, x2)):
        m = -1 if i == 0 else 1
        if sh == "cat": p = f"M{x-m*(r-3)},{y-r*.55} Q{x},{y-r*1.02} {x+m*(r+9)},{y-r*.98} Q{x+m*(r+3)},{y+r*.25} {x+m*r*.55},{y+r*.72} Q{x-m*r*.3},{y+r*1.0} {x-m*r*.8},{y+r*.45} Q{x-m*r*1.12},{y-r*.05} {x-m*(r-3)},{y-r*.55}Z"
        elif sh == "aviator": p = f"M{x-m*(r-1)},{y-r*.62} Q{x},{y-r*.92} {x+m*r*.95},{y-r*.66} Q{x+m*r*1.2},{y+r*.25} {x+m*r*.35},{y+r*.98} Q{x-m*r*.55},{y+r*1.05} {x-m*r*.92},{y+r*.05}Z"
        else: p = rim_d(sh, x, y, r)
        s += P(p, g) + S(f"M{x-r*.62:.1f},{y-r*.2:.1f} A{r*.7:.1f},{r*.7:.1f} 0 0 1 {x-r*.1:.1f},{y-r*.62:.1f}", "#FFF", 5, 'opacity=".55"'); out += f'<path d="{p}" fill="none" stroke="{frame}" stroke-width="{w}" stroke-linejoin="round"/>'
    if sh == "visor":
        p = f"M{x1-r},{y-r*.62} Q{(x1+x2)/2},{y-r*1.0} {x2+r},{y-r*.62} Q{x2+r+3},{y+r*.55} {x2},{y+r*.78} Q{(x1+x2)/2+8},{y+r*.8} {(x1+x2)/2},{y+r*.3} Q{(x1+x2)/2-8},{y+r*.8} {x1},{y+r*.78} Q{x1-r-3},{y+r*.55} {x1-r},{y-r*.62}Z"
        s = d + P(p, g) + S(f"M{x1-r*.6:.1f},{y-r*.2:.1f} Q{x1-r*.3:.1f},{y-r*.6:.1f} {x1+r*.7:.1f},{y-r*.64:.1f}", "#FFF", 5, 'opacity=".55"'); out = f'<path d="{p}" fill="none" stroke="{frame}" stroke-width="{w}" stroke-linejoin="round"/>'
    br = "" if sh == "visor" else S(f"M{x1+r-1},{y-7} Q{(x1+x2)/2},{y-15} {x2-r+1},{y-7}", frame, w) + (S(f"M{x1+r*.7},{y-r*.72} H{x2-r*.7}", frame, w*.7) if sh == "aviator" else "")
    return s + eyes(mood, x1+2, x2+2, y+2) + out + br
# ---------------- hair: returns (behind, front)
CAP = "M47,92 C42,48 66,30 101,30 C138,30 158,50 153,92"
def hair(st, col, skin, rim):
    k = dict(hair=col, skin=skin); hi = lt(col, .5); d, g = vol(col, rim, .3)
    if st in ("rio", "kai", "mia", "noor", "zara"): return L.hair(st, k, rim)
    if st == "side": return "", d + P("M48,92 C42,50 60,30 96,30 C132,24 158,44 153,92 C150,76 146,66 134,60 C112,64 88,58 76,48 C68,60 54,68 48,92Z", g) + S("M84,44 C104,48 126,42 140,50", hi, 4.5, 'opacity=".75"')
    if st == "slick": return "", d + P("M48,90 C40,40 74,16 112,20 C146,22 162,52 153,90 C152,72 146,62 136,56 C110,50 80,52 62,62 C54,70 50,80 48,90Z", g) + "".join(S(f"M{66+i*15},{54-i*2} C{76+i*15},{38-i*2} {92+i*14},{30-i} {108+i*11},{30+i*3}", hi, 3.4, 'opacity=".6"') for i in range(3))
    if st == "curls":
        pts = [(54, 74, 15), (54, 54, 17), (68, 36, 18), (90, 26, 19), (114, 25, 19), (135, 36, 18), (148, 54, 17), (149, 74, 14), (76, 54, 15), (98, 48, 17), (120, 50, 16), (136, 58, 13)]
        return "", d + "".join(C(x, y, r, mix(col, "#120A24", .1 if i % 2 else 0)) for i, (x, y, r) in enumerate(pts)) + "".join(S(f"M{x-r*.5:.0f},{y-r*.1:.0f} A{r*.55:.0f},{r*.55:.0f} 0 0 1 {x+r*.2:.0f},{y-r*.5:.0f}", hi, 3.4, 'opacity=".75"') for x, y, r in pts[1:7])
    if st == "buzz": return "", P(CAP + " C150,74 142,62 128,57 C108,51 84,53 70,60 C58,68 50,78 47,92Z", col, 'opacity=".92"') + P("M47,92 C46,80 50,72 56,66 L60,84Z M153,92 C154,80 151,72 146,66 L142,82Z", skin, 'opacity=".45"') + S("M80,44 Q100,36 122,42", hi, 4, 'opacity=".6"')
    if st == "pomp": return "", d + P("M50,90 C46,72 50,62 56,56 C44,34 62,6 104,4 C146,0 168,26 154,54 C156,68 154,80 151,90 C149,76 144,66 134,62 C108,68 80,66 62,60 C56,70 52,80 50,90Z", g) + S("M66,40 C76,20 104,14 134,22 M80,48 C96,34 118,32 138,38", hi, 4.6, 'opacity=".7"')
    if st == "swept": return d + P("M54,60 C30,90 38,140 52,164 C64,160 62,140 60,120 L142,120 C142,140 142,158 152,162 C168,140 170,90 148,56Z", g), d + P("M47,104 C38,60 56,26 100,26 C146,24 166,58 155,106 C152,84 142,68 120,54 C100,66 74,64 60,78 C52,86 49,94 47,104Z", g) + S("M72,50 C88,38 112,38 128,46", hi, 4.6, 'opacity=".7"')
    if st == "pony":
        dr = f'<g transform="rotate(48 143 40)">{R(132, 32, 22, 15, 7, "#FFC23D" if rim == RIM["vice"] else "#E4304A")}</g>'
        return d + P("M128,44 C160,2 212,50 192,112 C186,150 206,176 188,216 C172,222 164,196 168,170 C172,132 170,96 144,60Z", g), d + P("M47,98 C42,50 66,30 101,30 C138,30 158,50 154,98 C150,78 138,62 118,54 C96,62 66,64 56,76 C50,84 48,90 47,98Z", g) + S("M72,48 C88,38 110,38 124,44", hi, 4.4, 'opacity=".5"') + dr
    if st == "buns": return d + P("M100,30 C152,28 164,70 160,120 C164,160 170,190 162,214 C144,224 134,208 132,186 L70,186 C68,208 56,222 40,212 C34,186 42,156 42,118 C38,66 52,32 100,30Z", g) + C(58, 28, 20, g) + C(144, 28, 20, g), d + P("M46,104 C40,56 64,32 101,32 C140,32 160,56 155,104 C152,82 134,64 101,46 C68,64 50,82 46,104Z", g) + S("M48,22 A12,12 0 0 1 58,16 M134,22 A12,12 0 0 1 144,16 M74,46 Q86,40 98,40", hi, 4, 'opacity=".5"')
    if st == "bigcurl":
        pts = [(42, 92, 19), (38, 118, 20), (36, 146, 21), (42, 174, 20), (54, 198, 18), (160, 92, 19), (166, 118, 20), (168, 146, 21), (162, 174, 20), (150, 198, 18), (52, 66, 20), (68, 42, 21), (92, 30, 22), (118, 30, 22), (140, 44, 21), (154, 68, 19)]
        a = "".join(C(x, y, r, mix(col, "#FFFFFF", .05 if i % 2 else 0)) for i, (x, y, r) in enumerate(pts)); return R(44, 80, 114, 120, 30, col) + a, "".join(C(x, y, r, col) for x, y, r in ((62, 62, 14), (80, 52, 15), (102, 50, 15), (124, 54, 15), (142, 66, 13))) + "".join(S(f"M{x-8},{y-2} A10,10 0 0 1 {x+3},{y-10}", hi, 3.2, 'opacity=".42"') for x, y in ((68, 42), (92, 30), (118, 30), (140, 44), (38, 118), (166, 146), (42, 174)))
    if st == "fringe": return d + P("M100,28 C156,26 168,64 164,120 L166,226 C150,232 136,230 130,222 L72,222 C64,230 48,232 36,226 L38,120 C34,64 44,28 100,28Z", g), d + P("M45,110 C40,52 64,30 101,30 C140,30 160,52 156,110 L148,84 C146,74 140,72 132,72 H70 C60,72 55,76 53,86Z", g) + S("M70,48 C86,38 114,38 130,46", hi, 4.6, 'opacity=".4"')
    if st == "sidebraid":
        b = "".join(E(150 + (5 if i % 2 else -3), 128 + i*15, 13 - i*.5, 10, g) for i in range(7)) + R(143, 230, 14, 8, 3, "#E9B45C") + E(150, 246, 8, 10, g)
        return d + P("M98,30 C150,24 166,70 160,124 L140,132 L60,128 C36,100 40,36 98,30Z", g) + b, d + P("M47,106 C40,54 62,30 101,30 C146,30 162,62 155,112 C150,86 140,66 112,50 C96,72 72,80 58,84 C50,90 48,98 47,106Z", g) + S("M112,42 C132,48 144,64 147,80", hi, 4, 'opacity=".4"')
    if st == "bunlow": return d + C(154, 118, 20, g) + P("M98,30 C150,24 166,70 156,120 L50,120 C38,90 42,36 98,30Z", g), d + P("M47,104 C40,54 62,30 101,30 C146,30 162,62 155,104 C150,84 138,64 104,46 C88,70 66,74 56,84 C50,90 48,98 47,104Z", g) + S("M114,42 C132,50 142,62 146,78", hi, 4, 'opacity=".4"')
    if st == "hatlong": return L.hair("mia", k, rim)[0], d + P("M46,104 C44,84 60,70 101,68 C142,70 158,84 155,104 C146,88 126,80 101,80 C76,80 56,88 46,104Z", g)
    if st == "capped": return "", d + P("M48,100 C46,84 52,74 58,68 L64,84Z M153,98 C155,84 150,74 144,68 L139,82Z", g)
    raise KeyError(st)
def beard(kind, col, skin):
    c = mix(skin, col, .62); o = ""
    if kind in ("stubble", "full"): o += P("M57,116 Q62,146 100,152 Q138,146 145,116 Q144,160 101,163 Q58,160 57,116Z", c if kind == "full" else mix(skin, col, .42), f'opacity="{1 if kind == "full" else .75}"')
    if kind == "full": o += P("M62,126 Q80,150 104,150 Q132,150 142,124 Q142,164 102,166 Q62,162 62,126Z", c)
    if kind == "tache": o += P("M86,131 Q98,122 108,127 Q118,122 130,131 Q118,137 108,132 Q98,137 86,131Z", c)
    return o
def hat(kind, a, b="#FFF"):
    return {"cap": P("M48,76 C44,34 70,22 101,22 C134,22 158,36 154,76 Q101,60 48,76Z", a) + P("M96,70 Q150,60 186,80 Q170,90 150,84 Q120,74 96,78Z", dk(a, .22)) + C(101, 22, 5, dk(a, .2)) + P("M88,40 h26 v16 h-26z", b),
            "backcap": P("M46,78 C42,34 68,22 101,22 C134,22 160,36 156,78 Q130,66 101,66 Q72,66 46,78Z", a) + P("M44,74 Q22,80 16,94 Q34,96 52,82Z", dk(a, .22)) + S("M78,64 Q101,48 124,64", dk(a, .3), 5),
            "bucket": P("M58,64 L68,24 H136 L146,64Z", a) + P("M30,82 Q50,58 58,60 H146 Q156,60 174,82 Q101,64 30,82Z", dk(a, .16)) + S("M62,50 H142", b, 5),
            "sunhat": P("M62,64 Q62,20 101,20 Q142,20 142,64Z", a) + E(101, 68, 88, 15, a) + P("M62,52 Q101,62 142,52 V66 Q101,74 62,66Z", b) + S("M22,72 Q101,92 180,72", dk(a, .16), 3),
            "beanie": P("M46,76 C42,30 70,18 101,18 C132,18 160,30 156,76Z", a) + R(42, 63, 118, 18, 9, lt(a, .3)), "phones": S("M44,98 C40,20 162,20 158,98", b, 10) + R(32, 82, 20, 38, 10, a) + R(150, 82, 20, 38, 10, a), "flower": "".join(E(146 + 9*math.cos(i*1.257), 58 + 9*math.sin(i*1.257), 7, 7, a) for i in range(5)) + C(146, 58, 5, b), "": ""}[kind]
# ---------------- shoes
def shoe(kind, a, b, far):
    c = dk(a, .18) if far else a
    return {"sneaker": P("M-11,-6 L10,-6 Q26,0 27,11 L-12,11Z", c) + R(-13, 9, 41, 5, 2.5, b), "chunky": P("M-12,-10 L11,-10 Q28,-4 29,8 L-13,8Z", c) + R(-15, 5, 46, 9, 4, b) + S("M2,-4 l8,3 M0,1 l9,3", b, 2.4), "high": P("M-12,-22 H10 L12,-6 Q27,0 28,11 L-13,11Z", c) + R(-14, 9, 43, 5, 2.5, b) + S("M2,-16 h7 M2,-10 h8", b, 2.4), "loafer": P("M-11,-2 L9,-3 Q27,2 28,12 L-12,12Z", c) + R(-13, 11, 42, 3, 1.5, b) + S("M6,1 l9,3", b, 2.6),
            "skate": P("M-11,-14 L9,-14 L11,-4 Q25,0 25,8 L-12,8Z", c) + C(-5, 13, 5.5, b) + C(18, 13, 5.5, b), "heel": P("M-8,-2 L6,-2 Q22,6 26,13 L10,13 L-2,5 L-6,14 L-9,14Z", c), "boot": P("M-13,-26 H11 L12,-5 Q26,0 27,11 L-13,11Z", c) + R(-14, 9, 42, 5, 2, b), "sandal": R(-12, 10, 38, 4.5, 2, c) + S("M-2,10 Q8,-6 18,10", b, 4.5), "slide": R(-12, 9, 39, 6, 3, b) + P("M0,9 Q4,-3 14,-2 Q22,2 22,9Z", c)}[kind]
# ---------------- the figure
def fig(k, pose="stand", mood="open", turn=5, tilt=0, mouth="smile", shadow=True, legs=True, prop=(36, 32, 1.0)):
    t = k["t"]; rim = RIM[t]; p = {**STAND, **(POSES[pose] if isinstance(pose, str) else pose)}; bob = p.get("bob", 0); la, lb, hs = prop
    ds, skin = vol(k["skin"], rim, .3); o = ds + (E(102, 239+la+lb, 46, 6, "#000", 'opacity=".28"') if shadow else "")
    lg = k["leg"]; kind = lg.get("kind", "trouser"); fl = lg.get("flare", 17); w0 = lg.get("w", 22); lc = lg["c"]
    def leg(x, a, far):
        s = dk(k["skin"], .26) if far else k["skin"]; c = dk(lc, .28) if far else lc
        up = {"bare": s}.get(kind, c); lo = c if kind == "trouser" else s
        sock = R(-7.5, lb-9, 15, 12, 2, lg["sock"]) if lg.get("sock") else ""
        knee = T(seg(lb, w0-3 if kind == "trouser" else 14, fl if kind == "trouser" else 12, lo) + sock + (lg.get("low", lambda f: "")(far)) + T(shoe(k["shoe"][0], k["shoe"][1], k["shoe"][2], far), 0, lb+4, -a[1]-a[0]), 0, la, a[1])
        thigh = seg(la, w0, w0-3, up) if kind != "shorts" else seg(la, 15, 14, s) + P(f"M{-w0/2-1},0 A{w0/2+1},{w0/2+1} 0 0 1 {w0/2+1},0 L{w0/2+3},{la-6} H{-w0/2-3}Z", c)
        return T((knee + thigh) if kind == "shorts" else thigh + knee, x, 222+bob, a[0])
    A_ = k["arm"]
    def arm(x, a, far):
        f = lambda c: dk(c, .24) if far else c
        up, lo, hand = f(A_[0]), f(A_[1]), f(A_[3] if len(A_) > 3 else k["skin"]); wide = 5 if len(A_) > 4 else 0
        return T(T(seg(24, 16+wide, 13+wide, lo) + (R(-8-wide/2, 18, 16+wide, 6, 3, A_[2]) if A_[2] else "") + C(0, 31, 9.5, hand), 0, 28, a[1]) + seg(28, 21+wide, 18+wide, up), x, 166+bob, a[0])
    if legs: o += leg(91, p["ll"], True) + leg(111, p["rl"], False)
    sk = k.get("skirt"); o += T(sk(la+lb-68), 0, bob) if sk and legs else ""
    o += arm(68, p["la"], True) + T(k["torso"](skin, rim), 0, bob)
    hb, hf = hair(k["hair"][0], k["hair"][1], k["skin"], rim)
    if k.get("clip") and k.get("hat"): pass
    mo = {"smile": S(f"M{94+turn},134 Q{103+turn},143 {112+turn},133", "#3A1420", 4.5), "open": P(f"M{92+turn},131 H{114+turn} Q{113+turn},147 {103+turn},147 Q{93+turn},147 {92+turn},131Z", "#3A1420") + P(f"M{96+turn},142 Q{103+turn},137 {110+turn},142 Q{107+turn},147 {103+turn},147 Q{99+turn},147 {96+turn},142Z", "#FF6F7D"), "flat": S(f"M{96+turn},136 H{109+turn}", "#3A1420", 4.5), "smirk": S(f"M{94+turn},136 Q{106+turn},140 {113+turn},130", "#3A1420", 4.5), "none": ""}[mouth]
    if k.get("lip") and mouth in ("smile", "smirk"): mo = P(f"M{92+turn},133 Q{98+turn},128 {103+turn},131 Q{108+turn},128 {114+turn},132 Q{108+turn},144 {103+turn},144 Q{97+turn},144 {92+turn},133Z", k["lip"])
    er = {"hoop": '<circle cx="151" cy="126" r="9" fill="none" stroke="#FFC23D" stroke-width="3.5"/>', "drop": C(151, 118, 4, "#E9B45C") + P("M148,122 h6 l-3,14z", "#E9B45C"), "jhumka": C(151, 117, 4, "#E9B45C") + P("M143,132 A8,9 0 0 1 159,132Z", "#E9B45C") + "".join(C(x, 135, 1.8, "#E9B45C") for x in (145, 151, 157)), "stud": C(151, 114, 4, "#FFF")}.get(k.get("ear"), "")
    face = E(49, 102, 8, 11, dk(k["skin"], .15)) + E(152, 102, 7, 10, k["skin"]) + P("M50,92 C50,58 72,42 101,42 C130,42 152,58 152,92 C152,128 132,152 102,154 C70,152 50,128 50,92Z", skin) + beard(k.get("beard"), k["hair"][1], k["skin"]) + S(f"M{104+turn},112 q7,8 -2,10", dk(k["skin"], .35), 3.5) + mo + E(66+turn, 134, 9, 5, "#FF5C6E", 'opacity=".28"') + E(136+turn*.4, 134, 8, 5, "#FF5C6E", 'opacity=".28"')
    if k.get("bindi"): face += C(101+turn, 62, 3.4, "#C9304F")
    hh = k.get("hat", ("", "#FFF")); front = face + er + specs(t, k["frame"][0], k["frame"][1], 72+turn, 132+turn, 100, 29, mood, lens=k.get("lens")) + hf + hat(*hh)
    sc = lambda s: f'<g transform="translate({101*(1-hs):.2f} {152*(1-hs)+bob:.2f}) scale({hs}) rotate({tilt} 101 150)">{s}</g>'
    return (sc(hb) if hb else "") + o + sc(front) + arm(134, p["ra"], False)
# ---------------- clothes
BODY = "M66,164 Q68,150 84,148 H118 Q134,150 136,164 L132,232 Q100,240 70,232Z"
def neckskin(skin): return P("M86,147 Q101,168 116,147Z", skin)
def shirt(c, extra="", vneck=True): return lambda skin, rim: (lambda v: v[0] + P(BODY, v[1]) + (neckskin(skin) if vneck else "") + extra)(vol(c, rim))
def openjkt(c, tee, extra="", lapel=None, v=True): return lambda skin, rim: (lambda q: q[0] + P("M80,148 H122 L118,232 H82Z", tee) + (neckskin(skin) if v else "") + P("M84,148 Q66,150 66,166 L68,236 Q80,240 90,236 L86,186Z M118,148 Q136,150 136,166 L134,236 Q122,240 112,236 L117,186Z", q[1]) + (P("M84,147 L74,172 L91,194Z M118,147 L128,172 L111,194Z", lapel) if lapel else "") + extra)(vol(c, rim))
def closedjkt(c, shirt_, lap, tie, extra=""): return lambda skin, rim: (lambda q: q[0] + P(BODY, q[1]) + P("M86,147 L101,206 L116,147Z", shirt_) + P("M86,146 Q74,166 100,212 L88,160Z M116,146 Q128,166 102,212 L114,160Z", lap) + tie + C(101, 218, 2.4, "#C9A35A") + extra)(vol(c, rim))
BOW = P("M101,158 L86,150 V167Z M101,158 L116,150 V167Z", "#0B0B12") + C(101, 158, 4, "#0B0B12")
def crop(c, waist, extra="", mid=True): return lambda skin, rim: (lambda q: q[0] + P("M76,190 Q101,200 126,190 L125,208 H77Z", skin) + P("M72,160 Q74,150 88,150 Q101,162 114,150 Q128,150 130,160 L126,192 Q101,200 76,192Z", q[1]) + P("M88,149 Q101,163 114,149Z", skin) + P("M74,204 Q101,198 128,204 L130,236 Q101,244 72,236Z", waist) + extra)(vol(c, rim))
def dress(c1, c2, hem=60, spread=26, belt=None, neck="v", extra=""):
    def top(skin, rim): return P("M84,148 Q101,142 118,148 L124,170 H78Z", skin) + P({"v": "M76,152 L88,150 L101,170 L114,150 L126,152 L130,180 L126,210 H76 L72,180Z", "straight": "M74,166 Q101,174 128,166 L130,184 L126,210 H76 L72,184Z", "one": "M74,170 Q100,168 122,148 L130,152 L130,184 L126,210 H76 L72,184Z", "high": "M74,160 Q78,149 90,147 H112 Q124,149 128,160 L130,184 L126,210 H76 L72,184Z"}[neck], c1) + (R(75, 203, 52, 7, 3, belt) if belt else "") + extra
    def sk(ex): h = 206+hem+(ex if hem > 80 else ex*.4); d, g = lin([(0, c1), (1, c2)]); return d + P(f"M76,204 Q101,212 126,204 Q{132+spread*.5},{(204+h)/2} {126+spread},{h} Q101,{h+10} {76-spread},{h} Q{70-spread*.5},{(204+h)/2} 76,204Z", g)
    return top, sk
def skirt(c, hem=34, spread=14): return lambda ex: P(f"M73,208 H129 L{129+spread},{208+hem} Q101,{216+hem} {73-spread},{208+hem}Z", c) + S(f"M86,214 L{80-spread*.4},{208+hem} M101,214 V{212+hem} M116,214 L{122+spread*.4},{208+hem}", dk(c, .2), 2.4)
def coat(c, hem=86): return lambda ex: P(f"M68,214 H90 L88,{214+hem+ex} Q72,{218+hem+ex} 58,{212+hem+ex}Z M134,214 H112 L114,{214+hem+ex} Q130,{218+hem+ex} 144,{212+hem+ex}Z", c)
palms = lambda c: "".join(S(f"M{x},{y} q5,-7 11,-3 M{x},{y} q-5,-7 -11,-3 M{x},{y} q7,-1 9,6 M{x},{y} q-7,-1 -9,6 M{x},{y} v13", c, 2.6) for x, y in ((82, 176), (120, 186), (86, 212), (116, 222)))
flowers = lambda c, m, pts: "".join("".join(C(x+5.4*math.cos(i*1.257), y+5.4*math.sin(i*1.257), 4, c) for i in range(5)) + C(x, y, 3, m) for x, y in pts)
star = lambda x, y, s, c: T(P("M0,-9 L2.6,-3 L9,-2.6 L4,1.6 L5.8,8 L0,4.4 L-5.8,8 L-4,1.6 L-9,-2.6 L-2.6,-3Z", c), x, y, sc=s)
hood = lambda c: P("M70,152 Q101,182 132,152 Q126,136 101,138 Q76,136 70,152Z", c)
cam = S("M78,150 Q84,196 100,206 Q118,196 124,150", "#0D1126", 4) + R(87, 200, 27, 19, 4, "#0D1126") + C(100.5, 209.5, 6.5, "#36D6F2") + C(100.5, 209.5, 3, "#0B1E4A")
V, F, Y = "vice", "fl", "sky"
def mk(t, skin, name, **k): return dict(t=t, skin=SK[skin], name=name, **k)
_d = {n: dress(*a, **k) for n, a, k in (("sun", ("#FFD04A", "#FF9A3D"), dict(hem=52, spread=24, extra=flowers("#FFF", "#FF4F8B", ((86, 190), (114, 184))))), ("disco", ("#FF4F8B", "#B8256E"), dict(hem=30, spread=10, neck="one", extra="".join(C(80+(i*31) % 43, 172+(i*13) % 33, 1.9, "#FFE3F0") for i in range(17)))),
      ("gown", ("#17907A", "#083E38"), dict(hem=96, spread=32, belt="#E9B45C")), ("red", ("#C4263A", "#6E0F22"), dict(hem=96, spread=30, neck="one")), ("lbd", ("#1B1822", "#0C0A12"), dict(hem=44, spread=8, neck="straight", belt="#E9B45C")))}
LK = {
 "rio": [mk(V, "m1", "Linen suit", hair=("rio", "#D9D7DA"), frame=("round", "#FFF3E2"), leg=dict(c="#F7E6D2"), arm=("#FFF3E2", SK["m1"], None), shoe=("sneaker", "#FF4F8B", "#FFF"), torso=openjkt("#FFF3E2", "#FF4F8B", S("M88,152 Q101,172 114,152", "#FFC23D", 3), "#FFFAF2")),
   mk(V, "m1", "Beach day", hair=("curls", "#D9D7DA"), frame=("square", "#FFC23D"), leg=dict(kind="shorts", c="#FF8A5B", w=26), arm=("#19B8A6", SK["m1"], None), shoe=("slide", "#FFF", "#FF4F8B"), torso=shirt("#19B8A6", P("M86,147 L74,156 L92,176Z M116,147 L128,156 L110,176Z", "#3FD6C4") + palms("#FFF1DC"))),
   mk(V, "m1", "Track star", hair=("pomp", "#D9D7DA"), frame=("aviator", "#FFD98A"), beard="tache", leg=dict(c="#7C3AED", flare=22), arm=("#7C3AED", "#7C3AED", "#FF9AD0"), shoe=("chunky", "#FFF", "#FF9AD0"), torso=openjkt("#7C3AED", "#FFF", S("M88,150 Q101,186 114,150", "#FFC23D", 4) + C(101, 180, 5, "#FFC23D") + S("M71,166 V232 M131,166 V232", "#FF9AD0", 4))),
   mk(V, "m1", "Night out", hair=("slick", "#D9D7DA"), frame=("round", "#FF4F8B"), beard="stubble", leg=dict(c="#17102B"), arm=("#36C9D9", "#36C9D9", "#17102B"), shoe=("loafer", "#FFF", "#17102B"), torso=openjkt("#36C9D9", "#17102B", "", "#7DE9F2"))],
 "mia": [mk(V, "f1", "Roller girl", hair=("mia", "#4B1D3F"), frame=("round", "#FFC23D"), lip="#E0318C", ear="hoop", leg=dict(c="#7C5CFF", flare=25), arm=(SK["f1"], SK["f1"], None), shoe=("skate", "#FFF", "#FF4F8B"), torso=crop("#FF7A3D", "#7C5CFF", R(74, 203, 54, 7, 3, "#FFC23D"))),
   mk(V, "f1", "Sundress", hair=("hatlong", "#4B1D3F"), hat=("sunhat", "#FFF1DC", "#FF4F8B"), frame=("cat", "#FF4F8B"), lip="#E0318C", leg=dict(kind="bare", c="#000"), arm=(SK["f1"], SK["f1"], None), shoe=("sandal", "#C98A4E", "#FFF1DC"), torso=_d["sun"][0], skirt=_d["sun"][1]),
   mk(V, "f1", "Game day", hair=("pony", "#4B1D3F"), frame=("square", "#19B8A6"), lip="#E0318C", ear="hoop", leg=dict(kind="shorts", c="#5B8DEF", w=24, sock="#FFF"), arm=("#19B8A6", SK["f1"], None), shoe=("chunky", "#FFF", "#FF4F8B"), torso=crop("#19B8A6", "#5B8DEF", S("M80,184 H122", "#FFF", 4) + f'<text x="101" y="180" text-anchor="middle" font-family="Anton" font-size="22" fill="#FFF">17</text>')),
   mk(V, "f1", "Disco", hair=("bigcurl", "#4B1D3F"), frame=("round", "#FFF"), lip="#FF4F8B", ear="hoop", leg=dict(kind="bare", c="#000"), arm=(SK["f1"], SK["f1"], "#FFC23D"), shoe=("boot", "#FFF", "#FFC23D"), torso=_d["disco"][0], skirt=_d["disco"][1])],
 "ash": [mk(F, "m2", "Black tie", hair=("side", "#CFCBC6"), beard="stubble", frame=("round", "#0F0E16"), leg=dict(c="#15172A"), arm=("#1B1E33", "#1B1E33", "#FBF7EF"), shoe=("loafer", "#0B0B12", "#2B2A36"), torso=closedjkt("#1B1E33", "#FBF7EF", "#2E3352", BOW, P("M118,176 l10,-3 l1,6 l-10,3z", "#E89A3C"))),
   mk(F, "m2", "White dinner jacket", hair=("slick", "#CFCBC6"), frame=("round", "#E9B45C"), leg=dict(c="#17151D"), arm=("#F6EFE2", "#F6EFE2", "#FFF"), shoe=("loafer", "#0B0B12", "#2B2A36"), torso=closedjkt("#F6EFE2", "#FFF", "#E2D6C0", BOW, C(124, 172, 5.5, "#C4263A") + S("M124,177 l-2,8", "#2F7D4F", 2.4))),
   mk(F, "m2", "Winter coat", hair=("swept", "#CFCBC6"), beard="full", frame=("square", "#A87B4F"), leg=dict(c="#2A2C3A"), arm=("#A87B4F", "#A87B4F", None, "#2B211A"), shoe=("boot", "#3A2618", "#1C120B"), torso=openjkt("#A87B4F", "#1E2230", P("M82,140 Q101,152 120,140 V160 Q101,170 82,160Z", "#2B3044"), "#C2976A", False), skirt=coat("#8F6640", 56)),
   mk(F, "m2", "Riviera", hair=("buzz", "#CFCBC6"), beard="stubble", frame=("aviator", "#E9B45C"), leg=dict(c="#F1E6D2"), arm=("#22406B", SK["m2"], "#C9A35A"), shoe=("loafer", "#8A5A33", "#F1E6D2"), torso=shirt("#22406B", P("M84,147 L74,158 L94,172Z M118,147 L128,158 L108,172Z", "#345A90") + S("M70,226 Q101,234 132,226", "#8A5A33", 6)))],
 "noor": [mk(F, "f2", "Emerald gown", hair=("noor", "#17101A"), frame=("round", "#E9B45C"), lip="#C9304F", ear="drop", leg=dict(kind="bare", c="#000"), arm=(SK["f2"], "#0F6B57", None, "#0F6B57"), shoe=("heel", "#E9B45C", "#C98F3A"), torso=_d["gown"][0], skirt=_d["gown"][1]),
   mk(F, "f2", "Saree", hair=("bunlow", "#17101A"), hat=("flower", "#FFF7E8", "#E9B45C"), frame=("cat", "#E9B45C"), lip="#C9304F", ear="jhumka", bindi=1, leg=dict(kind="bare", c="#000"), arm=("#E9B45C", SK["f2"], "#E9B45C"), shoe=("sandal", "#C98F3A", "#E9B45C"),
      torso=lambda skin, rim: P("M76,190 Q101,200 126,190 L125,210 H77Z", skin) + P("M72,162 Q74,150 88,149 Q101,166 114,149 Q128,150 130,162 L126,190 Q101,198 76,190Z", "#E9B45C") + P("M88,148 Q101,166 114,148Z", skin) + P("M112,146 Q132,148 134,160 L96,214 L74,214 L74,196Z", "#8E1F4B") + S("M112,147 L74,197 M134,160 L97,214", "#E9B45C", 3.4),
      skirt=lambda ex: P(f"M134,158 Q160,200 158,{270+ex} L140,{274+ex} Q138,210 126,190Z", "#A52B5C") + S(f"M158,{268+ex} L140,{272+ex}", "#E9B45C", 5) + P(f"M75,206 H127 Q134,250 138,{303+ex} Q101,{312+ex} 62,{303+ex} Q68,250 75,206Z", "#8E1F4B") + "".join(S(f"M{94+i*6},212 L{92+i*8},{302+ex}", "#6E1238", 2.4) for i in range(4)) + S(f"M62,{300+ex} Q101,{309+ex} 138,{300+ex}", "#E9B45C", 6)),
   mk(F, "f2", "Ivory suit", hair=("fringe", "#17101A"), frame=("square", "#E9B45C"), lip="#C9304F", ear="stud", leg=dict(c="#F1E8D8", flare=25), arm=("#F1E8D8", "#F1E8D8", None), shoe=("heel", "#17101A", "#17101A"), torso=closedjkt("#F1E8D8", SK["f2"], "#DCCFB8", S("M90,150 Q101,176 112,150", "#E9B45C", 2.6))),
   mk(F, "f2", "Red carpet", hair=("sidebraid", "#17101A"), frame=("round", "#FBF7EF"), lip="#C4263A", ear="drop", leg=dict(kind="bare", c="#000"), arm=(SK["f2"], SK["f2"], "#E9B45C"), shoe=("heel", "#E9B45C", "#C98F3A"), torso=_d["red"][0], skirt=_d["red"][1])],
 "kai": [mk(Y, "m1", "Photo walk", hair=("kai", "#DCDDE4"), frame=("round", "#E4304A"), leg=dict(c="#4A6FB0"), arm=("#223056", "#223056", "#E4304A"), shoe=("sneaker", "#FFF", "#E4304A"), torso=openjkt("#223056", "#E4304A", hood("#B0213A") + cam, None, False)),
   mk(Y, "m1", "Denim and hoodie", hair=("curls", "#DCDDE4"), hat=("backcap", "#1C2440"), frame=("square", "#FFF"), leg=dict(c="#2B2F45"), arm=("#5E8FCB", "#5E8FCB", "#C9CFDB"), shoe=("high", "#E4304A", "#FFF"), torso=openjkt("#5E8FCB", "#C9CFDB", hood("#AEB6C6") + S("M95,170 v14 M108,170 v14", "#FFF", 3), None, False)),
   mk(Y, "m1", "Campus", hair=("side", "#DCDDE4"), frame=("hex", "#36D6F2"), leg=dict(c="#C9B08A"), arm=("#F6EBD6", "#F6EBD6", "#1F7A5C"), shoe=("sneaker", "#FFF", "#1F7A5C"), torso=openjkt("#1F7A5C", "#FFF", star(121, 178, .9, "#F6EBD6") + S("M68,230 Q80,234 90,231 M112,231 Q122,234 134,230", "#F6EBD6", 4))),
   mk(Y, "m1", "Morning run", hair=("buzz", "#DCDDE4"), hat=("phones", "#E4304A", "#F4F6FA"), frame=("visor", "#12162B"), beard="stubble", leg=dict(kind="shorts", c="#12162B", w=25, sock="#F4F6FA"), arm=("#36D6F2", "#36D6F2", "#12162B"), shoe=("chunky", "#E4304A", "#FFF"), torso=shirt("#36D6F2", P("M66,166 Q100,190 136,166 L135,184 Q100,208 67,184Z", "#12162B") + S("M101,150 V178", "#FFF", 3) + P("M84,147 H118 V158 Q101,164 84,158Z", "#1FA9C6"), False))],
 "zara": [mk(Y, "f1", "Bomber and beanie", hair=("zara", "#1C1B33"), frame=("round", "#FFF"), lip="#C9304F", leg=dict(c="#1D2140"), arm=("#E4304A", "#F6EBD6", "#E4304A"), shoe=("sneaker", "#36D6F2", "#FFF"), torso=openjkt("#E4304A", "#12162B", P("M84,147 Q101,160 118,147 L122,154 Q101,172 80,154Z", "#12162B") + star(126, 180, 1, "#FFF") + S("M68,230 Q80,234 90,231 M112,231 Q122,234 134,230", "#FFF", 3), None, False)),
   mk(Y, "f1", "Dungarees", hair=("buns", "#1C1B33"), frame=("hex", "#E4304A"), lip="#C9304F", ear="stud", leg=dict(c="#3E6CC0", w=26, flare=22), arm=("#FFF", SK["f1"], None), shoe=("high", "#FFD04A", "#FFF"), torso=shirt("#FFF", "".join(S(f"M68,{y} Q101,{y+8} 134,{y}", "#E4304A", 5) for y in (160, 172)) + P("M80,180 Q101,186 122,180 L134,206 L132,236 Q101,242 70,236 L68,206Z", "#3E6CC0") + S("M82,184 L80,150 M120,184 L122,150", "#3E6CC0", 8) + C(83, 186, 3.4, "#FFD04A") + C(119, 186, 3.4, "#FFD04A") + R(90, 196, 22, 16, 3, "#2F559C"))),
   mk(Y, "f1", "Big hoodie", hair=("pony", "#1C1B33"), frame=("square", "#36D6F2"), lip="#C9304F", ear="hoop", leg=dict(c="#12162B", w=19, flare=14), arm=("#B79CF0", "#B79CF0", "#9A7BE0", SK["f1"], 1), shoe=("chunky", "#FFF", "#B79CF0"), torso=lambda skin, rim: P("M58,170 Q60,150 84,147 H118 Q142,150 144,170 L142,246 Q101,254 60,246Z", "#B79CF0") + hood("#9A7BE0") + S("M95,168 v16 M108,168 v16", "#FFF", 3) + P("M80,212 H122 L128,236 H74Z", "#A587E6")),
   mk(Y, "f1", "Skirt and denim", hair=("bigcurl", "#2A1B33"), frame=("cat", "#FFF"), lip="#E4304A", ear="hoop", leg=dict(kind="bare", c="#000", sock="#FFF"), arm=("#6FA0DC", "#6FA0DC", "#F4F6FA"), shoe=("boot", "#12162B", "#36D6F2"), torso=openjkt("#6FA0DC", "#FFD04A", R(74, 206, 54, 8, 3, "#12162B"), "#8FBAEC"), skirt=skirt("#E4304A", 34, 14))],
}
if __name__ == "__main__":
    from prev import show
    s = ""; bg = {"vice": "#3B1F6B", "sky": "#0F4258", "fl": "#4A3421"}
    for j, (c, ls) in enumerate(LK.items()):
        for i, k in enumerate(ls):
            x, y = (i + (j % 2)*4)*215, (j//2)*390; s += R(x+3, y+3, 209, 384, 14, bg[k["t"]]) + f'<svg x="{x}" y="{y+22}" width="215" height="344" viewBox="0 0 200 320" overflow="visible">{fig(k)}</svg>'
    show(f'<svg width="1720" height="1170">{s}</svg>', 1720, 1170, "/tmp/flchk/looks.png")

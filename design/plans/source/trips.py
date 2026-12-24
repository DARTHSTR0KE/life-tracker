"""Trips and outings: 640 x 400 scenes, ground about 360. s_xxx(t, two) -> svg inner. two: Ar comes along."""
from rooms import *
V = {"vice": dict(a="#36C9D9", b="#FF4F8B", c="#FFF1DC", d="#FFD04A", k="#17102B", glass="#2B1656"), "sky": dict(a="#E4304A", b="#2F6FB0", c="#F1F6F8", d="#FFD98A", k="#071A23", glass="#0F3A50"), "fl": dict(a="#D9CDBB", b="#8E3A22", c="#F6EFE2", d="#E7A85A", k="#14100C", glass="#3A2A1C")}
q34 = chr(34)
def who(t, two): return [MAN[t]] + ([WOM[t]] if two else [])
def sprite(s, cls="bob"): return f'<g class="{cls}">{s}</g>'
def sky_(t, day=True):
    st = {"vice": [(0, "#3A1C7A"), (.45, "#C2478F"), (.8, "#FF9A5E"), (1, "#FFD28A")], "sky": [(0, "#1E6C92"), (.5, "#5FB0CC"), (1, "#D5EEF3")], "fl": [(0, "#5B3A22"), (.45, "#C98A4E"), (.8, "#F0C27E"), (1, "#FFE9C4")]}[t] if day else {"vice": [(0, "#0B0A24"), (.6, "#2B1656"), (1, "#7A2C86")], "sky": [(0, "#050E17"), (.6, "#0B3A52"), (1, "#127A93")], "fl": [(0, "#0B0907"), (.6, "#2A1E15"), (1, "#8E5A2C")]}[t]
    d, g = lin(st); return d + R(0, 0, 640, 400, 0, g)
def cloud(x, y, s, c="#FFF", o=.9): return f'<g transform="translate({x} {y}) scale({s})" opacity="{o}">' + E(0, 0, 46, 15, c) + C(-16, -10, 17, c) + C(10, -15, 22, c) + C(32, -5, 13, c) + '</g>'
def winfig(c, x, y, w, h, fh, mood="open", mouth="smile", r=18, bg="#2B1656", rim="#FFF", cls="bob", dy=.56):
    u = uid("w"); s = fh/320
    return f'<defs><clipPath id="{u}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}"/></clipPath></defs>' + R(x, y, w, h, r, bg) + f'<g clip-path="url(#{u})">{ch(c, x+w/2-102*s, y+h*dy+209*s, fh, "stand", mood, shadow=False, legs=False, mouth=mouth, cls=cls)}</g>' + f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="none" stroke="{rim}" stroke-width="6"/>' + S(f"M{x+12},{y+h*.4} L{x+w*.36},{y+10}", "#FFF", 5, 'opacity=".35"')
# ---------------------------------------------------------------- travel
def s_plane(t, two=False):
    v = V[t]; o = sky_(t) + C(520, 90, 34, "#FFF3C4")
    o += loop("mid", "".join(cloud(x, y, s, "#FFF", .55) for x, y, s in ((60, 96, .9), (330, 60, .7), (560, 150, 1), (780, 100, .8)))) + loop("near", "".join(cloud(x, y, s) for x, y, s in ((80, 372, 1.9), (330, 388, 2.3), (600, 366, 1.8), (800, 386, 2.2))))
    d, g = lin([(0, v["c"]), (.62, v["c"]), (.63, v["a"]), (1, dk(v["a"], .2))])
    p = P("M96,150 L58,62 Q56,54 66,54 H104 Q112,54 118,62 L176,150Z", v["b"]) + d + P("M66,196 Q84,140 210,136 H458 Q556,140 584,206 Q590,232 556,246 Q500,268 400,270 H220 Q96,262 66,196Z", g)
    p += P("M520,160 Q560,170 574,196 H530 Q516,196 514,182 Q514,166 520,160Z", v["glass"]) + S("M530,170 q18,6 26,16", "#FFF", 4, 'opacity=".5"') + R(128, 168, 26, 34, 9, v["glass"]) + R(166, 168, 26, 34, 9, v["glass"])
    p += winfig(MAN[t], 330 if two else 270, 148, 96, 92, 214, "happy" if two else "wow", "open" if not two else "smile", 24, v["glass"], v["d"]) + (winfig(WOM[t], 220, 148, 96, 92, 210, "heart", "smile", 24, v["glass"], v["d"]) if two else R(206, 168, 26, 34, 9, v["glass"]) + R(384, 168, 26, 34, 9, v["glass"])) + R(442, 168, 26, 34, 9, v["glass"])
    p += P("M250,246 L170,340 Q166,348 178,348 H214 Q224,348 232,340 L356,250Z", dk(v["c"], .16)) + R(236, 292, 54, 24, 12, v["b"]) + P("M70,190 L20,176 Q14,176 18,184 L60,214Z", v["b"])
    return o + sprite(p)
def coach(t, x, w, col, two, y=120, h=200):
    v = V[t]; return R(x, y, w, h, 20, col) + R(x, y+h*.62, w, 16, 0, v["c"]) + R(x+6, y-10, w-12, 14, 6, dk(col, .3))
def s_train(t, two=False):
    v = V[t]; bg = WORLD[t](640, eggs=False); tr = R(0, 346, 640, 60, 0, "#2A2233" if t == "vice" else "#0A1F29" if t == "sky" else "#1B1510") + S("M0,350 H640", "#B9B4C4", 5) + loop("near", "".join(R(x, 356, 34, 12, 2, "#6E4D3C") for x in range(0, 900, 60)))
    col = {"vice": "#E8467F", "sky": "#2F6FB0", "fl": "#7E3B22"}[t]
    o = coach(t, -40, 720, col, two) + "".join(C(x, 344, 17, "#17131C") + C(x, 344, 8, "#8C8794") for x in (70, 118, 500, 548)) + R(38, 316, 116, 12, 4, "#17131C") + R(468, 316, 116, 12, 4, "#17131C")
    o += R(30, 146, 74, 74, 12, v["glass"]) + R(536, 146, 74, 74, 12, v["glass"]) + S("M42,186 L62,158 M548,186 L568,158", "#FFF", 5, 'opacity=".3"') + "".join(S(f"M{x},172 h74 M{x},196 h74", v["c"], 3, 'opacity=".6"') for x in (30, 536))
    if two: o += winfig(WOM[t], 178, 132, 132, 106, 236, "happy", bg=v["glass"], rim=v["c"], r=14) + winfig(MAN[t], 330, 132, 132, 106, 240, "side", bg=v["glass"], rim=v["c"], r=14)
    else: o += winfig(MAN[t], 226, 126, 188, 112, 252, "side", bg=v["glass"], rim=v["c"], r=14) + R(354, 212, 34, 26, 4, "#FFF") + S("M388,218 q12,5 0,14", "#FFF", 4) + S("M364,204 q-4,-8 2,-14 M376,204 q-4,-8 2,-14", "#FFF", 3, 'opacity=".6" class="bob"')
    return bg + tr + sprite(o, "jog")
def s_bus(t, two=False):
    v = V[t]; bg = WORLD[t](640, eggs=False); col = {"vice": "#FFC23D", "sky": "#E4304A", "fl": "#C98A3C"}[t]
    o = E(320, 372, 270, 10, "#000", 'opacity=".35"') + R(62, 96, 500, 246, 30, col) + R(62, 262, 500, 16, 0, v["c"]) + R(76, 84, 472, 18, 9, dk(col, .2)) + R(552, 292, 26, 30, 8, dk(col, .35)) + C(556, 278, 9, "#FFF3C4") + P("M566,270 L640,254 V312 L566,286Z", "#FFE9A8", 'opacity=".3"')
    o += R(456, 128, 90, 122, 14, v["glass"]) + S("M470,190 L496,144", "#FFF", 5, 'opacity=".35"') + R(384, 128, 58, 198, 8, dk(col, .18)) + R(391, 136, 20, 108, 4, v["glass"]) + R(415, 136, 20, 108, 4, v["glass"])
    o += R(180, 58, 90, 28, 8, "#8E4A2C") + R(186, 50, 30, 8, 3, "#5B2A18") + R(282, 64, 60, 22, 6, v["b"])
    if two: o += winfig(WOM[t], 84, 130, 136, 108, 240, "heart", bg=v["glass"], rim=dk(col, .3), r=14) + winfig(MAN[t], 234, 130, 136, 108, 244, "happy", bg=v["glass"], rim=dk(col, .3), r=14)
    else: o += R(84, 130, 70, 108, 14, v["glass"]) + S("M96,190 L118,146", "#FFF", 5, 'opacity=".3"') + winfig(MAN[t], 172, 126, 196, 116, 256, "happy", bg=v["glass"], rim=dk(col, .3), r=14)
    o += "".join(C(x, 342, 32, "#17131C") + C(x, 342, 15, "#C9C4D4") + f'<g class="spin">{S(f"M{x-10},342 H{x+10} M{x},332 V352", "#6E6A78", 4)}</g>' for x in (156, 480))
    return bg + sprite(o, "jog")
def s_car(t, two=True):
    v = V[t]; bg = WORLD[t](640, eggs=False); y = 372
    col = {"vice": "#FF4F8B", "sky": "#E4304A", "fl": "#D9DCDD"}[t]
    body = P("M4,-20 Q4,-42 30,-44 L70,-46 L84,-40 H136 L150,-46 Q190,-44 196,-30 L197,-16 Q198,-10 188,-10 H12 Q4,-10 4,-20Z", col) + P("M134,-44 L148,-70 L153,-69 L146,-44Z", v["c"]) + S("M8,-28 H192", lt(col, .5), 3) + C(192, -30, 5, "#FFF3C4") + P("M196,-34 L262,-48 V-6 L196,-24Z", "#FFE9A8", 'opacity=".3"') + "".join(C(x, -14, 15, "#17102B") + C(x, -14, 7, "#F4EFFA") for x in (44, 158)) + R(2, -32, 6, 8, 2, "#FF4F6B")
    lug = R(92, 232, 74, 50, 8, "#8E4A2C") + S("M118,232 v-9 h22 v9", "#5B2A18", 5) + R(100, 204, 54, 28, 7, v["a"] if t != "vice" else "#FFD04A") + S("M129,204 V282", "#5B2A18", 3)
    o = E(330, y+4, 250, 9, "#000", 'opacity=".35"') + lug + (ch(WOM[t], 176, y+20, 236, "cheer", "happy", shadow=False, legs=False, mouth="open", cls="bob") if two else "") + ch(MAN[t], 268 if two else 230, y+20, 240, "slump", "open", shadow=False, legs=False) + T(body, 74, y+8, sc=2.5)
    return bg + sprite(o, "jog")
def s_ferry(t, two=False):
    v = V[t]; o = sky_(t, True) + C(500, 150, 46, "#FFF3C4") + loop("mid", "".join(cloud(x, y, s, "#FFF", .5) for x, y, s in ((90, 80, .8), (420, 60, .7), (700, 100, .9))))
    hill = {"vice": "#8A3A9C", "sky": "#2F7F98", "fl": "#7A5230"}[t]; w1, w2, w3 = {"vice": ("#B04AA6", "#7A2C96", "#4B1F78"), "sky": ("#2F8FA8", "#176C88", "#0C4A62"), "fl": ("#C98A4E", "#8A5A34", "#4C331E")}[t]
    o += loop("far", P("M0,262 Q80,196 190,240 T420,226 T640,246 T900,262Z", hill)) + R(0, 256, 640, 150, 0, w1) + "".join(R(440+((i*37) % 90), 264+i*9, 70-i*6, 3, 1.5, "#FFF3C4", 'opacity=".8"') for i in range(6))
    wave = lambda y, c, a: loop("near", P(f"M0,{y} " + "".join(f"Q{x+22.5},{y-a} {x+45},{y} T{x+90},{y} " for x in range(0, 900, 90)) + f"V410 H0Z", c))
    b = P("M112,268 H540 L504,346 Q498,356 484,356 H176 Q160,356 152,344Z", v["c"]) + P("M130,306 H523 L510,334 H144Z", v["a"] if t != "fl" else v["b"]) + R(338, 176, 150, 94, 10, v["c"]) + "".join(R(352+i*44, 194, 32, 32, 6, v["glass"]) for i in range(3)) + R(328, 164, 170, 14, 6, v["b"]) + R(432, 116, 36, 50, 6, v["a"] if t != "fl" else v["d"]) + R(432, 126, 36, 9, 0, v["c"]) + f'<g class="bob">{C(446, 98, 9, "#FFF", f"opacity={q34}.7{q34}")}{C(430, 82, 12, "#FFF", f"opacity={q34}.5{q34}")}</g>' + S("M150,268 V150", v["k"], 4) + f'<g class="sway">{P("M150,152 L106,164 L150,178Z", v["b"])}</g>'
    f = (ch(WOM[t], 154, 284, 190, "wave", "happy", shadow=False, cls="") if two else "") + ch(MAN[t], 230 if two else 204, 284, 194, "dl" if two else "cool", "open", shadow=False)
    rail_ = S("M124,232 H330 M128,250 H330", v["b"], 4) + "".join(S(f"M{x},232 V270", v["b"], 4) for x in range(130, 336, 34))
    return o + wave(300, w2, 9) + f'<g class="rock">{f}{b}{rail_}</g>' + wave(346, w3, 11)
def s_scooter(t, two=False):
    v = V[t]; bg = WORLD[t](640, eggs=False); c = v["a"] if t != "fl" else "#A9452C"; x = 320
    hel = lambda cx, cy, s, col: f'<g transform="translate({cx} {cy}) scale({s})">' + P("M-58,6 C-62,-52 -26,-74 0,-74 C28,-74 62,-52 58,6 Q40,-18 0,-18 Q-40,-18 -58,6Z", col) + S("M-34,-46 Q-14,-62 10,-62", "#FFF", 7, 'opacity=".5"') + S("M-54,4 Q-44,54 -14,62 M54,4 Q44,54 14,62", v["k"], 5) + '</g>'
    o = E(x, 380, 90, 9, "#000", 'opacity=".35"')
    if two: o += ch(WOM[t], x+4, 330, 222, "stand", "happy", shadow=False, legs=False) + hel(x+75, 176, .69, v["b"])
    o += ch(MAN[t], x-86, 356, 264, "slump", "open", shadow=False, legs=False) + hel(x-2, 172, .82, v["d"])
    o += R(x-13, 326, 26, 56, 12, "#17131C") + P(f"M{x-50},262 Q{x},244 {x+50},262 L{x+38},342 Q{x},362 {x-38},342Z", c) + P(f"M{x-20},262 H{x+20} L{x+13},340 H{x-13}Z", v["c"]) + S(f"M{x-88},246 Q{x-40},232 {x},246 Q{x+40},232 {x+88},246", v["k"], 8) + C(x, 246, 19, v["c"]) + C(x, 246, 13, "#FFF3C4") + C(x-90, 246, 11, L.W[MAN[t]]["skin"]) + C(x+90, 246, 11, L.W[MAN[t]]["skin"]) + C(x-68, 214, 11, v["c"]) + C(x+68, 214, 11, v["c"]) + S(f"M{x-72},242 L{x-68},222 M{x+72},242 L{x+68},222", v["k"], 4)
    return bg + sprite(o, "jog")
# ---------------------------------------------------------------- outings
def s_cinema(t, two=True):
    v = V[t]; dg, gl = rad([(0, "#FFF"), (1, "rgba(255,255,255,0)")], .5, .5, .5); wall = {"vice": "#1C0F3A", "sky": "#07202C", "fl": "#1D140E"}[t]; seat = {"vice": "#D62F6D", "sky": "#1B7FA0", "fl": "#8E2F22"}[t]
    o = R(0, 0, 640, 400, 0, wall) + "".join(R(x, 0, 40, 300, 0, lt(wall, .05)) for x in range(20, 640, 90)) + P("M320,34 L-40,330 H680Z", "#FFF", 'opacity=".10" class="flick"') + R(288, 14, 64, 34, 6, "#0B0912") + C(320, 31, 10, "#FFF3C4", 'class="flick"')
    st = lambda x, y, s, c: T(R(-46, -96, 92, 100, 20, c) + R(-38, -88, 76, 60, 14, lt(c, .1)), x, y, sc=s)
    o += "".join(st(x, 226, .62, dk(seat, .45)) for x in range(30, 640, 66)) + "".join(C(x, 164, 16, dk(wall, .4)) + R(x-20, 176, 40, 26, 12, dk(wall, .4)) for x in (96, 162, 492, 558)) + "".join(st(x, 300, .86, dk(seat, .25)) for x in range(0, 700, 92))
    xs = [(MAN[t], 236, "play"), (WOM[t], 404, "heart")] if two else [(MAN[t], 320, "wow")]
    for x in ([68, 236, 404, 572] if two else [152, 320, 488]): o += R(x-74, 214, 148, 170, 34, seat) + R(x-62, 226, 124, 100, 24, lt(seat, .1))
    for c, x, m in xs: o += ch(c, x-86, 398, 268, "slump", m, shadow=False, legs=False, cls="bob", mouth="open")
    o += "".join(R(x-14, 300, 28, 110, 12, dk(seat, .2)) for x in ([-16, 152, 320, 488, 656] if two else [68, 236, 404, 572])) + T(popcorn(0, 0), 320, 330, sc=1.9) if two else T(popcorn(0, 0), 320, 372, sc=2)
    return o + dg + f'<g class="flick">{E(320, 230, 330, 180, gl, "opacity=" + q34 + ".16" + q34)}</g>' + R(0, 384, 640, 20, 0, dk(wall, .5))
def s_concert(t, two=False):
    v = V[t]; o = sky_(t, False); cols = {"vice": ("#FF4F8B", "#36C9D9", "#FFD04A"), "sky": ("#5BE3FF", "#FF6B7D", "#FFD98A"), "fl": ("#E7A85A", "#FFE0A8", "#C8412F")}[t]
    o += R(90, 60, 460, 200, 6, "#0B0912") + "".join(f'<g class="swayb" {dly(i*.7)}>' + P(f"M{x},66 L{x-70+i*12},300 H{x+30+i*12}Z", cols[i % 3], 'opacity=".32"') + '</g>' for i, x in enumerate((130, 220, 320, 420, 510))) + "".join(C(x, 66, 8, "#FFF") for x in (130, 220, 320, 420, 510))
    o += R(120, 236, 400, 26, 3, "#2A2233") + "".join(R(x, 176, 46, 60, 5, "#17131C") + C(x+23, 194, 9, "#4A4456") + C(x+23, 218, 13, "#4A4456") for x in (128, 466)) + C(320, 150, 15, "#17131C") + R(303, 166, 34, 48, 14, "#17131C") + S("M336,178 L362,150", "#17131C", 9) + P("M292,196 l50,-14 l8,14 l-50,16z", cols[0]) + S("M342,184 l34,-18", cols[0], 6) + R(309, 210, 9, 28, 3, "#17131C") + R(323, 210, 9, 28, 3, "#17131C")
    crowd = lambda y, r, c, off: "".join(C(x+off, y+((x*7) % 9), r, c) + R(x+off-r*1.3, y+r*.7, r*2.6, 90, r, c) + (S(f"M{x+off+r},{y+r} L{x+off+r*1.7},{y-r*1.7}", c, r*.55) if (x//60) % 3 == 0 else "") for x in range(0, 680, 60))
    o += f'<g class="bob">{crowd(272, 17, "#1B1530" if t != "fl" else "#1E1610", 10)}</g>'
    o += (ch(WOM[t], 336, 440, 250, "cheer", "star", shadow=False, legs=False, cls="hop", mouth="open") if two else "") + ch(MAN[t], 184 if two else 236, 444, 262, "cheer", "star", shadow=False, legs=False, cls="hop", mouth="open")
    return o + f'<g class="hop">{"".join(C(x, 384, 26, "#0B0912") + R(x-34, 398, 68, 20, 8, "#0B0912") for x in (30, 116, 540, 618))}</g>' + "".join(R((i*83) % 640, (i*47) % 260, 7, 7, 1, cols[i % 3], f'opacity=".8" transform="rotate({i*31} {(i*83) % 640} {(i*47) % 260})"') for i in range(16))
def s_dinner(t, two=True):
    v = V[t]; base = (WORLD[t](640, eggs=False, night=True) if t != "sky" else WORLD[t](640, eggs=False)) + R(0, 0, 640, 400, 0, "#07061A", 'opacity=".22"') + lights(640, 26)
    tb = P("M128,300 H512 L494,404 H146Z", "#FFF7EA") + P("M128,300 H512 L508,322 H132Z", "#EADCC8") + E(320, 300, 192, 17, "#FFFFFF")
    plate = lambda x, food: E(x, 298, 42, 8, "#DDD3C6") + E(x, 296, 34, 6, "#FFF") + food
    noodles = lambda x: E(x, 290, 25, 9, "#FFD04A") + S(f"M{x-20},288 q8,-9 16,0 t16,0", "#E98A3B", 3) + C(x+6, 283, 5, "#E4304A") + C(x-8, 284, 4, "#5CBF6A"); pz = lambda x: P(f"M{x-26},294 L{x},270 L{x+26},294Z", "#FFC23D") + C(x-6, 288, 4, "#E4304A") + C(x+8, 287, 4, "#E4304A")
    gls = lambda x: P(f"M{x-10},252 H{x+10} L{x},270Z", v["a"] if t != "fl" else v["d"]) + S(f"M{x},270 V292 M{x-8},293 H{x+8}", "#FFF", 3)
    cn = R(314, 250, 12, 44, 3, "#FFF1DC") + f'<g class="flick">{P("M320,226 q10,12 0,22 q-10,-10 0,-22z", "#FFB347")}</g>'
    f = (ch(MAN[t], 126, 392, 250, "slump", "happy", shadow=False, legs=False, cls="bob") + ch(WOM[t], 350, 392, 246, "slump", "heart", shadow=False, legs=False)) if two else ch(MAN[t], 236, 380, 262, "slump", "happy", shadow=False, legs=False, cls="bob", mouth="open")
    return base + f + tb + (plate(212, noodles(212)) + plate(434, pz(434)) + gls(270) + gls(374) + cn if two else plate(320, noodles(320)) + gls(420) + plate(214, pz(214)))
def s_party(t, two=True):
    v = V[t]; m = RM[t]; cols = ("#FF4F8B", "#FFD04A", "#36C9D9", "#8C5CFF") if t != "fl" else ("#E7A85A", "#C8412F", "#FFF1DC", "#3F8274")
    o = R(0, 0, 640, 330, 0, m["wall"]) + R(0, 326, 640, 80, 0, m["floor"]) + "".join(f'<g class="blink" {dly(i*.5)}>{E(60+i*104, 356, 44, 9, cols[i % 4], "opacity=" + q34 + ".5" + q34)}</g>' for i in range(6))
    o += S("M320,0 V52", "#B9B4C4", 3) + f'<g class="flick">' + "".join(P(f"M320,82 L{320+500*math.cos(a):.0f},{82+500*math.sin(a):.0f} L{320+500*math.cos(a+.12):.0f},{82+500*math.sin(a+.12):.0f}Z", "#FFF", 'opacity=".07"') for a in (.3, .8, 1.3, 1.8, 2.3, 2.8)) + '</g>' + C(320, 82, 32, "#C9C4D4") + "".join(R(294+(i % 6)*9, 58+(i//6)*9, 7, 7, 1, ("#FFF", "#8C8794", "#E3DFEC")[(i*5) % 3]) for i in range(36) if (294+(i % 6)*9-317)**2+(58+(i//6)*9-79)**2 < 700)
    fr = lambda x, c1, c2, h, k: f'<g class="hop" {dly(k)}>' + C(x, 356-h, 25, "#8A5A3C" if k % 2 else "#C48A5E") + S(f"M{x-13},{358-h} q5,-6 9,0 M{x+4},{358-h} q5,-6 9,0 M{x-8},{367-h} q8,8 16,0", "#2A1420", 3) + P(f"M{x-26},{352-h} Q{x},{316-h} {x+26},{352-h} Q{x},{342-h} {x-26},{352-h}Z", c2) + R(x-24, 384-h, 48, h-64, 18, c1) + S(f"M{x-20},{398-h} L{x-46},{366-h} M{x+20},{398-h} L{x+46},{366-h}", c1, 13) + S(f"M{x-10},{318} V360 M{x+10},318 V360", "#17131C", 13) + '</g>'
    o += fr(70, cols[2], "#17131C", 176, .4) + fr(572, cols[1], "#5B2A18", 186, 1.1) + "".join(f'<g class="bob" {dly(i)}>{E(x, y, 20, 25, cols[i % 4])}{S(f"M{x},{y+25} q6,30 -4,64", "#FFF", 1.6, f"opacity={q34}.6{q34}")}</g>' for i, (x, y) in enumerate(((36, 84), (150, 60), (500, 66), (606, 98))))
    return o + (ch(MAN[t], 150, 368, 262, "dance", "happy", cls="hop") + ch(WOM[t], 322, 368, 254, "cheer", "star", cls="hop", mouth="open") if two else ch(MAN[t], 236, 368, 268, "dance", "happy", cls="hop"))
def s_pack(t, two=False):
    m = RM[t]; v = V[t]; o = room(t, True, 40) + shelf(t, 470, 120) + R(256, 288, 360, 60, 16, dk(m["wood"], .25)) + R(262, 262, 348, 44, 16, "#F1ECE4") + R(520, 232, 80, 38, 18, "#FFF")
    c = {"vice": "#FFC23D", "sky": "#E4304A", "fl": "#8E4A2C"}[t]
    case_ = P("M300,160 H480 Q490,160 490,170 V250 H290 V170 Q290,160 300,160Z", dk(c, .15)) + R(302, 172, 176, 72, 8, lt(c, .35)) + R(280, 246, 220, 40, 10, c) + R(296, 236, 60, 16, 5, m["soft"]) + R(362, 232, 50, 20, 5, "#7DE6F2") + R(418, 238, 62, 14, 5, "#FFF1DC") + R(372, 262, 36, 10, 5, dk(c, .4))
    fly = f'<g class="bob">{P("M330,104 l16,-10 q10,10 20,0 l16,10 l-8,16 l-8,-4 v30 h-20 v-30 l-8,4z", v["b"])}</g><g class="bob" {dly(1.2)}>{R(424, 108, 38, 24, 5, v["k"])}{C(443, 120, 8, "#7DE6F2")}{R(430, 102, 12, 7, 2, v["k"])}</g>'
    return o + case_ + fly + ch(MAN[t], 96, 374, 256, "reach", "star", mouth="open", cls="") + (ch(WOM[t], 480, 392, 236, "wave", "happy") if two else "")
def s_gym(t, two=False):
    v = V[t]; m = RM[t]; o = R(0, 0, 640, 330, 0, m["wall"]) + R(0, 326, 640, 80, 0, m["floor"]) + "".join(R(x, 338, 70, 4, 2, lt(m["floor"], .08)) for x in range(10, 640, 104))
    o += R(56, 48, 528, 176, 10, lt(m["wall"], .1)) + S("M96,200 L190,66 M130,208 L232,62 M430,206 L520,74", "#FFF", 9, 'opacity=".10"') + f'<rect x="56" y="48" width="528" height="176" rx="10" fill="none" stroke="{lt(m["wall"], .22)}" stroke-width="6"/>'
    db = lambda x, y, c, k=1: f'<g transform="translate({x} {y}) scale({k})">' + R(-22, -4, 44, 8, 3, "#B9B4C4") + R(-30, -14, 13, 28, 4, c) + R(17, -14, 13, 28, 4, c) + '</g>'
    o += R(24, 262, 150, 8, 3, "#8C8794") + R(24, 312, 150, 8, 3, "#8C8794") + R(30, 246, 8, 104, 2, "#6E6A78") + R(160, 246, 8, 104, 2, "#6E6A78") + "".join(db(x, 248, c, .72) for x, c in ((58, v["a"]), (100, v["b"]), (142, v["d"]))) + "".join(db(x, 298, c, .72) for x, c in ((58, v["b"]), (100, v["d"]), (142, v["a"])))
    o += R(560, 232, 16, 124, 4, "#6E6A78") + C(568, 196, 34, v["b"]) + C(556, 184, 9, "#FFF", 'opacity=".35"') + S("M568,140 V164", "#B9B4C4", 4)
    x = 214 if two else 320; bar = lambda cx, y, w: R(cx-w/2, y-4, w, 8, 4, "#D9D7DA") + "".join(R(cx+s_*w/2-(0 if s_ < 0 else 14)+(s_*k), y-h/2, 13, h, 4, c) for s_ in (-1, 1) for k, h, c in ((-16, 84, v["b"]), (-31, 62, v["d"])))
    o += E(x, 372, 80, 8, "#000", 'opacity=".3"') + f'<g class="hop">' + ch(MAN[t], x-88, 372, 268, "cheer", "stern", shadow=False, mouth="open", cls="") + bar(x-2, GB[0], 250) + "".join(C(x-2+d, GB[0], 11, L.W[MAN[t]]["skin"]) for d in (-GB[1], GB[1])) + '</g>'
    if two: o += E(448, 372, 66, 8, "#000", 'opacity=".3"') + f'<g class="hop" {dly(.4)}>' + ch(WOM[t], 366, 372, 254, "cheer", "happy", shadow=False, cls="") + db(448-GB[3], GB[2], v["a"], .9) + db(448+GB[3], GB[2], v["a"], .9) + '</g>'
    return o + S(f"M{x-70},{150} q-9,12 0,20 M{x+72},150 q9,12 0,20", "#7DE6F2", 5, 'class="bob"')
GB = (160, 60, 160, 56)
def s_wedding(t, two=True):
    v = V[t]; o = sky_(t, False) + "".join(C((i*97) % 640, (i*43) % 150, 1.4, "#FFF") for i in range(40)); mg, mg2 = "#FF9D2E", "#FFC23D"; dr = {"vice": "#D62F6D", "sky": "#C8412F", "fl": "#8E2F22"}[t]
    o += R(0, 326, 640, 80, 0, dk(dr, .55)) + P("M150,326 H490 L560,400 H80Z", dk(dr, .2)) + E(320, 330, 260, 12, "#000", 'opacity=".25"')
    o += "".join(R(x, 86, 18, 246, 4, "#FFE7B8") + "".join(C(x+9, y, 9, mg if (y//16) % 2 else mg2) for y in range(100, 326, 16)) for x in (104, 518)) + P("M84,92 Q320,-26 556,92 L540,112 Q320,22 100,112Z", "#FFE7B8")
    o += P("M112,108 Q150,190 118,300 Q176,220 214,72Z", dr) + P("M528,108 Q490,190 522,300 Q464,220 426,72Z", dr) + "".join(S(f"M{x},{y0} V{y0+l}", mg, 3, 'opacity=".7"') + "".join(C(x, y0+j, 6, mg if (j//12) % 2 else mg2) for j in range(0, l, 12)) for x, y0, l in ((236, 58, 62), (276, 48, 44), (320, 44, 34), (364, 48, 44), (404, 58, 62)))
    o += lights(640, 22) + "".join(E(x, 372, 14, 6, "#A9583A") + f'<g class="flick">{P(f"M{x},352 q7,9 0,16 q-7,-7 0,-16z", "#FFD04A")}</g>' for x in (40, 96, 544, 600))
    def pagdi(cx, cy, k): return f'<g transform="translate({cx} {cy}) scale({k})">' + P("M-60,4 C-70,-44 -34,-74 2,-74 C40,-74 72,-42 60,4 Q0,-26 -60,4Z", dr) + S("M-56,-8 Q-10,-50 50,-46 M-46,-36 Q-6,-66 34,-64 M-30,-6 Q16,-34 62,-22", mg2, 5) + P("M34,-60 q30,-34 14,-62 q-26,14 -28,54z", mg2) + C(30, -44, 8, "#7DE6F2") + '</g>'
    xm, xw = (138, 322) if two else (232, 0); s1 = 262/320
    o += ch(MAN[t], xm, 372, 262, "dance", "happy", cls="hop", mouth="open").replace("</g>", "</g>", 1)
    o += f'<g class="hop">{pagdi(xm+100*s1, 372-307*s1+66*s1, .88)}{S(f"M{xm+66},{252} Q{xm+80},{276} {xm+72},{330} M{xm+108},{252} Q{xm+96},{278} {xm+104},{330}", mg2, 9)}</g>'
    if two: o += ch(WOM[t], xw, 372, 250, "cheer", "heart", cls="hop") + f'<g class="hop">{"".join(C(xw+80+26*math.cos(a), 372-307*.78+56+18*math.sin(a)-10, 7, "#FFF" if i % 2 else mg) for i, a in enumerate(k*math.pi/4 for k in range(4, 9)))}</g>'
    return o + "".join(f'<g class="drop" {dly(i*.4)}>{E((i*83+40) % 640, (i*59) % 240+40, 5, 3.4, (mg, "#FF6A9A", mg2)[i % 3])}</g>' for i in range(14))
def s_con(t, two=True):
    v = V[t]; cols = (v["a"], v["b"], v["d"]) if t != "fl" else ("#C8412F", "#3F8274", "#E7A85A"); wall = {"vice": "#2B1656", "sky": "#0F3A50", "fl": "#33261B"}[t]
    o = R(0, 0, 640, 330, 0, wall) + R(0, 326, 640, 80, 0, dk(wall, .35)) + "".join(S(f"M{x},0 L{x+80},54 L{x+160},0", lt(wall, .16), 5) for x in range(0, 640, 160)) + S("M0,54 H640", lt(wall, .16), 5)
    def burst(cx, cy, r1, r2, c, txt, sz): return P("M" + " L".join(f"{cx+(r1 if i % 2 else r2)*1.25*math.cos(i*math.pi/11):.1f},{cy+(r1 if i % 2 else r2)*math.sin(i*math.pi/11):.1f}" for i in range(22)) + "Z", c, 'stroke="#17131C" stroke-width="5" stroke-linejoin="round"') + f'<text x="{cx}" y="{cy+sz*.36:.0f}" text-anchor="middle" font-family="Anton" font-size="{sz}" fill="#17131C">{txt}</text>'
    bn = lambda x, c, g: R(x, 54, 74, 142, 3, c) + P(f"M{x},196 L{x+37},176 L{x+74},196Z", wall) + g
    o += bn(30, cols[0], P("M67,86 l9,20 22,2 -17,15 5,22 -19,-12 -19,12 5,-22 -17,-15 22,-2z", "#FFF")) + bn(536, cols[2], P("M582,82 L552,126 H572 L562,164 L598,114 H576Z", "#17131C"))
    o += f'<g class="bob">{burst(320, 92, 74, 52, "#FFD04A", "WOW!", 44)}</g>' + f'<g class="bob" {dly(.8)}>{burst(196, 128, 40, 28, "#FFF", "ZAP", 24)}</g>'
    o += "".join(R(x, 262, 150, 74, 4, c) + R(x-6, 254, 162, 12, 3, lt(c, .25)) + "".join(R(x+10+i*28, 214+((i*7) % 3)*3, 23, 40, 2, cols[(i+j) % 3], 'stroke="#17131C" stroke-width="2"') + C(x+21+i*28, 234, 6, "#FFF") for i in range(5)) for j, (x, c) in enumerate(((-26, dk(cols[1], .25)), (520, dk(cols[0], .25)))))
    # fellow visitors in home-made costumes
    o += f'<g class="hop">{R(118, 224, 56, 50, 8, "#B9C4CC")}{R(128, 236, 36, 16, 5, "#17131C")}{C(138, 244, 4, "#5CE0A4")}{C(154, 244, 4, "#5CE0A4")}{S("M146,224 V208", "#8C8794", 4)}{C(146, 206, 6, "#FF6B6B")}{R(112, 278, 68, 66, 8, "#9AA8B2")}{R(126, 292, 40, 24, 4, "#5BE3FF")}{R(122, 342, 16, 28, 3, "#7A8790")}{R(154, 342, 16, 28, 3, "#7A8790")}</g>'
    o += f'<g class="hop" {dly(.5)}>{C(500, 258, 22, "#C48A5E")}{S("M491,257 q4,-5 8,0 M503,257 q4,-5 8,0 M494,267 q6,6 13,0", "#2A1420", 3)}{P("M464,246 L502,168 L538,246Z", "#5A3BA8")}{P("M494,206 l3,7 8,1 -6,5 2,8 -7,-4 -7,4 2,-8 -6,-5 8,-1z", "#FFD04A")}{P("M478,280 H522 L540,370 H460Z", "#5A3BA8")}{S("M534,372 V236", "#8E4A2C", 6)}{C(534, 230, 9, "#7DE6F2")}</g>'
    cape = lambda x, w, h, c: f'<g class="sway">{P(f"M{x-w*.34},{h} H{x+w*.34} Q{x+w*.62},{h+70} {x+w*.78},{h+122} Q{x},{h+100} {x-w*.78},{h+122} Q{x-w*.62},{h+70} {x-w*.34},{h}Z", c)}</g>'
    xm = 176 if two else 236
    o += cape(xm+84, 96, 246, "#E4304A") + ch(MAN[t], xm, 372, 262, "cool", "star", mouth="open", cls="bob") + S(f"M{xm+58},250 Q{xm+83},266 {xm+108},250", "#E4304A", 8) + C(xm+83, 259, 6, "#FFD04A")
    if two:
        o += cape(410, 90, 250, "#2F6FB0") + ch(WOM[t], 330, 372, 252, "cheer", "happy", cls="hop") + S("M386,254 Q410,268 434,254", "#2F6FB0", 8) + C(410, 262, 6, "#FFD04A")
    return o
CSS_T = "@keyframes jog{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)} }.jog{animation:jog .5s ease-in-out infinite}@keyframes rock{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)} }.rock{animation:rock 4s ease-in-out infinite;transform-origin:320px 340px}@keyframes hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)} }.hop{animation:hop .8s ease-in-out infinite}"
KINDS = [("Flight", s_plane), ("Train", s_train), ("Bus", s_bus), ("Road trip", s_car), ("Ferry", s_ferry), ("Two-wheeler", s_scooter), ("Cinema", s_cinema), ("Concert or show", s_concert), ("Dinner out", s_dinner), ("With friends", s_party), ("Packing", s_pack), ("Gym", s_gym), ("Wedding", s_wedding), ("Comic con", s_con)]
if __name__ == "__main__":
    import final, prev
    h = "".join("".join(frame(f(t, i < 3), 640, 400, 340, 212, 12, "float:left;margin:3px") for j, t in enumerate(("vice", "sky", "fl"))) + "" for i, (n, f) in enumerate(KINDS[-3:]*2))
    prev.show(f'<style>{CSS}{CSS_T}</style><div style="width:2090px">{h}</div>', 2090, 660, "/tmp/flchk/trips.png")

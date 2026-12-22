"""Moments: things the characters do, in and out of the room. 640 x 400 units."""
from world import *
RM = {"vice": dict(wall="#3A1D63", wall2="#5B2A86", floor="#22123F", wood="#FF9A5E", soft="#FF4F8B", soft2="#C92E70", lamp="#FFD98A", rug="#2FC7B5"),
      "sky": dict(wall="#123E50", wall2="#1B5A70", floor="#0A2530", wood="#C98A5B", soft="#1FA9C6", soft2="#137C95", lamp="#FFE2AE", rug="#E4304A"),
      "fl": dict(wall="#2F231A", wall2="#4A3625", floor="#17110D", wood="#8A5A33", soft="#7E3B22", soft2="#5A2816", lamp="#FFCB7A", rug="#3F8274")}
def window(t, x, y, w, h, night=False):
    u = uid("w"); kw = {} if t == "sky" else dict(night=night)
    return f'<defs><clipPath id="{u}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{10 if t == "vice" else 3}"/></clipPath></defs><g clip-path="url(#{u})"><g transform="translate({x-40} {y-20}) scale({(h+26)/360:.3f})">{WORLD[t](760, eggs=True, **kw)}</g></g>' + f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{10 if t == "vice" else 3}" fill="none" stroke="{lt(RM[t]["wall2"], .25)}" stroke-width="7"/>' + S(f"M{x+w/2},{y} v{h}", lt(RM[t]["wall2"], .25), 4)
def lamp(t, x, y, h=170):
    m = RM[t]; dg, g = rad([(0, m["lamp"]), (1, "rgba(255,217,138,0)")], .5, .5, .5)
    return f'{dg}<g class="flick" opacity=".5">{C(x, y-h, 90, g, chr(111)+"pacity=" + chr(34) + ".55" + chr(34))}</g>' + S(f"M{x},{y} V{y-h}", dk(m["wood"], .3), 5) + E(x, y, 20, 5, dk(m["wood"], .3)) + P(f"M{x-20},{y-h-22} H{x+20} L{x+30},{y-h+14} H{x-30}Z", m["lamp"])
def plant(x, y, c="#2E9C6B"): return "".join(P(f"M{x},{y-26} Q{x+dx*.3},{y-26+dy*.9} {x+dx},{y-26+dy} Q{x+dx*.7},{y-26+dy*.3} {x},{y-26}Z", c if i % 2 else lt(c, .18)) for i, (dx, dy) in enumerate(((-34, -44), (34, -50), (-12, -72), (16, -70), (-44, -14), (44, -18)))) + P(f"M{x-18},{y-28} H{x+18} L{x+13},{y} H{x-13}Z", "#E98A5B")
def shelf(t, x, y):
    m = RM[t]; o = R(x, y, 120, 7, 2, m["wood"]) + "".join(R(x+8+i*11, y-h, 9, h, 1.5, c) for i, (h, c) in enumerate(((34, "#FF7A8A"), (40, "#FFD04A"), (30, "#2FC7B5"), (38, "#F1ECE4"), (28, "#7C5CFF"))))
    egg = {"vice": T(flamingo(), x+92, y, sc=.62), "sky": T(R(-13, -18, 26, 18, 4, "#17202A") + C(0, -9, 7, "#5BE3FF") + C(0, -9, 3, "#0A1A22") + R(-8, -23, 12, 6, 2, "#17202A"), x+92, y), "fl": T(P("M-9,-26 H9 L0,-13Z", "#EAF4F0", 'opacity=".9"') + P("M-6,-23 H6 L0,-14Z", "#E7A85A") + S("M0,-13 V-2 M-7,-1 H7", "#EAF4F0", 2) + C(5, -27, 3, "#7E9B3A"), x+92, y)}[t]
    return o + egg
def room(t, night=False, wx=196):
    m = RM[t]; d, g = lin([(0, m["wall"]), (1, m["wall2"])]); o = d + R(0, 0, 640, 330, 0, g) + window(t, wx, 44, 250, 170, night) + R(0, 326, 640, 80, 0, m["floor"]) + R(0, 322, 640, 6, 0, lt(m["wall2"], .12)) + E(320, 364, 250, 24, m["rug"], 'opacity=".45"')
    if t == "sky": o += f'<g transform="translate(640 0) scale(-1 1)">{web(90)}</g>'
    return o
def sofa(t, x, w, y=364):
    m = RM[t]; return R(x, y-128, w, 110, 22, m["soft2"]) + "".join(R(x+16+i*(w-32)/2, y-122, (w-32)/2-6, 90, 16, m["soft"]) for i in range(2)), R(x-8, y-54, w+16, 44, 16, m["soft"]) + R(x-22, y-84, 40, 76, 17, lt(m["soft"], .08)) + R(x+w-18, y-84, 40, 76, 17, lt(m["soft"], .08)) + R(x-6, y-10, 12, 10, 3, m["wood"]) + R(x+w-6, y-10, 12, 10, 3, m["wood"])
def a_work(t, c=None):
    c = c or MAN[t]; m = RM[t]
    desk = R(120, 268, 400, 14, 5, m["wood"]) + R(140, 282, 12, 80, 3, dk(m["wood"], .3)) + R(488, 282, 12, 80, 3, dk(m["wood"], .3)) + R(152, 282, 336, 34, 3, dk(m["wood"], .2))
    lap = P("M270,268 L262,206 Q262,200 268,200 H372 Q378,200 378,206 L370,268Z", "#D7DBE4") + C(320, 234, 8, m["soft"])
    mug = R(422, 246, 22, 22, 4, m["soft"]) + S("M444,252 q10,5 0,11", m["soft"], 4) + S("M428,240 q-4,-8 1,-14 M438,240 q-4,-8 1,-14", "#FFF", 2.5, 'opacity=".5" class="bob"')
    return room(t) + shelf(t, 30, 150) + lamp(t, 580, 358) + ch(c, 222, 352, 250, "slump", "ring", mouth="flat", cls="bob", shadow=False) + desk + lap + mug + "".join(R(170-i*2, 260-i*8, 52, 8, 2, x) for i, x in enumerate(("#FFD04A", "#2FC7B5", "#FF7A8A")))
def a_read(t, c=None, win=True):
    c = c or MAN[t]; m = RM[t]; x = 210
    back = R(x, 176, 220, 178, 44, m["soft2"]) + R(x+22, 194, 176, 120, 30, m["soft"]); front = R(x+30, 300, 160, 46, 14, lt(m["soft"], .06)) + R(x-20, 246, 54, 108, 25, m["soft"]) + R(x+186, 246, 54, 108, 25, m["soft"])
    book = P("M320,246 Q296,236 268,242 V286 Q296,280 320,290Z", "#FFD04A") + P("M320,246 Q344,236 372,242 V286 Q344,280 320,290Z", "#E9A63A") + C(294, 264, 9, "#FFF1DC") + C(268, 268, 9, L.W[c]["skin"]) + C(372, 268, 9, L.W[c]["skin"])
    return (room(t, True, 40) if win else room(t, True, -3000)) + shelf(t, 470, 150) + lamp(t, 536, 356, 190) + back + ch(c, 222, 374, 250, "slump", "side", shadow=False, legs=False) + front + book + plant(120, 356)
def a_game(t, c=None):
    c = c or MAN[t]; m = RM[t]; b, f = sofa(t, 180, 280)
    pad = P("M284,268 Q320,256 356,268 Q370,276 368,296 Q360,304 350,292 H290 Q280,304 272,296 Q270,276 284,268Z", "#F4F6FA") + C(300, 278, 5, "#120A24") + C(340, 278, 5, m["soft"]) + C(274, 284, 9, L.W[c]["skin"]) + C(366, 284, 9, L.W[c]["skin"])
    dg, gl = rad([(0, "#7DE6F2"), (1, "rgba(125,230,242,0)")], .5, .5, .5)
    return room(t, True) + shelf(t, 30, 214) + plant(580, 352) + b + ch(c, 222, 372, 250, "slump", "play", mouth="open", cls="bob", shadow=False, legs=False) + f + pad + dg + f'<g class="flick">{E(320, 340, 300, 150, gl, "opacity=" + chr(34) + ".35" + chr(34))}</g>' + R(230, 384, 180, 30, 4, "#0B0912") + R(236, 390, 168, 30, 2, "#7DE6F2")
def a_sleep(t, c=None):
    c = c or MAN[t]; m = RM[t]
    bed = R(80, 190, 26, 160, 10, m["wood"]) + R(90, 280, 470, 66, 14, dk(m["wood"], .25)) + R(98, 262, 456, 40, 16, "#F1ECE4") + R(108, 226, 130, 54, 24, "#FFFFFF")
    head = f'<g transform="translate(118 344) rotate(-84) scale(.72)">{L.fig(c, "stand", "sleep", shadow=False, legs=False, mouth="flat")}</g>'
    zz = "".join(f'<g class="rise" {dly(i)}><text x="{250+i*22}" y="{170-i*16}" font-family="{FONT[t]}" font-size="{26+i*6}" fill="#FFF1DC">z</text></g>' for i in range(3))
    bl = P("M236,262 Q250,226 320,232 Q440,214 560,250 V322 Q400,334 232,318 Q224,288 236,262Z", m["soft"]) + P("M236,262 Q250,226 292,231 Q262,262 270,320 L232,318 Q224,288 236,262Z", lt(m["soft"], .25))
    return room(t, True, 300) + R(0, 0, 640, 330, 0, "#07061A", 'opacity=".42"') + bed + head + bl + zz + R(570, 290, 50, 66, 4, m["wood"]) + R(580, 250, 30, 40, 6, m["lamp"], 'opacity=".9" class="flick"')
FONT = {"vice": "Anton", "sky": "Saira", "fl": "Rajdhani"}
def lights(w, y=40):
    o = ""
    for i in range(int(w // 160) + 1):
        x = i*160 - 20; o += S(f"M{x},{y} Q{x+80},{y+44} {x+160},{y}", "#FFF1DC", 1.6, 'opacity=".5"') + "".join(f'<g class="blink" {dly((i*3+k)*.4)}>{C(x+16+k*32, y+4+[10, 20, 21, 12, 1][k], 5, ("#FFD98A", "#FF7FB0", "#7DE6F2", "#FFD98A", "#B9FF7A")[k])}</g>' for k in range(5))
    return o
def heart(x, y, s, c="#FF5C8A", d=0): return f'<g class="rise" {dly(d)}>{T(P("M0,10 C-16,-2 -9,-14 0,-6 C9,-14 16,-2 0,10Z", c), x, y, sc=s)}</g>'
def fireworks(w): return "".join(f'<g class="blink" {dly(i*.7)}>' + "".join(S(f"M{x+math.cos(a)*r*.35:.0f},{y+math.sin(a)*r*.35:.0f} L{x+math.cos(a)*r:.0f},{y+math.sin(a)*r:.0f}", c, 3) for a in [k*math.pi/6 for k in range(12)]) + '</g>' for i, (x, y, r, c) in enumerate(((w*.17, 150, 40, "#FFD04A"), (w*.86, 170, 46, "#7DE6F2"), (w*.66, 96, 28, "#FF7FB0"))))
def pair(t, cx, y, h, moods=("happy", "heart"), pose=("dl", "dl2"), gap=.36):
    s = h/320; g = 200*s*gap
    return f'<g class="swayb">{ch(MAN[t], cx-g-100*s, y, h, pose[0], moods[0], tilt=4)}{ch(WOM[t], cx+g-100*s, y, h*.97, pose[1], moods[1], tilt=4, flip=True)}</g>'
def d_date(t, w=640, cx=None, h=225):
    cx = cx or w*.5; y = 372 if t != "sky" else 362
    base = WORLD[t](w) if t == "sky" else WORLD[t](w, night=True)
    table = lambda x: P(f"M{x-34},{y-58} H{x+34} L{x+26},{y-4} H{x-26}Z", "#FFF7EA") + E(x, y-58, 38, 8, "#FFFFFF") + R(x-2, y-82, 4, 22, 2, "#FFF1DC") + f'<g class="flick">{P(f"M{x},{y-98} q8,9 0,16 q-8,-7 0,-16z", "#FFB347")}</g>' + P(f"M{x+12},{y-80} h12 l-6,9z", "#FF7FB0") + S(f"M{x+18},{y-71} v9", "#FFF", 2) + P(f"M{x-24},{y-80} h12 l-6,9z", "#FF7FB0") + S(f"M{x-18},{y-71} v9", "#FFF", 2)
    return base + fireworks(w) + lights(w, 34) + (table(cx+170) if w > 520 else "") + pair(t, cx, y, h) + heart(cx-10, y-h*.98, 1.6) + heart(cx+34, y-h*.9, 1.1, "#FFB3CC", 1) + heart(cx-44, y-h*.86, 1, "#FF8FB3", 2)
def bigscreen(x, y, w, h, t):
    m = RM[t]; dg, gl = rad([(0, "#FFF"), (1, "rgba(255,255,255,0)")], .5, .5, .5)
    pic = {"vice": R(x, y, w, h, 3, "#FFE7C2") + P(f"M{x},{y+h} L{x+w*.3},{y+h*.42} L{x+w*.5},{y+h*.7} L{x+w*.72},{y+h*.3} L{x+w},{y+h}Z", "#FF7A6B") + C(x+w*.5, y+h*.3, h*.13, "#E24C93"),
           "sky": R(x, y, w, h, 3, "#D8F6FF") + "".join(R(x+w*a, y+h*(1-b), w*.13, h*b, 0, "#1B6E8A") for a, b in ((.04, .5), (.2, .7), (.36, .4), (.52, .84), (.68, .55), (.84, .66))) + C(x+w*.3, y+h*.22, h*.1, "#FF6B7D"),
           "fl": R(x, y, w, h, 3, "#F6E7CC") + P(f"M{x},{y+h} V{y+h*.7} Q{x+w*.3},{y+h*.5} {x+w*.5},{y+h*.72} T{x+w},{y+h*.6} V{y+h}Z", "#8E5A2C") + T(coupe("#5A2816"), x+w*.3, y+h*.9, sc=w*.0022)}[t]
    return f'<g class="flick">{E(x+w/2, y+h/2, w*.95, h*1.05, gl, "opacity=" + chr(34) + ".28" + chr(34))}</g>{dg}' + R(x-6, y-6, w+12, h+12, 5, "#0B0912") + pic + S(f"M{x+20},{y+h+6} V{y+h+60} M{x+w-20},{y+h+6} V{y+h+60}", "#0B0912", 6)
def popcorn(x, y): return P(f"M{x-15},{y-26} H{x+15} L{x+11},{y} H{x-11}Z", "#FFF") + "".join(R(x-10+i*8, y-26, 4, 26, 0, "#E4304A") for i in range(3)) + "".join(C(x+a, y-28+b, 6, "#FFE9A8") for a, b in ((-10, 0), (-2, -5), (7, -3), (12, 1), (3, 1)))
def d_movie(t, w=640):
    y = 372; base = WORLD[t](w) if t == "sky" else WORLD[t](w, night=True)
    o = base + R(0, 0, w, 400, 0, "#07061A", 'opacity=".38"') + bigscreen(w*.56, 96, w*.36, w*.2, t)
    m = MAN[t]; f = WOM[t]
    if t in ("vice", "fl"):
        car = convertible("#FF4F8B").replace('fill="#FFE9A8" opacity=".22"', 'fill="none"') if t == "vice" else P("M4,-20 Q4,-40 30,-42 L70,-44 L84,-38 H136 L150,-44 Q196,-42 206,-28 L207,-16 Q206,-10 196,-10 H12 Q4,-10 4,-20Z", "#D9DCDD") + S("M10,-26 H200", "#FFF", 2) + P("M136,-42 L150,-66 L154,-65 L147,-42Z", "#2A221B") + C(46, -13, 14, "#0E0B09") + C(46, -13, 7, "#C9B8A2") + C(162, -13, 14, "#0E0B09") + C(162, -13, 7, "#C9B8A2")
        return o + ch(f, w*.13, y+4, 190, "slump", "heart", shadow=False, legs=False, cls="bob") + ch(m, w*.27, y+4, 192, "slump", "play", shadow=False, legs=False) + T(car, w*.08, y+12, sc=1.5)+ popcorn(w*.4, y-52)
    b, fr = sofa("sky", w*.1, w*.42, y+4)
    return o + b + ch(f, w*.14, y+6, 200, "slump", "heart", shadow=False, legs=False, cls="bob") + ch(m, w*.3, y+6, 204, "slump", "play", shadow=False, legs=False) + fr + popcorn(w*.32, y-44)
def d_apart(t, w=640):
    a, b = uid("a"), uid("b"); m = RM[t]; hw = w/2; dx = (hw-320)/2; wide = w > 700
    def half(c, mood, sh):
        x = dx + (dx if sh and wide else 0); bk, fr = sofa(t, 40, 240)
        return R(0, 0, hw+40, 330, 0, m["wall"] if sh else m["wall2"]) + ("" if sh and wide else window(t, dx+90, 30, 140, 110, True)) + R(0, 326, hw+40, 80, 0, m["floor"]) + T(bk + ch(c, 74, 352, 225, "slump", mood, shadow=False, legs=False, cls="bob") + fr + popcorn(158, 318), x, 0) + f'<g class="flick">{R(0, 0, hw+40, 400, 0, "#7DE6F2", "opacity=" + chr(34) + ".14" + chr(34))}</g>'
    return f'<defs><clipPath id="{a}"><path d="M0,0 H{hw+16} L{hw-22},400 H0Z"/></clipPath><clipPath id="{b}"><path d="M{hw+26},0 H{w} V400 H{hw-12}Z"/></clipPath></defs>' + R(0, 0, w, 400, 0, "#FFF1DC") + f'<g clip-path="url(#{a})">{half(MAN[t], "play", True)}</g><g clip-path="url(#{b})">{T(half(WOM[t], "heart", False), hw-10, 0)}</g>' + C(hw+2, 200, 25, "#FF5C8A") + T(P("M0,10 C-16,-2 -9,-14 0,-6 C9,-14 16,-2 0,10Z", "#FFF"), hw+2, 202, sc=1.5)
def h_home(t, w=640, cx=.42, h=190, mood="open", cam=True, eggs=True):
    y = 386 if t != "sky" else 360
    return WORLD[t](w) + (PASS[t]() if eggs else "") + walker(MAN[t], w*cx-h*.31, y, h, mood)
def h_peek(t, w=640, cx=.42, h=190, always=False):
    y = 386 if t != "sky" else 360; s = h/320
    p = f'<g class="{"" if always else "peek"}">{T(L.fig(WOM[t], "wave", "wink", shadow=False), w-118*s, y-307*s, sc=s, rot=-9, ox=100, oy=300)}</g>'
    return WORLD[t](w) + walker(MAN[t], w*cx-h*.31, y, h, "side" if always else "open") + p

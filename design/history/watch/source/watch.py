"""Watch faces: 450 x 450 round, Watch6 Classic. Each face(t, mode) -> svg inner. mode: '', 'dim', 'date'"""
import sys, final
from boards import *
import boards2 as B2
from rooms import *
F_ = FONT; SZ = {"vice": 1, "sky": .8, "fl": 1.02}; AC = {"vice": "#FF6FA8", "sky": "#45D7F5", "fl": "#F0B45F"}; AC2 = {"vice": "#FFC23D", "sky": "#FF8C93", "fl": "#FFF1DC"}
DK = {"vice": "#1B1038", "sky": "#07202C", "fl": "#17110C"}
TM = {"vice": ("18", "24"), "sky": ("21", "40"), "fl": ("07", "45")}
def tx(t, s, x, y, z, c="#FFF", f=None, a="middle", ex="", w=700): f = f or F_[t]; z = z*SZ[t] if f != "Inter" else z; return f'<text x="{x}" y="{y}" text-anchor="{a}" font-family="{f}" font-weight="{400 if f == "Anton" else w}" font-size="{z:.0f}" fill="{c}" {ex}>{s}</text>'
def it(s, x, y, z=25, c="#FFF", a="middle", w=600): return tx("vice", s, x, y, z, c, "Inter", a, w=w)
def shoe(x, y, c): return P(f"M{x-11},{y+7} V{y-7} q5,4 9,1 q4,8 13,8 q3,0 3,5Z", c)
def batt(x, y, c, f=.72): return R(x-13, y-7, 23, 14, 4, "none", f'stroke="{c}" stroke-width="2.6"') + R(x-10, y-4, 17*f, 8, 1.5, c) + R(x+11.5, y-3, 3, 6, 1.5, c)
def info(y, c="#FFF", dx=62, steps="6,240", b="72"): return shoe(225-dx-43, y-8, c) + it(steps, 225-dx+14, y, 24, c) + batt(225+dx-14, y-9, c) + it(b, 225+dx+22, y, 24, c)
def ring(f, r, w, c, bg="rgba(255,255,255,.2)", a0=0, span=360):
    q = 2*math.pi*r; ln = q*span/360; b = f'transform="rotate({a0-90} 225 225)" stroke-linecap="round"'
    return "".join(f'<circle cx="225" cy="225" r="{r}" fill="none" stroke="{cc}" stroke-width="{w}" stroke-dasharray="{ln*ff:.1f} {q:.1f}" {b}/>' for cc, ff in ((bg, 1), (c, f)))
def sub(inner, x, y, w, h, vb): return f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="{vb}" preserveAspectRatio="xMidYMax slice">{inner}</svg>'
def scr(y0, y1, c, a0, a1): d, g = lin([(0, f"rgba({c},{a0})"), (1, f"rgba({c},{a1})")]); return d + R(0, y0, 450, y1-y0, 0, g)
def skyfill(t, night):
    st = {"vice": [(0, "#1C0F45"), (.35, "#7A2D9C"), (.62, "#E9508F"), (.85, "#FF9A5E")], "sky": [(0, "#050E17"), (.5, "#0B3A52"), (1, "#127A93")], "fl": [(0, "#2A1D14"), (.35, "#8E5A2C"), (.65, "#F0B667"), (1, "#FFE3B0")]}[t]
    if night: st = {"vice": [(0, "#0B0A24"), (.6, "#2B1656"), (1, "#9C3787")], "sky": st, "fl": [(0, "#0B0907"), (.6, "#2A1E15"), (1, "#8E5A2C")]}[t]
    d, g = lin(st); return d + R(0, 0, 450, 450, 0, g) + (stars() if night or t == "sky" else "")
def stars(n=26): return "".join(C((i*173+31) % 450, (i*61+17) % 210, 1.2+(i % 3)*.5, "#FFF", 'opacity=".8"') for i in range(n))
def sleeper(t, x, y, h, op=.8): return f'<g opacity="{op}">{ch(MAN[t], x, y, h, "stand", "sleep", shadow=False, legs=False, mouth="flat")}</g>'
def zz(t, x, y, c="#9A93B8", s=1): return "".join(f'<g class="rise" {dly(i)}>{tx(t, "z", x+i*15*s, y-i*14*s, (20+i*5)*s, c)}</g>' for i in range(3))
# ---------------- 1 Little planet
def f_planet(t, m=""):
    cx, cy, r = 225, 394, 218; H_, M_ = TM[t]
    if m == "dim":
        o = R(0, 0, 450, 450, 0, "#000") + f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{AC[t]}" stroke-width="3" opacity=".75"/>'
        o += f'<g transform="translate(262 152) rotate(-82) scale(.33)" opacity=".75">{L.fig(MAN[t], "stand", "sleep", shadow=False, mouth="flat")}</g>'.replace("translate(262 152)", "translate(174 198)") + zz(t, 196, 130)
        return o + tx(t, f"{H_}:{M_}", 225, 332, 114, "#CFC9DE") + it("Tue 22 Dec", 225, 376, 26, "#8F88A6")
    def on(a, s, k=1): return f'<g transform="rotate({a} {cx} {cy}) translate({cx} {cy-r+5}) scale({k})">{s}</g>'
    hb = lambda *a: f'<g transform="translate({-a[0]/2} -326)">{hotel(0, *a)}</g>'; bb = lambda w, h, s, c="#1D627C", l="#FFD98A": f'<g transform="translate({-w/2} 0)">{bldg(0, w, h, c, l, 0, s).replace(f"height={chr(34)}{h+80}{chr(34)}", f"height={chr(34)}{h}{chr(34)}")}</g>'
    if t == "vice": it_ = [(24, palm(0, 0, 92)), (41, hb(74, 74, "#FF8FA8", "#7DF3FF")), (60, palm(0, 0, 76)), (-24, T(flamingo(), 0, 0)), (-41, hb(80, 60, "#7CE0D3", "#FF4F8B")), (-60, palm(0, 0, 84)), (84, T(gator(), 0, 0, sc=.8)), (104, hb(74, 86, "#FFC07A", "#FF4F8B")), (128, palm(0, 0, 90)), (150, tower_egg(0, 0)), (176, hb(84, 70, "#FF8FA8", "#7DF3FF")), (200, palm(0, 0, 96)), (222, T(convertible(), -80, 6, sc=.8)), (246, hb(74, 80, "#7CE0D3", "#FFC23D")), (-88, palm(0, 0, 92))]
    elif t == "sky": it_ = [(22, tank(0, 0)), (35, bb(48, 74, 1)), (51, bb(62, 56, 3, l="#59DFF5")), (66, bb(44, 90, 2)), (-22, T(pigeon(), 0, 0)), (-37, bb(58, 66, 5, l="#59DFF5")), (-54, bb(46, 92, 4)), (-70, tank(0, 0)), (84, bb(60, 60, 6)), (104, bb(50, 96, 7)), (124, tank(0, 0)), (142, bb(64, 70, 2)), (164, bb(46, 100, 3)), (186, bb(60, 58, 9)), (208, tank(0, 0)), (228, bb(52, 88, 1)), (250, bb(60, 66, 4)), (-90, bb(52, 80, 8))]
    else: it_ = [(22, cypress(0, 0, 84)), (45, T(casino(0, 0), -72, 0, sc=.76)), (68, pine(0, 0, 80)), (-22, T(case(), 0, 0)), (-36, pine(0, 0, 88)), (-52, cypress(0, 0, 90)), (-60, cypress(0, 0, 70)), (88, cypress(0, 0, 84)), (108, pine(0, 0, 90)), (135, T(coupe(), -80, 4, sc=.8)), (160, cypress(0, 0, 90)), (185, T(casino(0, 0), -72, 0, sc=.76)), (212, pine(0, 0, 90)), (240, cypress(0, 0, 80)), (262, pine(0, 0, 84))]
    d, g = lin({"vice": [(0, "#4A2A80"), (.5, "#24134A")], "sky": [(0, "#1C5468"), (.5, "#0A2530")], "fl": [(0, "#4C3A2A"), (.5, "#1D1611")]}[t])
    sun = {"vice": ("#FFE08A", 78, 118, 34), "sky": ("#EAFBFF", 356, 92, 28), "fl": ("#FFF7E2", 92, 130, 30)}[t]
    dg, gl = rad([(0, sun[0]), (.4, sun[0]), (1, "rgba(255,255,255,0)")], .5, .5, .5); night = m == "date"
    o = skyfill(t, night) + dg + (C(sun[1], sun[2], sun[3]*2, gl, 'opacity=".45"') + C(sun[1], sun[2], sun[3], sun[0]) if not night else C(352, 96, 26, "#FFF1DC")) + (fireworks(450) if night else "")
    edge = {"vice": "#FFC98A", "sky": "#2E9DB8", "fl": "#E7A85A"}[t]
    o += f'<g class="turn">{C(cx, cy, r+30, "none")}{"".join(on(a, s, .9) for a, s in it_)}</g>' + d + C(cx, cy, r, g) + f'<circle cx="{cx}" cy="{cy}" r="{r-5}" fill="none" stroke="{edge}" stroke-width="5"/>'
    o += (walker(MAN[t], 172, 186, 146) if not night else f'<g transform="translate(-95 0)">{pair(t, 320, 183, 146)}</g>' + heart(222, 40, 1.3) + heart(250, 52, .9, "#FFB3CC", 1))
    return o + tx(t, f"{H_}:{M_}", 225, 320, 114, "#FFF") + it("Tue 22 Dec" if not night else "Date day", 225, 362, 28, AC2[t]) + info(402, "#FFF")
# ---------------- 2 In his glasses
def f_specs(t, m=""):
    who = WOM[t] if m == "date" else MAN[t]; H_, M_ = TM[t]; k = 3.3; x1, x2, y0, rr = 76.6, 127.2, 98.4, 24.4; ox, oy = 225 - (x1+x2)/2*k, 222 - y0*k; X = [ox+x1*k, ox+x2*k]
    if m == "dim":
        fc = C6F[who]; o = R(0, 0, 450, 450, 0, "#000") + "".join(f'<path d="{K.rim_d(fc[0], x, 222, rr*k)}" fill="none" stroke="{fc[1]}" stroke-width="7" opacity=".8"/>' for x in X) + S(f"M{X[0]+rr*k},{214} Q225,196 {X[1]-rr*k},214", fc[1], 7, 'opacity=".8"')
        return o + "".join(tx(t, s, x, 222+z*.36*SZ[t]*(1.08 if t == "vice" else .95), z, "#CFC9DE") for s, x, z in ((H_, X[0], 96), (M_, X[1], 96))) + it("Tue 22 Dec", 225, 362, 26, "#8F88A6")
    bgs = sub(WORLD[t](420, eggs=False, **({"night": m == "date"} if t != "sky" else {})), 0, 0, 450, 450, "0 0 420 400")
    f = f'<g transform="translate({ox:.1f} {oy:.1f}) scale({k})">{L.fig(who, "stand", "none", turn=0, shadow=False, legs=False)}</g>'
    o = bgs + f + scr(320, 450, "8,5,20", 0, .95)
    d, g = lin(L.LENS[t]); 
    z = 84 if m == "date" else 98
    o += "".join(f'<g class="lid">{tx(t, s, x, 222+z*.36*SZ[t]*(1.08 if t == "vice" else .95), z, "#FFF", ex="style=%spaint-order:stroke%s stroke=%srgba(20,8,40,.35)%s stroke-width=%s5%s" % ((chr(34),)*6))}</g>' for s, x in ((H_, X[0]), (M_, X[1])))
    return o + ring(.62, 214, 10, AC2[t], "rgba(255,255,255,.22)", -60, 120).replace("rotate(-150", "rotate(-150") + it("Tue 22" if m != "date" else "Date day", 225, 384, 30, "#FFF") + info(420, "#FFF", 56)
# ---------------- 3 City numbers
def f_city(t, m=""):
    H_, M_ = TM[t]; s = f"{H_}:{M_}"; z = {"vice": 182, "sky": 196, "fl": 176}[t]; y = 262
    if m == "dim": return R(0, 0, 450, 450, 0, "#000") + tx(t, s, 225, y, z, "none", ex=f'stroke="{AC[t]}" stroke-width="3" opacity=".9"') + it("Tue 22 Dec", 225, 322, 26, "#8F88A6") + S("M120,344 H330", AC[t], 3, 'opacity=".5"')
    night = m == "date"; p = uid("p"); u = uid("m"); w = 450
    base = sub(WORLD[t](450, eggs=False, **({"night": night} if t != "sky" else {})), 0, -14, 450, 400, "0 0 450 400") + R(0, 384, 450, 70, 0, {"vice": "#1B1038", "sky": "#0A2530", "fl": "#14100C"}[t])
    d, g = lin({"vice": [(0, "#FFF7EA"), (1, "#FFC2B8")], "sky": [(0, "#F4FDFF"), (1, "#A9E2F2")], "fl": [(0, "#FFF8E6"), (1, "#F2C27A")]}[t]); win = {"vice": "#E0488C", "sky": "#17607A", "fl": "#A5652B"}[t]
    pat = f'<defs><pattern id="{p}" width="13" height="20" patternUnits="userSpaceOnUse"><rect x="3.5" y="5" width="6" height="9" rx="1" fill="{win}" opacity=".34"/></pattern></defs>'
    glow = {"vice": "#FF4F8B", "sky": "#0B2C3B", "fl": "#3A2414"}[t]
    o = base + scr(0, 120, "8,5,20", .55, 0) + pat + d + tx(t, s, 229, y+6, z, glow, ex=f'stroke="{glow}" stroke-width="10" stroke-linejoin="round"') + tx(t, s, 225, y, z, g, ex=f'stroke="{glow}" stroke-width="5" style="paint-order:stroke"') + tx(t, s, 225, y, z, f"url(#{p})")
    if t == "sky": o += T(web(64), 0, 0, 0) if 0 else ""
    fg = {"vice": palm(52, 372, 120) + palm(404, 372, 96), "sky": T(tank(0, 0), 52, 344) + T(pigeon(), 372, 344), "fl": cypress(46, 344, 96) + cypress(64, 344, 70) + pine(402, 344, 92)}[t]
    yy = 372 if t != "sky" else 348
    o += fg + (walker(MAN[t], 178, yy, 128) if not night else f'<g transform="translate(-95 0)">{pair(t, 320, yy, 132)}</g>' + heart(222, yy-128, 1.3))
    return o + scr(360, 450, "8,5,20", 0, .8) + it("Tue 22 Dec" if not night else "Date day", 225, 58, 28, "#FFF") + info(412, "#FFF", 56)
# ---------------- 4 A day with Ro
def f_day(t, m=""):
    H_, M_ = {"vice": ("10", "24"), "sky": ("13", "10"), "fl": ("20", "40")}[t]
    if m == "dim": return R(0, 0, 450, 450, 0, "#000") + tx(t, f"{H_}:{M_}", 225, 176, 108, "#CFC9DE") + it("Tue 22 Dec", 225, 220, 26, "#8F88A6") + f'<g opacity=".62" transform="translate(112 420) rotate(-84) scale(.6)">{L.fig(MAN[t], "stand", "sleep", shadow=False, legs=False, mouth="flat")}</g>' + S("M116,412 H334", AC[t], 4, 'opacity=".6"') + zz(t, 236, 300)
    if m == "date": sc, vb = d_date(t, 450, 225, 215), "0 0 450 400"
    else: sc, vb = {"vice": a_work, "sky": a_read, "fl": a_game}[t](t), {"vice": "120 0 400 400", "sky": "120 0 400 400", "fl": "120 0 400 400"}[t]
    o = R(0, 0, 450, 450, 0, RM[t]["wall"]) + (sub(sc, 0, 78, 450, 372, vb) if m != "date" else sub(sc, 0, 40, 450, 410, vb)) + scr(0, 210, {"vice": "44,20,80", "sky": "6,26,36", "fl": "28,18,12"}[t], .96, 0) + (scr(0, 210, "8,5,20", .8, 0) if m == "date" else "")
    nx = {"vice": "Call the bank, 16:00", "sky": "10 pages to go", "fl": "Movie night, Thu"}[t] if m != "date" else "Coony, 17:00"
    return o + scr(330, 450, "8,5,20", 0, .88) + tx(t, f"{H_}:{M_}", 225, 152 if t == "vice" else 146, 100 if t == "vice" else 112) + it("Tue 22 Dec" if m != "date" else "Date day", 225, 48, 26, AC2[t]) + it(nx, 225, 398, 25) + shoe(190, 422, AC2[t]) + it("6,240", 245, 430, 23, AC2[t])
# ---------------- 5 Road around the day
def topcar(c, glass="#17102B"): return P("M-14,-26 L-34,-84 H34 L14,-26Z", "#FFE9A8", 'opacity=".3"') + R(-15, -28, 30, 56, 11, c) + R(-11, -14, 22, 12, 4, glass) + R(-10, 14, 20, 7, 3, glass) + R(-13, -27, 7, 4, 2, "#FFF4C8") + R(6, -27, 7, 4, 2, "#FFF4C8") + R(-12, 24, 6, 3, 1, "#FF4F6B") + R(6, 24, 6, 3, 1, "#FF4F6B")
def toptrain(): return P("M-10,-34 L-26,-84 H26 L10,-34Z", "#CFF7FF", 'opacity=".3"') + R(-12, -36, 24, 40, 6, "#E8F7FB") + R(-12, 7, 24, 34, 5, "#E8F7FB") + R(-3, -26, 6, 24, 2, "#FF6B7D") + R(-3, 12, 6, 24, 2, "#FF6B7D")
RIDE = {"vice": lambda: topcar("#36C9D9"), "sky": toptrain, "fl": lambda: topcar("#D9DCDD", "#2A221B")}
def f_road(t, m=""):
    H_, M_ = ("10", "24"); an = 312; ro = lambda a, s: f'<g transform="rotate({a} 225 225) translate(225 25)">{s}</g>'
    if m == "dim": return R(0, 0, 450, 450, 0, "#000") + f'<circle cx="225" cy="225" r="200" fill="none" stroke="{AC[t]}" stroke-width="3" stroke-dasharray="14 21.9" opacity=".75"/>' + ro(an, C(0, 0, 11, "#E8E3F2")) + "".join(ro(a, C(0, 0, 6, "#8F88A6")) for a in (30, 120, 225)) + tx(t, f"{H_}:{M_}", 225, 250, 132, "#CFC9DE") + it("Tue 22 Dec", 225, 300, 26, "#8F88A6")
    u = uid("c"); rc = {"vice": "#2A1A4E", "sky": "#0B2C3B", "fl": "#221A14"}[t]; dash = {"vice": "#FFC98A", "sky": "#3FB9D6", "fl": "#E7A85A"}[t]
    y = 372 if t != "sky" else 350; night = m == "date"
    sc = (WORLD[t](450, eggs=False, night=night) if t != "sky" else WORLD[t](450, eggs=False)) + (walker(MAN[t], 176, y, 150) if not night else fireworks(450) + f'<g transform="translate(-95 0)">{pair(t, 320, y, 160)}</g>' + heart(222, 210, 1.5))
    o = R(0, 0, 450, 450, 0, rc) + f'<circle cx="225" cy="225" r="222" fill="none" stroke="{dash}" stroke-width="3" opacity=".6"/><circle cx="225" cy="225" r="200" fill="none" stroke="{dash}" stroke-width="4" stroke-dasharray="20 21.9" stroke-linecap="round"/>'
    o += f'<circle cx="225" cy="225" r="200" fill="none" stroke="#5CE0A4" stroke-width="7" stroke-dasharray="{200*math.radians(an-250):.0f} 2000" transform="rotate(160 225 225)" stroke-linecap="round"/>'
    o += f'<defs><clipPath id="{u}"><circle cx="225" cy="225" r="172"/></clipPath></defs><g clip-path="url(#{u})">{sub(sc, 25, 25, 400, 400, "0 -20 450 440")}{scr(40, 250, "8,5,20", .72, 0)}</g><circle cx="225" cy="225" r="173" fill="none" stroke="{dash}" stroke-width="4"/>'
    dot = lambda a, c, big=0: ro(a, C(0, 0, 15 if big else 11, rc) + C(0, 0, 12 if big else 8, c) + (C(0, 0, 5, rc) if big else ""))
    o += dot(250, "#5CE0A4") + dot(285, "#5CE0A4") + dot(30, AC2[t], 1) + dot(120, "#FFF") + dot(225, "#FFF" if not night else "#FF5C8A") + ro(an, f'<g transform="rotate(90)">{RIDE[t]()}</g>')
    return o + tx(t, f"{H_}:{M_}", 225, 178 if t == "vice" else 172, 92 if t == "vice" else 104) + it("Tue 22 Dec" if not night else "Date day", 225, 84, 23, AC2[t]) + it("Lunch, 13:00" if not night else "Coony, 17:00", 225, 212, 24, "#FFF")
import look as K
_ey = K.eyes
K.eyes = lambda k, *a, **q: "" if k == "none" else _ey(k, *a, **q)
C6F = {c: final.C6[c]["frame"] for c in final.C6}
FACES = [("Little planet", f_planet, "Ro walks on top of his own tiny world, and it turns under him.", "The ground turns, the sun or moon crosses the sky, and he waves when you tap him."),
         ("In his glasses", f_specs, "The time is in his lenses: hours on one side, minutes on the other.", "He blinks when you raise your wrist, then the time appears. On date days it is Ar’s glasses."),
         ("City numbers", f_city, "The time stands in the city like a row of buildings, and Ro walks past it.", "Ro strolls along, palms sway, and the sky changes through the day."),
         ("A day with Ro", f_day, "He does what fits the hour: works, reads, plays, sleeps.", "The scene changes with the time of day, with small movements in each one."),
         ("Round trip", f_road, "Your day is the road round the edge. The car is now, the dots are your plans.", "The car creeps round with the hours. Finished plans turn green.")]
CSSW = "@keyframes turn{to{transform:rotate(-360deg)} }.turn{animation:turn 90s linear infinite;transform-origin:225px 394px}@keyframes lid{0%,90%,100%{transform:scaleY(1)}94%{transform:scaleY(.06)} }.lid{animation:lid 5s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 50%}"
def wsvg(inner, s):
    u = uid("w"); d, g = lin([(0, "#4A4D55"), (.5, "#1A1B20"), (1, "#3A3C44")], 0, 0, 1, 1)
    k = s/518; q = 450*k
    case = f'<svg width="{s}" height="{s}" viewBox="-34 -34 518 518" style="display:block;position:absolute;left:0;top:0">{d}<circle cx="225" cy="225" r="257" fill="{g}"/><circle cx="225" cy="225" r="236" fill="#050507"/>' + "".join(f'<path d="M225,-28 V-17" stroke="#8C8F99" stroke-width="3" transform="rotate({a*30} 225 225)"/>' for a in range(12)) + '</svg>'
    return case + f'<div style="position:absolute;left:{34*k:.1f}px;top:{34*k:.1f}px;width:{q:.1f}px;height:{q:.1f}px;border-radius:50%;overflow:hidden;background:#000"><svg width="{q:.1f}" height="{q:.1f}" viewBox="0 0 450 450" style="display:block">{inner}</svg></div>'
def b_all():
    o = f"<style>{CSSW}</style>" + head("Watch faces: five ideas", "All in Vice Nights so you can compare. Each one also comes in Skyline and First Light, on the boards below.")
    for i, (n, f, a, b) in enumerate(FACES):
        x, y = (48+i*458, 140) if i < 3 else (277+(i-3)*458, 660)
        o += AT(x+14, y, 390, 390, wsvg(f("vice"), 390)) + tt(x+14, y+404, f"{i+1}. {n}", 23, 700, INK, 400) + tt(x+14, y+438, a, 16, wd=390)
    return o
def b_one(i):
    n, f, a, b = FACES[i]
    def go():
        o = f"<style>{CSSW}</style>" + head(f"{i+1}. {n}", a + " " + b)
        for j, (lab, t, m) in enumerate((("Vice Nights", "vice", ""), ("Skyline", "sky", ""), ("First Light", "fl", ""), ("Wrist down", "vice", "dim"), ("Date day", "sky" if i in (0, 2) else "vice" if i in (1, 3) else "fl", "date"))):
            o += AT(48+j*269, 142, 258, 258, wsvg(f(t, m), 258)) + tt(48+j*269, 412, lab, 17, 600, INK, 258, text_align="center")
        return o
    return go
W_ = [("W1All", "Watch faces: five ideas", b_all, 1430, 1190, "w1", 0, 0, BG)] + [(f"W1F{i+1}", f"{i+1}. {FACES[i][0]}", b_one(i), 1430, 480, "w1", 0, 1260+i*550, BG) for i in range(5)]
if __name__ == "__main__":
    import prev; os.makedirs("/tmp/flchk", exist_ok=True)
    for n, ti, f, w, h, *_, bg_ in W_:
        if sys.argv[1:] and n not in sys.argv[1:]: continue
        body = f(); assert "{{" not in body and "}}" not in body, n
        open(OUT+n+".dc.html", "w").write(page(ti, body, w, h, bg_)); print(n, len(body)//1024, "KB")
        prev.show(f'<style>{CSS}</style><div style="width:{w}px;height:{h}px;background:{bg_};position:relative;overflow:hidden;font-family:Inter">{body}</div>', w, h, f"/tmp/flchk/{n}.png")

"""Animated worlds for the three themes. Units: 400 high, ground at 360. Any width. Layers loop every 900."""
from core import *
import lens as L
CSS = """
@keyframes s9{to{transform:translateX(-900px)}}@keyframes st4{to{transform:translateX(-1200px)}}
.far{animation:s9 140s linear infinite}.mid{animation:s9 46s linear infinite}.near{animation:s9 13s linear infinite}
.strip{animation:st4 .72s steps(4) infinite}
@keyframes ltr{from{transform:translateX(-260px)}to{transform:translateX(1160px)}}@keyframes rtl{from{transform:translateX(1160px)}to{transform:translateX(-320px)}}
.ltr{animation:ltr 14s linear infinite}.rtl{animation:rtl 11s linear infinite}
@keyframes bob{50%{transform:translateY(-5px)}}.bob{animation:bob 2.4s ease-in-out infinite}
@keyframes sway{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}.sway{animation:sway 3.6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 0}
.swayb{animation:sway 3s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
@keyframes blink{0%,60%{opacity:1}70%,90%{opacity:.35}}.blink{animation:blink 2.2s linear infinite}
@keyframes drop{0%,100%{transform:translateY(-34px)}45%,60%{transform:translateY(0)}}.drop{animation:drop 7s ease-in-out infinite}
@keyframes spin{to{transform:rotate(360deg)}}.spin{animation:spin 6s linear infinite;transform-box:fill-box;transform-origin:50% 50%}
@keyframes scan{0%{transform:translateX(-120px)}60%,100%{transform:translateX(1100px)}}.scan{animation:scan 6s linear infinite}
@keyframes rise{from{transform:translateY(26px);opacity:0}30%{opacity:1}to{transform:translateY(-40px);opacity:0}}.rise{animation:rise 3s ease-out infinite}
@keyframes peek{0%,62%{transform:translateX(150px)}70%,92%{transform:translateX(0)}100%{transform:translateX(150px)}}.peek{animation:peek 11s ease-in-out infinite}
@keyframes flick{0%,100%{opacity:.5}30%{opacity:.85}45%{opacity:.6}70%{opacity:.95}}.flick{animation:flick 2.6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
"""
GY = 360
def dly(s): return f'style="animation-delay:-{s}s"'
def loop(cls, s): return f'<g class="{cls}">{s}<g transform="translate(900 0)">{s}</g><g transform="translate(1800 0)">{s}</g></g>'
def ch(c, x, y, h, *a, flip=False, cls="", **k):
    s = h / 320; g = f'<g class="{cls}">{L.fig(c, *a, **k)}</g>' if cls else L.fig(c, *a, **k)
    return f'<g transform="translate({x} {y - 307*s:.1f}) scale({s:.3f})">{"<g transform=%stranslate(200 0) scale(-1 1)%s>" % (chr(34), chr(34)) + g + "</g>" if flip else g}</g>'
def walker(c, x, y, h, mood="open"):
    s = h / 320
    return f'<svg x="{x-50*s:.1f}" y="{y - 307*s:.1f}" width="{300*s:.1f}" height="{h}" viewBox="-50 0 300 320"><g class="strip">' + "".join(T(L.fig(c, f"w{i}", mood), i*300, 0) for i in range(4)) + '</g></svg>'
def swalker(c, x, y, h, **k): return ch(c, x, y, h, "w0", **k)
# ---------- Vice Nights ----------
def palm(x, y, h, c="#2A0F45", c2="#3D1660"):
    f = "".join(P(f"M0,0 Q{dx*.5},{dy-16} {dx},{dy} Q{dx*.45},{dy+2} 0,6Z", cc) for dx, dy, cc in ((-52, 10, c), (52, 12, c), (-42, -16, c2), (44, -14, c2), (-20, -34, c), (24, -32, c), (-34, 34, c2), (36, 34, c2)))
    return S(f"M{x},{y} Q{x+10},{y-h*.5} {x+3},{y-h}", c, 8) + T(f'<g class="swayb">{f}</g>', x+3, y-h)
def hotel(x, w, h, c, neon, sign=""):
    y = GY - 34 - h; d, g = lin([(0, lt(c, .12)), (1, dk(c, .3))]); o = d + R(x, y, w, h, 7, g) + R(x + w*.36, y-26, w*.28, h+26, 7, dk(c, .08)) + S(f"M{x+w*.5},{y-26} v-22", neon, 3)
    for r in range(int((h-30)//26)):
        yy = y + 16 + r*26
        for k in range(3):
            for sx in (x+9+k*w*.1, x+w*.66+4+k*w*.1): o += R(f"{sx:.1f}", yy, f"{w*.075:.1f}", 14, 2, "#FFE3A3" if (r*7+k*3+int(x)) % 5 < 3 else dk(c, .5))
        o += S(f"M{x+2},{yy+20} H{x+w*.35:.1f} M{x+w*.65:.1f},{yy+20} H{x+w-2}", neon, 2, 'opacity=".75"')
    if sign: o += f'<text x="{x+w*.5}" y="{y+22}" text-anchor="middle" font-family="Anton" font-size="13" fill="{neon}" writing-mode="vertical-rl" style="text-anchor:start">{sign}</text>'
    return o + R(x+w*.4, GY-34-30, w*.2, 30, 3, "#FFD98A") + S(f"M{x},{y} H{x+w*.35:.1f} M{x+w*.65:.1f},{y} H{x+w}", neon, 3)
def flamingo(): return S("M4,0 V-22 M-4,0 L-2,-22", "#7A2A55", 2.5) + E(0, -30, 15, 10, "#FF7FB0") + S("M11,-34 C24,-42 4,-54 16,-60", "#FF7FB0", 5) + C(17, -61, 5, "#FF7FB0") + P("M20,-63 L30,-58 L20,-57Z", "#2A0F45") + C(18, -62, 1.3, "#2A0F45")
def gator(): return P("M-70,0 Q-40,-9 -20,-16 Q0,-24 26,-18 Q34,-24 42,-18 L74,-10 Q78,-4 72,-3 L30,0Z", "#2E9C6B") + P("M30,-2 L74,-3 L72,1 L30,2Z", "#1F7551") + "".join(P(f"M{x},{y} l5,-7 l5,6z", "#1F7551") for x, y in ((-30, -13), (-18, -17), (-6, -20), (8, -21))) + C(36, -20, 3.4, "#FFF1DC") + C(37, -20, 1.6, "#120A24") + R(-8, -3, 9, 8, 3, "#2E9C6B") + R(20, -3, 9, 8, 3, "#2E9C6B") + R(24, -29, 34, 4, 2, "#FF4F8B") + P("M30,-29 q10,-14 22,0z", "#FF4F8B")
def convertible(c="#36C9D9"):
    w = lambda x: C(x, -14, 15, "#17102B") + C(x, -14, 7, "#F4EFFA")
    return E(96, 0, 104, 6, "#000", 'opacity=".3"') + P("M4,-20 Q4,-42 30,-44 L70,-46 L84,-40 H136 L150,-46 Q190,-44 196,-30 L197,-16 Q198,-10 188,-10 H12 Q4,-10 4,-20Z", c) + P("M134,-44 L148,-70 L153,-69 L146,-44Z", "#FFF1DC") + S("M8,-28 H192", "#FFF1DC", 3) + R(188, -34, 9, 8, 3, "#FFE08A") + P("M196,-34 L300,-52 V-4 L196,-24Z", "#FFE9A8", 'opacity=".22"') + R(2, -32, 6, 8, 2, "#FF4F6B") + w(44) + w(158)
def jetdog(): return P("M0,0 Q10,-12 34,-13 L50,-28 L56,-26 L52,-13 Q78,-12 88,-2 Q80,8 10,8Z", "#FFD04A") + P("M0,0 L88,-2 Q80,8 10,8Z", "#FF4F8B") + E(30, -24, 10, 14, "#C98A4E") + C(36, -42, 10, "#C98A4E") + E(45, -39, 6, 4.5, "#E8C08E") + C(50, -40, 2, "#17102B") + E(29, -43, 4, 8, "#8E5A2C") + C(39, -45, 4.6, "#17102B") + S("M30,-46 L44,-46", "#17102B", 2) + S("M36,-28 L51,-26", "#C98A4E", 5) + "".join(C(-6-i*9, 2-i*4, 5-i, "#FFF", 'opacity=".7"') for i in range(4))
def heli(): return P("M-6,10 L-60,190 L70,190 L6,10Z", "#FFF4C8", 'opacity=".16"') + E(0, 0, 22, 12, "#1B0F33") + R(-46, -4, 34, 5, 2, "#1B0F33") + R(-50, -12, 5, 14, 2, "#1B0F33") + S("M-28,-15 H28", "#1B0F33", 2.5) + S("M0,-15 V-9", "#1B0F33", 3) + P("M6,-8 Q20,-6 20,3 H6Z", "#7DE6F2") + f'<g class="blink">{C(-46, -2, 2.6, "#FF4F6B")}</g>'
def tower_egg(x, y):
    s = "".join(S(f"M{x-22+i*2.4},{y-i*22} L{x+22-(i+1)*2.4},{y-(i+1)*22} M{x+22-i*2.4},{y-i*22} L{x-22+(i+1)*2.4},{y-(i+1)*22}", "#5B2A78", 1.6) for i in range(8))
    d, g = lin([(0, "#FFD04A"), (.34, "#FFD04A"), (.35, "#FF4F8B"), (.62, "#FF4F8B"), (.63, "#36C9D9"), (1, "#36C9D9")])
    return S(f"M{x-24},{y} L{x-3},{y-186} H{x+3} L{x+24},{y}", "#5B2A78", 3) + s + d + E(x, y-200, 10, 14, g) + f'<g class="blink">{C(x, y-182, 3, "#FF4F6B")}</g>'
def ufo(): return P("M-8,8 L-26,64 H26 L8,8Z", "#B7FFE4", 'opacity=".25"') + E(0, 0, 32, 9, "#B9B4DE") + P("M-15,-4 Q0,-26 15,-4Z", "#7DE6F2") + "".join(C(x, 2, 2.4, "#FFD04A") for x in (-20, -7, 7, 20))
def vice(w, eggs=True, near=True, night=False):
    sk = [(0, "#1C0F45"), (.3, "#6B2A97"), (.55, "#E24C93"), (.76, "#FF9A5E"), (1, "#FFD28A")] if not night else [(0, "#0B0A24"), (.55, "#2B1656"), (.85, "#7A2C86"), (1, "#C2478F")]
    d, g = lin(sk); o = d + R(0, 0, w, 330, 0, g)
    ds, sg = lin([(0, "#FFF3B0"), (1, "#FF7A6B")]); sx = w*.7
    o += ds + (C(sx, 212, 62, sg) if not night else C(sx, 90, 30, "#FFF1DC") + "".join(C((i*137) % w, (i*53) % 170, 1.4, "#FFF") for i in range(40)))
    o += "".join(P(f"M{x},{y} h{l} q8,0 8,5 q0,5 -8,5 h-{l*1.3:.0f} q-8,0 -8,-5 q0,-5 8,-5z", "#FFD9C9", 'opacity=".5"') for x, y, l in ((w*.08, 96, 90), (w*.44, 60, 120), (w*.8, 130, 70)))
    far = "".join(R(x, 262-h, ww, h+6, 3, "#8A3A9C" if not night else "#2C1A58") for x, ww, h in ((0, 46, 50), (52, 30, 84), (88, 60, 40), (170, 36, 100), (212, 50, 60), (300, 40, 76), (346, 28, 48), (430, 64, 58), (500, 32, 92), (540, 44, 44), (640, 38, 70), (690, 60, 46), (790, 34, 88), (830, 52, 54)))
    o += loop("far", far + (tower_egg(280, 262) if eggs else ""))
    dw, wg = lin([(0, "#FF9E8A" if not night else "#8C3A93"), (.5, "#B04AA6" if not night else "#3A1F6B"), (1, "#3B1D78" if not night else "#1A1048")]); o += dw + R(0, 262, w, 74, 0, wg)
    o += "".join(R(sx-50+((i*29) % 60), 268+i*8, 60-i*5, 2.6, 1.3, "#FFE9A8", 'opacity=".8"') for i in range(7))
    if eggs: o += f'<g class="ltr" {dly(6)}>{T(jetdog(), 0, 300)}</g><g class="rtl" style="animation-duration:23s;animation-delay:-9s">{T(heli(), 0, 74)}</g>'
    if night: o += T(f'<g class="bob">{ufo()}</g>', w*.32, 78)
    mid = hotel(20, 118, 120, "#FF8FA8", "#7DF3FF", "") + palm(168, 330, 130) + hotel(210, 96, 88, "#7CE0D3", "#FF4F8B") + palm(330, 330, 104) + palm(520, 330, 142) + hotel(556, 130, 104, "#FFC07A", "#FF4F8B") + palm(716, 330, 118) + palm(860, 330, 134)
    if eggs: mid += T(flamingo(), 430, 332) + T(flamingo(), 462, 334, sc=.8) + T(gator(), 800, 327)
    o += loop("mid", mid + R(-2, 326, 904, 12, 0, "#F3B58E" if not night else "#6B3A86"))
    dr, rg = lin([(0, "#3A2160"), (1, "#1B1038")]); o += dr + R(0, 336, w, 70, 0, rg)
    o += loop("near", "".join(R(x, 384, 46, 5, 2.5, "#FFC98A") for x in range(10, 900, 100)))
    return o
# ---------- Skyline ----------
def bldg(x, w, h, c, lit, base=330, seed=1, top=""):
    o = R(x, base-h, w, h+80, 2, c)
    for r in range(int((h-14)//18)):
        for k in range(int((w-10)//14)):
            if (r*5 + k*3 + seed*7) % 7 < 3: o += R(x+7+k*14, base-h+12+r*18, 7, 10, 1, lit)
    return o + top
def tank(x, y, c="#0C2530"): return S(f"M{x-16},{y} L{x-12},{y-30} M{x+16},{y} L{x+12},{y-30} M{x-14},{y-12} H{x+14}", c, 3.4) + R(x-17, y-58, 34, 30, 3, c) + P(f"M{x-20},{y-57} L{x},{y-74} L{x+20},{y-57}Z", c)
def web(r=120, c="#CFF7FF", op=.75):
    a = [0, 18, 36, 54, 72, 90]; o = "".join(S(f"M0,0 L{r*math.cos(math.radians(t)):.1f},{r*math.sin(math.radians(t)):.1f}", c, 1.5) for t in a)
    for f in (.25, .45, .66, .88):
        d = "M" + f"{r*f},0"
        for i in range(5):
            m = math.radians(a[i]+9); e = math.radians(a[i+1]); d += f" Q{r*f*.88*math.cos(m):.1f},{r*f*.88*math.sin(m):.1f} {r*f*math.cos(e):.1f},{r*f*math.sin(e):.1f}"
        o += S(d, c, 1.4)
    return f'<g opacity="{op}">{o}</g>'
def spider(l=70, c="#FF6B7D"): return f'<g class="drop">{S(f"M0,-60 V{l}", "#CFF7FF", 1.3)}' + "".join(S(f"M0,{l+5} q{s*9},{-9+i*5} {s*13},{2+i*5}", "#0A1A22", 1.8) for s in (-1, 1) for i in range(3)) + C(0, l+6, 7, c) + C(-2.6, l+7, 2.4, "#FFF") + C(2.6, l+7, 2.4, "#FFF") + C(-2.4, l+7.4, 1.1, "#0A1A22") + C(2.8, l+7.4, 1.1, "#0A1A22") + '</g>'
def pigeon(c="#9CB7C4"): return E(0, -9, 11, 7, c) + P("M-8,-10 L-22,-6 L-9,-4Z", dk(c, .25)) + C(9, -17, 5, dk(c, .1)) + P("M13,-18 L19,-16 L13,-15Z", "#FFB05C") + C(10.5, -18, 1.1, "#0A1A22") + S("M-1,-3 V0 M4,-3 V0", "#FF6B7D", 1.8) + P("M4,-13 q5,2 6,-1", "#32D2EE")
def pizza(): return P("M-24,0 L-20,-9 H24 L28,0Z", "#F6E3C5") + R(-24, -1, 52, 5, 1.5, "#D9B88C") + P("M-14,-9 L10,-32 L26,-14Z", "#F6E3C5") + P("M-2,-9 Q8,-22 20,-9Z", "#FFB05C") + C(6, -12, 2.4, "#E4304A") + C(13, -11, 2, "#E4304A")
def train(): return "".join(R(i*112, -34, 108, 30, 5, "#D8EEF4") + R(i*112, -14, 108, 5, 0, "#FF6B7D") + "".join(R(i*112+8+k*20, -29, 14, 11, 2, "#FFD98A") for k in range(5)) for i in range(3))
def sky(w, eggs=True, roof=True):
    d, g = lin([(0, "#061019"), (.35, "#0B3046"), (.68, "#127A93"), (.88, "#FF8C8F"), (1, "#FFC6A0")]); o = d + R(0, 0, w, 400, 0, g)
    o += C(w*.74, 92, 34, "#EAFBFF") + C(w*.74-10, 84, 6, "#CBE8F0") + C(w*.74+9, 100, 4.5, "#CBE8F0") + "".join(C((i*149) % w, (i*47) % 130, 1.3, "#EAFBFF") for i in range(34))
    B1 = [(0, 54, 120), (58, 40, 170), (104, 62, 104), (172, 46, 196), (224, 70, 130), (300, 40, 210), (346, 58, 116), (410, 48, 164), (464, 72, 98), (542, 44, 184), (592, 60, 126), (658, 40, 220), (704, 66, 108), (776, 48, 172), (830, 66, 126)]
    o += loop("far", "".join(bldg(x, ww, h, "#155A72", "#2F8FA8", 320, i) for i, (x, ww, h) in enumerate(B1)) + S("M320,110 v-40 M678,100 v-46", "#155A72", 4))
    if eggs: o += S(f"M0,262 H{w}", "#0C3040", 7) + "".join(S(f"M{x},262 V340", "#0C3040", 5) for x in range(40, int(w), 130)) + f'<g class="rtl" style="animation-duration:12s;animation-delay:-5s">{T(train(), 0, 260)}</g>'
    B2 = [(0, 96, 76), (104, 74, 128), (186, 110, 60), (304, 84, 146), (396, 100, 84), (504, 70, 118), (582, 120, 66), (712, 80, 138), (800, 92, 88)]
    o += loop("mid", "".join(bldg(x, ww, h, "#0B2C3B", "#FFD98A" if i % 2 else "#59DFF5", 340, i+3) for i, (x, ww, h) in enumerate(B2)) + tank(240, 280) + tank(640, 274) + tank(840, 252) + S("M346,194 v-26 m-10,8 h20 M752,202 v-30 m-12,8 h24", "#0B2C3B", 3))
    if roof:
        dr, rg = lin([(0, "#1C5468"), (1, "#0A2530")]); o += dr + R(0, 352, w, 60, 0, rg) + R(0, 346, w, 11, 0, "#2E7D95")
        o += loop("near", "".join(R(x, 372, 58, 12, 1, "#123F50") + R(x+66, 388, 40, 12, 1, "#123F50") for x in range(0, 900, 112)))
        if eggs: o += loop("mid", T(pigeon(), 180, 347) + T(pigeon("#C6D6DE"), 208, 347, sc=.9) + T(pizza(), 560, 344) + R(700, 312, 34, 36, 3, "#123F50") + S("M704,320 h26 M704,328 h26 M704,336 h26", "#2E7D95", 2.5))
    if eggs: o += T(web(), 0, 0) + T(f'<g transform="scale(1.7)">{spider(56)}</g>', w*(.42 if w > 320 else .86), 0)
    return o
# ---------- First Light ----------
def coupe(c="#D9DCDD"):
    wh = lambda x: C(x, -13, 14, "#0E0B09") + C(x, -13, 8, "#C9B8A2") + C(x, -13, 3, "#0E0B09")
    return P("M206,-28 L330,-54 V0 L206,-18Z", "#FFE1A6", 'opacity=".3"') + E(104, 0, 108, 6, "#000", 'opacity=".4"') + P("M4,-18 Q2,-32 28,-36 L60,-40 Q82,-62 112,-61 Q134,-58 146,-40 Q196,-36 206,-24 Q208,-12 198,-10 H14 Q4,-10 4,-18Z", c) + P("M70,-41 Q88,-55 106,-55 V-40Z M111,-55 Q128,-53 137,-40 H111Z", "#2A221B") + S("M10,-25 H200", lt(c, .5), 2) + C(201, -25, 4.5, "#FFE9B8") + R(3, -28, 5, 7, 2, "#C8412F") + wh(48) + wh(164)
def casino(x, y):
    f, a = "#5B3F24", "#FFCB7A"; o = R(x, y-70, 190, 70, 2, f) + R(x+66, y-88, 58, 88, 2, "#6E4D2C") + P(f"M{x+66},{y-88} Q{x+95},{y-126} {x+124},{y-88}Z", "#3F8274") + S(f"M{x+95},{y-108} v-18", a, 2.5) + "".join(P(f"M{x+c},{y-70} q12,-22 24,0z", "#3F8274") for c in (8, 158))
    o += "".join(P(f"M{x+px},{y-14} v-22 a6,6 0 0 1 12,0 v22z", a) for px in (10, 30, 48, 74, 90, 106, 128, 148, 166)) + "".join(R(x+px, y-58, 10, 10, 1, "#FFE2AE") for px in (12, 34, 130, 154, 172))
    return o + R(x+70, y-80, 50, 8, 2, a)
def yacht(): return P("M0,0 H84 L96,-14 H-6Z", "#F1ECE4") + R(14, -25, 54, 11, 2, "#D9CDBB") + R(24, -34, 34, 9, 2, "#F1ECE4") + "".join(R(18+i*10, -22, 6, 4, 1, "#2A221B") for i in range(5)) + S("M42,-34 v-14", "#F1ECE4", 2)
def pine(x, y, h, c="#1D1812"): return S(f"M{x},{y} V{y-h}", c, 5) + "".join(E(x+dx, y-h+dy, a, b, c) for dx, dy, a, b in ((0, -4, 30, 12), (-16, 6, 22, 9), (18, 7, 22, 9)))
def cypress(x, y, h, c="#211B14"): return P(f"M{x},{y-h} Q{x+13},{y-h*.4} {x+7},{y} H{x-7} Q{x-13},{y-h*.4} {x},{y-h}Z", c)
def drone(): return R(-10, -4, 20, 8, 3, "#1A130D") + S("M-22,-6 H22", "#1A130D", 2.4) + E(-22, -8, 9, 2, "#C9B8A2") + E(22, -8, 9, 2, "#C9B8A2") + C(0, 4, 3, "#E7A85A") + P("M-3,6 L-24,60 H24 L3,6Z", "#E7A85A", 'opacity=".18"')
def case(): return R(-20, -26, 40, 26, 3, "#4A3019") + S("M-7,-26 v-6 h14 v6", "#E7A85A", 3) + R(-3, -17, 6, 6, 1, "#E7A85A")
def fl(w, eggs=True, night=False):
    d, g = lin([(0, "#17120E"), (.3, "#3C2A1C"), (.55, "#8E5A2C"), (.72, "#E7A85A"), (.84, "#FFE0A8")]) if not night else lin([(0, "#0B0907"), (.5, "#1E1712"), (.8, "#4A321E"), (1, "#8E5A2C")])
    o = d + R(0, 0, w, 330, 0, g); sx = w*.72; dg, gl = rad([(0, "#FFF3D2"), (.25, "#FFE0A8"), (1, "rgba(255,224,168,0)")], .5, .5, .5)
    o += dg + C(sx, 236, 120, gl, 'opacity=".8"') + (C(sx, 236, 26, "#FFF7E2") if not night else "") + (C(w*.76, 84, 22, "#F1ECE4") if night else "")
    o += "".join(R(x, y, l, 3, 1.5, "#FFE0A8", 'opacity=".3"') for x, y, l in ((w*.05, 150, 160), (w*.3, 120, 210), (w*.62, 168, 190), (w*.12, 186, 120)))
    o += loop("far", P("M0,262 L60,214 L120,240 L200,176 L280,226 L350,200 L420,248 L520,190 L600,232 L690,184 L770,236 L840,212 L900,262Z", "#6B4728") + P("M0,262 L90,236 L180,250 L300,222 L400,254 L560,226 L680,252 L800,230 L900,262Z", "#4C331E"))
    dw, wg = lin([(0, "#E7A85A" if not night else "#5B3D22"), (.4, "#7A5230" if not night else "#2C2018"), (1, "#2A1E15")]); o += dw + R(0, 260, w, 78, 0, wg) + "".join(R(sx-44+((i*31) % 50), 266+i*8, 58-i*5, 2.4, 1.2, "#FFF3D2", 'opacity=".75"') for i in range(7))
    if eggs: o += f'<g class="rtl" style="animation-duration:60s;animation-delay:-22s">{T(yacht(), 0, 288)}</g><g class="ltr" style="animation-duration:19s;animation-delay:-7s">{T(drone(), 0, 92)}</g>'
    mid = pine(40, 332, 120) + casino(96, 332) + cypress(320, 332, 80) + cypress(344, 332, 104) + cypress(368, 332, 72) + pine(500, 332, 136) + R(560, 268, 74, 66, 2, "#4A3421") + P("M552,270 L597,240 L642,270Z", "#7E3B22") + "".join(R(x, 288, 12, 18, 1, "#FFCB7A") for x in (572, 592, 612)) + cypress(690, 332, 92) + pine(780, 332, 112)
    if eggs: mid += T(case(), 452, 334)
    o += loop("mid", mid + R(-2, 326, 904, 5, 0, "#C9B8A2") + "".join(R(x, 326, 4, 14, 0, "#C9B8A2") for x in range(0, 900, 30)))
    dr, rg = lin([(0, "#2E251D"), (1, "#14100C")]); o += dr + R(0, 338, w, 70, 0, rg) + loop("near", "".join(R(x, 384, 52, 4, 2, "#E7A85A") for x in range(10, 900, 100)))
    if eggs:
        ds, sg = lin([(0, "rgba(231,168,90,0)"), (1, "rgba(231,168,90,.42)")], 0, 0, 1, 0)
        o += f'<g class="scan">{ds}{R(-90, 0, 90, 400, 0, sg)}{R(0, 0, 2.5, 400, 0, "#FFD79A")}</g>'
    return o
WORLD = {"vice": vice, "sky": sky, "fl": fl}
PASS = {"vice": lambda: f'<g class="ltr" style="animation-duration:9s;animation-delay:-3s">{T(convertible(), 0, 368)}</g>', "fl": lambda: f'<g class="ltr" style="animation-duration:9s;animation-delay:-3s">{T(coupe(), 0, 368)}</g>', "sky": lambda: ""}
MAN = {"vice": "rio", "fl": "ash", "sky": "kai"}; WOM = {"vice": "mia", "fl": "noor", "sky": "zara"}
def frame(inner, W, H, pw, ph, r=0, extra=""):
    """World of W x 400 units shown in pw x ph px, bottom anchored."""
    return f'<svg width="{pw}" height="{ph}" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style="display:block;border-radius:{r}px;{extra}">{inner}</svg>'

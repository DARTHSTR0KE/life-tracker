"""Icon system. 108 grid. Phone: five families x 3 themes x 6 occasions. Laptop: fixed marks."""
from core import *
from final import lk, K1, K2, K3, K4, K5
import world as Wd
SQ = 'M54,0 C92,0 108,16 108,54 C108,92 92,108 54,108 C16,108 0,92 0,54 C0,16 16,0 54,0Z'
OCC = [("love", "Date day"), ("film", "Movie night"), ("cake", "Birthday"), ("star", "Milestone"), ("flame", "Diwali"), ("burst", "New Year")]
def burst(x, y, s, c, n=12, w=5):
    return "".join(S(f"M{x+math.sin(a)*s*.38:.1f},{y-math.cos(a)*s*.38:.1f} L{x+math.sin(a)*s*(1 if i % 2 == 0 else .76):.1f},{y-math.cos(a)*s*(1 if i % 2 == 0 else .76):.1f}", c, w) for i, a in enumerate(k*2*math.pi/n for k in range(n)))
def sym(k, x, y, s, c, ink="#1B1033"):
    """One flat shape per occasion, about 2s wide."""
    u = s/10
    if k == "love": return P(f"M{x},{y+9*u} C{x-17*u},{y-2*u} {x-10*u},{y-13*u} {x},{y-5*u} C{x+10*u},{y-13*u} {x+17*u},{y-2*u} {x},{y+9*u}Z", c)
    if k == "film": return C(x, y, s, c) + P(f"M{x-3.6*u},{y-5.4*u} L{x+6*u},{y} L{x-3.6*u},{y+5.4*u}Z", ink, f'stroke="{ink}" stroke-width="{1.6*u}" stroke-linejoin="round"')
    if k == "cake": return P(f"M{x-8*u},{y+1*u} H{x+8*u} L{x+6*u},{y+10*u} H{x-6*u}Z", ink) + P(f"M{x-10*u},{y+1.6*u} Q{x-11*u},{y-5*u} {x-4*u},{y-5*u} Q{x},{y-9*u} {x+4*u},{y-5*u} Q{x+11*u},{y-5*u} {x+10*u},{y+1.6*u}Z", c) + R(x-1.2*u, y-12*u, 2.4*u, 6*u, 1*u, c) + P(f"M{x},{y-18*u} q3.4,3.4 0,6.4 q-3.4,-3 0,-6.4z".replace("3.4", f"{3.4*u:.1f}").replace("6.4", f"{5.6*u:.1f}").replace("-3 ", f"{-3*u:.1f} "), "#FFE27A")
    if k == "star": return "<path d='M" + " L".join(f"{x+(10.6 if i % 2 == 0 else 5)*u*math.sin(i*math.pi/5):.1f},{y-(10.6 if i % 2 == 0 else 5)*u*math.cos(i*math.pi/5):.1f}" for i in range(10)) + f"Z' fill='{c}' stroke='{c}' stroke-width='{2.4*u}' stroke-linejoin='round'/>"
    if k == "flame": return P(f"M{x},{y-13*u} C{x+9*u},{y-3*u} {x+7*u},{y+5*u} {x},{y+5*u} C{x-7*u},{y+5*u} {x-9*u},{y-3*u} {x},{y-13*u}Z", c) + P(f"M{x},{y-4*u} C{x+3.6*u},{y} {x+3*u},{y+3.6*u} {x},{y+3.6*u} C{x-3*u},{y+3.6*u} {x-3.6*u},{y} {x},{y-4*u}Z", "#FFF6D8") + P(f"M{x-11*u},{y+5*u} H{x+11*u} Q{x+8*u},{y+12*u} {x},{y+12*u} Q{x-8*u},{y+12*u} {x-11*u},{y+5*u}Z", ink)
    if k == "burst": return burst(x, y, s*1.15, c, 12, max(2.2, 2.6*u))
    if k == "tree": return P(f"M{x},{y-13*u} L{x+7*u},{y-4*u} H{x+4*u} L{x+10*u},{y+4*u} H{x-10*u} L{x-4*u},{y-4*u} H{x-7*u}Z", c, f'stroke="{c}" stroke-width="{1.4*u}" stroke-linejoin="round"') + R(x-1.8*u, y+4*u, 3.6*u, 6*u, 0, c)
    if k == "holi": return "".join(C(x+dx*u, y+dy*u, r*u, q) for dx, dy, r, q in ((-5, -4, 6, "#FF5C97"), (5, -5, 5.4, "#FFD04A"), (0, 4, 6.4, "#36D6F2"), (-9, 5, 2.4, "#FFD04A"), (10, 3, 2.6, "#FF5C97"), (1, -12, 2.2, "#7BE8B0")))
    return C(x, y, s, c)
OCC += [("tree", "Christmas"), ("holi", "Holi")]
TH = {"vice": dict(g=[(0, "#4B1FA8"), (.55, "#E0428F"), (1, "#FFB36B")], ink="#1C0F45", sun="#FFF0B8", pop="#FF5C97"), "sky": dict(g=[(0, "#06202E"), (.6, "#0F6F88"), (1, "#36D6F2")], ink="#051820", sun="#EAFBFF", pop="#FF6B7D"), "fl": dict(g=[(0, "#1A120C"), (.55, "#8E5A2C"), (1, "#FFC978")], ink="#140E09", sun="#FFF3D2", pop="#E7A85A")}
def bg(t): d, g = lin(TH[t]["g"]); return d + R(0, 0, 108, 108, 0, g)
# 1 ---- face fills the whole icon
PF = {"vice": dict(skin="#B06E43", hair="#E8E4E6", frame="#FFC23D", lens=[(0, "#5A22C8"), (.5, "#E0318C"), (1, "#FFA04D")]), "sky": dict(skin="#B06E43", hair="#E3E6EE", frame="#E4304A", lens=[(0, "#0B2A66"), (.6, "#1766B8"), (1, "#36D6F2")]), "fl": dict(skin="#B06E43", hair="#DAD6D0", frame="#E9B45C", lens=[(0, "#2A190E"), (.6, "#7A4517"), (1, "#F0A63E")])}
def i_face(t, k=None):
    p = PF[t]; sh = dk(p["skin"], .2); d, g = lin(p["lens"]); o = d + R(0, 0, 108, 108, 0, p["skin"]) + P("M70,0 H108 V108 H62 Q86,70 70,0Z", sh, 'opacity=".55"')
    if t == "vice": o += P("M-2,64 C6,46 26,38 54,14 C82,38 102,46 110,64 V-4 H-2Z", K1) + "".join(lk(*q) for q in ((54, 10, 20, 22, -4, 58, 9, K3), (54, 6, 14, 8, -6, 34, 6, K5), (54, 14, 34, 34, 6, 50, 5, K5), (54, 10, 88, 22, 112, 58, 9, K3), (54, 6, 94, 8, 114, 34, 6, K5), (54, 14, 74, 34, 102, 50, 5, K5), (50, 0, 20, 0, -4, 14, 5, K2), (58, 0, 88, 0, 112, 14, 5, K2)))
    elif t == "sky": o += P("M-2,60 C2,50 8,44 20,42 C44,40 66,32 74,14 C80,34 98,40 110,60 V-4 H-2Z", K1) + "".join(lk(*q) for q in ((74, 10, 40, 20, -4, 50, 10, K3), (74, 14, 48, 38, 8, 44, 6, K5), (70, 2, 24, 0, -4, 26, 7, K5), (76, 10, 100, 22, 112, 56, 8, K3), (78, 4, 100, 4, 114, 30, 6, K5), (60, 0, 34, 4, 10, 18, 4, K2)))
    else: o += P("M-2,54 C6,38 20,28 40,30 C66,26 92,28 110,54 V-4 H-2Z", K1) + "".join(lk(*q) for q in ((6, 44, 20, 4, 70, -2, 10, K3), (22, 32, 36, 8, 84, 2, 7, K5), (46, 28, 62, 10, 104, 14, 7, K3), (62, 27, 84, 16, 110, 40, 6, K5), (0, 40, 4, 14, 34, 0, 5, K5), (34, 30, 50, 10, 94, 6, 3, K2)))
    for x in (28.5, 79.5):
        o += C(x, 59, 20.5, g) + ("" if k == "burst" else S(f"M{x-13},{55} A15,15 0 0 1 {x-3},{44.6}", "#FFF", 4.4, 'opacity=".6"'))
        o += R(x-4, 51, 8, 17, 4, "#FFF8E8") if not k else {"film": P(f"M{x-6},{49} L{x+10},{59} L{x-6},{69}Z", "#FFF8E8"), "cake": S(f"M{x-8},{62} Q{x},{51} {x+8},{62}", "#FFF8E8", 5.4), "love": sym("love", x, 60, 11, "#FF7AA5"), "star": sym("star", x, 60, 10, "#FFE27A"), "flame": P(f"M{x},{44} C{x+11},{57} {x+9},{71} {x},{71} C{x-9},{71} {x-11},{57} {x},{44}Z", "#FFD04A") + P(f"M{x},{57} C{x+4.6},{62} {x+4},{68} {x},{68} C{x-4},{68} {x-4.6},{62} {x},{57}Z", "#FFF6D8"), "burst": burst(x, 59, 15, ("#FFE27A", "#FFF8E8")[x > 50], 10, 3.4)}[k]
        o += f'<circle cx="{x}" cy="59" r="20.5" fill="none" stroke="{p["frame"]}" stroke-width="8"/>'
    o += S("M50,54 Q54,50 58,54", p["frame"], 8) + (P("M42,87 H68 Q66,101 55,101 Q44,101 42,87Z", "#3A1420") + P("M47,97 Q55,91 63,97 Q59,101 55,101 Q51,101 47,97Z", "#FF6F7D") if k in ("cake", "burst", "star") else S("M44,88 Q55,98 66,87", "#3A1420", 5.4))
    if k == "cake": o += P("M54,-8 L34,26 Q54,34 76,24Z", TH[t]["pop"] if t != "fl" else "#3F8274") + S("M45,8 Q54,12 62,6 M39,18 Q54,25 70,16", "#FFE27A", 4)
    return o
# 2 ---- the world, where the sun changes shape
def i_world(t, k=None):
    h = TH[t]; o = bg(t); y = 46
    o += (C(54, y, 27, h["sun"]) if not k else sym(k, 54, y+(-2 if k == "cake" else 2), 27 if k in ("love", "film") else 23, "#FFD04A" if k == "flame" else h["sun"], h["ink"] if k != "flame" else "#D9552B"))
    if t == "vice": o += R(0, 72, 108, 40, 0, "#3B1D78") + "".join(R(54-w/2, yy, w, 4, 2, h["sun"]) for w, yy in ((44, 78), (30, 86), (16, 94))) + S("M20,108 Q28,70 22,40", h["ink"], 6) + "".join(S(d, h["ink"], 6.5) for d in ("M22,40 Q8,30 -4,42", "M22,40 Q8,42 2,56", "M22,40 Q18,24 6,20", "M22,40 Q30,24 42,26", "M22,40 Q38,34 46,48"))
    elif t == "sky": o += P("M-2,110 V62 H14 V46 H34 V74 H44 V110Z", h["ink"]) + P("M110,110 V54 H92 V36 H74 V80 H62 V110Z", h["ink"]) + R(40, 88, 28, 22, 0, h["ink"]) + "".join(R(x, yy, 6, 8, 1, "#FFD98A") for x, yy in ((20, 56), (20, 72), (80, 46), (80, 62), (96, 66), (4, 74), (30, 88), (80, 78), (96, 84), (50, 94)))
    else: o += P("M-2,74 L22,52 L42,70 L66,46 L110,78 V110 H-2Z", "#4C331E") + P("M-2,86 Q30,70 60,82 T110,80 V110 H-2Z", h["ink"]) + S("M58,110 Q44,98 60,92 Q74,87 64,82", "#FFE0A8", 5)
    return o
def world_bg(t):
    """Adaptive background layer. The 108 icon grid sits in the middle 72 of Android's 108 dp, so draw to -27..135."""
    d, g = lin(TH[t]["g"], user=(0, 0, 0, 108)); return d + R(-27, -27, 162, 162, 0, g)
def world_fg(t, k=None, mono=None):
    """Adaptive foreground layer, or the one-colour layer when mono is a colour."""
    h = TH[t]; y = 46; ink = mono or h["ink"]; sun = mono or h["sun"]
    o = C(54, y, 27, sun) if not k else sym(k, 54, y+(-2 if k == "cake" else 2), 27 if k in ("love", "film") else 23, sun if mono or k != "flame" else "#FFD04A", ("#000" if mono else h["ink"] if k != "flame" else "#D9552B"))
    if t == "vice":
        o += (R(-27, 72, 162, 63, 0, "#3B1D78") if not mono else "") + "".join(R(54-w/2, yy, w, 4, 2, sun) for w, yy in ((44, 78), (30, 86), (16, 94)))
        if not mono: o += S("M18,135 Q28,70 22,40", ink, 6) + "".join(S(d, ink, 6.5) for d in ("M22,40 Q8,30 -4,42", "M22,40 Q8,42 2,56", "M22,40 Q18,24 6,20", "M22,40 Q30,24 42,26", "M22,40 Q38,34 46,48"))
    elif t == "sky":
        o += P("M-27,135 V62 H14 V46 H34 V74 H44 V88 H62 V80 H74 V36 H92 V54 H135 V135Z", ink) + ("" if mono else "".join(R(x, yy, 6, 8, 1, "#FFD98A") for x, yy in ((20, 56), (20, 72), (80, 46), (80, 62), (96, 66), (4, 74), (30, 88), (80, 78), (96, 84), (50, 94), (114, 72), (-12, 78), (12, 112), (66, 112), (100, 112))))
    else:
        o += P("M-27,92 L22,52 L42,70 L66,46 L135,96 V135 H-27Z", "#4C331E" if not mono else mono) + ("" if mono else P("M-27,92 Q30,66 60,82 T135,80 V135 H-27Z", ink) + S("M58,135 Q40,100 60,92 Q74,87 64,82", "#FFE0A8", 5))
    return o
def world_mono(c="#000"):
    """One shared shape for themed icons: the sun over water."""
    return C(54, 46, 23, c) + "".join(R(54-w/2, yy, w, 6, 3, c) for w, yy in ((52, 75), (34, 86), (18, 97)))
# 3 ---- one object
def shine(x, y, r): return S(f"M{x-r},{y} A{r},{r} 0 0 1 {x},{y-r}", "#FFF", 4, 'opacity=".65"')
def i_obj(t, k=None):
    h = TH[t]; o = bg(t) + E(54, 96, 26, 4, "#000", 'opacity=".22"')
    if k == "love": return o + P("M54,92 C2,58 22,18 54,42 C86,18 106,58 54,92Z", "#FF3F72") + P("M54,92 C106,58 86,18 54,42 C74,48 78,70 54,92Z", "#D9255C") + shine(36, 48, 10)
    if k == "film": return o + P("M28,46 H80 L73,94 H35Z", "#FFF6EA") + "".join(P(f"M{a},46 H{a+9} L{b_+8},94 H{b_}Z", "#E4304A") for a, b_ in ((33, 38), (50, 50), (67, 62))) + "".join(C(x, y, r, c) for x, y, r, c in ((34, 38, 11, "#FFE9A8"), (50, 28, 13, "#FFF1C4"), (66, 32, 12, "#FFE9A8"), (76, 41, 9, "#FFF1C4"), (46, 41, 11, "#FFDF8C"), (62, 43, 10, "#FFF1C4")))
    if k == "cake": return o + R(24, 56, 60, 36, 7, "#FFF1DC") + P("M22,62 Q22,48 36,48 H72 Q86,48 86,62 Q80,72 74,63 Q67,74 60,64 Q54,74 47,64 Q40,74 33,63 Q27,71 22,62Z", "#FF5C97") + R(24, 78, 60, 6, 0, "#FFB14E") + R(50, 30, 8, 19, 3, "#36C9D9") + P("M54,12 q9,9 0,16 q-9,-7 0,-16z", "#FFE27A")
    if k == "star": return o + sym("star", 54, 56, 32, "#FFD04A") + P("M54,22 L54,84 L30,90 L36,66Z", "#F2B22E", 'opacity=".0"') + shine(46, 46, 9) + f'<text x="54" y="68" text-anchor="middle" font-family="Anton" font-size="25" fill="{h["ink"]}">100</text>'
    if k == "flame": return o + P("M54,16 C76,40 70,62 54,62 C38,62 32,40 54,16Z", "#FFB14E") + P("M54,36 C64,48 61,59 54,59 C47,59 44,48 54,36Z", "#FFF6D8") + P("M16,60 Q54,74 92,60 Q86,92 54,92 Q22,92 16,60Z", "#D9552B") + S("M26,73 Q54,85 82,73", "#FFE27A", 4.6)
    if k == "burst": return o + burst(54, 52, 36, "#FFE27A", 12, 6) + burst(54, 52, 20, "#FF7AA5", 8, 4.6) + "".join(C(x, y, 3, "#FFF") for x, y in ((18, 26), (92, 32), (86, 86), (20, 80)))
    if t == "vice":  # flamingo in sunglasses
        return o + E(48, 84, 30, 17, "#FF7FB0") + P("M20,80 Q10,70 14,64 Q28,64 36,76Z", "#FF5C97") + S("M66,78 C92,66 46,54 60,34", "#FF7FB0", 13) + C(63, 31, 14, "#FF7FB0") + P("M72,24 Q94,26 88,46 Q84,40 73,39Z", "#FFF1DC") + P("M84,33 Q92,36 88,46 Q85,41 81,40Z", h["ink"]) + C(65, 29, 9.6, h["ink"], 'stroke="#FFE27A" stroke-width="4"') + S("M60,28 a6,6 0 0 1 4,-4", "#FFF", 2.6)
    if t == "sky":  # little spider in glasses
        return o + S("M54,-2 V32", "#EAFBFF", 3) + "".join(S(f"M54,{58+i*5} Q{54+s_*30},{42+i*13} {54+s_*(40-i*3)},{66+i*11}", h["ink"], 5) for s_ in (-1, 1) for i in range(3)) + C(54, 62, 25, "#FF5C70") + shine(42, 50, 9) + "".join(C(x, 62, 10, "#0B2A66", 'stroke="#FFF" stroke-width="5"') + R(x-2, 58, 4.4, 9, 2.2, "#FFF") for x in (43, 66)) + S("M49,79 q5,4 10,0", h["ink"], 3.4)
    return o + P("M40,28 L42,4 H66 L68,28Z M40,82 L42,106 H66 L68,82Z", "#2A1C12") + C(54, 55, 33, "#CFC0AA") + C(54, 55, 27, h["ink"]) + "".join(S(f"M{54+23*math.sin(a):.1f},{55-23*math.cos(a):.1f} L{54+18.5*math.sin(a):.1f},{55-18.5*math.cos(a):.1f}", "#F4EEE4", 3.2) for a in (i*math.pi/6 for i in range(12))) + S("M54,55 V41 M54,55 L64,61", "#F4EEE4", 4.4) + S("M54,43 A12,12 0 0 1 64.4,49", "#E7A85A", 0) + C(54, 55, 3.6, "#E7A85A") + R(86, 51, 7, 9, 2, "#E7A85A")
# 4 ---- the route
def i_route(t, k=None):
    h = TH[t]; d = "M36,118 V88 Q36,70 54,66 Q74,62 74,44"; o = bg(t)
    if t == "vice": o += S(d, h["ink"], 28) + S(d, "#FFE27A", 4, 'stroke-dasharray="10 11"')
    elif t == "sky": o += P("M22,110 V76 H50 V54 H88 V110Z", h["ink"]) + "".join(R(x, y, 8, 9, 1, "#FFD98A") for x, y in ((30, 84), (30, 98), (56, 66), (70, 66), (56, 82), (70, 82), (56, 98), (70, 98)))
    else: o += "".join(C(54, 60, r, "none", 'stroke="#FFE0A8" stroke-width="2" opacity=".35"') for r in (22, 40, 58)) + S("M22,96 L40,76 L54,80 L74,48", "#FFF3D2", 7, 'stroke-dasharray=".1 13"')
    x, y = (74, 36) if t != "sky" else (69, 32)
    if t == "vice": y = 36
    if k: return o + C(x, y, 27, "#FFF8E8") + sym(k, x, y+(3 if k in ("cake",) else 1), 15 if k != "film" else 17, {"vice": "#E0318C", "sky": "#E4304A", "fl": "#C4741E"}[t], h["ink"] if k != "film" else "#FFF8E8")
    return o + C(x, y, 22, "#FFF8E8") + C(x, y, 12, {"vice": "#FF5C97", "sky": "#FF5C70", "fl": "#E7A85A"}[t])
# 5 ---- three-colour poster portrait
def i_poster(t, k=None):
    a, b, c, e = {"vice": ("#FF5C97", "#FFF1DC", "#2B1160", "#FFB14E"), "sky": ("#36D6F2", "#F2FCFF", "#082A3A", "#FF5C70"), "fl": ("#E7A85A", "#FFF3DC", "#1A120C", "#F0A63E")}[t]; sk = "#C67A4E"
    backp = {"vice": "M56,8 C18,8 14,38 18,58 C14,66 16,72 14,78 C22,82 28,80 32,74 H80 C84,80 90,82 98,78 C96,72 98,66 94,58 C98,38 94,8 56,8Z", "sky": "M56,10 C20,10 16,38 20,56 C18,64 16,68 10,72 C18,76 28,74 32,68 H80 C84,74 94,76 102,72 C96,68 94,64 92,56 C96,38 92,10 56,10Z", "fl": "M56,10 C22,12 18,40 22,60 C22,66 24,70 28,72 H84 C88,70 90,66 90,60 C94,40 92,10 56,10Z"}[t]
    o = R(0, 0, 108, 108, 0, a) + P("M56,0 H110 V110 H56Z", mix(a, c, .16)) + P(backp, c) + "".join(lk(*q, b) for q in {"vice": ((21, 44, 18, 62, 18, 79, 3), (91, 44, 94, 62, 94, 79, 3)), "sky": (), "fl": ()}[t])
    o += P("M8,112 Q14,94 40,91 H72 Q98,94 104,112Z", b if t == "fl" else {"vice": "#19B8A6", "sky": e}[t]) + P("M44,82 H68 V92 L56,102 L44,92Z", dk(sk, .34)) + P("M26,48 Q24,24 56,24 Q88,24 86,48 Q88,86 56,94 Q24,86 26,48Z", sk) + P("M56,24 Q88,24 86,48 Q88,86 56,94Z", dk(sk, .22))
    if t == "fl": o += P("M56,97 L46,92 V103Z M56,97 L66,92 V103Z", c)
    front = {"vice": "M20,62 C14,30 30,8 56,8 C82,8 98,30 92,62 C90,48 80,40 70,36 C62,32 58,28 56,22 C54,28 50,32 42,36 C32,40 22,48 20,62Z", "sky": "M20,62 C12,32 30,12 48,10 C78,2 100,26 92,62 C90,48 84,40 78,36 C74,32 72,28 72,22 C64,34 48,38 36,40 C26,44 22,52 20,62Z", "fl": "M20,56 C12,26 34,6 60,8 C86,8 98,30 92,56 C90,44 84,36 76,32 C60,28 44,30 34,36 C26,42 22,48 20,56Z"}[t]
    o += P(front, c) + "".join(lk(*q, b) for q in {"vice": ((55, 14, 34, 22, 22, 52, 5), (54, 10, 28, 12, 20, 36, 3), (57, 14, 78, 22, 90, 52, 5), (58, 10, 84, 12, 92, 36, 3)), "sky": ((71, 18, 48, 34, 24, 50, 5), (66, 12, 36, 14, 20, 38, 4), (73, 18, 88, 28, 91, 54, 4), (74, 12, 90, 16, 93, 36, 3)), "fl": ((24, 46, 30, 16, 62, 12, 5), (38, 34, 48, 16, 78, 16, 4), (58, 30, 72, 18, 90, 42, 4))}[t])
    for x in (38, 74):
        gl = C(x, 57, 16.5, c) if t != "vice" else R(x-17, 42, 34, 29, 8, c)
        o += gl + (sym(k, x, 58 if k != "cake" else 60, 9 if k != "burst" else 10, e if k != "film" else b, c if k != "cake" else b) if k else P(f"M{x-12},{58} A12,12 0 0 1 {x+4},{46.4}Z", e) + S(f"M{x-6},{63} L{x+6},{51}", b, 3.6))
    return o + S("M52,54 h8", c, 6) + S("M48,81 Q57,86 65,79", c, 4.4)
FAM = [("A", "Face fills the icon", "The close-up you liked, pushed much closer. Hair at the top, glasses edge to edge. The lenses change for the occasion.", i_face), ("B", "Little world", "No character. One bold scene per theme, and the sun itself turns into the occasion.", i_world), ("C", "One object", "A single thing you recognise at once. Flamingo, spider, watch, then a treat for the day.", i_obj), ("D", "The route", "Your day as a path, like the new Today screen. The stop at the end changes.", i_route), ("E", "Poster portrait", "The character in three flat colours, like a printed poster. More grown-up than A.", i_poster)]
# ---------------- laptop marks. sm=True is the simplified drawing for 24 px and below
TRI = [(0, "#FF5C97"), (.5, "#8A4DF0"), (1, "#22BFE0")]
def tile(g, r=24): d, u = lin(g, 0, 0, 1, 1); return d + R(3, 3, 102, 102, r, u)
def m_lens(sm=False):
    d, g = lin([(0, "#5A22C8"), (.5, "#E0318C"), (1, "#FFA04D")]); return d + C(54, 54, 40, g) + (S("M29,45 A28,28 0 0 1 46,28", "#FFF", 6, 'opacity=".55"') if not sm else "") + S("M34,56 L49,71 L77,40", "#FFF8E8", 12 if not sm else 15) + f'<circle cx="54" cy="54" r="{42 if not sm else 43}" fill="none" stroke="#FFF1DC" stroke-width="{12 if not sm else 13}"/>' + f'<circle cx="54" cy="54" r="{49.5}" fill="none" stroke="#1C0F45" stroke-width="3" opacity="{.9 if not sm else 1}"/>'
def m_glasses(sm=False):
    d, g = lin([(0, "#5A22C8"), (.5, "#E0318C"), (1, "#FFA04D")]); w = 9 if not sm else 13; o = d
    for x in (31, 77): o += C(x, 54, 17, g) + (R(x-3.5, 46, 7, 16, 4, "#FFF8E8") + S(f"M{x-10},50 A12,12 0 0 1 {x-3},43", "#FFF", 4, 'opacity=".55"') if not sm else R(x-4, 45, 8, 18, 4, "#FFF8E8"))
    return R(3, 3, 102, 102, 24, "#2B1160") + o + "".join(f'<circle cx="{x}" cy="54" r="18" fill="none" stroke="#FFF1DC" stroke-width="{w}"/>' for x in (31, 77)) + S("M49,49 Q54,45 59,49", "#FFF1DC", w)
def m_arcs(sm=False):
    o = R(3, 3, 102, 102, 24, "#17102E"); w = 11 if not sm else 13
    for r, c in ((41, "#FF5C97"), (27, "#36D6F2"), (13, "#FFB14E")): o += S(f"M{54-r},76 A{r},{r} 0 0 1 {54+r},76", c, w if r > 13 else w, 'stroke-linecap="butt"')
    return o + R(12, 80, 84, 6 if not sm else 8, 3, "#FFF1DC")
def m_L(sm=False):
    d = "M36,18 V62 Q36,82 56,82 H92"; return tile(TRI) + S(d, "#1C0F45", 26 if not sm else 28) + (S("M36,20 V62 Q36,82 56,82 H74", "#FFE27A", 4.4, 'stroke-dasharray="9 10"') if not sm else "") + C(84 if not sm else 80, 82 if not sm else 80, 11 if not sm else 13, "#FFF8E8") + C(76, 34, 13 if not sm else 15, "#FFE27A")
def face_small():
    """The same face with fewer, thicker shapes, for 24 px and below."""
    o = R(0, 0, 108, 108, 0, "#B06E43") + P("M-2,62 C6,44 26,38 54,14 C82,38 102,44 110,62 V-4 H-2Z", K1) + lk(54, 6, 14, 14, -6, 48, 10, K5) + lk(54, 6, 94, 14, 114, 48, 10, K5); d, g = lin(PF["vice"]["lens"]); o += d
    for x in (28.5, 79.5): o += C(x, 60, 21, g) + R(x-5.5, 50, 11, 20, 5.5, "#FFF8E8") + f'<circle cx="{x}" cy="60" r="21" fill="none" stroke="#FFC23D" stroke-width="10"/>'
    return o + S("M42,90 Q55,101 68,89", "#3A1420", 8)
def m_face(sm=False):
    u = uid("m"); return f'<defs><clipPath id="{u}"><rect x="3" y="3" width="102" height="102" rx="24"/></clipPath></defs><g clip-path="url(#{u})">{face_small() if sm else i_face("vice")}</g>'
def m_flip(sm=False):
    u = uid("m"); o = P("M0,0 H60 L36,108 H0Z", "#FF5C97") + P("M60,0 H108 V40 L46,62Z", "#22BFE0") + P("M46,62 L108,40 V108 H36Z", "#FFB14E")
    return f'<defs><clipPath id="{u}"><rect x="3" y="3" width="102" height="102" rx="24"/></clipPath></defs><g clip-path="url(#{u})">{o}</g>' + C(54, 54, 27, "#FFF8E8") + S("M42,55 L51,64 L67,45", "#1C0F45", 8.5 if not sm else 12)
def m_door(sm=False):
    d, g = lin([(0, "#8A4DF0"), (.5, "#FF5C97"), (1, "#FFB36B")]); return R(3, 3, 102, 102, 24, "#17102E") + d + P("M26,92 V50 A28,28 0 0 1 82,50 V92Z", g) + C(54, 62, 13 if not sm else 15, "#FFF3C4") + R(26, 74, 56, 18, 0, "#3B1D78") + P("M50,74 H58 L70,92 H38Z", "#FFF3C4")
DESK = [("1", "Tick in a lens", "Half tick box, half glasses. No tile, so it stands out on the taskbar.", m_lens), ("2", "Sunset arcs", "Three arcs for your three worlds, rising like a sun. Calm and works in any theme.", m_arcs), ("3", "Glasses", "Just the glasses, looking at you. Closest to the characters.", m_glasses), ("4", "Road L", "An L for Life Tracker, drawn as the road from the new design.", m_L), ("5", "Three worlds", "Pink, blue and amber meet behind one tick.", m_flip), ("6", "Archway", "A door out to the road at sunset. The most story, least busy.", m_door), ("7", "Face", "Phone idea A, fixed to one look.", m_face)]
def pic(inner, s, sq=True):
    u = uid("p"); return f'<svg width="{s}" height="{s}" viewBox="0 0 108 108" style="display:block;flex:none">' + (f'<defs><clipPath id="{u}"><path d="{SQ}"/></clipPath></defs><g clip-path="url(#{u})">{inner}</g>' if sq else inner) + '</svg>'
if __name__ == "__main__":
    from prev import show
    s = ""
    for l, n, dd, f in FAM: s += '<div style="display:flex;gap:14px;margin:10px">' + "".join(pic(f(t), 130) for t in ("vice", "sky", "fl")) + "".join(pic(f("vice" if i % 3 == 0 else "sky" if i % 3 == 1 else "fl", k), 130) for i, (k, _) in enumerate(OCC)) + pic(f("vice"), 44) + pic(f("vice"), 28) + '</div>'
    s += '<div style="display:flex;gap:14px;margin:10px">' + "".join(pic(f(), 130, False) for *_, f in DESK) + '</div><div style="display:flex;gap:14px;margin:10px;background:#20242E;padding:10px">' + "".join(pic(f(z <= 24), z, False) for *_, f in DESK for z in (48, 32, 24, 16)) + '</div>'
    show(f'<div style="background:#F2EFF7;height:100%">{s}</div>', 1440, 1010, "/tmp/flchk/ic2.png")

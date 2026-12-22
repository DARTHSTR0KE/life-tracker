"""Final cast: Ro and Ar. One couple, three worlds, medium build. Patches lens.fig so every scene uses them."""
from core import *
import lens as L, look as K
from look import mk, LK, SK, shirt, openjkt, closedjkt
K1, K2, K3, K4, K5 = "#2B2933", "#4E4B57", "#85828D", "#C3C0C8", "#F0EEF2"; MD = K3
def lk(x0, y0, cx, cy, x1, y1, w, c):
    """One lock: a leaf along a curve, pointed at both ends."""
    a = math.atan2(y1-y0, x1-x0)+math.pi/2; nx, ny = math.cos(a)*w, math.sin(a)*w
    return P(f"M{x0},{y0} Q{cx+nx:.1f},{cy+ny:.1f} {x1},{y1} Q{cx-nx:.1f},{cy-ny:.1f} {x0},{y0}Z", c)
def sp(path, locks):
    u = uid("h"); d, g = lin([(0, "#45424E"), (1, K1)])
    return d + f'<defs><clipPath id="{u}"><path d="{path}"/></clipPath></defs>' + P(path, g) + f'<g clip-path="url(#{u})">' + "".join(lk(*q) for q in locks) + '</g>'
def mir(l): return l + [(202-a, b, 202-c, d, 202-e, f, w, k) for a, b, c, d, e, f, w, k in l]
def ro_beach():  # wavy, middle part, ends just below the ears
    back = sp("M100,28 C50,24 38,62 41,92 C34,102 40,112 36,122 C46,128 56,126 62,118 L140,118 C146,126 156,128 166,122 C162,112 168,102 161,92 C164,62 152,24 100,28Z",
      mir([(48, 70, 36, 100, 42, 126, 6, K2), (44, 80, 44, 104, 38, 122, 4, K4), (54, 92, 54, 110, 48, 126, 3, K5)]))
    front = sp("M46,104 C36,60 54,20 101,19 C148,20 166,60 156,104 C155,86 149,74 138,66 C124,60 110,54 103,40 C94,54 80,60 64,66 C52,76 47,88 46,104Z",
      mir([(100, 20, 58, 24, 44, 82, 8, K2), (100, 28, 66, 38, 47, 90, 6, K4), (100, 36, 78, 56, 52, 78, 5, K5), (98, 24, 66, 30, 42, 72, 3, K5), (100, 42, 84, 60, 58, 72, 3, K3)]))
    return back, front
def ro_city():  # tousled, swept across, ends at the ears
    back = sp("M100,30 C52,26 40,62 44,92 C42,102 40,108 34,112 C44,118 54,116 60,108 L142,108 C148,116 158,118 168,112 C162,108 160,102 158,92 C162,62 150,28 100,30Z",
      mir([(48, 78, 48, 100, 38, 113, 5, K3), (54, 86, 54, 104, 46, 115, 3, K5)]))
    front = lk(108, 24, 102, 6, 122, 2, 6, K4) + lk(96, 24, 86, 8, 98, 0, 6, K2) + lk(120, 24, 126, 10, 140, 10, 5, K3) + sp("M47,98 C36,64 42,28 86,17 C96,11 108,11 114,16 C146,13 166,44 156,98 C154,84 149,74 142,67 C132,61 126,52 127,42 C116,60 94,64 80,62 C80,68 76,72 70,74 C68,70 64,70 60,72 C52,80 49,88 47,98Z",
      [(126, 34, 92, 28, 48, 88, 9, K2), (126, 36, 96, 46, 60, 74, 7, K4), (124, 28, 84, 24, 46, 72, 5, K5), (127, 42, 108, 60, 80, 63, 4, K5), (116, 20, 78, 22, 48, 56, 5, K3), (128, 34, 150, 50, 154, 96, 7, K4), (126, 28, 156, 38, 159, 78, 5, K5), (130, 44, 140, 60, 147, 74, 3, K3), (112, 18, 90, 22, 70, 34, 3, K5)])
    return back, front
def ro_formal():  # combed back, neat at the ears
    back = sp("M100,30 C54,28 42,62 46,94 C46,104 48,112 54,116 L62,104 H140 L148,116 C154,112 156,104 156,94 C160,62 148,28 100,30Z",
      mir([(48, 82, 46, 100, 53, 116, 4, K4)]))
    front = sp("M48,94 C38,46 66,12 108,14 C146,14 166,46 154,94 C153,76 147,64 134,56 C112,48 82,50 64,62 C54,70 49,82 48,94Z",
      [(60, 66, 70, 26, 122, 18, 10, K2), (66, 62, 78, 32, 130, 26, 7, K4), (82, 56, 94, 36, 144, 36, 6, K3), (98, 53, 112, 38, 152, 58, 6, K5), (52, 80, 52, 40, 92, 18, 6, K5), (74, 58, 88, 32, 136, 30, 3, K5), (118, 53, 138, 50, 154, 86, 6, K2), (110, 52, 132, 42, 156, 76, 3, K4), (49, 90, 44, 64, 58, 42, 4, K3)])
    return back, front
_hair0 = K.hair
def hair(st, col, skin, rim):
    return {"ro_beach": ro_beach, "ro_city": ro_city, "ro_formal": ro_formal}[st]() if st.startswith("ro_") else _hair0(st, col, skin, rim)
K.hair = hair
MEDIUM = (46, 42, .9); AH = "#2A1826"; m1, f1 = SK["m1"], SK["f1"]
ov = lambda k, **n: {**k, **n}
C6 = {
 "rio": ov(LK["rio"][1], hair=("ro_beach", MD), name="Beach day"),
 "mia": ov(LK["mia"][1], hair=("hatlong", AH), name="Sundress"),
 "kai": ov(LK["kai"][0], hair=("ro_city", MD), name="Photo walk"),
 "zara": ov(LK["zara"][1], hair=("buns", AH), name="Dungarees"),
 "ash": ov(LK["ash"][1], hair=("ro_formal", MD), skin=m1, arm=("#F6EFE2", "#F6EFE2", "#FFF"), name="White dinner jacket"),
 "noor": ov(LK["noor"][2], hair=("fringe", AH), skin=f1, name="Ivory suit", torso=closedjkt("#F1E8D8", f1, "#DCCFB8", S("M90,150 Q101,176 112,150", "#E9B45C", 2.6))),
}
S0 = 306/327
def fig(c, pose="stand", mood="open", turn=5, tilt=0, item="", shadow=True, mouth="smile", legs=True):
    return f'<g transform="translate({102*(1-S0):.2f} 0) scale({S0:.4f})">{K.fig(C6[c], pose, mood, turn, tilt, mouth, shadow, legs, MEDIUM)}</g>' + item
L.fig = fig
for c in C6: L.W[c]["skin"] = C6[c]["skin"]
if __name__ == "__main__":
    from prev import show
    from rooms import *
    bgc = {"vice": "#3B1F6B", "sky": "#0F4258", "fl": "#4A3421"}
    s = "".join(R(i*250+4, 4, 242, 420, 16, bgc[C6[c]["t"]]) + f'<svg x="{i*250+5}" y="26" width="240" height="384" viewBox="0 0 200 320" overflow="visible">{fig(c)}</svg>' for i, c in enumerate(("rio", "mia", "kai", "zara", "ash", "noor")))
    h = f'<svg width="1500" height="430">{s}</svg>'
    for t in ("vice", "sky", "fl"):
        for f in (h_home, d_date, d_movie, a_sleep, a_game, lambda t: h_peek(t, always=True)): h += frame(f(t), 640, 400, 242, 151, 10, "float:left;margin:4px")
    show(f'<style>{CSS}</style>{h}', 1500, 920, "/tmp/flchk/final.png")

"""Round trip + A day with Ro: road = 07:00 (lower left) to 23:00 (lower right), 300 degrees."""
from watch import *
ang = lambda h: 210 + (min(max(h, 7), 23)-7)/16*300
def arc(r, a0, a1, c, w, ex=""):
    p = lambda a: (225+r*math.sin(math.radians(a)), 225-r*math.cos(math.radians(a))); (x0, y0), (x1, y1) = p(a0), p(a1)
    return f'<path d="M{x0:.1f},{y0:.1f} A{r},{r} 0 {int(a1-a0 > 180)} 1 {x1:.1f},{y1:.1f}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" {ex}/>'
def at(a, s, r=200): return f'<g transform="translate({225+r*math.sin(math.radians(a)):.1f} {225-r*math.cos(math.radians(a)):.1f})">{s}</g>'
def sunic(c): return C(0, 0, 7, c) + "".join(S(f"M{11*math.cos(k*math.pi/4):.1f},{11*math.sin(k*math.pi/4):.1f} L{14.5*math.cos(k*math.pi/4):.1f},{14.5*math.sin(k*math.pi/4):.1f}", c, 2.8) for k in range(8))
def moonic(c): return P("M4,-12 A12.5,12.5 0 1 0 12,6 A10,10 0 0 1 4,-12Z", c)
def dawn(t, s):
    if t != "sky": return s
    import re
    for a, b in (("#061019", "#2C7CA3"), ("#0B3046", "#63AFCB"), ("#127A93", "#A9DBE6"), ("#FF8C8F", "#FFD3B0"), ("#FFC6A0", "#FFE9C9"), ("#155A72", "#5FA3B8"), ("#2F8FA8", "#8CC6D4"), ("#0B2C3B", "#1E5F78"), ("#CBE8F0", "#FFF3C4")): s = s.replace(a, b)
    return re.sub(r'<circle [^>]*r="1.3"[^>]*/>', "", s).replace('r="34" fill="#EAFBFF"', 'r="34" fill="#FFF3C4"')
def inside(t, kind):
    y = 372 if t != "sky" else 350; g = lambda s, k, dy: f'<g transform="translate({225-320*k:.1f} {dy}) scale({k})">{s}</g>'; wall = R(0, 0, 450, 450, 0, RM[t]["wall"])
    if kind == "walk": return sub(dawn(t, WORLD[t](450, eggs=False)) + walker(MAN[t], 172, y, 162), 25, 25, 400, 400, "0 -20 450 440")
    if kind == "date": return sub((WORLD[t](450, eggs=False, night=True) if t != "sky" else WORLD[t](450, eggs=False)) + fireworks(450) + f'<g transform="translate(-95 0)">{pair(t, 320, y, 166)}</g>' + heart(222, 214, 1.5), 25, 25, 400, 400, "0 -20 450 440")
    if kind == "movie": return wall + g(d_apart(t, 640), .62, 158)
    f, k, dy = {"work": (a_work, .84, 116), "read": (a_read, .84, 112), "game": (a_game, .84, 108), "sleep": (a_sleep, .8, 92)}[kind]
    if kind == "sleep": return R(0, 0, 450, 450, 0, mix(RM[t]["wall"], "#07061A", .42)) + f'<g transform="translate({225-262*k:.1f} {dy}) scale({k})">{f(t).replace(">z</text>", "></text>")}</g>' + zz(t, 262, 268, "#FFF1DC", .8)
    return wall + g(f(t), k, dy)
def f_trip(t, hm, kind, nxt, plans, date="Tue 22 Dec", steps="6,240"):
    h = int(hm[:2]) + int(hm[3:])/60; an = ang(h); dim = kind == "dim"; dash = {"vice": "#FFC98A", "sky": "#3FB9D6", "fl": "#E7A85A"}[t]; rc = {"vice": "#2A1A4E", "sky": "#0B2C3B", "fl": "#221A14"}[t]
    if dim:
        o = R(0, 0, 450, 450, 0, "#000") + arc(200, 210, 510, AC[t], 3, 'stroke-dasharray="12 20" opacity=".7"') + "".join(at(ang(p), C(0, 0, 6, "#8F88A6")) for p in plans if p > h) + at(an, C(0, 0, 11, "#E8E3F2"))
        return o + tx(t, hm, 225, 238, 116, "#CFC9DE") + it(nxt, 225, 288, 25, "#8F88A6")
    o = R(0, 0, 450, 450, 0, rc) + f'<circle cx="225" cy="225" r="222" fill="none" stroke="{dash}" stroke-width="3" opacity=".45"/>' + arc(200, 217, 503, dash, 4, 'stroke-dasharray="18 21"')
    if an > 214: o += arc(200, 217, min(an, 490), "#5CE0A4", 7)
    u = uid("c"); o += f'<defs><clipPath id="{u}"><circle cx="225" cy="225" r="172"/></clipPath></defs><g clip-path="url(#{u})">{inside(t, kind)}{scr(40, 268, "8,5,20", .86, 0)}</g><circle cx="225" cy="225" r="173" fill="none" stroke="{dash}" stroke-width="4"/>'
    o += at(207, sunic(AC2[t])) + at(153, moonic(AC2[t])); nx = [p for p in plans if p > h][:1]
    for p in plans: o += at(ang(p), C(0, 0, 11, rc) + C(0, 0, 8, "#5CE0A4") if p <= h else C(0, 0, 15, rc) + C(0, 0, 12, AC2[t]) + C(0, 0, 5, rc) if p in nx else C(0, 0, 11, rc) + C(0, 0, 8, "#FFF"))
    o += at(an, f'<g transform="rotate({an+90:.1f})">{RIDE[t]()}</g>') if kind != "sleep" else at(490, f'<g transform="rotate(220)">{RIDE[t]().split("/>", 1)[1]}</g>')
    v = t == "vice"
    return o + it(date, 225, 90, 23, AC2[t]) + tx(t, hm, 225, 178 if v else 174, 84 if v else 96) + it(nxt, 225, 209, 24) + shoe(190, 420, "#FFF") + it(steps, 243, 429, 24)
PL = [9, 10, 13, 16, 19.5]
MOM = [("Morning, out for a walk", "08:10", "walk", "Pack, 09:00", "1,980"), ("Work hours, at his desk", "10:24", "work", "Lunch, 13:00", "3,410"), ("Early evening, reading", "18:15", "read", "Dinner, 19:30", "7,860"), ("After dinner, playing", "20:40", "game", "All done", "9,120"), ("Movie night, apart", "21:40", "movie", "Coony, 21:30", "9,120"), ("Late, asleep", "23:30", "sleep", "Goodnight", "9,240")]
def mk_(t, m, **k): lab, hm, kind, nx, st = m; return f_trip(t, hm, kind, nx, PL if kind != "movie" else PL + [21.5], steps=st, date="Thu 24 Dec" if kind == "movie" else "Tue 22 Dec")
def b_a():
    o = f"<style>{CSSW}</style>" + head("Round trip, with a day with Ro inside", "The road is your day, from morning (sun) to night (moon). Dots are your plans, and the big one is next. Ro does what fits the hour.")
    for i, m in enumerate(MOM): x, y = 62+(i % 3)*458, 146+(i//3)*480; o += AT(x, y, 390, 390, wsvg(mk_("vice", m), 390)) + tt(x, y+404, m[0], 20, 600, INK, 390, text_align="center")
    return o
def b_b():
    o = f"<style>{CSSW}</style>" + head("The same day in Skyline and First Light", "It follows the theme you pick on your phone.")
    for r, t in enumerate(("sky", "fl")):
        for j, m in enumerate([MOM[k] for k in (0, 1, 2, 3, 5)]): o += AT(48+j*269, 142+r*320, 258, 258, wsvg(mk_(t, m), 258)) + tt(48+j*269, 410+r*320, m[0].split(",")[0], 16, 600, INK, 258, text_align="center")
    return o
def b_c():
    o = f"<style>{CSSW}</style>" + head("Date days, and when your wrist is down", "Ar joins him on date days. With your wrist down, only the road, the time and what is next stay on.")
    q = [(n, f_trip(t, "17:10", "date", "Coony, 17:00", [9, 13, 17], "Sun 27 Dec", "4,020")) for n, t in (("Date day, Vice Nights", "vice"), ("Date day, Skyline", "sky"), ("Date day, First Light", "fl"))] + [("Movie night, Skyline", mk_("sky", MOM[4])), ("Wrist down", f_trip("vice", "10:24", "dim", "Lunch, 13:00", PL))]
    for j, (lab, f) in enumerate(q): o += AT(48+j*269, 142, 258, 258, wsvg(f, 258)) + tt(48+j*269, 412, lab, 16, 600, INK, 258, text_align="center")
    return o
X_ = [("W2A", "Round trip, a day with Ro", b_a, 1430, 1110, "w1", 0, 0, BG), ("W2B", "Round trip, other themes", b_b, 1430, 800, "w1", 0, 1180, BG), ("W2C", "Round trip, date days and wrist down", b_c, 1430, 480, "w1", 0, 2050, BG)]
if __name__ == "__main__":
    import prev
    for n, ti, f, w, h, *_, bg_ in X_ + [q for q in W_ if q[0] in ("W1All", "W1F5")]:
        body = f(); assert "{{" not in body and "}}" not in body, n
        open(OUT+n+".dc.html", "w").write(page(ti, body, w, h, bg_)); print(n, len(body)//1024, "KB")
        prev.show(f'<style>{CSS}</style><div style="width:{w}px;height:{h}px;background:{bg_};position:relative;overflow:hidden;font-family:Inter">{body}</div>', w, h, f"/tmp/flchk/{n}.png")
    from PIL import Image
    prev.show(f'<svg width=450 height=450 viewBox="0 0 450 450">{f_trip("vice", "10:24", "dim", "Lunch, 13:00", PL)}</svg>', 450, 450, '/tmp/d.png'); print("lit", 100*sum(Image.open('/tmp/d.png').convert('L').histogram()[20:])/159043)

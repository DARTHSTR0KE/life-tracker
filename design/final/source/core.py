"""Shared drawing helpers. Every id is unique, so many figures can share a page."""
import math
_n = [0]
def uid(p="g"):
    _n[0] += 1; return f"{p}{_n[0]}"
def mix(a, b, f):
    a, b = (q if len(q) == 6 else "".join(c*2 for c in q) for q in (a.lstrip("#"), b.lstrip("#")))
    return "#%02X%02X%02X" % tuple(round(int(a[i:i+2], 16) * (1 - f) + int(b[i:i+2], 16) * f) for i in (0, 2, 4))
def dk(c, f=.25): return mix(c, "#120A24", f)
def lt(c, f=.3): return mix(c, "#FFFFFF", f)
def lin(stops, x1=0, y1=0, x2=0, y2=1, user=None):
    u = uid(); un = ' gradientUnits="userSpaceOnUse"' if user else ""
    if user: x1, y1, x2, y2 = user
    return f'<defs><linearGradient id="{u}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"{un}>' + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</linearGradient></defs>', f"url(#{u})"
def rad(stops, cx=.4, cy=.4, r=.7):
    u = uid()
    return f'<defs><radialGradient id="{u}" cx="{cx}" cy="{cy}" r="{r}">' + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + '</radialGradient></defs>', f"url(#{u})"
def P(d, fill, extra=""): return f'<path d="{d}" fill="{fill}" {extra}/>'
def S(d, c, w, extra=""): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'
def C(x, y, r, fill, extra=""): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" {extra}/>'
def E(x, y, a, b, fill, extra=""): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{fill}" {extra}/>'
def R(x, y, w, h, r, fill, extra=""): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" {extra}/>'
def T(s, x=0, y=0, rot=0, ox=0, oy=0, sc=1): return f'<g transform="translate({x} {y}) rotate({rot} {ox} {oy}) scale({sc})">{s}</g>'
def seg(L, w1, w2, fill):
    """Tapered capsule from (0,0) down to (0,L)."""
    return P(f"M{-w1/2},0 A{w1/2},{w1/2} 0 0 1 {w1/2},0 L{w2/2},{L} A{w2/2},{w2/2} 0 0 1 {-w2/2},{L}Z", fill)
def box(inner, w, h, vb, extra="", par="xMidYMid slice"):
    return f'<svg width="{w}" height="{h}" viewBox="{vb}" preserveAspectRatio="{par}" aria-hidden="true" style="display: block; {extra}">{inner}</svg>'

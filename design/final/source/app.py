from rooms import *
TK = {"vice": dict(bg="#150F2B", s="#231B45", s2="#352A62", tx="#FFF4E6", mu="#C6BCE3", ac="#FF6AA2", ink="#22002B", pt="#FFB14E", ok="#5BE3B4", r=20, r2=12, f="Anton", fw=400, fs=1, sk="#1C0F45"),
      "sky": dict(bg="#071A23", s="#0F2F3C", s2="#1B4A5B", tx="#EAFBFF", mu="#A9D2DD", ac="#32D2EE", ink="#04161C", pt="#FF8C99", ok="#7BE8B0", r=6, r2=4, f="Saira", fw=700, fs=.88, sk="#061019"),
      "fl": dict(bg="#14100C", s="#231C15", s2="#3A3026", tx="#F4EEE4", mu="#CFC0AA", ac="#E7A85A", ink="#1A120A", pt="#E7A85A", ok="#9CC9A6", r=3, r2=2, f="Rajdhani", fw=700, fs=1.12, sk="#17120E")}
def css(**k): return "; ".join(f"{a.replace('_', '-')}: {b}" for a, b in k.items())
def D(inner, tag="div", cls="", **k): return f'<{tag}{" class=" + chr(34) + cls + chr(34) if cls else ""} style="{css(**k)}">{inner}</{tag}>'
def AT(x, y, w, h, inner, **k): return D(inner, position="absolute", left=f"{x}px", top=f"{y}px", **({"width": f"{w}px"} if w else {}), **({"height": f"{h}px"} if h else {}), **k)
def H(t, s, size, **k): k = {"color": TK[t]["tx"], "line_height": "1.08", **k}; return D(s, font_family=f"'{TK[t]['f']}', sans-serif", font_weight=TK[t]["fw"], font_size=f"{round(size*TK[t]['fs'])}px", **k)
def Tx(t, s, size=15, col=None, w=400, **k): return D(s, font_size=f"{size}px", color=col or TK[t]["tx"], font_weight=w, line_height="1.35", **k)
IC = {"today": "M4 11l8-7 8 7v9H4z M10 20v-5h4v5", "tasks": "M4 6h2 M4 12h2 M4 18h2 M10 6h10 M10 12h10 M10 18h7", "shelf": "M5 4h4v16H5z M9 4h4v16H9z M14.5 5l3.8-1 3.4 15-3.8 1z", "us": "M12 20C2 13 4 5 9 5c2 0 3 2 3 2s1-2 3-2c5 0 7 8-3 15z", "me": "M12 12a4 4 0 100-8 4 4 0 000 8z M4 20c1-5 15-5 16 0", "plus": "M12 5v14 M5 12h14", "tick": "M5 13l5 5L20 6", "play": "M8 5l11 7-11 7z", "dice": "M5 5h14v14H5z M9 9h.01 M15 15h.01 M12 12h.01", "search": "M11 18a7 7 0 100-14 7 7 0 000 14z M20 20l-4-4", "clock": "M12 21a9 9 0 100-18 9 9 0 000 18z M12 7v5l3 2", "pad": "M7 8h10a5 5 0 014 8c-2 2-4-2-5-2H8c-1 0-3 4-5 2a5 5 0 014-8z M8 10v3 M6.5 11.5h3 M16 11h.01", "gift": "M4 10h16v10H4z M3 6h18v4H3z M12 6v14 M12 6c-5 0-5-4-2-4 2 0 2 4 2 4s0-4 2-4c3 0 3 4-2 4z", "film": "M4 5h16v14H4z M8 5v14 M16 5v14", "pin": "M12 21c-8-9-6-17 0-17s8 8 0 17z M12 11h.01", "moon": "M19 14A8 8 0 0110 4a8 8 0 109 10z", "gear": "M12 15a3 3 0 100-6 3 3 0 000 6z M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2 2 M16.4 16.4l2 2 M18.4 5.6l-2 2 M7.6 16.4l-2 2", "inbox": "M4 13l3-8h10l3 8v6H4z M4 13h5l1 3h4l1-3h5", "chev": "M9 6l6 6-6 6"}
def ico(n, c, s=24, w=2): return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" style="display: block; flex: none"><path d="{IC[n]}"/></svg>'
CUT = "polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%)"
def shape(t, big=True): return {"vice": dict(border_radius="22px" if big else "12px"), "sky": dict(clip_path=CUT if big else CUT.replace("14", "9")), "fl": dict(border_radius="2px")}[t]
def btn(t, s, ic=None, w="auto", h=48, ghost=False, size=16):
    k = TK[t]; sh = {"vice": dict(border_radius="999px"), "sky": dict(clip_path="polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)"), "fl": dict(border_radius="2px")}[t]
    return D((ico(ic, k["ink"] if not ghost else k["tx"], 20, 2.4) if ic else "") + D(s, white_space="nowrap"), display="flex", align_items="center", justify_content="center", gap="8px", height=f"{h}px", width=w, padding="0 20px", box_sizing="border-box", background=k["ac"] if not ghost else k["s2"], color=k["ink"] if not ghost else k["tx"], font_size=f"{size}px", font_weight=600, **sh)
def card(t, inner, bg=None, pad="16px", **k):
    b = "" if t != "fl" else "".join(D("", position="absolute", width="10px", height="10px", **{a: "0", c: "0", f"border_{a}": f"2px solid {TK[t]['ac']}", f"border_{c}": f"2px solid {TK[t]['ac']}"}) for a, c in (("top", "left"), ("bottom", "right")))
    return D(inner + b, position="relative", box_sizing="border-box", background=bg or TK[t]["s"], padding=pad, **shape(t), **k)
def pts(t, n, size=14, col=None): return D(f"+{n}", font_size=f"{size}px", font_weight=600, color=col or TK[t]["pt"], flex="none")
def check(t, done=False, s=28):
    k = TK[t]; r = {"vice": "50%", "sky": "4px", "fl": "50%"}[t]
    return D(ico("tick", k["ink"], s-10, 3.4) if done else "", width=f"{s}px", height=f"{s}px", box_sizing="border-box", border="none" if done else f"2.5px solid {k['mu']}", background=k["ok"] if done else "transparent", border_radius=r, display="flex", align_items="center", justify_content="center", flex="none")
def bar(t, f, h=8, col=None):
    k = TK[t]
    if t == "sky": return D("".join(D("", flex="1", height=f"{h}px", background=(col or k["ac"]) if i < round(f*10) else k["s2"]) for i in range(10)), display="flex", gap="3px")
    return D(D("", width=f"{f*100:.0f}%", height="100%", background=col or k["ac"], border_radius="inherit"), height=f"{h if t == 'vice' else 4}px", background=k["s2"], border_radius="99px" if t == "vice" else "0")
def status(col="#FFF"): return AT(0, 0, 390, 44, D("10:42", font_size="15px", font_weight=600, color=col) + D(R(0, 3, 17, 10, 3, "none", f'stroke="{col}" stroke-width="1.5"') and f'<svg width="22" height="14" viewBox="0 0 22 14"><rect x="1" y="2" width="17" height="10" rx="3" fill="none" stroke="{col}" stroke-width="1.6"/><rect x="3" y="4" width="10" height="6" rx="1.4" fill="{col}"/><rect x="19.4" y="5" width="2" height="4" rx="1" fill="{col}"/></svg>'), display="flex", justify_content="space-between", align_items="center", padding="4px 26px 0", box_sizing="border-box", z_index=9)
TABS = [("today", "Today"), ("tasks", "Tasks"), ("shelf", "Shelf"), ("us", "Us"), ("me", "Me")]
def tabs(t, on):
    k = TK[t]; o = ""
    for i, (a, b) in enumerate(TABS):
        c = k["ac"] if a == on else k["mu"]
        mark = {"vice": D("", position="absolute", top="0", left="50%", margin_left="-18px", width="36px", height="4px", border_radius="0 0 6px 6px", background=k["ac"]), "sky": D("", position="absolute", top="0", left="14px", right="14px", height="3px", background=k["ac"], transform="skewX(-30deg)"), "fl": D("", position="absolute", top="-1px", left="50%", margin_left="-5px", width="10px", height="10px", border_radius="50%", background=k["bg"], border=f"2px solid {k['ac']}", box_sizing="border-box", margin_top="-5px")}[t] if a == on else ""
        o += D(mark + ico(a, c, 24, 2.3 if a == on else 2) + D(b, font_size="12px", font_weight=600 if a == on else 500, color=c), position="relative", flex="1", display="flex", flex_direction="column", align_items="center", justify_content="center", gap="4px", height="64px")
    return AT(0, 764, 390, 80, D(o, display="flex"), background=k["bg"], border_top=f"1px solid {k['s2']}", box_sizing="border-box", z_index=5)
def phone(t, inner, on=None, bg=None):
    k = TK[t]; return D(inner + status() + (tabs(t, on) if on else ""), position="relative", width="390px", height="844px", background=bg or k["bg"], border_radius="38px", overflow="hidden", flex="none", font_family="Inter, sans-serif")
def scene(t, inner, w, h, vw=None, vh=400, x=0, y=0, fade=None):
    vw = vw or w / h * vh; k = TK[t]
    return AT(x, y, w, h, frame(inner, f"{vw:.0f}", vh, w, h) + (D("", position="absolute", left="0", right="0", bottom="0", height=f"{fade}px", background=f"linear-gradient(to bottom, {k['bg']}00, {k['bg']})") if fade else ""), overflow="hidden")
def scrim(h, a=.62): return AT(0, 0, 390, h, "", background=f"linear-gradient(to bottom, rgba(6,5,16,{a}), rgba(6,5,16,0))", pointer_events="none")
SH = "0 1px 10px rgba(0,0,0,.45)"
DAY = [("08:00", "Morning walk", 10, 1), ("09:30", "Send the website copy", 20, 1), ("10:30", "Edit the event reel", 40, 2), ("13:00", "Lunch, away from the desk", 10, 0), ("16:00", "Call the bank", 20, 0), ("21:00", "Read 20 pages", 15, 0)]
HB = [("Steps", .62, "6.2k"), ("Push-ups", 1, ""), ("Plank", 0, "60s"), ("Read", .5, "10p")]
def habit(t, n, f, lab, s=42):
    k = TK[t]; c = s/2; r = c-3; L_ = 2*math.pi*r
    if t == "sky":
        pts_ = [(c+r*math.sin(i*math.pi/3), c-r*math.cos(i*math.pi/3)) for i in range(7)]; d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts_); L_ = 6*r
        g = S(d, k["s2"], 5) + (S(d, k["ac"], 5, f'stroke-dasharray="{L_*f:.1f} 400"') if f else ""); full = P(d + "Z", k["ok"], f'stroke="{k["ok"]}" stroke-width="5" stroke-linejoin="round"')
    else:
        g = f'<circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="{k["s2"]}" stroke-width="5"/>' + (f'<circle cx="{c}" cy="{c}" r="{r}" fill="none" stroke="{k["ac"]}" stroke-width="5" stroke-linecap="round" stroke-dasharray="{L_*f:.1f} 400" transform="rotate(-90 {c} {c})"/>' if f else ""); full = C(c, c, c-.5, k["ok"])
    inner = full + S(f"M{c-7},{c} l5,5 l9,-10", k["ink"], 3.6) if f == 1 else g + f'<text x="{c}" y="{c+4.5}" text-anchor="middle" font-family="Inter" font-weight="600" font-size="{12 if s < 46 else 13}" fill="{k["tx"]}">{lab}</text>'
    return D(f'<svg width="{s}" height="{s}" viewBox="0 0 {s} {s}" style="display:block;margin:0 auto;overflow:visible">{inner}</svg>' + Tx(t, n, 12, k["mu"], 500, text_align="center", margin_top="5px", white_space="nowrap"), flex="1")
def habits(t, s=42): return D("".join(habit(t, *h, s=s) for h in HB), display="flex", gap="4px")
# ---------------------------------------------------------------- phone: Today
def rail(t, ys, now, h):
    """Vertical day route at the left edge. ys: y of each stop, now: index of the current one, h: total height."""
    k = TK[t]; x = 31; o = ""
    if t == "vice":
        d = f"M390,18 H100 Q31,18 31,86 V{h}"
        o = S(d, "#2C2150", 40, 'stroke-linecap="butt"') + S(d, "#3E2F6E", 44, 'opacity=".0"') + S(d, "#FFC98A", 3, 'stroke-dasharray="14 14" opacity=".9"')
        for i, y in enumerate(ys):
            if i < now: o += C(x, y, 12, k["ok"]) + S(f"M{x-5},{y} l4,4 l7,-8", k["ink"], 3)
            elif i > now: o += C(x, y, 8, "#2C2150") + C(x, y, 8, "none", f'stroke="{k["mu"]}" stroke-width="3"')
        o += f'<g transform="translate({x} {ys[now]})"><g class="bob">' + R(-14, -26, 28, 52, 10, "#36C9D9") + R(-10, -10, 20, 24, 5, "#17102B") + R(-9, 12, 18, 7, 3, "#7DE6F2") + R(-9, -4, 18, 12, 3, "#FFF1DC") + C(0, 2, 6, "#D9D7DA") + R(-12, 22, 7, 5, 2, "#FFE9A8") + R(5, 22, 7, 5, 2, "#FFE9A8") + P("M-12,26 L-22,64 H22 L12,26Z", "#FFE9A8", 'opacity=".25"') + '</g></g>'
    elif t == "sky":
        o = R(8, 0, 46, h, 0, "#0D3342") + R(4, 0, 54, 9, 1, "#2E7D95") + S(f"M8,0 V{h} M54,0 V{h}", "#1F6076", 2)
        yy = 24
        while yy < h:
            lit = yy < ys[now] - 24
            if min(abs(yy+8-q) for q in ys) < 22: yy += 14; continue
            for wx in (15, 35): o += R(wx, yy, 12, 17, 1, ("#FFD98A" if lit else "#0A2530"))
            yy += 28
        for i, y in enumerate(ys):
            if i < now: o += R(x-14, y-14, 28, 28, 4, k["ok"]) + S(f"M{x-6},{y} l5,5 l8,-10", k["ink"], 3.4)
            elif i > now: o += R(x-11, y-11, 22, 22, 3, "#0D3342", f'stroke="{k["mu"]}" stroke-width="3"')
        o += S(f"M{x},0 V{ys[now]-30}", "#CFF7FF", 1.6) + f'<g transform="translate({x-31} {ys[now]-48}) scale(.31)"><g class="sway">{L.fig("kai", dict(la=(172, 4), ra=(176, -4), ll=(20, 30), rl=(-16, 40)), "happy", shadow=False)}</g></g>'
    else:
        o = S(f"M{x},0 V{h}", "#5B4732", 2, 'stroke-dasharray="2 7"') + S(f"M{x},0 V{ys[now]}", k["ac"], 2.4) + "".join(S(f"M{x-14},{y} h7", "#5B4732", 2) for y in range(20, int(h), 26))
        for i, y in enumerate(ys):
            if i < now: o += T(R(-9, -9, 18, 18, 1, k["ok"]), x, y, 45) + S(f"M{x-4},{y} l3,3 l6,-7", k["ink"], 2.8)
            elif i > now: o += T(R(-7, -7, 14, 14, 1, k["bg"], f'stroke="{k["mu"]}" stroke-width="2.4"'), x, y, 45)
        y = ys[now]; o += watch(x, y, 25, .5)
    return AT(0, 0, 390, h, f'<svg width="390" height="{h}" viewBox="0 0 390 {h}" style="display:block;overflow:visible" aria-hidden="true">{o}</svg>', pointer_events="none")
def watch(x, y, r, f, face="", col="#E7A85A"):
    a = 2*math.pi*f; X, Y = x+r*.8*math.sin(a), y-r*.8*math.cos(a)
    return C(x, y, r, "#0E0B08", f'stroke="#CFC0AA" stroke-width="{r*.09:.1f}"') + "".join(S(f"M{x+r*.92*math.sin(q):.1f},{y-r*.92*math.cos(q):.1f} L{x+r*(.8 if i%3 else .72)*math.sin(q):.1f},{y-r*(.8 if i%3 else .72)*math.cos(q):.1f}", "#F4EEE4", max(1.4, r*.035)) for i, q in enumerate(k*math.pi/6 for k in range(12))) + S(f"M{x},{y-r*.64} A{r*.64:.1f},{r*.64:.1f} 0 {1 if f > .5 else 0} 1 {x+r*.64*math.sin(a):.1f},{y-r*.64*math.cos(a):.1f}", col, r*.14) + (face or S(f"M{x},{y} L{x+r*.4*math.sin(a):.1f},{y-r*.4*math.cos(a):.1f} M{x},{y} l{r*.2:.1f},{-r*.16:.1f}", "#F4EEE4", r*.09))
def p_today(t):
    k = TK[t]; v = t == "vice"; top = 246; ys = [128, 218, 330, 374, 418] if v else [100, 190, 306, 352, 398]; X = 74
    day = [("", "2 done this morning", 1), ("", "", 2), ("13:00", "Lunch, away from the desk", 0), ("16:00", "Call the bank", 0), ("19:30", "Pack for Alibaug", 0)]
    o = scene(t, h_home(t, 390/250*400, .5, 180), 390, 250)
    o += scrim(110, .45) + AT(22, 48, 250, None, H(t, "Tuesday 22", 32, text_shadow=SH) + Tx(t, "4 left, about 2 hours", 14, "#FFF", 500, text_shadow=SH, margin_top="3px"))
    o += AT(282, 52, 86, 34, D("1,240", font_size="15px", font_weight=600, color=k["ink"]), background=k["pt"], display="flex", align_items="center", justify_content="center", **({"border_radius": "99px"} if v else {"clip_path": "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)"} if t == "sky" else {"border_radius": "2px"}))
    b = rail(t, ys, 1, 640) + AT(X, 46 if v else 14, 300, 62, habits(t))
    for y, (tm, ti, st) in zip(ys, day):
        if st != 2: b += AT(X, y-22, 296, 44, Tx(t, ti, 15, k["mu"] if st else k["tx"], 500, flex="1", white_space="nowrap") + (ico("chev", k["mu"], 18) if st else Tx(t, tm, 13, k["mu"], 500)), display="flex", align_items="center", gap="12px")
    now = card(t, D(D(Tx(t, "Now, until 11:15", 13, k["ac"], 600) + H(t, "Edit the event reel", 23, margin_top="4px", white_space="nowrap"), flex="1", min_width="0") + pts(t, 40, 15), display="flex", gap="8px") + D(bar(t, .5), margin="12px 0 8px") + D(D(Tx(t, "Next: add the captions", 14, k["tx"], 500, white_space="nowrap") + Tx(t, "Step 3 of 4", 13, k["mu"]), flex="1") + btn(t, "Start", "play", h=44, size=15), display="flex", align_items="center", gap="10px"), pad="14px 14px 14px 16px", bg=k["s"])
    b += AT(X, ys[1]-66, 300, None, now)
    fab = AT(318, 694, 56, 56, ico("plus", k["ink"], 26, 2.8), background=k["ac"], display="flex", align_items="center", justify_content="center", z_index=6, box_shadow="0 6px 18px rgba(0,0,0,.4)", **({"border_radius": "50%"} if v else {"clip_path": "polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)"} if t == "sky" else {"border_radius": "50%"}))
    return phone(t, o + AT(0, top + (2 if v else 4), 390, 520, b, background=k["bg"], overflow="hidden") + fab, "today")
# ---------------------------------------------------------------- phone: focus
def gauge(t, s, f=.62, tm="17:04"):
    k = TK[t]; c = s/2; o = ""
    P_ = lambda a, r: (c + r*math.sin(a), c - r*math.cos(a))
    if t == "vice":
        a0, a1 = -2.3, 2.3
        for i in range(24):
            a = a0 + (a1-a0)*i/23; on = i/23 <= f; x1, y1 = P_(a, c-8); x2, y2 = P_(a, c-26); o += S(f"M{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f}", ("#FF6AA2" if i < 16 else "#FFB14E") if on else k["s2"], 7)
        a = a0+(a1-a0)*f; x1, y1 = P_(a, c-34); x2, y2 = P_(a, c-52); o += S(f"M{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f}", "#FFF4E6", 5)
    elif t == "sky":
        for r in (c-6, c-30): o += "<path d='M" + " L".join(f"{P_(i*math.pi/4, r)[0]:.1f},{P_(i*math.pi/4, r)[1]:.1f}" for i in range(8)) + f"Z' fill='none' stroke='{k['s2']}' stroke-width='3'/>"
        for i in range(8):
            a, b = i*math.pi/4, (i+1)*math.pi/4; x1, y1 = P_(a, c-18); x2, y2 = P_(b, c-18)
            if (i+1)/8 <= f+.06: o += S(f"M{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f}", k["ac"], 13, 'stroke-linecap="butt"')
            x3, y3 = P_(a, c-2); x4, y4 = P_(a, c-46); o += S(f"M{x3:.1f},{y3:.1f} L{x4:.1f},{y4:.1f}", "#CFF7FF", 2)
    else: o = watch(c, c, c-4, f, " ").replace('stroke="#E7A85A"', f'stroke="{k["ac"]}"')
    return D(f'<svg width="{s}" height="{s}" viewBox="0 0 {s} {s}" style="display:block">{o}</svg>' + D(H(t, tm, s*.2) + Tx(t, "left", 13, k["mu"]), position="absolute", inset="0", display="flex", flex_direction="column", align_items="center", justify_content="center"), position="relative", width=f"{s}px", height=f"{s}px", flex="none")
def p_focus(t):
    k = TK[t]; o = scene(t, a_work(t), 390, 300, 520, 400, fade=50)
    steps = [("Pick the best shots", 1), ("Trim to 40 seconds", 1), ("Add the captions", 2), ("Export and send", 0)]
    o += AT(0, 306, 390, None, H(t, "Edit the event reel", 26, text_align="center"))
    o += AT(95, 350, 200, 200, gauge(t, 200))
    o += AT(28, 562, 334, None, "".join(D(check(t, s == 1, 24) + Tx(t, a, 15, k["mu"] if s == 1 else k["tx"], 600 if s == 2 else 400), display="flex", gap="12px", align_items="center", height="38px") for a, s in steps))
    o += AT(24, 736, 342, None, D(btn(t, "Pause", None, "110px", 52, True) + btn(t, "Step done", "tick", "100%", 52), display="flex", gap="10px"))
    o += AT(130, 806, 130, 20, Tx(t, "Keep for later", 12, k["mu"], text_align="center", white_space="nowrap", margin="0 -20px"))
    return phone(t, o)
# ---------------------------------------------------------------- phone: tasks
def row(t, ti, sub="", p=None, done=False, tag=None, h=51):
    k = TK[t]; return D(check(t, done) + D(Tx(t, ti, 15, k["mu"] if done else k["tx"], 500, white_space="nowrap", overflow="hidden", text_overflow="ellipsis") + (Tx(t, sub, 13, k["mu"]) if sub else ""), flex="1", min_width="0") + (pts(t, p) if p else ""), display="flex", align_items="center", gap="14px", height=f"{h}px")
def seg(t, items, on):
    k = TK[t]; return D("".join(D(a, flex="1", height="38px", display="flex", align_items="center", justify_content="center", font_size="14px", font_weight=600 if i == on else 500, color=k["ink"] if i == on else k["mu"], background=k["ac"] if i == on else "transparent", **shape(t, False) if i == on else {}) for i, a in enumerate(items)), display="flex", background=k["s"], padding="4px", **({"border_radius": "16px"} if t == "vice" else {}))
def p_tasks(t):
    k = TK[t]; o = AT(22, 58, 300, None, H(t, "Tasks", 34)) + AT(326, 60, 44, 44, ico("search", k["mu"], 24), display="flex", align_items="center", justify_content="center")
    o += AT(20, 112, 350, None, seg(t, ["Today", "This week", "Someday"], 0))
    sort = card(t, D(D(H(t, "3 to sort", 20) + Tx(t, "Swipe right for today, left for someday", 13, k["mu"], margin_top="2px"), flex="1") + D("1 of 3", font_size="13px", color=k["mu"]), display="flex", align_items="center") + D(Tx(t, "Ask about the Alibaug ferry", 16, None, 600) + Tx(t, "Noted last night", 13, k["mu"]), background=k["s2"], padding="14px 16px", margin_top="12px", transform="rotate(-1.4deg)", **shape(t, False)), pad="16px")
    o += AT(20, 174, 350, None, sort)
    o += AT(22, 350, 346, None, D(H(t, "Matters today", 19) + Tx(t, "1 hr 30", 13, k["mu"]), display="flex", justify_content="space-between", align_items="baseline") + row(t, "Edit the event reel", "Step 3 of 4", 40) + row(t, "Call the bank", "16:00", 40) + D("", height="14px") + D(H(t, "Quick ones", 19) + Tx(t, "15 min", 13, k["mu"]), display="flex", justify_content="space-between", align_items="baseline") + row(t, "Reply to Pritika", "5 min", 15) + row(t, "Water the plants", "5 min", 15) + row(t, "Book the cab", "", 15, True))
    o += AT(16, 700, 358, 52, D(ico("plus", k["ac"], 22, 2.6) + Tx(t, "Add a task, like “gym at 7 tomorrow”", 15, k["mu"]), display="flex", align_items="center", gap="12px", height="100%", padding="0 16px"), background=k["s2"], z_index=6, **shape(t))
    return phone(t, o, "tasks")
# ---------------------------------------------------------------- phone: shelf
CV = [("Night Drive", "#FF6AA2", "#3B1D78"), ("Salt & Smoke", "#E98A5B", "#3A1A12"), ("Paper Moons", "#5BE3FF", "#0B2C5A"), ("The Long Tide", "#7BE8B0", "#0D3B3A"), ("Quiet Signal", "#FFD04A", "#5A2816"), ("Low Orbit", "#B9A6FF", "#1B1446")]
def cover(i, w, h=None, badge=""):
    n, a, b = CV[i % 6]; h = h or w*1.42; art = [C(50, 58, 24, a) + P("M0,100 L40,74 L64,92 L100,66 V142 H0Z", a, 'opacity=".5"'), P("M50,30 q26,30 0,62 q-26,-32 0,-62z", a) + C(50, 74, 9, b), C(36, 50, 17, a) + C(68, 72, 11, a, 'opacity=".6"') + S("M8,104 H92", a, 3), "".join(S(f"M0,{60+j*13} q25,-14 50,0 t50,0", a, 4) for j in range(4)), "".join(f'<circle cx="50" cy="66" r="{8+j*11}" fill="none" stroke="{a}" stroke-width="3.6"/>' for j in range(4)), C(50, 64, 20, a) + f'<ellipse cx="50" cy="64" rx="38" ry="9" fill="none" stroke="{a}" stroke-width="4" transform="rotate(-18 50 64)"/>'][i % 6]
    return f'<svg width="{w}" height="{h:.0f}" viewBox="0 0 100 142" preserveAspectRatio="none" style="display:block;border-radius:6px;flex:none"><rect width="100" height="142" fill="{b}"/>{art}<text x="8" y="22" font-family="Inter" font-weight="700" font-size="11.5" fill="#FFF">{n.split(" ")[0]}</text><text x="8" y="133" font-family="Inter" font-weight="700" font-size="11.5" fill="#FFF">{" ".join(n.split(" ")[1:]).replace("&", "&amp;")}</text></svg>'
def p_shelf(t):
    k = TK[t]; o = scene(t, a_read(t, win=False), 390, 236, 560, 400, y=0, fade=70) + scrim(110, .5) + AT(22, 58, 300, None, H(t, "Shelf", 34, text_shadow=SH))
    o += AT(20, 206, 350, None, seg(t, ["Now", "Books", "Games"], 0), z_index=2)
    def it(i, title, sub, f, act): return D(cover(i, 62) + D(Tx(t, title, 16, None, 600) + Tx(t, sub, 13, k["mu"], margin="1px 0 8px") + bar(t, f, 7), flex="1", min_width="0") + D(act, display="flex", align_items="center", justify_content="center", width="62px", height="44px", background=k["s2"], font_size="14px", font_weight=600, color=k["tx"], flex="none", **shape(t, False)), display="flex", gap="14px", align_items="center", height="98px")
    o += AT(22, 266, 346, None, it(3, "The Long Tide", "Page 148 of 320", .46, "+20 p") + it(2, "Paper Moons", "Game, 11 of 24 hrs", .45, "+1 hr") + it(5, "Low Orbit", "Game, 3 of 40 hrs", .08, "+1 hr"))
    o += AT(22, 578, 346, None, D(H(t, "Up next", 19) + Tx(t, "See all 23", 14, k["ac"], 600), display="flex", justify_content="space-between", align_items="baseline", margin_bottom="12px") + D("".join(cover(i, 78) for i in (0, 1, 4)) + D(ico("dice", k["ac"], 26) + Tx(t, "Pick one", 13, None, 600, margin_top="6px"), width="78px", height="111px", background=k["s"], display="flex", flex_direction="column", align_items="center", justify_content="center", **shape(t, False)), display="flex", gap="11px"))
    return phone(t, o, "shelf")
# ---------------------------------------------------------------- phone: us
def p_us(t):
    k = TK[t]; o = scene(t, d_date(t, 470, 235, 215), 390, 440, 390, 440, fade=120).replace('viewBox="0 0 390 440"', 'viewBox="40 0 390 440"')
    o += scrim(130)
    o += AT(22, 58, 200, None, H(t, "Us", 34, text_shadow=SH)) + AT(250, 56, 120, None, H(t, "219", 28, text_align="center") + Tx(t, "days together", 13, "#FFF", 500, text_align="center"), background="rgba(8,6,20,.72)", padding="8px 0", **shape(t, False))
    o += AT(22, 384, 346, None, H(t, "Date day in 5 days", 30, text_shadow=SH) + Tx(t, "Sunday 27 December, 17:00", 15, k["tx"], 400, margin_top="6px"))
    o += AT(20, 462, 350, None, D(btn(t, "Plan it", None, "100%", 48) + btn(t, "Movie night", "film", "100%", 48, True), display="flex", gap="10px"))
    o += AT(22, 532, 346, None, D(H(t, "Coming up", 19) + Tx(t, "Add", 14, k["ac"], 600), display="flex", justify_content="space-between", align_items="baseline") + "".join(D(D(H(t, a, 20, text_align="center") + Tx(t, b, 12, k["mu"], text_align="center"), width="46px", flex="none") + D(Tx(t, c, 15, None, 500) + Tx(t, d, 13, k["mu"]), flex="1") + ico(e, k["mu"], 20), display="flex", gap="14px", align_items="center", height="58px") for a, b, c, d, e in (("24", "Dec", "Movie night, apart", "21:30", "film"), ("27", "Dec", "Date day", "17:00", "us"), ("16", "Jan", "Weekend in Alibaug", "2 nights, ferry not booked", "pin"))))
    return phone(t, o, "us")
# ---------------------------------------------------------------- phone: me
def p_me(t):
    k = TK[t]; o = scene(t, a_game(t), 390, 300, 520, 400, fade=60) + scrim(110, .5) + AT(22, 58, 220, None, H(t, "Your place", 34, text_shadow=SH)) + AT(282, 60, 88, 36, D("Settings", font_size="14px", font_weight=600, color=k["ink"]), background=k["tx"], display="flex", align_items="center", justify_content="center", **shape(t, False))
    st = lambda a, b: D(H(t, a, 28) + Tx(t, b, 13, k["mu"], margin_top="2px"), flex="1")
    o += AT(24, 300, 342, None, D(st("1,240", "points to spend") + st("12", "day streak") + st("Lv 7", "160 to level 8"), display="flex", gap="10px"))
    o += AT(24, 372, 342, None, D("".join(D(D(ico("tick", k["ink"], 18, 3.2) if i < 5 else "", height="36px", display="flex", align_items="center", justify_content="center", background=k["ok"] if i < 5 else (k["s2"] if i > 5 else "transparent"), border=f"2.5px solid {k['ac']}" if i == 5 else "none", box_sizing="border-box", **({"border_radius": "50%", "width": "36px", "margin": "0 auto"} if t != "sky" else {"clip_path": "polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)" if i != 5 else "none"})) + Tx(t, d, 12, k["mu"], text_align="center", margin_top="4px"), flex="1") for i, d in enumerate(("Thu", "Fri", "Sat", "Sun", "Mon", "Today", "Wed"))), display="flex", gap="6px"))
    tr = lambda ic, a, b, ok=True: D(ico(ic, k["pt"], 26) + Tx(t, a, 14, None, 600, margin_top="10px") + Tx(t, b, 13, k["pt"] if ok else k["mu"], 500), flex="1", background=k["s"], padding="14px", box_sizing="border-box", height="112px", **shape(t, False))
    o += AT(20, 456, 350, None, D(H(t, "Treats", 19) + Tx(t, "All treats", 14, k["ac"], 600), display="flex", justify_content="space-between", margin="0 4px 10px") + D(tr("film", "Movie, guilt free", "300") + tr("gift", "Fancy coffee", "450") + tr("pad", "New game", "4,000", False), display="flex", gap="10px"))
    eg = {"vice": ("Found the painted egg", "2 of 5 secrets here"), "sky": ("Met the spider on the thread", "2 of 5 secrets here"), "fl": ("Opened the briefcase", "2 of 5 secrets here")}[t]
    pic = {"vice": T(tower_egg(0, 206), 24, 6, sc=1) , "sky": T(spider(10).replace("class=\"drop\"", ""), 25, 4, sc=1.6), "fl": T(case(), 24, 42, sc=1)}[t]
    o += AT(20, 624, 350, None, card(t, D(f'<svg width="50" height="54" viewBox="0 0 50 54" style="flex:none;border-radius:6px;background:{k["s2"]};display:block">{pic}</svg>' + D(Tx(t, eg[0], 15, None, 600) + Tx(t, eg[1], 13, k["mu"]), flex="1") + ico("chev", k["mu"], 20), display="flex", gap="14px", align_items="center"), pad="12px 14px"))
    return phone(t, o, "me")
# ---------------------------------------------------------------- phone: goodnight
def p_night(t):
    k = TK[t]; o = scene(t, a_sleep(t), 390, 350, 446, 400, fade=70) + AT(24, 356, 342, None, H(t, "That was a full day", 32) + Tx(t, "5 things done, 6,200 steps, 22 pages.", 16, k["mu"], margin_top="8px"))
    o += AT(24, 452, 342, None, D(D(H(t, "+145", 34, color=k["pt"]) + Tx(t, "points today", 13, k["mu"]), flex="1") + D(H(t, "13", 34) + Tx(t, "day streak", 13, k["mu"]), flex="1"), display="flex"))
    o += AT(20, 538, 350, None, card(t, Tx(t, "One thing did not fit", 13, k["mu"]) + D(Tx(t, "Call the bank", 17, None, 600), margin="2px 0 12px") + D(btn(t, "Tomorrow", None, "100%", 44, True, 15) + btn(t, "Someday", None, "100%", 44, True, 15), display="flex", gap="10px")))
    o += AT(24, 700, 342, None, btn(t, "Goodnight", "moon", "100%", 54)) + AT(24, 772, 342, None, Tx(t, "Tomorrow starts with a walk at 8", 14, k["mu"], text_align="center"))
    return phone(t, o)
def tall(t, inner_top, scale, w=390, h=844):
    """World with extra night sky above, to fill a phone."""
    c = {"vice": "#0B0A24", "sky": "#061019", "fl": "#0B0907"}[t]; W = w/scale; Hh = h/scale; up = Hh-440; inner_top += R(0, 398, W, 60, 0, {"vice": "#1B1038", "sky": "#0A2530", "fl": "#14100C"}[t])
    st = "".join(C((i*97) % W, -up + (i*61) % (up+60), 1.3, "#FFF", 'opacity=".8"') for i in range(46))
    return AT(0, 0, w, h, f'<svg width="{w}" height="{h}" viewBox="0 {-up:.1f} {W:.1f} {Hh:.1f}" style="display:block;background:{c}">{inner_top}{st}</svg>'), W, up
def p_live(t):
    k = TK[t]; sc = 1.28; W = 390/sc
    more = "".join(f'<g transform="translate({x} {y}) scale({s_})">{fireworks(400)}</g>' for x, y, s_ in ((-40, -190, .95), (30, -110, .7)))
    bg, W, up = tall(t, d_date(t, round(W), W*.5, 190).replace(web(), "").replace(spider(56), "") + more, sc)
    o = bg + scrim(200, .5) + AT(24, 64, 342, None, H(t, "Date day", 44, text_shadow=SH, text_align="center") + Tx(t, "Everything else can wait until tomorrow", 16, "#FFF", 500, text_align="center", text_shadow=SH, margin_top="6px"))
    return phone(t, o + AT(125, 776, 140, 46, D("End the day", font_size="15px", font_weight=600, color="#FFF"), background="rgba(8,6,20,.66)", display="flex", align_items="center", justify_content="center", **shape(t, False)))
def p_movie(t):
    k = TK[t]; m = RM[t]
    def half(c, mood, w1):
        bk, fr = sofa(t, 34, 236); return R(0, -30, 330, 360, 0, w1) + (window(t, 92, 26, 140, 100, True) if c == MAN[t] else "") + R(0, 326, 330, 80, 0, m["floor"]) + bk + ch(c, 66, 352, 225, "slump", mood, shadow=False, legs=False, cls="bob") + fr + popcorn(152, 318) + f'<g class="flick"><rect width="330" height="400" fill="#7DE6F2" opacity=".16"/></g>'
    o = AT(0, 0, 390, 470, f'<svg width="390" height="470" viewBox="0 -24 330 398" preserveAspectRatio="xMidYMin slice" style="display:block;background:{m["wall2"]}">{half(WOM[t], "heart", m["wall2"])}</svg>', overflow="hidden")
    o += AT(0, 400, 390, 444, f'<svg width="390" height="444" viewBox="0 0 330 376" preserveAspectRatio="xMidYMin slice" style="display:block;background:{m["wall"]}">{half(MAN[t], "play", m["wall"])}</svg>', clip_path="polygon(0 60px, 100% 0, 100% 100%, 0 100%)", overflow="hidden")
    o += AT(0, 400, 390, 70, f'<svg width="390" height="70" viewBox="0 0 390 70" style="display:block"><path d="M-10,63 L400,-1" stroke="#FFF1DC" stroke-width="8"/><circle cx="195" cy="31" r="25" fill="#FF5C8A"/><path transform="translate(195 33) scale(1.5)" d="M0,10 C-16,-2 -9,-14 0,-6 C9,-14 16,-2 0,10Z" fill="#FFF"/></svg>')
    o += scrim(170, .72) + AT(24, 54, 342, None, H(t, "Movie night, apart", 32, text_shadow=SH) + Tx(t, "42 minutes in", 15, "#FFF", 500, text_shadow=SH, margin_top="4px"))
    return phone(t, o + AT(125, 776, 140, 46, D("End the film", font_size="15px", font_weight=600, color="#FFF"), background="rgba(8,6,20,.72)", display="flex", align_items="center", justify_content="center", **shape(t, False)))
PH = [("Today", p_today), ("Focus", p_focus), ("Tasks", p_tasks), ("Shelf", p_shelf), ("Us", p_us), ("Me", p_me), ("Goodnight", p_night)]

import sys, final
from trips import *
from app import *
from boards import *
IC.update({"cal": "M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4", "plane": "M21 4c-2-2-4 0-6 2L4 4l-1 2 8 5-4 4-3-1-1 1 4 2 2 4 1-1-1-3 4-4 5 8 2-1-2-11c2-2 4-4 3-5z", "train": "M6 4h12v12H6z M6 10h12 M9 13h.01 M15 13h.01 M8 16l-2 4 M16 16l2 4", "bus": "M4 5h16v12H4z M4 11h16 M8 17v2 M16 17v2 M8 14h.01 M16 14h.01", "car": "M4 16v-4l2-5h12l2 5v4z M4 12h16 M7 16v2 M17 16v2", "ferry": "M3 14h18l-3 5H6z M7 14V8h9l2 6 M10 8V5", "bike": "M6 18a3 3 0 100-6 3 3 0 000 6z M18 18a3 3 0 100-6 3 3 0 000 6z M6 15h7l3-8h3 M9 10h4", "music": "M9 18a3 3 0 11-3-3h3V5l10-2v12 M19 15a3 3 0 11-3-3h3", "food": "M7 3v18 M4 3v5c0 3 6 3 6 0V3 M17 3c-3 2-3 9 0 10v8", "party": "M9 11a3 3 0 100-6 3 3 0 000 6z M17 11a2.5 2.5 0 100-5 M3 20c0-8 12-8 12 0 M17 14c3 0 4 3 4 6", "bag": "M4 9h16v11H4z M9 9V5h6v4 M4 14h16", "home": IC["today"], "star": "M12 3l2.7 6 6.3.6-4.8 4.2 1.4 6.2-5.6-3.3L6.4 20l1.4-6.2L3 9.6 9.3 9z", "work": "M4 8h16v12H4z M9 8V5h6v3"})
def chip(t, ic, s, on=False, w=None, h=44): k = TK[t]; return D((ico(ic, k["ink"] if on else k["ac"], 20) if ic else "") + D(s, white_space="nowrap"), display="flex", align_items="center", justify_content="center", gap="8px", height=f"{h}px", padding="0 13px", box_sizing="border-box", background=k["ac"] if on else k["s2"], color=k["ink"] if on else k["tx"], font_size="14px", font_weight=600, **({"width": f"{w}px"} if w else {}), **shape(t, False))
def tog(t, on=True): k = TK[t]; return D(D("", width="24px", height="24px", border_radius="50%" if t != "sky" else "4px", background=k["ink"] if on else k["mu"], margin_left="22px" if on else "0"), width="52px", height="30px", padding="3px", box_sizing="border-box", background=k["ac"] if on else k["s2"], border_radius="99px" if t != "sky" else "6px", flex="none")
def tod(t, title, sub, sc, vx, crd, rows, ys, off=0, fade=0, tabson="today", h=300, topc="#3A1D63"):
    k = TK[t]; X = 74; o = AT(0, 0, 390, h, f'<svg width="390" height="{h}" viewBox="{vx} -80 {390/h*480:.0f} 480" preserveAspectRatio="xMidYMax slice" style="display:block">{R(0, -90, 640, 92, 0, topc)}{sc}</svg>', overflow="hidden") + scrim(120, .62)
    o += AT(22, 48, 340, None, H(t, title, 32, text_shadow=SH) + Tx(t, sub, 14, "#FFF", 500, text_shadow=SH, margin_top="3px"))
    b = rail(t, ys, 0, 620) + AT(X, ys[0]-off, 300, None, crd)
    for y, (tm, ti, cal, s_) in zip(ys[1:], rows):
        b += AT(X, y-24, 296, 48, D(Tx(t, ti, 15, k["tx"], 500, white_space="nowrap", overflow="hidden", text_overflow="ellipsis") + (Tx(t, s_, 12, k["mu"]) if s_ else ""), flex="1", min_width="0") + (ico("cal", k["mu"], 17) if cal else "") + Tx(t, tm, 13, k["mu"], 500), display="flex", align_items="center", gap="10px")
    return phone(t, o + AT(0, h-4, 390, 540, b, background=k["bg"], overflow="hidden"), tabson)
def p_pack(t="vice"):
    k = TK[t]; it = lambda s, d: D(check(t, d, 24) + Tx(t, s, 15, k["mu"] if d else k["tx"], 500), display="flex", gap="12px", align_items="center", height="36px")
    c = card(t, Tx(t, "Tomorrow, 08:15", 13, k["ac"], 600) + H(t, "Ferry to Alibaug", 24, margin="4px 0 6px") + it("Charger and power bank", 1) + it("Swimwear", 1) + it("Tickets", 0) + it("Water the plants", 0) + D(ico("plus", k["ac"], 20, 2.6) + Tx(t, "Add to the list", 15, k["ac"], 600), display="flex", gap="14px", align_items="center", height="40px", padding_left="2px"), pad="14px 16px 8px")
    return tod(t, "Friday 15 January", "Alibaug is tomorrow. Time to pack.", s_pack(t, False), 8, c, [("11:30", "Edit review call", 1, "Work calendar"), ("16:00", "Send the final cut", 0, ""), ("21:00", "Game night with Vicky", 1, "Google Calendar")], [130, 322, 374, 426], 116, topc=RM[t]["wall"])
def p_fly(t="sky"):
    k = TK[t]; c = card(t, D(D(Tx(t, "Today, 14:35", 13, k["ac"], 600) + H(t, "Flight to Goa", 25, margin_top="4px"), flex="1") + ico("plane", k["ac"], 26), display="flex") + D("".join(D(Tx(t, a, 13, k["mu"]) + Tx(t, b, 16, None, 600), flex="1") for a, b in (("Leave home", "11:30"), ("With", "Coony"), ("Back", "Mon 8"))), display="flex", margin="12px 0 14px") + D(btn(t, "On my way", None, "100%", 46, False, 15) + btn(t, "Bag list", "bag", "100%", 46, True, 15), display="flex", gap="8px"), pad="14px 16px 16px")
    return tod(t, "Friday 5 February", "Travel day. The rest can wait.", s_plane(t, True), 10, c, [("18:00", "Check in, Anjuna", 0, ""), ("20:30", "Dinner by the beach", 1, "Google Calendar")], [116, 254, 310], 98, topc="#1E6C92")
def p_add(t="vice"):
    k = TK[t]; lab = lambda s: Tx(t, s, 13, k["mu"], 500, margin="13px 0 7px"); wr = lambda *a: D("".join(a), display="flex", flex_wrap="wrap", gap="8px")
    f = lambda a, b, w="100%": D(Tx(t, a, 12, k["mu"]) + Tx(t, b, 16, None, 600), background=k["s"], padding="9px 14px", box_sizing="border-box", width=w, **shape(t, False))
    o = AT(22, 58, 346, None, D(H(t, "Add a plan", 32) + Tx(t, "Cancel", 15, k["ac"], 600), display="flex", justify_content="space-between", align_items="baseline"))
    b = f("What", "Goa with Coony") + lab("What kind") + wr(chip(t, "bag", "Trip", True), chip(t, "film", "Movie"), chip(t, "music", "Show"), chip(t, "food", "Dinner"), chip(t, "party", "Friends"), chip(t, "us", "Date"))
    b += lab("Going by") + D("".join(D(f'<svg width="106" height="58" viewBox="{vx} {vy} {vw} {vw*58/106:.0f}" preserveAspectRatio="xMidYMid slice" style="display:block">{s}</svg>' + Tx(t, n, 13, k["ink"] if i == 0 else k["tx"], 600, text_align="center", padding="4px 0 5px"), width="106px", overflow="hidden", background=k["ac"] if i == 0 else k["s2"], border=f"3px solid {k['ac']}" if i == 0 else "3px solid transparent", box_sizing="content-box", border_radius="14px") for i, (n, s, vx, vy, vw) in enumerate((("Flight", s_plane(t), 60, 60, 520), ("Train", s_train(t), 130, 60, 440), ("Bus", s_bus(t), 40, 40, 560), ("Car", s_car(t, False), 40, 110, 540), ("Ferry", s_ferry(t), 80, 70, 500), ("Two-wheeler", s_scooter(t), 120, 90, 420)))), display="flex", flex_wrap="wrap", gap="8px 6px")
    b += D(f("Leaves", "Fri 5 Feb, 14:35") + f("Back", "Mon 8 Feb"), display="flex", gap="8px", margin_top="14px") + D(D(Tx(t, "Add to Google Calendar", 15, None, 600) + Tx(t, "rohit, personal", 13, k["mu"]), flex="1") + tog(t), display="flex", align_items="center", margin="12px 2px 0") + D(D(Tx(t, "Start a bag list", 15, None, 600) + Tx(t, "Pops up the day before", 13, k["mu"]), flex="1") + tog(t), display="flex", align_items="center", margin="8px 2px 0")
    return phone(t, o + AT(20, 108, 350, None, b) + AT(20, 782, 350, None, btn(t, "Save plan", "tick", "100%", 50)))
def p_next(t="fl"):
    k = TK[t]; o = AT(22, 58, 346, None, D(H(t, "Coming up", 34) + D(ico("plus", k["ink"], 24, 2.6), width="44px", height="44px", background=k["ac"], display="flex", align_items="center", justify_content="center", border_radius="50%"), display="flex", justify_content="space-between", align_items="center"))
    hero = D(f'<svg width="350" height="196" viewBox="70 30 540 302" preserveAspectRatio="xMidYMid slice" style="display:block">{s_train(t, True)}</svg>' + AT(0, 0, 350, 196, "", background="linear-gradient(to top, rgba(8,6,10,.9), rgba(8,6,10,0) 62%)") + AT(16, 128, 318, None, H(t, "Train to Pune, in 4 days", 24, text_shadow=SH) + Tx(t, "Saturday 26 December, 07:10", 14, "#FFF", 500)), position="relative", overflow="hidden", **shape(t))
    o += AT(20, 116, 350, None, hero)
    th = lambda s, vx, vw, vy: f'<svg width="66" height="50" viewBox="{vx} {vy} {vw} {vw*50/66:.0f}" style="display:block;flex:none;border-radius:4px">{s}</svg>'
    cb = lambda ic: D(ico(ic, k["mu"], 24), width="66px", height="50px", box_sizing="border-box", border=f"1.5px solid {k['s2']}", border_radius="4px", display="flex", align_items="center", justify_content="center", flex="none")
    row_ = lambda pic, a, b, cal=False: D(pic + D(Tx(t, a, 15, None, 600, white_space="nowrap", overflow="hidden", text_overflow="ellipsis") + Tx(t, b, 13, k["mu"]), flex="1", min_width="0") + (ico("cal", k["mu"], 18) if cal else ""), display="flex", gap="14px", align_items="center", height="66px")
    o += AT(22, 330, 346, None, H(t, "This week", 19, margin_bottom="2px") + row_(cb("work"), "Client review", "Wed, 15:00", True) + row_(th(s_cinema(t, True), 130, 370, 105), "Movie with Coony", "Thu, 21:30, PVR Juhu") + row_(cb("party"), "Vicky’s birthday lunch", "Fri, 13:30", True) + H(t, "Later", 19, margin="12px 0 2px") + row_(th(s_ferry(t, True), 110, 340, 95), "Alibaug", "16 to 18 Jan, by ferry") + row_(th(s_plane(t), 170, 300, 90), "Goa", "5 to 8 Feb, by flight"))
    return phone(t, o, "us")
def p_cal(t="vice"):
    k = TK[t]; o = AT(22, 58, 346, None, H(t, "Calendar", 34))
    r_ = lambda dot, a, b, on: D(D("", width="14px", height="14px", border_radius="50%", background=dot, flex="none") + D(Tx(t, a, 15, None, 600) + Tx(t, b, 13, k["mu"]), flex="1") + tog(t, on), display="flex", gap="14px", align_items="center", height="60px")
    o += AT(20, 116, 350, None, card(t, Tx(t, "Your phone already has your Google calendars. Pick the ones to show here. The laptop gets them too.", 15, k["tx"])))
    o += AT(24, 224, 342, None, H(t, "Show in the app", 19, margin_bottom="4px") + r_("#4F9BFF", "Personal", "Google Calendar", True) + r_("#5BE3B4", "Work", "Google Calendar", True) + r_("#FFB14E", "Holidays in India", "Google Calendar", True) + r_("#B9A6FF", "Birthdays", "Already in Special days", False) + H(t, "New plans go to", 19, margin="18px 0 10px") + D(chip(t, None, "Personal", True) + chip(t, None, "Work") + chip(t, None, "Ask me"), display="flex", gap="8px") + H(t, "On your day", 19, margin="22px 0 4px") + D(D(Tx(t, "Pick a scene by itself", 15, None, 600) + Tx(t, "“Flight to Delhi” gets the plane", 13, k["mu"]), flex="1") + tog(t), display="flex", align_items="center", height="60px") + D(D(Tx(t, "Hide titles on the lock screen", 15, None, 600), flex="1") + tog(t, False), display="flex", align_items="center", height="50px"))
    return phone(t, o, "me")
NAMES = [("Flight", s_plane, 1), ("Train", s_train, 0), ("Bus", s_bus, 1), ("Road trip", s_car, 1), ("Ferry", s_ferry, 1), ("Two-wheeler", s_scooter, 0), ("Packing, the day before", s_pack, 0), ("Movie at the cinema", s_cinema, 1), ("Concert or show", s_concert, 1), ("Dinner out", s_dinner, 1), ("With friends", s_party, 1), ("Weekend at home", lambda t, two: a_game(t), 0)]
def pic(x, y, s, w, h): return AT(x, y, w, h, frame(s, 640, 400, w, h), border_radius="20px", overflow="hidden")
def b_scn():
    o = f"<style>{CSS_T}</style>" + head("Trips and outings", "Pick how you are going or what it is, and Ro is off. Ar comes along when the plan is with Coony.")
    for i, (n, f, two) in enumerate(NAMES):
        t = ORD[(i + i//3) % 3]; x, y = 48+(i % 3)*456, 140+(i//3)*336; o += pic(x, y, f(t, bool(two)), 436, 272) + tt(x+4, y+282, n, 18, 600, INK)
    return o
def b_scr():
    o = f"<style>{CSS_T}</style>" + head("Plans and your Google Calendar", "A plan pops up the day before, takes over on the day, and lives next to your calendar events.")
    for i, (n, d, f) in enumerate((("The day before", "The bag list pops up by itself", p_pack), ("Travel day", "The trip comes first", p_fly), ("Add a plan", "It goes to Google Calendar too", p_add), ("Coming up", "Your plans and Google events together", p_next), ("Calendar settings", "You choose which calendars", p_cal))):
        o += AT(48+i*430, 140, 390, 844, f()) + tt(48+i*430, 1000, n, 21, 700, INK) + tt(48+i*430, 1030, d, 16, wd=390)
    return o
Y_ = [("P9Scenes", "Trips and outings", b_scn, 1430, 1510, "p9", 0, 0, BG), ("P9Screens", "Plans and calendar screens", b_scr, 2206, 1090, "p9", 1500, 0, BG)]
if __name__ == "__main__":
    import prev
    for n, ti, f, w, h, *_, bg_ in Y_:
        if sys.argv[1:] and n not in sys.argv[1:]: continue
        body = f(); assert "{{" not in body and "}}" not in body, n
        open(OUT+n+".dc.html", "w").write(page(ti, body, w, h, bg_)); print(n, len(body)//1024, "KB")
        prev.show(f'<style>{CSS}</style><div style="width:{w}px;height:{h}px;background:{bg_};position:relative;overflow:hidden;font-family:Inter">{body}</div>', w, h, f"/tmp/flchk/{n}.png")

import sys
from plans import *
IC.update({"sun": "M12 16a4 4 0 100-8 4 4 0 000 8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2", "bell": "M6 17V11a6 6 0 0112 0v6l2 2H4z M10 21h4", "steps": "M7 4c3 0 3 5 2 9H5C4 9 4 4 7 4z M5 16h4c0 4-4 4-4 0z M17 7c3 0 3 5 2 8h-4c-1-3-1-8 2-8z M15 18h4c0 4-4 4-4 0z", "phone": "M7 3h10v18H7z M11 18h2", "brush": "M4 20c4 0 5-2 5-4 M9 16L20 4 M9 16c-3-1-5 1-5 4 M9 16l3 2", "lap": "M5 5h14v10H5z M2 19h20", "down": "M12 4v11 M7 11l5 5 5-5 M5 20h14"})
SET = [("brush", "Look", "Vice Nights"), ("sun", "My day", "9:00 to 2:00"), ("steps", "Habits and steps", "10,000 steps, 10 pages"), ("bell", "Reminders and focus", "Normal, quiet after 2:00"), ("cal", "Calendar", "3 calendars shown"), ("phone", "This phone", "Widgets, app icon, permissions")]
def srow(t, ic, a, b, on=False, h=66):
    k = TK[t]; return D(D(ico(ic, k["ink"] if on else k["ac"], 22), width="42px", height="42px", background=k["ac"] if on else k["s2"], display="flex", align_items="center", justify_content="center", flex="none", **shape(t, False)) + D(Tx(t, a, 16, None, 600) + Tx(t, b, 13, k["mu"], white_space="nowrap", overflow="hidden", text_overflow="ellipsis"), flex="1", min_width="0") + ico("chev", k["mu"], 20), display="flex", gap="14px", align_items="center", height=f"{h}px")
def acct(t): k = TK[t]; return card(t, D(f'<svg width="46" height="46" viewBox="22 40 160 160" style="flex:none;border-radius:50%;background:{k["s2"]};display:block">{L.fig(MAN[t], "stand", "happy", shadow=False, legs=False)}</svg>' + D(Tx(t, "Rohit", 16, None, 600) + Tx(t, "Synced 2 minutes ago", 13, k["ok"], 500), flex="1") + ico("chev", k["mu"], 20), display="flex", gap="14px", align_items="center"), pad="12px 14px")
def st_home(t="vice"):
    k = TK[t]; o = AT(22, 58, 346, None, H(t, "Settings", 34)) + AT(20, 116, 350, None, acct(t))
    o += AT(20, 202, 350, None, D(ico("steps", k["pt"], 22) + D(Tx(t, "Steps need your permission", 15, None, 600), flex="1") + D("Allow", font_size="14px", font_weight=600, color=k["pt"]), display="flex", gap="12px", align_items="center", height="52px", padding="0 16px", box_sizing="border-box", border=f"2px solid {k['pt']}", border_radius="16px"))
    o += AT(24, 272, 342, None, "".join(srow(t, *r) for r in SET))
    o += AT(24, 688, 342, None, D(D("Back up", font_size="14px", font_weight=600, color=k["ac"]) + D("Report a problem", font_size="14px", font_weight=600, color=k["ac"]) + D("About", font_size="14px", font_weight=600, color=k["ac"]), display="flex", justify_content="space-between", padding="0 6px"))
    return phone(t, o, "me")
def top(t, s): k = TK[t]; return AT(14, 56, 360, None, D(D(ico("chev", k["tx"], 26, 2.4), transform="rotate(180deg)") + H(t, s, 32), display="flex", gap="8px", align_items="center"))
def tr(t, a, b="", on=None, val=None, h=56): k = TK[t]; return D(D(Tx(t, a, 15, None, 600) + (Tx(t, b, 13, k["mu"]) if b else ""), flex="1", min_width="0") + (tog(t, on) if on is not None else D(val, font_size="16px", font_weight=600, color=k["tx"], background=k["s2"], padding="9px 14px", white_space="nowrap", **shape(t, False)) if val else ""), display="flex", align_items="center", gap="12px", height=f"{h}px")
def st_look(t="vice"):
    k = TK[t]; o = top(t, "Look")
    for i, (n, q, f) in enumerate((("Vice Nights", "vice", 0), ("Skyline", "sky", 0), ("First Light", "fl", 0))):
        o += AT(20, 116+i*150, 350, 138, f'<svg width="350" height="138" viewBox="0 88 700 276" preserveAspectRatio="xMidYMax slice" style="display:block">{WORLD[q](700, eggs=False)}{walker(MAN[q], 440, 372 if q != "sky" else 350, 200)}</svg>' + AT(0, 0, 350, 138, "", background="linear-gradient(to right, rgba(8,6,20,.72), rgba(8,6,20,0) 60%)") + AT(18, 50, 200, None, H(q, n, 25, text_shadow=SH)) + (AT(306, 12, 32, 32, ico("tick", k["ink"], 20, 3.2), background=k["ac"], border_radius="50%", display="flex", align_items="center", justify_content="center") if i == 0 else ""), border_radius="20px", overflow="hidden", box_sizing="border-box", outline=f"4px solid {k['ac']}" if i == 0 else "none")
    o += AT(24, 576, 342, None, tr(t, "Sounds", "", True) + tr(t, "Cute moments", "Ro and Ar play on Today", True) + tr(t, "Less motion", "", False))
    return phone(t, o, "me")
def daybar(t, w=342):
    k = TK[t]; segs = [(9, 11, k["ok"], "Free"), (11, 23, k["ac"], "Work"), (23, 26, k["ok"], "Free"), (26, 33, k["s2"], "Sleep")]; o = ""
    for a, b, c, n in segs: x = (a-9)/24*w; o += AT(round(x)+1, 0, round((b-a)/24*w)-2, 54, D(n if (b-a)/24*w > 60 else "", font_size="13px", font_weight=600, color=k["ink"] if n != "Sleep" else k["mu"]), background=c, display="flex", align_items="center", justify_content="center", border_radius="10px")
    for h in (11, 23, 26): o += AT(round((h-9)/24*w)-5, -6, 10, 66, "", background=k["tx"], border_radius="6px")
    L_ = lambda h, y, s_, al="center", dx=-30: AT(round((h-9)/24*w)+dx, y, 60, None, Tx(t, s_, 13, k["mu"], 500, text_align=al))
    lab = L_(9, 66, "9:00", "left", 0) + L_(11, -30, "11:00") + L_(23, 66, "23:00") + L_(26, -30, "2:00")
    return D(o + lab, position="relative", height="90px", width=f"{w}px")
def st_day(t="vice"):
    k = TK[t]; o = top(t, "My day") + AT(24, 118, 342, None, Tx(t, "Drag the lines. Reminders, Ro and the watch follow this.", 15, k["mu"])) + AT(24, 200, 342, None, daybar(t))
    o += AT(24, 304, 342, None, tr(t, "I wake up", "", val="9:00") + tr(t, "Work", "", val="11:00 to 23:00") + tr(t, "I sleep", "Reminder 30 minutes before", val="2:00") + D("", height="1px", background=k["s2"], margin="10px 0") + tr(t, "Work days", "", val="Mon to Fri") + tr(t, "Weekends", "What Ro does by day", val="Gaming at home") + D("", height="1px", background=k["s2"], margin="10px 0") + tr(t, "A new day starts at", "Push-ups at 00:30 still count for tonight", val="3:00", h=64))
    return phone(t, o, "me")
def st_hab(t="sky"):
    k = TK[t]; o = top(t, "Habits and steps"); ring_ = lambda f, a: habit(t, "", f, a, 52)
    o += AT(24, 116, 342, None, tr(t, "Steps", "", val="10,000") + tr(t, "Push-ups", "", val="Daily set") + tr(t, "Plank", "", val="60 seconds") + tr(t, "Read", "Extra pages still earn", val="10 pages"))
    o += AT(20, 364, 350, None, card(t, D(H(t, "Steps from your phone", 19) + D("Working", font_size="13px", font_weight=600, color=k["ok"]), display="flex", justify_content="space-between", align_items="center") + Tx(t, "6,240 today. Read 4 minutes ago from Samsung Health.", 14, k["mu"], margin="6px 0 14px") + D(btn(t, "Check now", None, "100%", 44, False, 15) + btn(t, "What is wrong?", None, "100%", 44, True, 15), display="flex", gap="8px")))
    o += AT(24, 540, 342, None, tr(t, "Streak", "Three of four keep it going", val="12 days"))
    return phone(t, o, "me")
def st_rem(t="fl"):
    k = TK[t]; o = top(t, "Reminders and focus") + AT(24, 116, 342, None, Tx(t, "How often should I nudge you?", 15, None, 600, margin_bottom="10px")) + AT(20, 148, 350, None, seg(t, ["Gentle", "Normal", "Often"], 1)) + AT(24, 206, 342, None, Tx(t, "Up to 6 a day, at least 90 minutes apart.", 13, k["mu"]))
    o += AT(24, 246, 342, None, tr(t, "Quiet while I sleep", "2:00 to 9:00, from My day", True) + tr(t, "Bedtime reminder", "1:30", True) + tr(t, "Trips and plans", "The day before and on the day", True) + tr(t, "Special days", "Birthdays, date days, movie nights", True) + D("", height="1px", background=k["s2"], margin="10px 0") + tr(t, "Focus timer", "", val="25 min") + tr(t, "Break after", "", val="50 min"))
    return phone(t, o, "me")
def st_ph(t="vice"):
    k = TK[t]; ok = lambda a, b, good=True: D(D(ico("tick" if good else "bell", k["ink"], 16, 3.2), width="28px", height="28px", border_radius="50%", background=k["ok"] if good else k["pt"], display="flex", align_items="center", justify_content="center", flex="none") + D(Tx(t, a, 15, None, 600) + Tx(t, b, 13, k["mu"]), flex="1") + ("" if good else D("Allow", font_size="14px", font_weight=600, color=k["pt"])), display="flex", gap="14px", align_items="center", height="56px")
    o = top(t, "This phone") + AT(24, 114, 342, None, H(t, "What the app may use", 19, margin_bottom="4px") + ok("Notifications", "On") + ok("Steps", "Read only, also in the background", False) + ok("Calendar", "On") + H(t, "App icon", 19, margin="18px 0 2px") + tr(t, "Follows my theme", "", True) + tr(t, "Changes on special days", "", True) + H(t, "Home screen", 19, margin="18px 0 2px") + D(tr(t, "Widgets", "Today, Date day, Days together", val="Add")) + tr(t, "Quick note button", "", val="Set up"))
    return phone(t, o, "me")
def EDG(t):
    o = ""
    for x, y0, h, c in ((0, 0, 326, RM[t]["wall"]), (0, 326, 80, RM[t]["floor"])):
        for x0, a, b in ((-2, c, c+"00"), (522, c+"00", c)): d, g = lin([(0, a), (1, b)], 0, 0, 1, 0); o += d + R(x0, y0, 120, h, 0, g)
    return o
def lap_set(t="vice"):
    k = TK[t]; w, h = 1280, 760; rows = SET[:5] + [("lap", "This laptop", "Starts with Windows, floating panel")]
    left = AT(0, 0, 380, h, AT(28, 32, 300, None, H(t, "Settings", 36)) + AT(24, 96, 330, None, acct(t)) + AT(12, 190, 356, None, "".join(D(srow(t, *r, on=i == 1), padding="0 14px", background=k["s2"] if i == 1 else "transparent", border_radius="18px", margin_bottom="4px") for i, r in enumerate(rows))) + AT(28, 700, 330, None, D("".join(D(s, font_size="14px", font_weight=600, color=k["ac"]) for s in ("Back up", "Report a problem", "About")), display="flex", justify_content="space-between")), background="#1A1236")
    r = H(t, "My day", 34) + Tx(t, "Drag the lines. Reminders, Ro and the watch follow this.", 16, k["mu"], margin="8px 0 54px") + daybar(t, 800) + D(D(tr(t, "I wake up", "", val="9:00") + tr(t, "Work", "", val="11:00 to 23:00") + tr(t, "I sleep", "Reminder 30 minutes before", val="2:00"), flex="1") + D(tr(t, "Work days", "", val="Mon to Fri") + tr(t, "Weekends", "What Ro does by day", val="Gaming at home") + tr(t, "A new day starts at", "Push-ups at 00:30 still count for tonight", val="3:00"), flex="1"), display="flex", gap="48px", margin_top="8px")
    sc = AT(380, 480, 900, 280, f'<svg width="900" height="280" viewBox="-180 88 1000 311" preserveAspectRatio="xMidYMax slice" style="display:block">{R(-200, 0, 1040, 330, 0, RM[t]["wall"])}{R(-200, 326, 1040, 80, 0, RM[t]["floor"])}{a_game(t)}{EDG(t)}</svg>' + AT(0, 0, 900, 60, "", background=f"linear-gradient(to bottom, {k['bg']}, {k['bg']}00)"))
    return D(sc + left + AT(428, 36, 800, None, r), position="relative", width=f"{w}px", height=f"{h}px", background=k["bg"], overflow="hidden", border_radius="16px", font_family="Inter, sans-serif")
def b_set():
    o = head("Settings, cleaned up", "Six short pages instead of one long one. The front page shows each choice, so you often don’t need to open anything.")
    for i, (n, d, f) in enumerate((("Settings", "A yellow line only when something needs you", st_home), ("Look", "Pick by picture", st_look), ("My day", "Your real hours, in one place", st_day), ("Habits and steps", "Targets, and whether steps are working", st_hab), ("Reminders and focus", "One question first", st_rem), ("This phone", "Permissions, icon and widgets", st_ph))):
        o += AT(48+i*430, 140, 390, 844, f()) + tt(48+i*430, 1000, n, 21, 700, INK) + tt(48+i*430, 1030, d, 16, wd=390)
    return o + tt(48, 1100, "On the laptop, the list stays on the left", 26, 700, INK) + AT(48, 1150, 1280, 760, lap_set())
def b_scn3():
    o = f"<style>{CSS_T}</style>" + head("New: gym, wedding and comic con", "In all three worlds. Alone or with Ar.")
    for r, (n, f) in enumerate((("Gym", s_gym), ("Wedding", s_wedding), ("Comic con", s_con))):
        for c, t in enumerate(ORD): o += pic(48+c*456, 140+r*330, f(t, (r+c) % 2 == 0 or r == 1), 436, 272) + (tt(52, 420+r*330, n, 18, 600, INK) if c == 0 else "")
    return o
Z_ = [("P9New3", "Gym, wedding, comic con", b_scn3, 1430, 1140, "p9", 0, 1580, BG), ("P9Settings", "Settings, cleaned up", b_set, 2636, 1960, "p9", 1500, 1160, BG)]
if __name__ == "__main__":
    import prev
    for n, ti, f, w, h, *_, bg_ in Z_:
        if sys.argv[1:] and n not in sys.argv[1:]: continue
        body = f(); assert "{{" not in body and "}}" not in body, n
        open(OUT+n+".dc.html", "w").write(page(ti, body, w, h, bg_)); print(n, len(body)//1024, "KB")
        prev.show(f'<style>{CSS}</style><div style="width:{w}px;height:{h}px;background:{bg_};position:relative;overflow:hidden;font-family:Inter">{body}</div>', w, h, f"/tmp/flchk/{n}.png")

"""Game themes, take 2: each follows its game's menu language (from Game UI Database references),
dark and easy on the eyes like Vice Nights. Original names/art only.
Skyline (Spider-Man menus), Toy Box (Astro Bot menus), Porter (Death Stranding menus),
Frontier (RDR2 menus), First Light (007 First Light menus)."""
import json, sys
sys.path.insert(0, "/home/claude/design2")
import sprites as S

OUT = "/home/claude/design2/project/"

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?{fonts}&display=swap" rel="stylesheet">
<style>
body{{margin:0}}
a{{color:{acc}}}a:hover{{color:{ink}}}
</style>
</helmet>
"""
TAIL = """
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
"""

SKY = dict(
    key="sky", name="Skyline", inspired="Spider-Man's menus",
    fonts="family=Saira:wght@500;600;700&family=Inter:wght@400;500;600;700",
    bg="#0A1A22", surf="#10303A", surf2="#174250", ink="#EAFBFF", muted="#9CC3CD", line="#2A6474",
    acc="#32D2EE", acc_ink="#04202A", acc2="#D3283F", pts="#F2C230",
    head="Saira, sans-serif", body="Inter, sans-serif",
    v=dict(today="Patrol", habits="Rounds", tasks="Cases", tasks_title="Case file", books="Reading", games="Games",
           shop="Gear lab", ach="Headlines", settings="Settings", pts="tokens", streak="nights on patrol", level="Rank",
           new="New case", q=("Emergency", "Big case", "Quick save", "Cold case"), buddy="Pidge",
           line="Push-ups next. The city can wait two minutes.", nav=("Patrol", "Cases", "Reading", "Games", "More")),
)
TOY = dict(
    key="toy", name="Toy Box", inspired="Astro Bot's menus",
    fonts="family=Fredoka:wght@500;600;700&family=Nunito:wght@500;600;700;800",
    bg="#0F2A8A", surf="#FFFFFF", surf2="#DDE6FF", ink="#0F1B4D", muted="#4A5785", line="#C9D5FF",
    acc="#2346D8", acc_ink="#FFFFFF", acc2="#FF9A1F", pts="#E08600",
    head="Fredoka, sans-serif", body="Nunito, sans-serif",
    v=dict(today="Playtime", habits="Levels", tasks="Toy box", tasks_title="Toy box", books="Stories", games="Arcade",
           shop="Prize machine", ach="Collection", settings="Settings", pts="coins", streak="combo days", level="World",
           new="New toy", q=("Boss level", "Big build", "Quick pop", "Shelf"), buddy="Bolt",
           line="Push-up power-up! Two minutes and that level's cleared.", nav=("Play", "Toy box", "Stories", "Arcade", "More")),
)
POR = dict(
    key="por", name="Porter", inspired="Death Stranding's menus",
    fonts="family=Barlow+Semi+Condensed:wght@400;500;600;700&family=Barlow:wght@400;500;600;700",
    bg="#0C0F12", surf="#161B20", surf2="#222A31", ink="#E6EEF2", muted="#96A4AE", line="#33414C",
    acc="#2F7FC1", acc_ink="#FFFFFF", acc2="#E8C547", pts="#E8C547",
    head="'Barlow Semi Condensed', sans-serif", body="Barlow, sans-serif",
    v=dict(today="Route", habits="Deliveries", tasks="Orders", tasks_title="Orders", books="Archive", games="Downtime",
           shop="Fabricator", ach="Porter grade", settings="Settings", pts="likes", streak="days connected", level="Grade",
           new="New order", q=("Urgent", "Premium", "Quick drop", "Shelved"), buddy="Relay",
           line="Next delivery: push-ups. Two minutes to the drop point.", nav=("Route", "Orders", "Archive", "Downtime", "More")),
)
FRO = dict(
    key="fro", name="Frontier", inspired="Red Dead Redemption 2's menus",
    fonts="family=Zilla+Slab:wght@500;600;700&family=Lora:wght@400;500;600;700",
    bg="#0E0E0E", surf="#1B1B1B", surf2="#262626", ink="#F2EFE9", muted="#AAA39A", line="#3B3B3B",
    acc="#C4262E", acc_ink="#FFFFFF", acc2="#D9822B", pts="#E0BF7A",
    head="'Zilla Slab', serif", body="Lora, serif",
    v=dict(today="Journal", habits="Chores", tasks="Ledger", tasks_title="Ledger", books="Library", games="Saloon",
           shop="General store", ach="Honours", settings="Camp", pts="dollars", streak="days on the trail", level="Honour",
           new="New entry", q=("Today's job", "Long ride", "Odd job", "Saddlebag"), buddy="Ember",
           line="Push-ups before supper. Won't take but two minutes.", nav=("Journal", "Ledger", "Library", "Saloon", "More")),
)
FL = dict(
    key="fl", name="First Light", inspired="007 First Light's menus",
    fonts="family=Rajdhani:wght@500;600;700&family=Inter:wght@400;500;600;700",
    bg="#0E0B09", surf="#1C1916", surf2="#29241F", ink="#F1ECE4", muted="#ABA296", line="#3A342D",
    acc="#E7A85A", acc_ink="#140E08", acc2="#8FB3C9", pts="#E7A85A",
    head="Rajdhani, sans-serif", body="Inter, sans-serif",
    v=dict(today="Brief", habits="Objectives", tasks="Desk", tasks_title="Desk", books="Intel", games="Ops",
           shop="Q-Lab", ach="Commendations", settings="Configuration", pts="CR", streak="days under cover", level="Clearance",
           new="New operation", q=("Priority", "Strategy", "Delegate", "Cold storage"), buddy="Ash",
           line="Push-ups are next. Two minutes and the objective's cleared.", nav=("Brief", "Desk", "Intel", "Ops", "More")),
)
THEMES = [FL, SKY, TOY, POR, FRO]


# ---------------- styling hooks ----------------
def bgstyle(t):
    k = t["key"]
    if k == "sky":
        return ("background: #0A1A22; background-image: radial-gradient(ellipse at 80% 0%, rgba(50,210,238,0.18), transparent 55%), "
                "linear-gradient(rgba(50,210,238,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(50,210,238,0.05) 1px, transparent 1px); "
                "background-size: auto, 32px 32px, 32px 32px")
    if k == "toy":
        return ("background: #0F2A8A; background-image: radial-gradient(circle at 15% 12%, rgba(255,255,255,0.9) 1px, transparent 2px), "
                "radial-gradient(circle at 70% 30%, rgba(255,255,255,0.7) 1px, transparent 2px), radial-gradient(circle at 40% 70%, rgba(255,255,255,0.6) 1px, transparent 2px), "
                "radial-gradient(ellipse at 50% 0%, #3C6BFF 0%, #1838B8 45%, #0F2A8A 100%); background-size: 120px 120px, 90px 90px, 150px 150px, auto")
    if k == "por":
        return ("background: #0C0F12; background-image: radial-gradient(ellipse at 30% 0%, rgba(47,127,193,0.20), transparent 55%), "
                "repeating-radial-gradient(circle at 85% 40%, rgba(255,255,255,0.035) 0 1px, transparent 1px 22px)")
    if k == "fro":
        return ("background: #0E0E0E; background-image: radial-gradient(ellipse at 50% 30%, rgba(255,255,255,0.05), transparent 65%), "
                "repeating-linear-gradient(115deg, rgba(255,255,255,0.018) 0 1px, transparent 1px 7px)")
    return ("background: #0E0B09; background-image: radial-gradient(ellipse at 85% 5%, rgba(231,140,60,0.38), transparent 55%), "
            "radial-gradient(ellipse at 0% 95%, rgba(170,80,30,0.28), transparent 50%), radial-gradient(ellipse at 40% 50%, rgba(80,50,30,0.25), transparent 70%)")


def corner_ticks(color="#6FB7E8"):
    g = f"linear-gradient({color},{color})"
    return (f"background-image: {g},{g},{g},{g},{g},{g},{g},{g}; background-repeat: no-repeat; "
            "background-size: 10px 2px, 2px 10px, 10px 2px, 2px 10px, 10px 2px, 2px 10px, 10px 2px, 2px 10px; "
            "background-position: 0 0, 0 0, 100% 0, 100% 0, 0 100%, 0 100%, 100% 100%, 100% 100%")


def card_css(t, loud=False):
    k = t["key"]
    if k == "sky":
        return f"background: rgba(16,48,58,0.88); border: 1px solid {t['line']}; box-shadow: inset 0 2px 0 rgba(50,210,238,0.55)"
    if k == "toy":
        return "background: #FFFFFF; border-radius: 22px; box-shadow: 0 5px 0 rgba(8,20,80,0.35)"
    if k == "por":
        return f"background-color: rgba(22,27,32,0.92); border: 1px solid {t['line']}; {corner_ticks()}"
    if k == "fro":
        return "background: rgba(255,255,255,0.055)"
    return f"background: rgba(30,26,23,0.86); border: 1px solid {t['line']}; border-radius: 2px"


def card(t, inner, pad="14px", extra=""):
    return f'<div style="{card_css(t)}; padding: {pad}; box-sizing: border-box; {extra}">{inner}</div>'


def H(t, size, text, color=None, extra=""):
    k = t["key"]
    c = color or t["ink"]
    st = {"sky": "font-weight: 700; letter-spacing: 0.01em",
          "toy": "font-weight: 700",
          "por": "font-weight: 500; font-variant: small-caps; letter-spacing: 0.02em",
          "fro": "font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em",
          "fl": "font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em"}[k]
    return f'<span style="font-family: {t["head"]}; {st}; font-size: {size}px; line-height: 1.08; color: {c}; {extra}">{text}</span>'


def lab(t, text, color=None, size=13, w=600):
    return f'<span style="font-size: {size}px; font-weight: {w}; color: {color or t["muted"]}">{text}</span>'


def btn(t, text, primary=True, extra=""):
    k = t["key"]
    base = f"min-height: 48px; padding: 0 14px; white-space: nowrap; font-family: {t['body']}; font-size: 15px; font-weight: 700"
    if k == "sky":
        st = ("background: #32D2EE; color: #04202A; border: 0; border-radius: 2px" if primary
              else "background: rgba(16,48,58,0.6); color: #EAFBFF; border: 1px solid #32D2EE; border-radius: 2px")
        base += f"; font-family: {t['head']}; font-size: 16px"
    elif k == "toy":
        st = ("background: #2346D8; color: #FFFFFF; border: 3px solid #FFFFFF; border-radius: 999px; box-shadow: 0 0 0 2px #2346D8, 0 4px 0 2px #0F1B4D" if primary
              else "background: #FFFFFF; color: #0F1B4D; border: 3px solid #C9D5FF; border-radius: 999px")
        base += f"; font-family: {t['head']}; font-size: 16px; font-weight: 600"
    elif k == "por":
        st = ("background: #2F7FC1; color: #FFFFFF; border: 0; clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%); padding-right: 22px" if primary
              else "background: transparent; color: #E6EEF2; border: 1px solid #5A6B77")
        base += f"; font-family: {t['head']}; font-size: 16px"
    elif k == "fro":
        st = ("background: #C4262E; color: #FFFFFF; border: 0" if primary
              else "background: rgba(255,255,255,0.06); color: #F2EFE9; border: 1px solid #5A5A5A")
        base += f"; font-family: {t['head']}; font-size: 16px"
    else:
        st = ("background: #2A231C; color: #E7A85A; border: 0; border-bottom: 2px solid #E7A85A; "
              "background-image: radial-gradient(ellipse at 50% 100%, rgba(231,168,90,0.45), transparent 60%)" if primary
              else "background: rgba(255,255,255,0.04); color: #F1ECE4; border: 0; border-bottom: 1px solid #5A5148")
        base += f"; font-family: {t['head']}; font-size: 17px"
    return f'<button type="button" style="{base}; {st}; {extra}">{text}</button>'


def bar(t, pct, h=8):
    k = t["key"]
    if k == "por":
        segs = "".join(f'<span style="flex: 1; height: {h}px; background: {"#6FB7E8" if i < round(pct / 10) else "#2A343C"}"></span>' for i in range(10))
        return f'<div style="display: flex; gap: 2px">{segs}</div>'
    if k == "toy":
        return (f'<div style="height: {h+4}px; background: #0F1B4D; border-radius: 999px; padding: 2px; box-sizing: border-box">'
                f'<div style="width: {pct}%; height: {h}px; background: linear-gradient(#FFC94D, #FF9A1F); border-radius: 999px"></div></div>')
    track = {"sky": "#174250", "fro": "#333333", "fl": "#2E2924"}[k]
    col = {"sky": "#32D2EE", "fro": "#C4262E", "fl": "#E7A85A"}[k]
    glow = "; box-shadow: 0 0 8px rgba(231,168,90,0.6)" if k == "fl" else ("; box-shadow: 0 0 6px rgba(50,210,238,0.6)" if k == "sky" else "")
    return f'<div style="height: {h}px; background: {track}"><div style="width: {pct}%; height: {h}px; background: {col}{glow}"></div></div>'


def ring(t, size, pct, done, label=""):
    k = t["key"]
    stroke = 6 if k == "toy" else 4
    r = size / 2 - stroke
    c = 2 * 3.14159 * r
    track = {"sky": "#174250", "toy": "#DDE6FF", "por": "#2A343C", "fro": "#333333", "fl": "#2E2924"}[k]
    col = {"sky": "#32D2EE", "toy": "#2346D8", "por": "#6FB7E8", "fro": "#C4262E", "fl": "#E7A85A"}[k]
    fill = col if done else "none"
    tick_col = {"sky": "#04202A", "toy": "#FFFFFF", "por": "#0C0F12", "fro": "#FFFFFF", "fl": "#140E08"}[k]
    tick = ""
    if done:
        tick = (f'<path d="M{size*0.32:.0f} {size*0.52:.0f} l{size*0.12:.0f} {size*0.12:.0f} l{size*0.24:.0f} -{size*0.26:.0f}" '
                f'fill="none" stroke="{tick_col}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>')
    inner = ""
    if label:
        inner = (f'<span style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; '
                 f'font-family: {t["head"]}; font-weight: 700; font-size: {int(size*0.26)}px; color: {t["ink"]}">{label}</span>')
    return (f'<div style="position: relative; width: {size}px; height: {size}px; flex: none"><svg width="{size}" height="{size}" viewBox="0 0 {size} {size}" aria-hidden="true">'
            f'<circle cx="{size/2}" cy="{size/2}" r="{r:.1f}" fill="{fill}" stroke="{track}" stroke-width="{stroke}"/>'
            f'<circle cx="{size/2}" cy="{size/2}" r="{r:.1f}" fill="none" stroke="{col}" stroke-width="{stroke}" stroke-linecap="{"round" if k == "toy" else "butt"}" '
            f'stroke-dasharray="{c*pct:.1f} {c:.1f}" transform="rotate(-90 {size/2} {size/2})"/>{tick}</svg>{inner}</div>')


def check(t, on):
    k = t["key"]
    rad = "50%" if k == "toy" else "0"
    col = {"sky": "#32D2EE", "toy": "#2346D8", "por": "#2F7FC1", "fro": "#C4262E", "fl": "#E7A85A"}[k]
    ink = {"sky": "#04202A", "toy": "#FFFFFF", "por": "#FFFFFF", "fro": "#FFFFFF", "fl": "#140E08"}[k]
    if on:
        return (f'<span style="width: 24px; height: 24px; flex: none; border-radius: {rad}; background: {col}; display: flex; align-items: center; justify-content: center">'
                f'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.5l2.5 2.5L11 4.5" fill="none" stroke="{ink}" stroke-width="2.4" stroke-linecap="round"/></svg></span>')
    return f'<span style="width: 24px; height: 24px; flex: none; box-sizing: border-box; border-radius: {rad}; border: 2px solid {t["muted"]}"></span>'


def switch(t, on):
    k = t["key"]
    if k == "fl":  # small square toggle with amber knob, like the reference
        return (f'<span role="switch" aria-checked="{str(on).lower()}" style="display: flex; align-items: center; gap: 10px">'
                f'<span style="width: 30px; height: 16px; background: #4A433B; position: relative"><span style="position: absolute; top: 2px; {"right: 2px; background: #E7A85A" if on else "left: 2px; background: #8A8178"}; width: 12px; height: 12px"></span></span>'
                f'<span style="font-family: {t["head"]}; font-weight: 600; font-size: 16px; color: {t["ink"]}">{"On" if on else "Off"}</span></span>')
    col = {"sky": "#32D2EE", "toy": "#2346D8", "por": "#2F7FC1", "fro": "#C4262E"}[k]
    off = {"sky": "#174250", "toy": "#C9D5FF", "por": "#33414C", "fro": "#3B3B3B"}[k]
    rad = "999px" if k == "toy" else "0"
    return (f'<span role="switch" aria-checked="{str(on).lower()}" style="position: relative; width: 46px; height: 26px; flex: none; border-radius: {rad}; background: {col if on else off}">'
            f'<span style="position: absolute; top: 3px; {"left: 23px" if on else "left: 3px"}; width: 20px; height: 20px; border-radius: {rad}; background: #FFFFFF"></span></span>')


def buddy(t, size=44):
    k = t["key"]
    if k == "fl":
        return (f'<div style="width: {size}px; height: {size}px; flex: none; background: #29241F; display: flex; align-items: flex-end; justify-content: center; overflow: hidden">'
                f'{S.head("ash", int(size*0.72))}</div>')
    if k == "sky":
        art = (f'<svg width="{size}" height="{size}" viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" fill="#174250"/>'
               '<ellipse cx="22" cy="30" rx="13" ry="10" fill="#8C95A8"/><circle cx="22" cy="17" r="8" fill="#A7AFC0"/>'
               '<path d="M14 26 q8 6 16 0" stroke="#5FB39A" stroke-width="3" fill="none"/><circle cx="25" cy="16" r="2" fill="#0A1A22"/>'
               '<path d="M29 18 l5 1.5 l-5 1.5z" fill="#F2A33A"/></svg>')
    elif k == "toy":
        art = (f'<svg width="{size}" height="{size}" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="22" fill="#DDE6FF"/>'
               '<line x1="22" y1="6" x2="22" y2="12" stroke="#0F1B4D" stroke-width="2"/><circle cx="22" cy="6" r="3" fill="#FF5A79"/>'
               '<rect x="9" y="12" width="26" height="22" rx="8" fill="#FFC530"/><rect x="13" y="17" width="18" height="11" rx="5" fill="#0F1B4D"/>'
               '<ellipse cx="18" cy="22.5" rx="2" ry="3" fill="#7FE3FF"/><ellipse cx="26" cy="22.5" rx="2" ry="3" fill="#7FE3FF"/></svg>')
    elif k == "por":
        art = (f'<svg width="{size}" height="{size}" viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" fill="#1B3550"/>'
               '<line x1="6" y1="12" x2="18" y2="12" stroke="#E6EEF2" stroke-width="2"/><line x1="26" y1="12" x2="38" y2="12" stroke="#E6EEF2" stroke-width="2"/>'
               '<line x1="12" y1="12" x2="17" y2="19" stroke="#E6EEF2" stroke-width="2"/><line x1="32" y1="12" x2="27" y2="19" stroke="#E6EEF2" stroke-width="2"/>'
               '<rect x="14" y="18" width="16" height="12" fill="#E6EEF2"/><circle cx="22" cy="24" r="3.5" fill="#2F7FC1"/>'
               '<rect x="16" y="32" width="12" height="7" fill="#E8C547"/></svg>')
    else:
        art = (f'<svg width="{size}" height="{size}" viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" fill="#262626"/>'
               '<path d="M17 9 q5 -5 10 0" stroke="#AAA39A" stroke-width="2" fill="none"/><rect x="15" y="10" width="14" height="4" fill="#AAA39A"/>'
               '<rect x="14" y="14" width="16" height="19" rx="3" fill="#F7C25A" stroke="#AAA39A" stroke-width="2"/>'
               '<path d="M22 18 q4 5 0 10 q-4 -5 0 -10z" fill="#D9531E"/><rect x="13" y="33" width="18" height="4" fill="#AAA39A"/></svg>')
    return f'<div style="width: {size}px; height: {size}px; flex: none">{art}</div>'


def section(t, text, right=""):
    k = t["key"]
    r = lab(t, right, "#FFFFFF" if k == "toy" else None) if right else ""
    if k == "sky":
        return (f'<div style="display: flex; align-items: center; gap: 10px">{H(t, 20, text, "#32D2EE")}'
                f'<span style="flex: 1; height: 1px; background: #2A6474"></span>{r}</div>')
    if k == "toy":
        return (f'<div style="display: flex; justify-content: space-between; align-items: center">'
                f'<span style="background: #FF9A1F; color: #FFFFFF; border-radius: 999px; padding: 5px 14px; font-family: {t["head"]}; font-weight: 700; font-size: 17px; '
                f'text-transform: uppercase; letter-spacing: 0.02em; box-shadow: inset 0 -3px 0 #D96E00">{text}</span>{r}</div>')
    if k == "por":
        return (f'<div style="display: flex; align-items: center; gap: 8px"><span style="width: 3px; height: 18px; background: #6FB7E8"></span>'
                f'{H(t, 22, text)}<span style="flex: 1; height: 1px; background: #33414C"></span>{r}</div>')
    if k == "fro":
        return (f'<div><div style="display: flex; justify-content: space-between; align-items: baseline">{H(t, 22, text)}{r}</div>'
                f'<div style="margin-top: 6px; height: 2px; background: #F2EFE9"></div></div>')
    return (f'<div style="display: flex; align-items: center; gap: 8px"><span style="width: 7px; height: 7px; background: #E7A85A"></span>'
            f'{H(t, 21, text)}<span style="flex: 1"></span>{r}</div>')


def title_row(t, text, right=""):
    k = t["key"]
    if k == "sky":  # red top bar with screen title and level, like the pause menu tabs
        return (f'<div style="background: #D3283F; padding: 16px 20px 12px; display: flex; justify-content: space-between; align-items: flex-end; gap: 10px">'
                f'{H(t, 30, text, "#FFFFFF", "white-space: nowrap")}'
                f'<div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px"><span style="font-family: {t["head"]}; font-weight: 700; font-size: 13px; color: #FFFFFF">RANK 12 · 1,500 / 2,650 XP</span>'
                f'<div style="width: 130px; height: 4px; background: rgba(0,0,0,0.3)"><div style="width: 57%; height: 4px; background: #32D2EE"></div></div></div></div>'
                + (f'<div style="padding: 12px 20px 0; display: flex; justify-content: flex-end">{right}</div>' if right else ""))
    if k == "toy":
        return (f'<div style="padding: 22px 20px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px">'
                f'<span style="background: #FF9A1F; color: #FFFFFF; border-radius: 999px; padding: 6px 18px; font-family: {t["head"]}; font-weight: 700; font-size: 24px; '
                f'text-transform: uppercase; box-shadow: inset 0 -4px 0 #D96E00; white-space: nowrap">{text}</span>{right}</div>')
    if k == "fro":
        return (f'<div style="padding: 24px 20px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px">{H(t, 32, text, None, "white-space: nowrap")}{right}</div>')
    if k == "por":
        return (f'<div style="padding: 24px 20px 0"><div style="display: flex; justify-content: space-between; align-items: center; gap: 10px">{H(t, 34, text, None, "white-space: nowrap")}{right}</div>'
                f'<div style="margin-top: 6px; height: 1px; background: linear-gradient(90deg, #6FB7E8, rgba(111,183,232,0))"></div></div>')
    return (f'<div style="padding: 24px 20px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px">'
            f'<div style="display: flex; flex-direction: column; gap: 2px"><span style="font-family: {t["head"]}; font-weight: 600; font-size: 13px; color: {t["muted"]}">Section /</span>'
            f'{H(t, 32, text, None, "white-space: nowrap")}</div>{right}</div>')


def nav(t, active):
    k = t["key"]
    cells = []
    for it in t["v"]["nav"]:
        on = it == active
        if k == "toy":
            st = (f"background: #2346D8; color: #FFFFFF; border: 3px solid #FFFFFF; border-radius: 999px; box-shadow: 0 0 0 2px #2346D8" if on
                  else "background: transparent; color: #0F1B4D; border: 3px solid transparent; border-radius: 999px")
            cells.append(f'<a href="#" style="flex: 1; min-height: 44px; margin: 6px 2px; display: flex; align-items: center; justify-content: center; text-decoration: none; '
                         f'font-family: {t["head"]}; font-weight: 600; font-size: 14px; {st}">{it}</a>')
            continue
        col = {"sky": "#32D2EE", "por": "#6FB7E8", "fro": "#F2EFE9", "fl": "#E7A85A"}[k] if on else t["muted"]
        if k == "fl":
            mark = f'<span style="width: 6px; height: 6px; background: {"#E7A85A" if on else "transparent"}"></span>'
        elif k == "fro":
            mark = f'<span style="width: 30px; height: 2px; background: {"#C4262E" if on else "transparent"}"></span>'
        else:
            mark = f'<span style="width: 26px; height: 3px; background: {col if on else "transparent"}"></span>'
        cells.append(f'<a href="#" style="flex: 1; min-height: 56px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; '
                     f'text-decoration: none; color: {col}; font-family: {t["head"]}; font-weight: {700 if on else 600}; font-size: {15 if k in ("fl", "por") else 14}px">{mark}{it}</a>')
    bg = {"sky": "#071419", "toy": "#FFFFFF", "por": "#0A0D10", "fro": "#0A0A0A", "fl": "#0D0A08"}[k]
    border = {"sky": "border-top: 2px solid #D3283F", "toy": "border-radius: 26px 26px 0 0", "por": "border-top: 1px solid #33414C",
              "fro": "border-top: 1px solid #3B3B3B", "fl": "border-top: 1px solid #3A342D"}[k]
    return f'<nav style="position: absolute; left: 0; right: 0; bottom: 0; height: 72px; background: {bg}; {border}; display: flex; padding: 0 6px 10px; box-sizing: border-box">{"".join(cells)}</nav>'


def screen(t, page, inner, active):
    body = (f'<div style="position: relative; width: 390px; height: 844px; box-sizing: border-box; {bgstyle(t)}; color: {t["ink"]}; '
            f'font-family: {t["body"]}; overflow: hidden; display: flex; flex-direction: column">{inner}{nav(t, active)}</div>')
    return HEAD.format(title=f"{t['name']} – {page}", fonts=t["fonts"], acc=t["acc"], ink=t["ink"]) + body + TAIL.format(w=390, h=844)


# ---------------- heroes ----------------
def hero(t):
    k = t["key"]
    if k == "sky":
        return f"""
  <div style="background: #D3283F; padding: 14px 20px 14px">
    <div style="display: flex; justify-content: space-between; align-items: center">
      <span style="font-family: {t['head']}; font-weight: 700; font-size: 14px; color: #FFFFFF">Monday, 21 December</span>
      <span style="background: #FFFFFF; color: #D3283F; padding: 2px 8px; font-family: {t['head']}; font-weight: 700; font-size: 13px">RANK 12</span>
    </div>
    <div style="display: flex; align-items: baseline; gap: 10px; margin-top: 2px">{H(t, 68, "23", "#FFFFFF")}{H(t, 22, "nights on patrol", "#FFFFFF")}</div>
    <div style="display: flex; align-items: center; gap: 10px; margin-top: 4px">
      <div style="flex: 1; height: 5px; background: rgba(0,0,0,0.3)"><div style="width: 57%; height: 5px; background: #32D2EE"></div></div>
      <span style="font-family: {t['head']}; font-weight: 700; font-size: 14px; color: #FFFFFF">1,500 / 2,650 XP</span>
    </div>
  </div>
  <div style="padding: 12px 20px 0; display: flex; gap: 8px">
    <span style="flex: 1; border: 1px solid #2A6474; background: rgba(16,48,58,0.8); padding: 8px 12px; display: flex; justify-content: space-between; align-items: center">
      {lab(t, "Tokens", "#9CC3CD", 13)}<span style="font-family: {t['head']}; font-weight: 700; font-size: 20px; color: #F2C230">1,840</span></span>
    <span style="flex: 1; border: 1px solid #2A6474; background: rgba(16,48,58,0.8); padding: 8px 12px; display: flex; justify-content: space-between; align-items: center">
      {lab(t, "Best run", "#9CC3CD", 13)}<span style="font-family: {t['head']}; font-weight: 700; font-size: 20px">31 nights</span></span>
  </div>"""
    if k == "toy":
        dots = "".join(f'<span style="width: 16px; height: 16px; border-radius: 50%; background: {"#FFC530" if i < 4 else "rgba(255,255,255,0.3)"}; '
                       f'{"box-shadow: inset -2px -2px 0 #E08600" if i < 4 else ""}"></span>' for i in range(6))
        return f"""
  <div style="padding: 20px 20px 0">
    <div style="display: flex; justify-content: space-between; align-items: center">
      <span style="background: #0F1B4D; color: #FFFFFF; border: 3px solid #FFFFFF; border-radius: 999px; padding: 4px 14px; font-family: {t['head']}; font-weight: 600; font-size: 15px">Monday, 21 Dec</span>
      <span style="background: #FFFFFF; color: #0F1B4D; border-radius: 999px; padding: 5px 12px; font-family: {t['head']}; font-weight: 700; font-size: 16px; display: flex; align-items: center; gap: 6px">
        <span style="width: 16px; height: 16px; border-radius: 50%; background: #FFC530; box-shadow: inset -2px -2px 0 #E08600"></span>1,840</span>
    </div>
    <div style="margin-top: 12px; display: flex; align-items: center; gap: 14px">
      <div style="width: 104px; height: 104px; flex: none; border-radius: 50%; background: #FFFFFF; border: 5px solid #FFC530; box-shadow: 0 5px 0 rgba(8,20,80,0.4); display: flex; flex-direction: column; align-items: center; justify-content: center">
        <span style="font-family: {t['head']}; font-weight: 700; font-size: 46px; line-height: 1; color: #0F1B4D">23</span>
        <span style="font-family: {t['head']}; font-weight: 600; font-size: 13px; color: #4A5785">combo days</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px">
        <span style="font-family: {t['head']}; font-weight: 700; font-size: 22px; color: #FFFFFF">World 12</span>
        <div style="display: flex; gap: 6px">{dots}</div>
        <span style="font-size: 14px; font-weight: 700; color: #DDE6FF">2 more levels to World 13</span>
      </div>
    </div>
  </div>"""
    if k == "por":
        return f"""
  <div style="padding: 22px 20px 0">
    <div style="display: flex; align-items: center; gap: 8px"><span style="width: 3px; height: 14px; background: #6FB7E8"></span>{lab(t, "21.12 · Monday · Mumbai", "#96A4AE", 13)}</div>
    <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 4px">
      <div style="display: flex; align-items: baseline; gap: 10px">{H(t, 64, "23", "#E6EEF2", "font-weight: 400")}{H(t, 22, "days connected")}</div>
    </div>
    <div style="margin-top: 8px; display: flex; gap: 8px">
      <div style="flex: 1; background: #2F7FC1; padding: 6px 10px; display: flex; justify-content: space-between; align-items: center; clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)">
        <span style="font-size: 13px; font-weight: 600">Likes</span><span style="font-family: {t['head']}; font-weight: 600; font-size: 20px; padding-right: 8px">+1,840</span></div>
      <div style="flex: 1; border: 1px solid #33414C; padding: 6px 10px; display: flex; justify-content: space-between; align-items: center">
        <span style="font-size: 13px; color: #96A4AE">Porter grade</span><span style="font-family: {t['head']}; font-weight: 600; font-size: 20px">012</span></div>
    </div>
  </div>"""
    if k == "fro":
        return f"""
  <div style="padding: 22px 20px 0">
    <div style="display: flex; justify-content: space-between; align-items: baseline">{H(t, 18, "Chapter 23", "#AAA39A")}<span style="font-style: italic; font-size: 14px; color: #AAA39A">Monday, 21 December</span></div>
    <div style="margin-top: 6px; height: 2px; background: #F2EFE9"></div>
    <div style="display: flex; gap: 14px; margin-top: 12px">
      <div style="width: 120px; height: 92px; flex: none; background: linear-gradient(180deg, #8C8C8C, #3A3A3A); filter: grayscale(1); display: flex; align-items: flex-end; padding: 6px; box-sizing: border-box">
        <svg width="108" height="50" viewBox="0 0 108 50" aria-hidden="true"><path d="M0 50 L0 34 L18 24 L30 30 L46 14 L62 28 L76 20 L108 36 L108 50Z" fill="#1E1E1E"/><circle cx="84" cy="12" r="7" fill="#D8D8D8"/></svg>
      </div>
      <div style="display: flex; flex-direction: column; gap: 4px">
        {H(t, 46, "23 days", "#F2EFE9")}<span style="font-size: 15px; color: #AAA39A">on the trail</span>
        <div style="display: flex; gap: 14px; margin-top: 4px"><span style="font-family: {t['head']}; font-weight: 700; font-size: 18px; color: #E0BF7A">$1,840</span><span style="font-family: {t['head']}; font-weight: 700; font-size: 18px">Honour 12</span></div>
      </div>
    </div>
  </div>"""
    clear = "".join(f'<span style="flex: 1; height: 4px; background: {"#E7A85A" if i < 4 else "#3A342D"}"></span>' for i in range(7))
    return f"""
  <div style="padding: 24px 20px 0">
    <span style="font-family: {t['head']}; font-weight: 600; font-size: 14px; color: #ABA296">Monday, 21 December</span>
    <div style="display: flex; align-items: baseline; gap: 12px">{H(t, 84, "23", "#F1ECE4")}{H(t, 22, "days under cover", "#F1ECE4")}</div>
    <div style="margin-top: 6px; display: flex; justify-content: space-between">
      <span style="font-family: {t['head']}; font-weight: 600; font-size: 16px">Clearance 004 of 007</span>
      <span style="font-family: {t['head']}; font-weight: 700; font-size: 18px; color: #E7A85A">1,840 CR</span></div>
    <div style="display: flex; gap: 4px; margin-top: 6px">{clear}</div>
  </div>"""


HABITS = [("Steps", "6,420", 0.64, False), ("Push-ups", "Not yet", 0.0, False), ("Plank", "Done", 1.0, True), ("Read", "4 of 10", 0.4, False)]


def selected_row(t, inner):
    """The game's 'selected item' look."""
    k = t["key"]
    if k == "fl":
        return (f'<div style="padding: 12px 12px 14px; color: #E7A85A; border-bottom: 2px solid #E7A85A; '
                f'background-image: radial-gradient(ellipse 45% 70% at 55% 100%, rgba(231,168,90,0.4), transparent 70%)">{inner}</div>')
    if k == "fro":
        return f'<div style="padding: 12px; background: rgba(255,255,255,0.08); outline: 2px solid #C4262E; outline-offset: -2px">{inner}</div>'
    if k == "sky":
        g = "linear-gradient(#32D2EE,#32D2EE)"
        return (f'<div style="padding: 12px; background-color: rgba(50,210,238,0.12); background-image: {g},{g},{g},{g},{g},{g},{g},{g}; background-repeat: no-repeat; '
                'background-size: 12px 2px, 2px 12px, 12px 2px, 2px 12px, 12px 2px, 2px 12px, 12px 2px, 2px 12px; '
                f'background-position: 0 0, 0 0, 100% 0, 100% 0, 0 100%, 0 100%, 100% 100%, 100% 100%">{inner}</div>')
    if k == "por":
        return f'<div style="padding: 10px 12px; background: linear-gradient(90deg, #2F7FC1, rgba(47,127,193,0.35))">{inner}</div>'
    return f'<div style="padding: 12px; background: #0F1B4D; color: #FFFFFF; border-radius: 999px; border: 3px solid #FFFFFF">{inner}</div>'


def habits_block(t):
    k, v = t["key"], t["v"]
    if k == "por":
        nodes = ""
        for n, val, p, d in HABITS:
            fill = "#E8C547" if d else ("#2F7FC1" if p > 0 else "#161B20")
            nodes += (f'<button type="button" style="flex: 1; border: 0; background: transparent; padding: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; font-family: {t["body"]}; color: {t["ink"]}">'
                      f'<span style="width: 22px; height: 22px; transform: rotate(45deg); background: {fill}; border: 2px solid #E6EEF2; box-sizing: border-box"></span>'
                      f'<span style="font-size: 14px; font-weight: 600">{n}</span><span style="font-size: 12px; color: {t["muted"]}">{val}</span></button>')
        return f"""{section(t, "Today's deliveries", "1 of 4")}
    {card(t, f'''<div style="position: relative">
      <div style="position: absolute; left: 12%; right: 12%; top: 10px; height: 2px; background: repeating-linear-gradient(90deg, #6FB7E8 0 6px, transparent 6px 10px)"></div>
      <div style="position: relative; display: flex">{nodes}</div></div>''', pad="14px 6px")}"""
    if k in ("fro", "fl"):
        rows = ""
        for n, val, p, d in HABITS:
            inner = (f'<div style="display: flex; align-items: center; gap: 12px">{check(t, d)}'
                     f'<span style="flex: 1; font-size: 16px; font-weight: 600; {"text-decoration: line-through; color: " + t["muted"] if d else ""}">{n}</span>'
                     f'<span style="font-size: 14px; color: {t["muted"] if n != "Push-ups" else "inherit"}">{val}</span></div>')
            if n == "Push-ups":
                rows += selected_row(t, inner)
            else:
                rows += f'<div style="padding: 12px; border-bottom: 1px solid {t["line"]}">{inner}</div>'
        if k == "fro":
            rows = "".join(f'<div style="margin-top: 4px">{r}</div>' for r in [rows])
        return f'{section(t, v["habits"], "1 of 4 done")}<div style="{card_css(t)}">{rows}</div>'
    cells = ""
    for n, val, p, d in HABITS:
        bg = "background: #FFFFFF; border-radius: 22px; box-shadow: 0 5px 0 rgba(8,20,80,0.35)" if k == "toy" else card_css(t)
        cells += (f'<button type="button" style="border: 0; {bg}; padding: 10px 0; color: {t["ink"]}; display: flex; flex-direction: column; align-items: center; gap: 6px; font-family: {t["body"]}">'
                  f'{ring(t, 54, p, d)}<span style="font-size: 14px; font-weight: 700">{n}</span><span style="font-size: 12px; color: {t["muted"]}">{val}</span></button>')
    return f'{section(t, v["habits"], "1 of 4 done")}<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">{cells}</div>'


def message(t):
    v = t["v"]
    k = t["key"]
    inner = f"""<div style="display: flex; gap: 12px">{buddy(t)}
      <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px">
        <div style="display: flex; justify-content: space-between"><span style="font-weight: 700; font-size: 15px">{v['buddy']}</span>{lab(t, "now")}</div>
        <span style="font-size: 15px; line-height: 1.45">{v['line']}</span>
        <div style="display: flex; gap: 8px; margin-top: 8px">{btn(t, "Push-ups done", True, "flex: 1.3; min-width: 0; padding: 0 8px")}{btn(t, "In 10 min", False, "flex: 1; min-width: 0; padding: 0 8px")}</div>
      </div></div>"""
    if k == "sky":  # tutorial-style strip
        return f'<div style="background: rgba(10,40,50,0.92); border-top: 1px solid #32D2EE; border-bottom: 1px solid #32D2EE; padding: 14px">{inner}</div>'
    if k == "fl":  # like the 'Disconnected' modal
        return f'<div style="background: rgba(34,30,26,0.92); border: 1px solid #3A342D; border-top: 6px solid #3A342D; padding: 14px">{inner}</div>'
    return card(t, inner)


def now_card(t):
    q = t["v"]["q"][0]
    return card(t, f"""<div style="display: flex; flex-direction: column; gap: 6px">
      {lab(t, "Now, from " + q, t['acc'] if t['key'] != 'toy' else '#2346D8')}
      <span style="font-size: 18px; font-weight: 700">Warm leads updation</span>
      <span style="font-size: 14px; color: {t['muted']}">Step 2 of 8: update the sheet</span>
      <div style="margin-top: 4px">{bar(t, 12)}</div></div>""")


# ---------------- pages ----------------
def p_today(t):
    inner = f"""{hero(t)}
  <div style="padding: 14px 20px 0">{message(t)}</div>
  <div style="padding: 16px 20px 0; display: flex; flex-direction: column; gap: 10px">{habits_block(t)}</div>
  <div style="padding: 14px 20px 0">{now_card(t)}</div>"""
    return screen(t, "Today", inner, t["v"]["nav"][0])


def p_tasks(t):
    v, k = t["v"], t["key"]
    q = v["q"]
    order = [(q[1], "Plan it", 1, False), (q[0], "Do first", 2, True), (q[3], "Park it", 3, False), (q[2], "Quick hit", 0, False)]
    tiles = ""
    for name, sub, n, loud in order:
        inner = (f'{H(t, 19, name, "inherit")}<span style="display: flex; justify-content: space-between; width: 100%; font-size: 13px; opacity: 0.85">'
                 f'<span>{sub}</span><b style="font-size: 15px; white-space: nowrap">{n} of 5</b></span>')
        if loud:
            if k == "toy":
                st = "background: #2346D8; color: #FFFFFF; border: 3px solid #FFFFFF; border-radius: 22px; box-shadow: 0 0 0 2px #2346D8"
            elif k == "fl":
                st = ("background: #2A231C; color: #E7A85A; border: 0; border-bottom: 2px solid #E7A85A; "
                      "background-image: radial-gradient(ellipse 50% 60% at 50% 100%, rgba(231,168,90,0.45), transparent 70%)")
            elif k == "fro":
                st = "background: rgba(255,255,255,0.08); color: #F2EFE9; border: 0; outline: 2px solid #C4262E; outline-offset: -2px"
            elif k == "por":
                st = "background: linear-gradient(90deg, #2F7FC1, rgba(47,127,193,0.45)); color: #FFFFFF; border: 0"
            else:
                st = "background: #32D2EE; color: #04202A; border: 0"
        else:
            st = f'{card_css(t)}; color: {t["ink"]}; border-radius: {"22px" if k == "toy" else "0"}'
        tiles += (f'<button type="button" style="min-height: 82px; padding: 10px 12px; text-align: left; display: flex; flex-direction: column; justify-content: space-between; '
                  f'font-family: {t["body"]}; {st}">{inner}</button>')
    pill_on = {"sky": "background: #32D2EE; color: #04202A; border: 0", "toy": "background: #FFFFFF; color: #0F1B4D; border: 0; border-radius: 999px",
               "por": "background: #2F7FC1; color: #FFFFFF; border: 0", "fro": "background: #F2EFE9; color: #0E0E0E; border: 0",
               "fl": "background: transparent; color: #E7A85A; border: 0; border-bottom: 2px solid #E7A85A"}[k]
    pill_off = {"toy": "background: transparent; color: #FFFFFF; border: 2px solid rgba(255,255,255,0.5); border-radius: 999px",
                "fl": "background: transparent; color: #F1ECE4; border: 0; border-bottom: 1px solid #3A342D"}.get(k, f"background: transparent; color: {t['ink']}; border: 1px solid {t['line']}")
    pills = "".join(f'<button type="button" style="min-height: 40px; padding: 0 16px; font-family: {t["head"]}; font-size: 15px; font-weight: 700; {pill_on if i == 0 else pill_off}">{x}</button>'
                    for i, x in enumerate(["Work", "Personal", "All"]))
    rows = ""
    for i, (title, step, tm) in enumerate([("Warm leads updation", "Step 2 of 8: update the sheet", "1 h 05 m so far"), ("Simit's LinkedIn updation", "Step 1 of 3: list this week's posts", "Not started")]):
        body = (f'<div style="display: flex; gap: 12px; align-items: flex-start">{check(t, False)}'
                f'<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px"><span style="font-size: 16px; font-weight: 700">{title}</span>'
                f'<span style="font-size: 14px; color: {t["muted"] if k != "toy" else "#4A5785"}">{step}</span><span style="font-size: 13px; color: {t["muted"] if k != "toy" else "#4A5785"}">{tm}</span></div></div>')
        rows += card(t, body, extra="margin-top: 10px")
    caption_col = "#DDE6FF" if k == "toy" else t["muted"]
    inner = f"""{title_row(t, v['tasks_title'], btn(t, '+ ' + v['new']))}
  <div style="padding: 12px 20px 0; display: flex; gap: 8px">{pills}</div>
  <div style="padding: 14px 20px 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">{tiles}</div>
  <div style="padding: 8px 20px 0">{lab(t, "Top row matters more. Right side is due sooner.", caption_col)}</div>
  <div style="padding: 14px 20px 0">{section(t, q[0], "Room for 3 more")}{rows}</div>"""
    return screen(t, "Tasks", inner, v["nav"][1])


def p_books(t):
    v, k = t["v"], t["key"]
    cover = {"sky": "linear-gradient(160deg, #D3283F, #6B1424)", "toy": "linear-gradient(160deg, #FF5A79, #FF9A1F)", "por": "linear-gradient(160deg, #2F7FC1, #0F2A44)",
             "fro": "linear-gradient(160deg, #6E6E6E, #222222)", "fl": "linear-gradient(160deg, #B5652A, #2A1A10)"}[k]
    sub = "#4A5785" if k == "toy" else t["muted"]
    main = card(t, f"""
    <div style="display: flex; gap: 16px">
      <div style="width: 106px; height: 154px; flex: none; border-radius: {"12px" if k == 'toy' else "0"}; background: {cover}; display: flex; align-items: flex-end; padding: 10px; box-sizing: border-box; color: #FFFFFF; font-size: 13px; font-weight: 700">[Current book]</div>
      <div style="display: flex; flex-direction: column; gap: 6px; flex: 1; min-width: 0">
        {lab(t, "Now reading", t['acc'] if k != 'toy' else '#2346D8')}
        <span style="font-size: 19px; font-weight: 700; line-height: 1.25">[Current book]</span>
        <span style="font-size: 14px; color: {sub}">[Author]</span>
        <span style="margin-top: auto">{H(t, 24, "Page 142 of 320")}</span>
        <span style="font-size: 13px; color: {sub}">Done by Sat 10 Jan at 10 a day</span>
      </div>
    </div>
    <div style="margin-top: 14px">{bar(t, 44, 10)}</div>
    <div style="margin-top: 14px; display: grid; grid-template-columns: 1fr 1.4fr 1fr; gap: 8px">{btn(t, "+1", False)}{btn(t, "+5 pages")}{btn(t, "Set page", False)}</div>
    <span style="display: block; margin-top: 10px; font-size: 13px; color: {sub}">Today: 4 of 10 pages. Extra pages earn +3 XP each.</span>""", pad="16px")
    nexts = "".join(card(t, f'<div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 15px; font-weight: 600">{b}</span>{lab(t, p, sub)}</div>')
                    for b, p in [("[Next book]", "280 pages"), ("[Another book]", "410 pages")])
    inner = f"""{title_row(t, v['books'], btn(t, '+ Add', False))}
  <div style="padding: 14px 20px 0">{main}</div>
  <div style="padding: 16px 20px 0; display: flex; flex-direction: column; gap: 10px">{section(t, "Up next", "Finished this year: 7")}{nexts}</div>"""
    return screen(t, "Books", inner, v["nav"][2])


def p_games(t):
    v, k = t["v"], t["key"]
    art = {"sky": "linear-gradient(135deg, #32D2EE, #174250 60%, #D3283F)", "toy": "linear-gradient(135deg, #7FE3FF, #2346D8)",
           "por": "linear-gradient(135deg, #3A4A56, #0C0F12)", "fro": "linear-gradient(135deg, #8A8A8A, #1B1B1B)", "fl": "linear-gradient(135deg, #C9783C, #1C1916)"}[k]
    sub = "#4A5785" if k == "toy" else t["muted"]
    main = card(t, f"""
    <div style="height: 150px; border-radius: {"16px" if k == 'toy' else "0"}; background: {art}; display: flex; align-items: flex-end; padding: 12px; box-sizing: border-box; color: #FFFFFF; font-weight: 700">[Current game]</div>
    <div style="margin-top: 12px; display: flex; justify-content: space-between; align-items: baseline">
      <div style="display: flex; flex-direction: column; gap: 2px">{lab(t, "Now playing", t['acc'] if k != 'toy' else '#2346D8')}<span style="font-size: 19px; font-weight: 700">[Current game]</span></div>
      {H(t, 28, "64%")}
    </div>
    <div style="margin-top: 10px">{bar(t, 64, 10)}</div>
    <div style="margin-top: 8px; display: flex; justify-content: space-between">{lab(t, "14 h played", sub)}{lab(t, "About 22 h for the main story", sub)}</div>
    <div style="margin-top: 14px; display: grid; grid-template-columns: 1.4fr 1fr; gap: 8px">{btn(t, "Log a session")}{btn(t, "Finished it", False)}</div>""")
    backlog = "".join(card(t, f'<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px"><div style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">{g}</span>{lab(t, s, sub)}</div><span style="font-family: {t["head"]}; font-weight: 700; font-size: 17px">{h}</span></div>')
                      for g, s, h in [("[Next game]", "Backlog", "18 h"), ("[Another game]", "Wishlist", "40 h")])
    inner = f"""{title_row(t, v['games'], btn(t, '+ Add', False))}
  <div style="padding: 14px 20px 0">{main}</div>
  <div style="padding: 16px 20px 0; display: flex; flex-direction: column; gap: 10px">{section(t, "Backlog", "Finished this year: 3")}{backlog}</div>"""
    return screen(t, "Games", inner, v["nav"][3])


def p_shop(t):
    v, k = t["v"], t["key"]
    fmt = {"fro": lambda n: f"${n:,}", "fl": lambda n: f"{n:,} CR"}.get(k, lambda n: f"{n:,} {v['pts']}")
    items = [("Movie night", 600), ("Game time: 2 hours", 400), ("Order in dinner", 750), ("Lie-in Sunday", 500), ("New book", 900), ("New game", 2500)]
    sub = "#4A5785" if k == "toy" else t["muted"]
    cells = ""
    for name, cost in items:
        afford = cost <= 1840
        right = btn(t, "Get it", True, "min-height: 44px") if afford else lab(t, f"{fmt(cost - 1840)} more", sub)
        cells += card(t, f"""<div style="display: flex; flex-direction: column; gap: 10px; height: 100%">
          <span style="font-size: 16px; font-weight: 700; line-height: 1.25">{name}</span>
          <span style="font-family: {t['head']}; font-weight: 700; font-size: 18px; color: {t['pts']}">{fmt(cost)}</span>
          <div style="margin-top: auto">{right}</div></div>""", extra="min-height: 132px")
    bal = card(t, f"""<div style="display: flex; justify-content: space-between; align-items: center">
      <div style="display: flex; flex-direction: column; gap: 2px">{lab(t, "You have", sub)}{H(t, 32, fmt(1840), t['pts'])}</div>
      <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px">{lab(t, "This week", sub)}<span style="font-weight: 700; font-size: 16px">+420</span></div></div>""")
    inner = f"""{title_row(t, v['shop'], btn(t, '+ Reward', False))}
  <div style="padding: 14px 20px 0">{bal}</div>
  <div style="padding: 12px 20px 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">{cells}</div>"""
    return screen(t, "Shop", inner, "More")


def badge(t, done):
    k = t["key"]
    col = {"sky": "#32D2EE", "toy": "#FFC530", "por": "#E8C547", "fro": "#D9822B", "fl": "#E7A85A"}[k]
    ink = {"sky": "#04202A", "toy": "#0F1B4D", "por": "#0C0F12", "fro": "#0E0E0E", "fl": "#140E08"}[k]
    if k == "toy":
        shape = "border-radius: 50%; width: 52px; height: 52px; box-shadow: inset -3px -3px 0 rgba(0,0,0,0.15)"
    elif k == "por":
        shape = "clip-path: polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0 50%); width: 54px; height: 50px"
    elif k == "fro":
        shape = "border-radius: 50%; width: 52px; height: 52px; border: 2px solid #F2EFE9"
    elif k == "sky":
        shape = "width: 46px; height: 46px; border: 2px solid #32D2EE"
    else:
        shape = "width: 46px; height: 46px; transform: rotate(45deg)"
    bg = col if done else "rgba(255,255,255,0.08)" if k != "toy" else "#DDE6FF"
    if not done and k == "sky":
        bg = "transparent; border-style: dashed"
    star = (f'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" style="position: absolute"><path d="M11 2l2.7 5.6 6.1.9-4.4 4.3 1 6.1L11 16l-5.5 2.9 1-6.1L2.2 8.5l6.1-.9z" '
            f'fill="{ink if done else t["muted"]}"/></svg>')
    return (f'<div style="position: relative; width: 58px; height: 58px; display: flex; align-items: center; justify-content: center">'
            f'<span style="{shape}; background: {bg}; box-sizing: border-box"></span>{star}</div>')


def p_ach(t):
    v, k = t["v"], t["key"]
    items = [("First week", "7-day streak", True, 1), ("Page turner", "100 pages read", True, 1), ("10k club", "10,000 steps in a day", True, 1),
             ("Early bird", "Morning brief 5 days running", True, 1), ("30 days", "23 of 30 days", False, 23 / 30), ("1,000 push-ups", "640 of 1,000", False, 0.64),
             ("Game over", "Finish a game", False, 0), ("Clear desk", "Empty the top box", False, 0.5), ("Bookworm", "12 books in a year", False, 7 / 12)]
    sub = "#4A5785" if k == "toy" else t["muted"]
    cells = ""
    for name, s, done, pct in items:
        extra = "" if done else f'<div style="width: 100%; margin-top: 4px">{bar(t, int(pct * 100), 5)}</div>'
        cells += card(t, f"""<div style="display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center">{badge(t, done)}
          <span style="font-size: 14px; font-weight: 700; line-height: 1.2">{name}</span><span style="font-size: 12px; color: {sub}; line-height: 1.3">{s}</span>{extra}</div>""", pad="12px 8px")
    intro_col = "#FFFFFF" if k == "toy" else t["ink"]
    inner = f"""{title_row(t, v['ach'])}
  <div style="padding: 10px 20px 0">{lab(t, "4 of 9 earned. Next up: 30 days, 7 days to go.", intro_col, 15, 500)}</div>
  <div style="padding: 12px 20px 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">{cells}</div>"""
    return screen(t, "Achievements", inner, "More")


def p_settings(t):
    v, k = t["v"], t["key"]
    valc = {"sky": "#F2C230", "toy": "#2346D8", "por": "#6FB7E8", "fro": "#E0BF7A", "fl": "#E7A85A"}[k]

    def row(label, right, last=False, sel=False):
        inner = (f'<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 28px">'
                 f'<span style="font-size: 15px; font-weight: {600 if k == "fl" else 500}; {"font-family: " + t["head"] + "; font-size: 17px" if k == "fl" else ""}">{label}</span>{right}</div>')
        if sel:
            return selected_row(t, inner)
        return f'<div style="padding: 12px 14px; {"" if last else "border-bottom: 1px solid " + t["line"]}">{inner}</div>'

    def val(text):
        return f'<span style="font-size: 15px; font-weight: 700; color: {valc}; {"font-family: " + t["head"] + "; font-size: 17px" if k == "fl" else ""}">{text}</span>'

    groups = [
        ("Look", [("Theme", val(t["name"])), ("Companion " + v["buddy"], switch(t, True)), ("Reduce motion", switch(t, False))]),
        ("Habits", [("Steps a day", val("10,000")), ("Push-ups a day", val("30")), ("Plank", val("2 min")), ("Pages a day", val("10"))]),
        ("Work day", [("Starts", val("10:00")), ("Ends", val("19:00")), ("Break every", val("50 min"))]),
    ]
    head_col = "#FFFFFF" if k == "toy" else t["muted"]
    body = ""
    for gi, (g, rows) in enumerate(groups):
        inner = "".join(row(a, b, i == len(rows) - 1, gi == 1 and i == 1 and k in ("fl", "fro", "sky", "por")) for i, (a, b) in enumerate(rows))
        body += f'<div style="padding: 12px 20px 0">{lab(t, g, head_col, 14, 700)}<div style="margin-top: 6px; {card_css(t)}">{inner}</div></div>'
    inner = f"""{title_row(t, v['settings'])}{body}"""
    return screen(t, "Settings", inner, "More")


def p_panel(t):
    v, k = t["v"], t["key"]
    steps = [("Open the leads sheet", True), ("Update the sheet", False), ("Mark the hot leads", False), ("Send the list to Simit", False)]
    sub = "#4A5785" if k == "toy" else t["muted"]
    srows = ""
    for i, (s, d) in enumerate(steps):
        inner = f'<div style="display: flex; align-items: center; gap: 12px; font-size: 15px; {"color: " + sub + "; text-decoration: line-through" if d else "font-weight: 600"}">{check(t, d)}{s}</div>'
        if i == 1 and k in ("fl", "fro", "sky", "por"):
            srows += selected_row(t, inner)
        else:
            srows += f'<div style="padding: 10px 12px">{inner}</div>'
    top = {"sky": ("#D3283F", "#FFFFFF"), "toy": ("#FF9A1F", "#FFFFFF"), "por": ("#161B20", "#E6EEF2"), "fro": ("#1B1B1B", "#F2EFE9"), "fl": ("#1C1916", "#F1ECE4")}[k]
    now = card(t, f"""
    <div style="display: flex; gap: 14px; align-items: center">{ring(t, 66, 0.7, False, "3:29")}
      <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px">
        {lab(t, "Now, from " + v['q'][0], t['acc'] if k != 'toy' else '#2346D8')}
        <span style="font-size: 19px; font-weight: 700; line-height: 1.2">Warm leads updation</span>
        <span style="font-size: 13px; color: {sub}">1 h 05 m on this so far</span>
      </div>
    </div>
    <div style="margin-top: 8px; border-top: 1px solid {t['line']}; padding-top: 4px">{srows}</div>""", pad="12px")
    rad = "22px" if k == "toy" else "0"
    pt = {"fl": "border-top: 6px solid #3A342D", "fro": "border-bottom: 2px solid #F2EFE9", "por": "border-bottom: 1px solid #6FB7E8"}.get(k, "")
    body = f"""<div style="width: 360px; height: 640px; box-sizing: border-box; {bgstyle(t)}; color: {t['ink']}; font-family: {t['body']}; border-radius: {rad}; overflow: hidden; display: flex; flex-direction: column; border: 1px solid {t['line']}">
  <div style="height: 44px; flex: none; background: {top[0]}; color: {top[1]}; display: flex; align-items: center; padding: 0 4px 0 14px; gap: 8px; {pt}">
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><g fill="{top[1]}"><circle cx="6" cy="5" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="6" cy="9" r="1.4"/><circle cx="12" cy="9" r="1.4"/><circle cx="6" cy="13" r="1.4"/><circle cx="12" cy="13" r="1.4"/></g></svg>
    <span style="flex: 1; font-family: {t['head']}; font-size: 15px; font-weight: 700">Drag to move</span>
    <button type="button" aria-label="Shrink to pill" style="width: 44px; height: 44px; border: 0; background: transparent; color: {top[1]}; font-size: 22px">–</button>
    <button type="button" aria-label="Hide for 30 minutes" style="width: 44px; height: 44px; border: 0; background: transparent; color: {top[1]}; font-size: 18px">✕</button>
  </div>
  <div style="padding: 12px 14px 0; display: flex; gap: 10px; align-items: center">{buddy(t, 40)}<span style="font-size: 15px; line-height: 1.4; color: {"#FFFFFF" if k == "toy" else t["ink"]}">Something's waiting in {v['q'][0]}.</span></div>
  <div style="padding: 12px 14px 0">{now}</div>
  <div style="padding: 10px 14px 0; display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 8px">{btn(t, "Done", True, "padding: 0 8px")}{btn(t, "+10 min", False, "padding: 0 8px")}{btn(t, "Switch", False, "padding: 0 8px")}</div>
  <div style="margin-top: auto; padding: 10px 14px 14px; display: flex; flex-direction: column; gap: 10px">
    <label style="display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 4px 0 14px; border-radius: {"999px" if k == "toy" else "0"}; {card_css(t)}"><input placeholder="Brain dump (Ctrl+Shift+Space)" aria-label="Brain dump" style="flex: 1; min-width: 0; border: 0; background: transparent; color: {t['ink']}; font-size: 15px; font-family: {t['body']}"><button type="button" aria-label="Add" style="width: 40px; height: 40px; border: 0; border-radius: {"50%" if k == "toy" else "0"}; background: {t['acc']}; color: {t['acc_ink']}; font-size: 22px; font-weight: 700">+</button></label>
    <div style="display: flex; justify-content: space-between; font-size: 13px; color: {"#DDE6FF" if k == "toy" else t["muted"]}"><span>Work day: 6 h 14 m left</span><span>Break in 18 min</span></div>
    {bar(t, 38, 6)}
  </div>
</div>"""
    return HEAD.format(title=f"{t['name']} – always-on-top panel", fonts=t["fonts"], acc=t["acc"], ink=t["ink"]) + body + TAIL.format(w=360, h=640)


PAGES = [("Today", p_today, 390, 844), ("Tasks", p_tasks, 390, 844), ("Panel", p_panel, 360, 640), ("Books", p_books, 390, 844),
         ("Games", p_games, 390, 844), ("Shop", p_shop, 390, 844), ("Achievements", p_ach, 390, 844), ("Settings", p_settings, 390, 844)]
NOTES = {
    "fl": "From the 007 First Light menus: smoky amber light on near-black, translucent dark panels, clear sentence-case rows, and the selected row lit in amber with a glowing underline. Small amber squares mark where you are. Same vocabulary and Ash as today.",
    "sky": "From the Spider-Man pause menus: dark teal glass panels on a faint grid, cyan for actions and selections, a red top bar carrying the screen name and rank XP, cyan corner brackets on the selected item, yellow for tokens.",
    "toy": "From the Astro Bot menus: deep space-blue background, white cards, royal-blue pill buttons with a white rim, orange pill headings, a gold coin progress bar and a big combo badge. Bright but calm.",
    "por": "From the Death Stranding menus: near-black with faint map rings, small-caps headings with a blue marker, blue selection bars that fade out, arrow-tipped buttons, corner ticks on panels, gold for likes and done deliveries.",
    "fro": "From the Red Dead 2 menus: black with a faint grain, bold slab headings with a white rule under them, grey translucent rows, a red outline on the selected row, black-and-white pictures and warm gold for dollars.",
}


def main():
    c = json.load(open(OUT + "canvas.json"))
    for key in [b for b in c["boards"] if c["boards"][b].get("page") == "games4"]:
        del c["boards"][key]
    c["order"] = [b for b in c["order"] if b in c["boards"] or not b.startswith("G")]
    for key in [n for n in c["notes"] if n.startswith("g4")]:
        del c["notes"][key]
    if not any(p["id"] == "games4" for p in c["pages"]):
        c["pages"].insert(0, {"id": "games4", "name": "Game themes"})
    names, y = [], 0
    for i, t in enumerate(THEMES):
        x = 0
        tag = {"fl": "Fl", "sky": "Sky", "toy": "Toy", "por": "Por", "fro": "Fro"}[t["key"]]
        for pname, fn, w, h in PAGES:
            f = f"G{tag}{pname}.dc.html"
            open(OUT + f, "w").write(fn(t))
            names.append(f)
            c["boards"][f] = dict(x=x, y=y, w=w, h=h, page="games4", title=f"{t['name']} · {pname}")
            if f not in c["order"]:
                c["order"].append(f)
            x += w + 80
        c["notes"][f"g4t{i}"] = {"x": 0, "y": y - 300, "text": f"{t['name']} — from {t['inspired']}", "kind": "title1", "maxW": x - 80, "page": "games4"}
        c["notes"][f"g4n{i}"] = {"x": x, "y": y, "w": 340, "fill": ["orange", "teal", "blue", "purple", "gray"][i], "page": "games4", "text": NOTES[t["key"]]}
        y += 844 + 120 + 300
    c["notes"]["g4ip"] = {"x": 0, "y": -560, "w": 900, "fill": "gray", "page": "games4",
                          "text": "Each theme follows its game's menu style (colours, panels, how a selected item looks) but uses original names, art and companions: no characters, logos or game names in the app."}
    c["launch"] = {"view": "canvas", "page": "games4"}
    json.dump(c, open(OUT + "canvas.json", "w"), indent=2, sort_keys=True, ensure_ascii=False)
    print(len(names))
    return names


if __name__ == "__main__":
    main()

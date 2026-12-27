"""Polished vector characters (chibi proportions), 200 x 320 viewBox.
Vice Nights: Rio + Mia. First Light: Ash + Noor. Skyline: Kai + Zara. Frontier: Cole + Rose.
All original designs. Both partners wear glasses; the men have grey hair."""

VB_W, VB_H = 200, 320


def darker(hexc, f=0.78):
    h = hexc.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return "#%02X%02X%02X" % (int(r * f), int(g * f), int(b * f))


def lighter(hexc, f=0.35):
    h = hexc.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return "#%02X%02X%02X" % (int(r + (255 - r) * f), int(g + (255 - g) * f), int(b + (255 - b) * f))


OUT = "#1A1418"  # soft outline
POSE = {}


# ---------------- face parts ----------------
def head(skin, female=False):
    sh = darker(skin, 0.86)
    jaw = "M60,92 Q60,138 100,140 Q140,138 140,92 Q140,48 100,48 Q60,48 60,92Z" if female else \
          "M59,92 Q59,136 100,140 Q141,136 141,92 Q141,48 100,48 Q59,48 59,92Z"
    return (f'<rect x="90" y="124" width="20" height="26" rx="6" fill="{sh}"/>'
            f'<ellipse cx="60" cy="98" rx="8" ry="10" fill="{skin}" stroke="{OUT}" stroke-width="2"/>'
            f'<ellipse cx="140" cy="98" rx="8" ry="10" fill="{skin}" stroke="{OUT}" stroke-width="2"/>'
            f'<path d="{jaw}" fill="{skin}" stroke="{OUT}" stroke-width="2.2"/>'
            f'<path d="M66,112 Q100,136 134,112 Q132,132 100,137 Q68,132 66,112Z" fill="{sh}" opacity="0.35"/>')


def face(skin, eye="#2A1E24", female=False, lips="#B8566A", brow="#3A2A2A"):
    blush = "#E58A7A"
    lash = (f'<path d="M77,90 l-4,-3 M123,90 l4,-3" stroke="{OUT}" stroke-width="2" stroke-linecap="round"/>' if female else "")
    mouth = (f'<path d="M92,118 Q100,125 108,118 Q100,121 92,118Z" fill="{lips}" stroke="{darker(lips)}" stroke-width="1"/>' if female
             else f'<path d="M91,118 Q100,125 109,118" fill="none" stroke="{OUT}" stroke-width="2.2" stroke-linecap="round"/>')
    return (f'<path d="M76,80 Q84,75 92,79" fill="none" stroke="{brow}" stroke-width="{2.6 if female else 3.4}" stroke-linecap="round"/>'
            f'<path d="M108,79 Q116,75 124,80" fill="none" stroke="{brow}" stroke-width="{2.6 if female else 3.4}" stroke-linecap="round"/>'
            + (f'<path d="M78,97 Q84,101 90,97 M110,97 Q116,101 122,97" fill="none" stroke="{eye}" stroke-width="2.6" stroke-linecap="round"/>' if POSE.get("closed") else
            f'<g class="bl"><ellipse cx="84" cy="96" rx="5" ry="6.2" fill="{eye}"/><ellipse cx="116" cy="96" rx="5" ry="6.2" fill="{eye}"/>'
            f'<circle cx="85.8" cy="93.6" r="1.8" fill="#FFFFFF"/><circle cx="117.8" cy="93.6" r="1.8" fill="#FFFFFF"/></g>') +
            f'{lash}'
            f'<path d="M100,101 Q97,109 101,110" fill="none" stroke="{darker(skin, 0.7)}" stroke-width="2" stroke-linecap="round"/>'
            f'{mouth}'
            f'<ellipse cx="74" cy="110" rx="6" ry="3.5" fill="{blush}" opacity="0.45"/><ellipse cx="126" cy="110" rx="6" ry="3.5" fill="{blush}" opacity="0.45"/>')


def glasses(color, round_=False, tint=None):
    lens = f'fill="{tint}" fill-opacity="0.18"' if tint else 'fill="#FFFFFF" fill-opacity="0.10"'
    if round_:
        return (f'<circle cx="84" cy="96" r="12" {lens} stroke="{color}" stroke-width="2.6"/>'
                f'<circle cx="116" cy="96" r="12" {lens} stroke="{color}" stroke-width="2.6"/>'
                f'<path d="M96,94 Q100,91 104,94" fill="none" stroke="{color}" stroke-width="2.4"/>'
                f'<path d="M72,94 L62,92 M128,94 L138,92" stroke="{color}" stroke-width="2.4"/>')
    return (f'<rect x="70" y="86" width="28" height="20" rx="7" {lens} stroke="{color}" stroke-width="2.8"/>'
            f'<rect x="102" y="86" width="28" height="20" rx="7" {lens} stroke="{color}" stroke-width="2.8"/>'
            f'<path d="M98,94 Q100,92 102,94" fill="none" stroke="{color}" stroke-width="2.6"/>'
            f'<path d="M70,93 L61,91 M130,93 L139,91" stroke="{color}" stroke-width="2.6"/>')


# ---------------- hair ----------------
def hair_grey_swept(c="#C9C6C0"):
    hi, sh = lighter(c, 0.4), darker(c, 0.8)
    return (f'<path d="M57,96 Q50,52 84,42 Q110,34 132,46 Q150,58 143,96 Q140,74 128,66 Q112,74 92,66 Q74,62 66,74 Q60,82 57,96Z" fill="{c}" stroke="{OUT}" stroke-width="2.2"/>'
            f'<path d="M80,50 Q104,42 126,52" fill="none" stroke="{hi}" stroke-width="3" stroke-linecap="round"/>'
            f'<path d="M92,66 Q100,56 116,54" fill="none" stroke="{sh}" stroke-width="2" stroke-linecap="round"/>')


def hair_grey_tousled(c="#CFCDC8"):
    hi = lighter(c, 0.45)
    return (f'<path d="M56,98 Q46,60 70,46 Q78,30 98,38 Q112,28 126,40 Q150,46 145,98 Q140,78 130,70 Q126,80 116,72 Q108,82 98,72 Q88,82 80,72 Q70,82 64,76 Q58,84 56,98Z" fill="{c}" stroke="{OUT}" stroke-width="2.2"/>'
            f'<path d="M76,52 Q92,42 108,46 M112,44 Q126,46 134,56" fill="none" stroke="{hi}" stroke-width="3" stroke-linecap="round"/>')


def hair_long_back(c, length=200, wave=False):
    L = length
    if wave:
        right = f"Q160,{L-60} 154,{L-20} Q140,{L+6} 116,{L-8}"
        left = f"Q60,{L+6} 46,{L-20} Q40,{L-60} 54,100"
    else:
        right = f"L156,{L-10} Q138,{L+6} 116,{L-6}"
        left = f"Q62,{L+6} 44,{L-10} L54,100"
    return (f'<path d="M100,38 Q154,40 146,100 {right} L84,{L-6} {left} Q46,40 100,38Z" '
            f'fill="{c}" stroke="{OUT}" stroke-width="2.2"/>')


def hair_long_front(c, part="side"):
    hi = lighter(c, 0.35)
    if part == "side":
        return (f'<path d="M57,100 Q52,52 96,44 Q136,40 144,82 Q146,96 144,104 Q132,70 104,62 Q96,76 72,80 Q62,86 57,100Z" fill="{c}" stroke="{OUT}" stroke-width="2.2"/>'
                f'<path d="M57,100 Q54,130 60,150" fill="none" stroke="{c}" stroke-width="10" stroke-linecap="round"/>'
                f'<path d="M144,104 Q148,132 142,152" fill="none" stroke="{c}" stroke-width="10" stroke-linecap="round"/>'
                f'<path d="M80,54 Q104,44 128,56" fill="none" stroke="{hi}" stroke-width="3" stroke-linecap="round"/>')
    return (f'<path d="M56,100 Q50,50 100,44 Q150,50 144,100 Q138,70 120,66 Q112,76 100,70 Q88,76 80,66 Q62,70 56,100Z" fill="{c}" stroke="{OUT}" stroke-width="2.2"/>'
            f'<path d="M56,100 Q52,132 58,152" fill="none" stroke="{c}" stroke-width="10" stroke-linecap="round"/>'
            f'<path d="M144,100 Q148,132 142,152" fill="none" stroke="{c}" stroke-width="10" stroke-linecap="round"/>'
            f'<path d="M78,54 Q100,46 122,54" fill="none" stroke="{hi}" stroke-width="3" stroke-linecap="round"/>')


# ---------------- limbs ----------------
def arm(x0, y0, x1, y1, sleeve, skin, short=False, cuff=None, w=19):
    mx = (x0 + x1) / 2 + (-8 if x1 < 100 else 8)
    my = (y0 + y1) / 2
    out = ""
    if short:
        out += f'<path d="M{x0},{y0} Q{mx},{my} {x1},{y1}" fill="none" stroke="{OUT}" stroke-width="{w+4}" stroke-linecap="round"/>'
        out += f'<path d="M{x0},{y0} Q{mx},{my} {x1},{y1}" fill="none" stroke="{skin}" stroke-width="{w-3}" stroke-linecap="round"/>'
        out += f'<path d="M{x0},{y0} L{x0 + (x1-x0)*0.35:.0f},{y0 + (y1-y0)*0.35:.0f}" fill="none" stroke="{OUT}" stroke-width="{w+4}" stroke-linecap="round"/>'
        out += f'<path d="M{x0},{y0} L{x0 + (x1-x0)*0.35:.0f},{y0 + (y1-y0)*0.35:.0f}" fill="none" stroke="{sleeve}" stroke-width="{w}" stroke-linecap="round"/>'
    else:
        out += f'<path d="M{x0},{y0} Q{mx},{my} {x1},{y1}" fill="none" stroke="{OUT}" stroke-width="{w+4}" stroke-linecap="round"/>'
        out += f'<path d="M{x0},{y0} Q{mx},{my} {x1},{y1}" fill="none" stroke="{sleeve}" stroke-width="{w}" stroke-linecap="round"/>'
        if cuff:
            out += f'<circle cx="{x1}" cy="{y1}" r="{w/2}" fill="{cuff}"/>'
    out += f'<circle cx="{x1 + (-1 if x1 < 100 else 1)}" cy="{y1 + 8}" r="9" fill="{skin}" stroke="{OUT}" stroke-width="2"/>'
    return out


def arms(sleeve, skin, short=False, cuff=None, wave=False, w=19):
    left = arm(62, 160, 52, 222, sleeve, skin, short, cuff, w)
    right = arm(138, 160, 148, 222, sleeve, skin, short, cuff, w)
    prop = PROPS.get(POSE.get("prop"), "")
    if POSE.get("cheer"):
        left = f'<g transform="rotate(145 62 160)">{left}</g>'
        right = f'<g transform="rotate(-145 138 160)">{right}</g>'
    elif prop:
        right = f'<g transform="rotate(32 138 160)">{right}<g transform="rotate(-32 149 232)">{prop}</g></g>'
    elif wave:
        right = f'<g class="wv">{right}</g>'
    return left, right


PROPS = {
    "book": f'<g><rect x="128" y="214" width="34" height="42" rx="3" fill="#C4262E" stroke="{OUT}" stroke-width="2"/><rect x="132" y="218" width="26" height="34" fill="#E8DCC4"/><path d="M136,226 h18 M136,232 h18 M136,238 h12" stroke="#9A8F80" stroke-width="2"/></g>',
    "trophy": f'<g><path d="M134,206 h30 v8 q0,20 -15,22 q-15,-2 -15,-22z" fill="#FFC84D" stroke="{OUT}" stroke-width="2"/><path d="M134,210 q-10,0 -8,10 q2,8 10,6 M164,210 q10,0 8,10 q-2,8 -10,6" fill="none" stroke="{OUT}" stroke-width="2"/><rect x="145" y="236" width="8" height="10" fill="#E0A100" stroke="{OUT}" stroke-width="2"/><rect x="138" y="246" width="22" height="7" rx="2" fill="#8A5A2B" stroke="{OUT}" stroke-width="2"/><path d="M142,212 l4,0 l0,10" stroke="#FFF1B8" stroke-width="2.4" fill="none"/></g>',
    "mug": f'<g><rect x="136" y="222" width="24" height="26" rx="4" fill="#F1ECE4" stroke="{OUT}" stroke-width="2"/><path d="M160,228 q9,0 9,8 q0,8 -9,8" fill="none" stroke="{OUT}" stroke-width="3"/><path d="M142,214 q-3,-5 1,-9 M150,214 q-3,-5 1,-9" stroke="#CFC6B8" stroke-width="2" fill="none"/></g>',
    "bag": f'<g><path d="M130,222 h36 l-3,34 h-30z" fill="#FFA948" stroke="{OUT}" stroke-width="2"/><path d="M140,222 q0,-14 8,-14 q8,0 8,14" fill="none" stroke="{OUT}" stroke-width="2.4"/><path d="M142,236 l6,6 l8,-10" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/></g>',
    "popcorn": f'<g><path d="M132,220 h34 l-4,36 h-26z" fill="#FFFFFF" stroke="{OUT}" stroke-width="2"/><path d="M138,220 l2,36 M150,220 v36 M160,220 l-2,36" stroke="#D3283F" stroke-width="5"/><circle cx="138" cy="216" r="6" fill="#FFF1B8" stroke="{OUT}" stroke-width="1.5"/><circle cx="148" cy="212" r="7" fill="#FFF1B8" stroke="{OUT}" stroke-width="1.5"/><circle cx="159" cy="216" r="6" fill="#FFF1B8" stroke="{OUT}" stroke-width="1.5"/><circle cx="153" cy="206" r="5" fill="#FFE39A" stroke="{OUT}" stroke-width="1.5"/></g>',
    "flower": f'<g><path d="M149,252 Q146,228 152,200" stroke="#3E7A3A" stroke-width="3" fill="none"/><path d="M148,234 q-10,-6 -12,2 q8,4 12,-2z" fill="#4E8E48"/><circle cx="146" cy="196" r="6" fill="#C4262E" stroke="{OUT}" stroke-width="1.5"/><circle cx="158" cy="196" r="6" fill="#C4262E" stroke="{OUT}" stroke-width="1.5"/><circle cx="152" cy="188" r="6" fill="#C4262E" stroke="{OUT}" stroke-width="1.5"/><circle cx="152" cy="202" r="6" fill="#C4262E" stroke="{OUT}" stroke-width="1.5"/><circle cx="152" cy="196" r="4" fill="#FFC84D"/></g>',
    "phone": f'<g><rect x="138" y="216" width="22" height="38" rx="4" fill="#1A1418" stroke="{OUT}" stroke-width="2"/><rect x="141" y="221" width="16" height="26" fill="#9FD8FF"/></g>',
}


def legs(pants, shoe, sole="#FFFFFF", boots=False, heel=False, shoe2=None):
    sh = darker(pants, 0.82)
    out = (f'<path d="M76,226 L80,292 L97,292 L99,232Z" fill="{pants}" stroke="{OUT}" stroke-width="2"/>'
           f'<path d="M124,226 L120,292 L103,292 L101,232Z" fill="{pants}" stroke="{OUT}" stroke-width="2"/>'
           f'<path d="M99,232 L98,288" stroke="{sh}" stroke-width="2"/>')
    if boots:
        out += (f'<path d="M78,268 L98,268 L98,296 Q98,304 90,304 L72,304 Q68,298 76,294Z" fill="{shoe}" stroke="{OUT}" stroke-width="2"/>'
                f'<path d="M122,268 L102,268 L102,296 Q102,304 110,304 L128,304 Q132,298 124,294Z" fill="{shoe}" stroke="{OUT}" stroke-width="2"/>')
    elif heel:
        out += (f'<path d="M80,292 L97,292 L96,302 L78,302Z" fill="{shoe}" stroke="{OUT}" stroke-width="2"/>'
                f'<path d="M120,292 L103,292 L104,302 L122,302Z" fill="{shoe}" stroke="{OUT}" stroke-width="2"/>')
    else:
        out += (f'<path d="M78,288 L99,288 L100,300 Q100,306 92,306 L70,306 Q64,306 66,300 Q68,292 78,288Z" fill="{shoe}" stroke="{OUT}" stroke-width="2"/>'
                f'<path d="M122,288 L101,288 L100,300 Q100,306 108,306 L130,306 Q136,306 134,300 Q132,292 122,288Z" fill="{shoe2 or shoe}" stroke="{OUT}" stroke-width="2"/>'
                f'<path d="M66,302 L100,302 M100,302 L134,302" stroke="{sole}" stroke-width="3"/>')
    return out


def wrap(inner, w=200):
    h = int(w * VB_H / VB_W)
    return (f'<svg width="{w}" height="{h}" viewBox="0 0 {VB_W} {VB_H}" aria-hidden="true" style="display: block; overflow: visible">'
            f'<ellipse cx="100" cy="308" rx="54" ry="7" fill="#000000" opacity="0.25"/><g class="br">{inner}</g></svg>')


# ---------------- characters ----------------
def rio(wave=False, w=200):
    skin = "#B07048"
    shirt, shirt2 = "#2BB5A8", "#F76685"
    l, r = arms(shirt, skin, short=True, wave=wave)
    torso = (f'<path d="M58,156 Q100,140 142,156 L146,232 L54,232Z" fill="{shirt}" stroke="{OUT}" stroke-width="2.2"/>'
             f'<path d="M88,148 L100,190 L112,148Z" fill="#FFF1DC" stroke="{OUT}" stroke-width="1.6"/>'
             f'<circle cx="72" cy="178" r="7" fill="{shirt2}"/><circle cx="130" cy="200" r="8" fill="{shirt2}"/><circle cx="78" cy="214" r="5" fill="#FFA948"/>'
             f'<circle cx="124" cy="170" r="5" fill="#FFA948"/><path d="M66,196 q6,-6 12,0 M118,220 q6,-6 12,0" stroke="#1D7A71" stroke-width="3" fill="none"/>'
             f'<path d="M88,148 L80,166 L92,164Z M112,148 L120,166 L108,164Z" fill="{darker(shirt)}" stroke="{OUT}" stroke-width="1.6"/>'
             f'<path d="M92,166 Q100,176 108,166" fill="none" stroke="#FFC84D" stroke-width="2"/>')
    return wrap(legs("#EADCC2", "#FFFFFF", "#F76685") + l + torso + head(skin) + face(skin) + hair_grey_tousled() + glasses("#1D002E") + r, w)


def mia(wave=False, w=200):
    skin = "#D69A6C"
    hair = "#3A1E2E"
    l, r = arms("#F76685", skin, short=True, wave=wave, w=17)
    torso = (f'<path d="M64,156 Q100,144 136,156 L140,208 L60,208Z" fill="#FFF1DC" stroke="{OUT}" stroke-width="2"/>'
             f'<path d="M62,156 Q74,150 84,152 L82,200 Q72,206 60,204Z M138,156 Q126,150 116,152 L118,200 Q128,206 140,204Z" fill="#F76685" stroke="{OUT}" stroke-width="2"/>'
             f'<path d="M82,200 Q100,212 118,200 L114,214 Q100,220 86,214Z" fill="#F76685" stroke="{OUT}" stroke-width="2"/>'
             f'<path d="M58,208 L142,208 L146,232 L54,232Z" fill="#4C78C9" stroke="{OUT}" stroke-width="2"/>'
             f'<circle cx="57" cy="114" r="5" fill="none" stroke="#FFC84D" stroke-width="2.4"/><circle cx="143" cy="114" r="5" fill="none" stroke="#FFC84D" stroke-width="2.4"/>')
    return wrap(hair_long_back(hair, 196, wave=True) + legs("#4C78C9", "#FFFFFF", "#F76685") + l + torso + head(skin, True)
                + face(skin, female=True, lips="#D9466E") + hair_long_front(hair, "side")
                + '<path d="M118,58 Q130,60 138,74" stroke="#E9639B" stroke-width="5" fill="none" stroke-linecap="round"/>'
                + glasses("#B8467A") + r, w)


def ash(wave=False, w=200):
    skin = "#C68E63"
    jacket = "#15151A"
    l, r = arms(jacket, skin, cuff="#F1ECE4", wave=wave)
    torso = (f'<path d="M58,156 Q100,140 142,156 L148,236 L52,236Z" fill="{jacket}" stroke="{OUT}" stroke-width="2.2"/>'
             f'<path d="M86,148 L100,200 L114,148Z" fill="#F7F3EC" stroke="{OUT}" stroke-width="1.6"/>'
             f'<path d="M86,148 L76,176 L100,206 Z M114,148 L124,176 L100,206Z" fill="#26262C" stroke="{OUT}" stroke-width="1.6"/>'
             f'<path d="M90,156 L100,160 L110,156 L110,166 L100,162 L90,166Z" fill="#0A0A0C"/>'
             f'<circle cx="100" cy="182" r="2" fill="#0A0A0C"/><circle cx="100" cy="194" r="2" fill="#0A0A0C"/>'
             f'<path d="M124,172 l10,-3 l1,6 l-10,2z" fill="#F7F3EC"/><circle cx="100" cy="214" r="2.6" fill="#E7A85A"/>')
    return wrap(legs("#15151A", "#0A0A0C", "#2A2A2A") + l + torso + head(skin) + face(skin) + hair_grey_swept() + glasses("#E7A85A") + r, w)


def noor(wave=False, w=200):
    skin = "#9C6A45"
    hair = "#1E1410"
    gown = "#D9944A"
    l, r = arms(skin, skin, short=False, wave=wave, w=15)
    gownp = (f'<path d="M70,156 Q100,148 130,156 L128,206 Q150,262 160,302 L40,302 Q50,262 72,206Z" fill="{gown}" stroke="{OUT}" stroke-width="2.2"/>'
             f'<path d="M100,206 Q104,256 96,302" stroke="{darker(gown)}" stroke-width="2.4" fill="none"/>'
             f'<path d="M72,206 Q100,214 128,206" stroke="#F3D28F" stroke-width="3" fill="none"/>'
             f'<path d="M76,156 L72,146 M124,156 L128,146" stroke="{gown}" stroke-width="3"/>'
             f'<path d="M80,158 Q100,170 120,158" fill="none" stroke="#F3D28F" stroke-width="2"/>'
             f'<circle cx="100" cy="150" r="3.4" fill="#F3D28F"/>')
    return wrap(hair_long_back(hair, 214, wave=True) + l + gownp + head(skin, True) + face(skin, female=True, lips="#8E2A3A")
                + hair_long_front(hair, "side") + glasses("#6B4426") + r, w)


def kai(wave=False, w=200):
    skin = "#B07048"
    hood = "#3E5C76"
    l, r = arms(hood, skin, wave=wave, cuff=darker(hood))
    torso = (f'<path d="M56,156 Q100,138 144,156 L148,236 L52,236Z" fill="{hood}" stroke="{OUT}" stroke-width="2.2"/>'
             f'<path d="M70,152 Q100,176 130,152 Q122,140 100,140 Q78,140 70,152Z" fill="{darker(hood)}" stroke="{OUT}" stroke-width="2"/>'
             f'<path d="M92,160 L90,190 M108,160 L110,190" stroke="#D3283F" stroke-width="3" stroke-linecap="round"/>'
             f'<path d="M74,204 L126,204 L124,228 L76,228Z" fill="{darker(hood, 0.88)}" stroke="{OUT}" stroke-width="1.6"/>'
             f'<path d="M64,158 L84,232" stroke="#2A2F3A" stroke-width="6"/>'
             f'<path d="M80,180 Q100,186 120,180" stroke="#32D2EE" stroke-width="3" fill="none"/>')
    return wrap(legs("#3B5F8F", "#D3283F", "#FFFFFF", shoe2="#D3283F") + l + torso + head(skin) + face(skin) + hair_grey_tousled() + glasses("#32D2EE") + r, w)


def zara(wave=False, w=200):
    skin = "#D69A6C"
    hair = "#1A1A22"
    jacket = "#6FA8D8"
    l, r = arms(jacket, skin, wave=wave, cuff="#4F86B8", w=18)
    torso = (f'<path d="M58,156 Q100,142 142,156 L146,234 L54,234Z" fill="{jacket}" stroke="{OUT}" stroke-width="2.2"/>'
             f'<path d="M84,150 L84,234 L116,234 L116,150 Q100,156 84,150Z" fill="#D3283F" stroke="{OUT}" stroke-width="1.8"/>'
             f'<path d="M84,150 L76,178 L86,176Z M116,150 L124,178 L114,176Z" fill="#4F86B8" stroke="{OUT}" stroke-width="1.6"/>'
             f'<path d="M66,190 l12,0 M122,190 l12,0" stroke="#4F86B8" stroke-width="3"/>'
             f'<path d="M72,146 Q100,168 128,146" fill="none" stroke="#2A2F3A" stroke-width="5"/>'
             f'<circle cx="72" cy="146" r="7" fill="#2A2F3A"/><circle cx="128" cy="146" r="7" fill="#2A2F3A"/>')
    return wrap(hair_long_back(hair, 200) + legs("#2A2F3A", "#F4F6F8", "#D3283F") + l + torso + head(skin, True)
                + face(skin, female=True, lips="#C24A5E") + hair_long_front(hair, "centre") + glasses("#3A2F45") + r, w)


def cole(wave=False, w=200):
    skin = "#C68E63"
    coat = "#6B4A2E"
    l, r = arms(coat, skin, wave=wave, cuff="#F1E8D6")
    torso = (f'<path d="M56,156 Q100,140 144,156 L152,262 L118,262 L114,236 L86,236 L82,262 L48,262Z" fill="{coat}" stroke="{OUT}" stroke-width="2.2"/>'
             f'<path d="M84,150 L84,234 L116,234 L116,150Z" fill="#7A2430" stroke="{OUT}" stroke-width="1.8"/>'
             f'<path d="M88,148 L100,166 L112,148Z" fill="#F1E8D6" stroke="{OUT}" stroke-width="1.4"/>'
             f'<path d="M92,156 L100,164 L108,156 L104,172 L96,172Z" fill="#2A1E14"/>'
             f'<circle cx="100" cy="186" r="2" fill="#E0BF7A"/><circle cx="100" cy="200" r="2" fill="#E0BF7A"/><circle cx="100" cy="214" r="2" fill="#E0BF7A"/>'
             f'<path d="M100,206 Q108,214 114,208" stroke="#E0BF7A" stroke-width="1.8" fill="none"/>'
             f'<path d="M84,150 L74,186 L86,184Z M116,150 L126,186 L114,184Z" fill="{darker(coat)}" stroke="{OUT}" stroke-width="1.6"/>')
    hat = (f'<ellipse cx="100" cy="62" rx="64" ry="12" fill="#3E2C1E" stroke="{OUT}" stroke-width="2.2"/>'
           f'<path d="M70,62 Q70,24 100,24 Q130,24 130,62Z" fill="#4A3524" stroke="{OUT}" stroke-width="2.2"/>'
           f'<path d="M71,54 L129,54" stroke="#2A1E14" stroke-width="6"/><path d="M96,30 Q100,36 104,30" stroke="#2E2014" stroke-width="2" fill="none"/>')
    beard = (f'<path d="M66,108 Q70,140 100,144 Q130,140 134,108 Q128,124 112,122 Q100,130 88,122 Q72,124 66,108Z" fill="#D2CDC5" stroke="{OUT}" stroke-width="2"/>'
             f'<path d="M86,118 Q100,112 114,118 Q100,124 86,118Z" fill="#BDB7AE"/>')
    side = f'<path d="M58,96 Q56,74 66,66 L72,90Z M142,96 Q144,74 134,66 L128,90Z" fill="#D2CDC5" stroke="{OUT}" stroke-width="2"/>'
    return wrap(legs("#5E5A56", "#3A2A1C", boots=True) + l + torso + head(skin) + face(skin) + beard + side + glasses("#C9A35A", round_=True) + hat + r, w)


def rose(wave=False, w=200):
    skin = "#E0B08A"
    hair = "#8A4526"
    dress = "#3E5A3A"
    l, r = arms(dress, skin, wave=wave, cuff="#F1E8D6", w=18)
    skirt = (f'<path d="M66,206 L134,206 Q156,250 170,302 L30,302 Q44,250 66,206Z" fill="{dress}" stroke="{OUT}" stroke-width="2.2"/>'
             f'<path d="M100,210 Q98,256 100,302 M80,214 Q66,260 60,302 M120,214 Q134,260 140,302" stroke="{darker(dress)}" stroke-width="2" fill="none"/>'
             f'<path d="M34,288 Q100,300 166,288" stroke="#F1E8D6" stroke-width="3" fill="none"/>')
    bodice = (f'<path d="M64,156 Q100,144 136,156 L132,210 L68,210Z" fill="{dress}" stroke="{OUT}" stroke-width="2.2"/>'
              f'<path d="M84,146 L116,146 L114,172 L100,180 L86,172Z" fill="#F1E8D6" stroke="{OUT}" stroke-width="1.6"/>'
              f'<path d="M88,146 Q100,138 112,146 L110,134 L90,134Z" fill="#F1E8D6" stroke="{OUT}" stroke-width="1.6"/>'
              f'<circle cx="100" cy="168" r="3" fill="#C4262E"/>'
              f'<path d="M64,160 Q56,152 60,172 M136,160 Q144,152 140,172" stroke="{OUT}" stroke-width="1.5" fill="{dress}"/>'
              f'<path d="M68,204 Q100,214 132,204" stroke="#2A1E14" stroke-width="4" fill="none"/>')
    braid = "".join(f'<ellipse cx="{146 - i}" cy="{150 + i * 14}" rx="8" ry="9" fill="{hair}" stroke="{OUT}" stroke-width="1.8"/>' for i in range(6))
    bun = f'<circle cx="100" cy="40" r="15" fill="{hair}" stroke="{OUT}" stroke-width="2.2"/>'
    return wrap(bun + skirt + l + bodice + head(skin, True) + face(skin, female=True, lips="#B04A4A") + hair_long_front(hair, "centre")
                + braid + glasses("#4A3020", round_=True) + r, w)


CHAR_CSS = """
.br{animation:br 3.2s ease-in-out infinite}
@keyframes br{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.6px)}}
.bl{transform-box:fill-box;transform-origin:center;animation:bl 4.2s infinite}
@keyframes bl{0%,95%,100%{transform:scaleY(1)}97%{transform:scaleY(0.1)}}
.wv{transform-box:view-box;transform-origin:138px 160px;animation:wv 1.1s ease-in-out infinite}
@keyframes wv{0%,100%{transform:rotate(-150deg)}50%{transform:rotate(-122deg)}}
@media (prefers-reduced-motion: reduce){.br,.bl,.wv{animation:none!important}.wv{transform:rotate(-140deg)}}
"""

CHARS = {"rio": rio, "mia": mia, "ash": ash, "noor": noor, "kai": kai, "zara": zara, "cole": cole, "rose": rose}

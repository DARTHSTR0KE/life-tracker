import base64, glob, shutil
from trip import *
from PIL import Image
from playwright.sync_api import sync_playwright
import io
D = "/home/claude/life-tracker/design/watch/"; shutil.rmtree(D, ignore_errors=True)
for s in ("scenes", "parts", "reference", "fonts", "source"): os.makedirs(D+s)
TN = {"vice": "vice", "sky": "skyline", "fl": "firstlight"}
if "movie2" not in globals():
    _in = inside
    def inside(t, kind):
        if kind == "movie2": return R(0, 0, 450, 450, 0, "#0B0A1C") + f'<g transform="translate({225-335*.66:.1f} 134) scale(.66)">{d_movie(t, 640)}</g>' + scr(120, 200, "11,10,28", 1, 0)
        return _in(t, kind)
    import trip; trip.inside = inside
def css(near): return CSS + f"@keyframes nr{{to{{transform:translateX(-{near}px)}} }} .far,.mid{{animation:none!important}} .near{{animation:nr 3s linear infinite!important}} .strip{{animation:st4 1s steps(4) infinite!important}} .ltr,.rtl,.scan{{display:none}} .bob,.sway,.swayb,.blink,.drop,.flick,.rise,.spin{{animation-duration:3s!important}}"
FF = ""
def b64(p): return base64.b64encode(open(p, "rb").read()).decode()
NMD = "/home/claude/life-tracker/node_modules/@fontsource/"
for fam, p, wt in (("Anton", "anton/files/anton-latin-400-normal", 400), ("Saira", "saira/files/saira-latin-700-normal", 700), ("Rajdhani", "rajdhani/files/rajdhani-latin-700-normal", 700), ("Inter", "inter/files/inter-latin-600-normal", 600)): FF += f"@font-face{{font-family:'{fam}';font-weight:{wt};src:url(data:font/woff2;base64,{b64(NMD+p+'.woff2')})}}"
K8 = {"walk": 24, "work": 12, "read": 12, "game": 12, "sleep": 12, "date": 24, "movie": 12, "apart": 12}; IK = {"movie": "movie2", "apart": "movie"}
LAB = {"walk": MOM[0], "work": MOM[1], "read": MOM[2], "game": MOM[3], "sleep": MOM[5]}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport=dict(width=600, height=600))
    def shot(svg, w, near=200, t=None):
        if svg is not None: pg.set_content(f"<style>{FF}{css(near)}body{{margin:0;background:transparent}}</style>{svg}"); pg.evaluate("()=>document.fonts.ready"); pg.wait_for_timeout(120)
        pg.evaluate("t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=6000+t})", t or 0)
        return Image.open(io.BytesIO(pg.screenshot(omit_background=True, clip=dict(x=0, y=0, width=w, height=w))))
    for t, n in TN.items():
        near = 224 if t == "sky" else 200
        for k, fr in K8.items():
            inner = inside(t, IK.get(k, k)) + scr(40, 268, "8,5,20", .86, 0); svg = f'<svg width="367" height="367" viewBox="53 53 344 344" style="display:block">{inner}</svg>'
            for i in range(fr): shot(svg if i == 0 else None, 367, near, i*3000/fr).convert("RGB").save(f"{D}scenes/{n}-{k}-{i:02d}.webp", quality=84, method=5)
        dash = {"vice": "#FFC98A", "sky": "#3FB9D6", "fl": "#E7A85A"}[t]; rc = {"vice": "#2A1A4E", "sky": "#0B2C3B", "fl": "#221A14"}[t]
        ring_ = f'<circle cx="225" cy="225" r="199" fill="none" stroke="{rc}" stroke-width="54"/><circle cx="225" cy="225" r="222" fill="none" stroke="{dash}" stroke-width="3" opacity=".45"/>' + arc(200, 217, 503, dash, 4, 'stroke-dasharray="18 21"') + f'<circle cx="225" cy="225" r="173" fill="none" stroke="{dash}" stroke-width="4"/>' + at(207, sunic(AC2[t])) + at(153, moonic(AC2[t]))
        sv = lambda s, vb, w, h: f'<svg width="{w}" height="{h}" viewBox="{vb}" style="display:block">{s}</svg>'
        shot(sv(ring_, "0 0 450 450", 480, 480), 480).save(f"{D}parts/{n}-ring.png")
        car = RIDE[t](); shot(sv(car, "-45 -90 90 135", 96, 144), 144).crop((0, 0, 96, 144)).save(f"{D}parts/{n}-ride.png"); shot(sv(car.split("/>", 1)[1], "-45 -90 90 135", 96, 144), 144).crop((0, 0, 96, 144)).save(f"{D}parts/{n}-ride-parked.png")
        ref = {k: f_trip(t, m[1], m[2], m[3], PL, steps=m[4]) for k, m in LAB.items()}
        ref["date"] = f_trip(t, "17:10", "date", "Coony, 17:00", [9, 13, 17], "Sun 27 Dec", "4,020"); ref["movie"] = f_trip(t, "21:40", "movie2", "Coony, 21:30", PL+[21.5], "Thu 24 Dec", "9,120"); ref["apart"] = f_trip(t, "21:40", "movie", "Coony, 21:30", PL+[21.5], "Thu 24 Dec", "9,120"); ref["wrist-down"] = f_trip(t, "10:24", "dim", "Lunch, 13:00", PL)
        for k, s in ref.items(): shot(f'<div style="width:480px;height:480px;border-radius:50%;overflow:hidden;background:#000">{sv(s, "0 0 450 450", 480, 480)}</div>', 480, near).save(f"{D}reference/{n}-{k}.png")
    shot(f'<svg width="32" height="32" viewBox="-15 -15 30 30">{shoe(0, 0, "#FFF")}</svg>', 32).save(D+"parts/shoe.png"); b.close()
from fontTools.ttLib import TTFont; from fontTools import subset
for o, q, chars in (("time-vice-anton", "anton/files/anton-latin-400-normal", "0123456789:"), ("time-skyline-saira", "saira/files/saira-latin-700-normal", "0123456789:"), ("time-firstlight-rajdhani", "rajdhani/files/rajdhani-latin-700-normal", "0123456789:"), ("text-inter-600", "inter/files/inter-latin-600-normal", None)):
    f = TTFont(NMD+q+".woff2"); op = subset.Options(); op.layout_features = ["*"]; sb = subset.Subsetter(op)
    if chars: sb.populate(text=chars); sb.subset(f)
    f.flavor = None; f.save(f"{D}fonts/{o}.ttf")
for s in ("watch.py", "trip.py", "trip_export.py"): shutil.copy(s, D+"source/"+s)

import os, shutil
from settings9 import *
import prev
from PIL import Image
D_ = "/home/claude/life-tracker/design/plans/"; shutil.rmtree(D_, ignore_errors=True)
for s in ("scenes", "screens", "source"): os.makedirs(D_+s)
TN = {"vice": "vice", "sky": "skyline", "fl": "firstlight"}
SL = {"flight": s_plane, "train": s_train, "bus": s_bus, "car": s_car, "ferry": s_ferry, "two-wheeler": s_scooter, "cinema": s_cinema, "show": s_concert, "dinner": s_dinner, "friends": s_party, "packing": s_pack, "gym": s_gym, "wedding": s_wedding, "comic-con": s_con}
for k, f in SL.items():
    for t, n in TN.items():
        for two in (0, 1): open(f"{D_}scenes/{n}-{k}{'-pair' if two else ''}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><style>{CSS}{CSS_T}</style>{f(t, bool(two))}</svg>')
for n, f in (("today-day-before-vice", p_pack), ("today-travel-day-skyline", p_fly), ("add-plan-vice", p_add), ("coming-up-firstlight", p_next), ("calendar-vice", p_cal), ("settings-vice", st_home), ("settings-look-vice", st_look), ("settings-my-day-vice", st_day), ("settings-habits-skyline", st_hab), ("settings-reminders-firstlight", st_rem), ("settings-this-phone-vice", st_ph), ("laptop-settings-vice", lap_set)):
    w, h = (1280, 760) if n.startswith("laptop") else (390, 844); b = f()
    open(f"{D_}screens/{n}.html", "w").write(f"<!DOCTYPE html><meta charset=utf-8><style>{CSS}{CSS_T}body{{margin:0}}</style>{b}")
    prev.show(f"<style>{CSS}{CSS_T}</style>{b}", w, h, f"{D_}screens/{n}.png")
for a, b in (("P9Scenes", "overview-scenes"), ("P9New3", "overview-scenes-2"), ("P9Screens", "overview-screens"), ("P9Settings", "overview-settings")): Image.open(f"/tmp/flchk/{a}.png").convert("RGB").save(f"{D_}{b}.png")
for s in ("trips.py", "plans.py", "settings9.py", "export9.py"): shutil.copy(s, D_+"source/"+s)

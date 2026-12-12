"""Turn decisions.jsonl into WhatsApp Wrapped cards (PNG) and a 4:5 MP4. Shows only aggregate stats, never message text.
Usage: python3 render_wrapped.py decisions.jsonl [out_dir]"""
import collections, datetime, json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

SRC = sys.argv[1] if len(sys.argv) > 1 else "decisions.jsonl"
OUT = sys.argv[2] if len(sys.argv) > 2 else "out"
os.makedirs(OUT, exist_ok=True)
W, H, FPS = 1080, 1350, 30
HN = "/System/Library/Fonts/HelveticaNeue.ttc"
F = {"black": 9, "bold": 1, "med": 10, "reg": 0, "light": 7}
font = lambda w, s: ImageFont.truetype(HN, s, index=F[w])
MONO = lambda s: ImageFont.truetype("/Library/Fonts/SF-Mono-Bold.otf", s)

rows = [json.loads(l) for l in open(SRC)]
stats = json.load(open(SRC.replace(".jsonl", "_stats.json")))
YEAR = datetime.datetime.fromtimestamp(rows[0]["ts"]).year
N = len(rows)
for r in rows:
    d = datetime.datetime.fromtimestamp(r["ts"])
    r["hour"], r["month"] = d.hour, d.month

vibes = collections.Counter(r["vibe"] for r in rows)
top_vibe, top_n = vibes.most_common(1)[0]
dry = sum(r["dry"] > 0.5 for r in rows)
promises = sum(r["promise"] > 0.8 for r in rows)
sorry = sum(r["sorry"] > 0.9 for r in rows)
work = sum(r["work"] > 0.5 for r in rows)
hours = collections.Counter(r["hour"] for r in rows)
peak_hour = hours.most_common(1)[0][0]
late = [r for r in rows if r["hour"] < 5]
late_work = sum(r["work"] > 0.5 for r in late)
months = collections.Counter(r["month"] for r in rows)
busy_m, busy_n = months.most_common(1)[0]
busy_vibe = collections.Counter(r["vibe"] for r in rows if r["month"] == busy_m).most_common(1)[0][0]
MNAME = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
hr = lambda h: f"{(h % 12) or 12} {'AM' if h < 12 else 'PM'}"
secs = stats["wall_s"]
dur = f"{int(secs // 60)}m {int(secs % 60)}s" if secs >= 60 else f"{secs:.0f}s"

def local_stats():
    import re, sqlite3
    db = os.path.expanduser("~/Library/Group Containers/group.net.whatsapp.WhatsApp.shared/ChatStorage.sqlite")
    con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
    start = datetime.datetime(YEAR, 1, 1).timestamp() - 978307200
    end = datetime.datetime(YEAR + 1, 1, 1).timestamp() - 978307200
    q = lambda sql: con.execute(sql, (start, end)).fetchall()
    mine = "from ZWAMESSAGE m where m.ZISFROMME=1 and m.ZMESSAGEDATE>=? and m.ZMESSAGEDATE<?"
    s = {}
    s["chats"] = q(f"select count(distinct m.ZCHATSESSION) {mine}")[0][0]
    s["people"] = q(f"select count(distinct m.ZCHATSESSION) {mine} and m.ZCHATSESSION in (select Z_PK from ZWACHATSESSION where ZSESSIONTYPE=0)")[0][0]
    s["photos"] = q(f"select count(*) {mine} and m.ZMESSAGETYPE=1")[0][0]
    s["stickers"] = q(f"select count(*) {mine} and m.ZMESSAGETYPE=15")[0][0]
    texts = [t for (t,) in q(f"select m.ZTEXT {mine} and m.ZTEXT is not null")]
    s["words"] = sum(len(t.split()) for t in texts)
    emo = collections.Counter(ch for t in texts for ch in re.findall("[\U0001F300-\U0001FAFF\u2600-\u27BF]", t))
    s["emoji"] = emo.most_common(3)
    days = [d for (d,) in q(f"select distinct date(m.ZMESSAGEDATE+978307200,'unixepoch','localtime') {mine} order by 1")]
    best = cur = 1
    for a, b in zip(days, days[1:]):
        cur = cur + 1 if (datetime.date.fromisoformat(b) - datetime.date.fromisoformat(a)).days == 1 else 1
        best = max(best, cur)
    s["streak"], s["active_days"] = best, len(days)
    d, n = q(f"select date(m.ZMESSAGEDATE+978307200,'unixepoch','localtime') d, count(*) c {mine} group by d order by c desc limit 1")[0]
    s["busy_day"], s["busy_day_n"] = d, n
    s["top_chat_n"] = q(f"select coalesce(max(c),0) from (select count(*) c {mine} and m.ZCHATSESSION in (select Z_PK from ZWACHATSESSION where ZSESSIONTYPE=0) group by m.ZCHATSESSION)")[0][0]
    return s


L = local_stats()
EMOJI_FONT = "/System/Library/Fonts/Apple Color Emoji.ttc"


def emoji_img(ch, size):
    f = ImageFont.truetype(EMOJI_FONT, 160)
    im = Image.new("RGBA", (220, 220), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 10), ch, font=f, embedded_color=True)
    im = im.crop(im.getbbox() or (0, 0, 220, 220))
    return im.resize((size, int(size * im.height / max(1, im.width))))


PALETTES = [((18, 140, 126), (7, 94, 84)), ((255, 92, 57), (180, 30, 90)), ((40, 40, 46), (12, 12, 16)), ((120, 70, 255), (40, 20, 140)),
            ((255, 190, 40), (230, 90, 30)), ((20, 30, 60), (5, 8, 20)), ((37, 211, 102), (10, 120, 70)), ((0, 120, 255), (0, 40, 120)), ((255, 60, 140), (120, 20, 90))]


def bg(i):
    a, b = PALETTES[i % len(PALETTES)]
    im = Image.new("RGB", (W, H))
    px = im.load()
    for y in range(H):
        t = y / H
        c = tuple(int(a[k] * (1 - t) + b[k] * t) for k in range(3))
        for x in range(W):
            px[x, y] = c
    return im


BGS = {}


ORDER = [0, 7, 8, 1, 2, 3, 4, 5, 6]


def card(slot, t=1.0):
    """t in [0,1]: count-up progress."""
    i = ORDER[slot]
    if i not in BGS:
        BGS[i] = bg(i)
    im = BGS[i].copy()
    dr = ImageDraw.Draw(im)
    ease = 1 - (1 - min(1, t)) ** 3
    num = lambda v: f"{int(round(v * ease)):,}"
    head = lambda s: dr.text((80, 110), s, font=font("bold", 40), fill=(255, 255, 255, 200))
    foot = lambda s: dr.text((80, H - 110), s, font=font("med", 30), fill=(255, 255, 255))
    if i == 0:
        dr.text((80, 120), f"WhatsApp Wrapped {YEAR}", font=font("bold", 54), fill="white")
        dr.text((80, 190), "read by a decision model, not by me", font=font("light", 38), fill="white")
        dr.text((80, 420), num(N), font=font("black", 190), fill="white")
        dr.text((84, 630), "messages I sent this year", font=font("med", 46), fill="white")
        dr.text((80, 800), num(stats["decisions"]), font=font("black", 120), fill="white")
        dr.text((84, 940), "decisions by Drex Max v2", font=font("med", 40), fill="white")
        dr.text((80, 1080), f"in {dur}. total cost ${stats['cost_usd']:.2f}", font=font("bold", 50), fill="white")
    elif i == 1:
        head("my vibe this year")
        dr.text((70, 200), top_vibe.upper(), font=font("black", 200), fill="white")
        y = 520
        for k, (v, n) in enumerate(vibes.most_common(6)):
            p = n / N
            dr.text((80, y + k * 110), v, font=font("bold", 44), fill="white")
            bx = 330
            dr.rounded_rectangle([bx, y + k * 110 + 6, bx + 520, y + k * 110 + 56], 25, fill=(255, 255, 255, 60) if False else tuple(int(c * 0.6) for c in PALETTES[1][1]))
            dr.rounded_rectangle([bx, y + k * 110 + 6, bx + max(50, 520 * p * ease), y + k * 110 + 56], 25, fill="white")
            dr.text((W - 80, y + k * 110), f"{p * 100 * ease:.0f}%", font=font("bold", 44), fill="white", anchor="ra")
    elif i == 2:
        head("certified dry texter?")
        dr.text((70, 260), f"{dry / N * 100 * ease:.0f}%", font=font("black", 300), fill="white")
        dr.text((80, 610), "of my texts were\n\"ok\", \"hmm\", \"k\" energy", font=font("bold", 66), fill="white", spacing=14)
        dr.text((80, 900), f"{num(dry)} dry replies.", font=font("med", 50), fill="white")
        dr.text((80, 970), "sorry to everyone who got one.", font=font("light", 44), fill="white")
    elif i == 3:
        head("receipts")
        dr.text((80, 230), num(promises), font=font("black", 210), fill="white")
        dr.text((84, 460), "times I promised to do it later", font=font("bold", 48), fill="white")
        dr.text((80, 640), num(sorry), font=font("black", 210), fill="white")
        dr.text((84, 870), "apologies", font=font("bold", 48), fill="white")
        dr.text((80, 1000), "draw your own conclusions", font=font("light", 44), fill="white")
    elif i == 4:
        head("peak hour")
        dr.text((80, 220), hr(peak_hour), font=font("black", 230), fill="white")
        dr.text((84, 480), "is when I text the most", font=font("bold", 50), fill="white")
        # hour histogram
        mx = max(hours.values())
        bw = (W - 160) / 24
        for h in range(24):
            v = hours.get(h, 0) / mx * ease
            x0 = 80 + h * bw
            dr.rounded_rectangle([x0 + 3, 900 - 300 * v, x0 + bw - 3, 900], 6, fill="white" if h == peak_hour else (255, 255, 255, 90) if False else (120, 140, 190))
        dr.text((80, 915), "12 AM", font=font("med", 26), fill="white")
        dr.text((W - 80, 915), "11 PM", font=font("med", 26), fill="white", anchor="ra")
        if late:
            dr.text((80, 1010), f"{late_work / len(late) * 100 * ease:.0f}% of my texts between 12 and 5 AM", font=font("bold", 44), fill="white")
            dr.text((80, 1070), "were about work. send help.", font=font("light", 44), fill="white")
    elif i == 5:
        head("busiest month")
        dr.text((70, 200), MNAME[busy_m].upper(), font=font("black", 150), fill="white")
        dr.text((80, 380), f"{num(busy_n)} messages. mostly {busy_vibe}.", font=font("bold", 50), fill="white")
        mx = max(months.values())
        for m in range(1, 13):
            v = months.get(m, 0) / mx * ease
            x0 = 80 + (m - 1) * 77
            dr.rounded_rectangle([x0, 1000 - 440 * v, x0 + 62, 1000], 10, fill="white" if m == busy_m else (110, 130, 200))
            dr.text((x0 + 31, 1020), MNAME[m][0], font=font("bold", 30), fill="white", anchor="ma")
        dr.text((80, 1120), f"{work / N * 100:.0f}% of everything I sent was about work or money", font=font("med", 36), fill="white")
    elif i == 7:
        head("the usual numbers")
        items = [(L["chats"], "chats I texted in"), (L["words"], "words I typed"), (L["photos"], "photos sent"), (L["stickers"], "stickers sent")]
        for k, (v, lab) in enumerate(items):
            y = 230 + k * 260
            dr.text((80, y), num(v), font=font("black", 150), fill="white")
            dr.text((84, y + 165), lab, font=font("bold", 44), fill="white")
    elif i == 8:
        head("my top emoji")
        for k, (ch, n) in enumerate(L["emoji"][:3]):
            e = emoji_img(ch, 230 if k == 0 else 130)
            x = 80 if k == 0 else 420 + (k - 1) * 200
            y = 200 if k == 0 else 300
            im.paste(e, (x, y), e)
            if k == 0:
                dr.text((80, 460), f"{num(n)} times", font=font("bold", 50), fill="white")
        dr.text((80, 620), f"{num(L['streak'])} days", font=font("black", 140), fill="white")
        dr.text((84, 780), "longest texting streak", font=font("bold", 44), fill="white")
        bd = datetime.date.fromisoformat(L["busy_day"]).strftime("%b %-d")
        dr.text((80, 900), f"{bd}: {num(L['busy_day_n'])} texts in one day", font=font("bold", 50), fill="white")
        dr.text((80, 1000), f"#1 chat: {num(L['top_chat_n'])} messages from me", font=font("bold", 50), fill="white")
        dr.text((80, 1070), "(you know who you are)", font=font("light", 40), fill="white")
    elif i == 6:
        dr.text((80, 140), "made in one script", font=font("bold", 54), fill="white")
        dr.text((80, 330), num(stats["decisions"]), font=font("black", 170), fill="white")
        dr.text((84, 530), "typed decisions, each with a probability", font=font("med", 42), fill="white")
        dr.text((80, 680), f"{dur}", font=font("black", 150), fill="white")
        dr.text((84, 850), f"${stats['cost_usd']:.2f} total", font=font("black", 110), fill="white")
        dr.text((80, 1060), "drex-max-v2 by Nace", font=font("bold", 50), fill="white")
        dr.text((80, 1130), "only stats on screen. no chats shown.", font=font("light", 34), fill="white")
    return im


CARDS = 9


def main():
    for i in range(CARDS):
        card(i).save(os.path.join(OUT, f"card{i}.png"))
    # infographic: all cards in one tall grid
    thumb = [card(i).resize((W // 3, H // 3)) for i in range(CARDS)]
    sheet = Image.new("RGB", (W, (H // 3) * 3), (0, 0, 0))
    for k, t in enumerate(thumb[:9]):
        sheet.paste(t, ((k % 3) * (W // 3), (k // 3) * (H // 3)))
    sheet.save(os.path.join(OUT, "infographic.png"))
    if os.environ.get("NO_VIDEO"):
        return
    dst = os.path.join(OUT, f"whatsapp-wrapped-{YEAR}.mp4")
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", dst], stdin=subprocess.PIPE)
    hold = [3.0, 3.0, 3.2, 3.0, 2.8, 3.0, 3.0, 3.0, 3.6]
    prev = None
    for i in range(CARDS):
        n = int(hold[i] * FPS)
        for k in range(n):
            t = min(1, k / (FPS * 1.1))
            im = card(i, t)
            if prev is not None and k < 8:  # quick slide-up transition
                off = int(H * (1 - (k + 1) / 8) ** 2)
                frame = prev.copy()
                frame.paste(im.crop((0, 0, W, H - off)), (0, off))
                im = frame
            ff.stdin.write(im.tobytes())
        prev = card(i, 1)
    ff.stdin.close()
    ff.wait()
    print("wrote", dst)


if __name__ == "__main__":
    main()

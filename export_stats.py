"""decisions.jsonl + local counts -> video/src/stats.json"""
import datetime, json, sys
sys.argv = ["x", "decisions.jsonl", "out"]
import render_wrapped as R
S = dict(year=R.YEAR, n=R.N, decisions=R.stats["decisions"], wall_s=R.stats["wall_s"], cost=round(R.stats["cost_usd"], 2), calls=R.stats["calls"],
         vibes=[[v, round(n / R.N, 4)] for v, n in R.vibes.most_common(6)], top_vibe=R.top_vibe, dry_pct=round(R.dry / R.N, 4), dry=R.dry,
         promises=R.promises, sorry=R.sorry, work_pct=round(R.work / R.N, 4), peak_hour=R.peak_hour, hours=[R.hours.get(h, 0) for h in range(24)],
         late_work_pct=round(R.late_work / max(1, len(R.late)), 4), months=[R.months.get(m, 0) for m in range(1, 13)], busy_month=R.busy_m,
         busy_month_n=R.busy_n, busy_vibe=R.busy_vibe, days_so_far=(datetime.date.today() - datetime.date(R.YEAR, 1, 1)).days + 1, **R.L)
json.dump(S, open("video/src/stats.json", "w"), ensure_ascii=False, indent=1)
print("wrote video/src/stats.json")

# top 5 one-to-one chats this year (messages both ways) + per-person Drex stats from my messages
import os, re, sqlite3, collections, datetime
db = os.path.expanduser("~/Library/Group Containers/group.net.whatsapp.WhatsApp.shared/ChatStorage.sqlite")
con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
start = datetime.datetime(R.YEAR, 1, 1).timestamp() - 978307200
dec = {r["id"]: r for r in R.rows}
txt = lambda i: (con.execute("select ZTEXT from ZWAMESSAGE where Z_PK=?", (i,)).fetchone()[0] or "").strip().lower()
S["dry_top"] = collections.Counter(t for i, d in dec.items() if d["dry"] > 0.5 for t in [txt(i)] if 0 < len(t) <= 8 and t.isalpha()).most_common(6)
json.dump(S, open("video/src/stats.json", "w"), ensure_ascii=False, indent=1)
people = []
for pk, name, tot in con.execute("""select c.Z_PK, c.ZPARTNERNAME, count(*) from ZWAMESSAGE m join ZWACHATSESSION c on m.ZCHATSESSION=c.Z_PK
        where c.ZSESSIONTYPE=0 and m.ZMESSAGEDATE>=? group by c.Z_PK order by 3 desc limit 5""", (start,)).fetchall():
    d = [dec[i] for (i,) in con.execute("select Z_PK from ZWAMESSAGE where ZCHATSESSION=? and ZISFROMME=1 and ZMESSAGEDATE>=?", (pk, start)) if i in dec]
    first = re.sub(r"[^\w'-]", "", ((name or "").strip() or "?").split()[0])
    if not first or any(ch.isdigit() for ch in first):
        first = f"Chat {len(people)+1}"
    people.append({"name": first, "total": tot, "sorry": sum(x["sorry"] > 0.9 for x in d), "promise": sum(x["promise"] > 0.8 for x in d)})
json.dump(people, open("video/src/people.json", "w"), ensure_ascii=False, indent=1)
print("wrote video/src/people.json")

# vibe: only answers Drex was confident about (>= 0.6). "chill" works as the neutral bucket, so report it apart.
conf = [r for r in R.rows if r.get("vibe_p", 0) >= 0.6]
S["chill_pct"] = round(sum(r["vibe"] == "chill" for r in conf) / max(1, len(conf)), 4)
moods = collections.Counter(r["vibe"] for r in conf if r["vibe"] != "chill")
S["vibes"] = [[v, round(n / max(1, sum(moods.values())), 4)] for v, n in moods.most_common(6)]
S["top_vibe"] = S["vibes"][0][0] if S["vibes"] else "chill"
json.dump(S, open("video/src/stats.json", "w"), ensure_ascii=False, indent=1)
print("vibes:", S["vibes"], "chill:", S["chill_pct"])

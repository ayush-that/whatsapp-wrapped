"""WhatsApp Wrapped with Drex: classify every message I sent in 2026. Reads the local WhatsApp store read-only.
Writes decisions.jsonl (message id, hour, month, answers). Message text is never written to disk here."""
import json, os, sqlite3, ssl, sys, time, http.client, threading
from concurrent.futures import ThreadPoolExecutor

DB = os.path.expanduser("~/Library/Group Containers/group.net.whatsapp.WhatsApp.shared/ChatStorage.sqlite")
KEY = os.environ["NACE_API_KEY"]
MODEL = os.environ.get("MODEL", "drex-max-v2")
BATCH = int(os.environ.get("BATCH", 90))
LIMIT = int(os.environ.get("LIMIT", 0))
OUT = os.environ.get("OUT", "decisions.jsonl")
import datetime
YEAR = datetime.date.today().year
START = datetime.datetime(YEAR, 1, 1).timestamp() - 978307200  # Jan 1 this year (local time) in WhatsApp's 2001 epoch
Q = {
    "vibe": ("choice", "vibe of {m}", {"hyped": None, "chill": None, "stressed": None, "annoyed": None, "sweet": None, "funny": None}),
    "dry": ("noul", "is {m} a dry, low-effort reply (ok, hmm, k, lol, haan)?", None),
    "promise": ("noul", "does {m} promise to do something later?", None),
    "sorry": ("noul", "is {m} an apology?", None),
    "work": ("noul", "is {m} about work, code, clients or money?", None),
}


def load():
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    rows = con.execute(
        "select Z_PK, ZMESSAGEDATE, ZTEXT from ZWAMESSAGE where ZISFROMME=1 and ZTEXT is not null and length(ZTEXT)>=2 "
        "and ZMESSAGEDATE >= ? order by ZMESSAGEDATE", (START,)).fetchall()
    return rows[:LIMIT] if LIMIT else rows


local = threading.local()


def call(batch):
    lines, questions = [], {}
    for i, (_, _, text) in enumerate(batch):
        m = f"m{i}"
        lines.append(f"{m}: {' '.join(text.split())[:300]}")
        for q, (typ, ins, crit) in Q.items():
            d = {"type": typ, "instructions": ins.format(m=m)}
            if crit:
                d["criteria"] = crit
            questions[f"{m}_{q}"] = d
    body = json.dumps({"model": MODEL, "state": "WhatsApp messages I sent (Hinglish/English):\n" + "\n".join(lines), "questions": questions})
    for attempt in range(8):
        try:
            if not getattr(local, "c", None):
                local.c = http.client.HTTPSConnection("console.nace.ai", context=ssl.create_default_context(), timeout=60)
            t0 = time.perf_counter()
            local.c.request("POST", "/v1/systemone", body, {"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
            r = local.c.getresponse()
            data = json.loads(r.read())
            if r.status == 200:
                return data, (time.perf_counter() - t0) * 1000
            wait = float(r.headers.get("retry-after-ms") or 2000) / 1000
            print("HTTP", r.status, str(data)[:200], file=sys.stderr)
            time.sleep(wait)
        except Exception as e:
            print("err", repr(e)[:200], file=sys.stderr)
            local.c = None
            time.sleep(1)
    raise RuntimeError("batch failed")


def main():
    rows = load()
    if not rows:
        sys.exit("No eligible sent texts this year. Check that WhatsApp has synced on this Mac.")
    batches = [rows[i:i + BATCH] for i in range(0, len(rows), BATCH)]
    print(f"{len(rows)} messages, {len(batches)} calls", flush=True)
    t_start = time.time()
    lock = threading.Lock()
    f = open(OUT, "w")
    stats = {"calls": 0, "tokens": 0, "server_ms": 0.0, "msgs": 0}

    def work(b):
        data, rtt = call(b)
        a = data["answers"]
        with lock:
            for i, (pk, date, _) in enumerate(b):
                rec = {"id": pk, "ts": date + 978307200}
                for q, (typ, _, _) in Q.items():
                    ans = a[f"m{i}_{q}"]
                    rec[q] = ans["choice"] if typ == "choice" else round(ans["noul"], 4)
                    if typ == "choice":
                        rec[q + "_p"] = round(ans["confidence"], 3)
                f.write(json.dumps(rec) + "\n")
            stats["calls"] += 1
            stats["tokens"] += data["usage"]["input_tokens"]
            stats["server_ms"] += data.get("evaluation_time_ms") or 0
            stats["msgs"] += len(b)
            if stats["calls"] % 10 == 0 or stats["calls"] == len(batches):
                print(f"{stats['msgs']} msgs, {stats['calls']} calls, {time.time() - t_start:.1f}s, last rtt {rtt:.0f}ms server {data.get('evaluation_time_ms')}ms", flush=True)

    with ThreadPoolExecutor(int(os.environ.get("PAR", 6))) as ex:
        futs = []
        for b in batches:
            futs.append(ex.submit(work, b))
            time.sleep(float(os.environ.get("GAP", 0.52)))  # stay under 120 requests/min
        for fu in futs:
            fu.result()
    f.close()
    stats["wall_s"] = round(time.time() - t_start, 1)
    stats["decisions"] = stats["msgs"] * len(Q)
    stats["cost_usd"] = stats["tokens"] * 0.04 / 1e6
    json.dump(stats, open(OUT.replace(".jsonl", "_stats.json"), "w"))
    print(json.dumps(stats))


if __name__ == "__main__":
    main()

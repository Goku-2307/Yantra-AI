"""Single-instance SQLite admission control: each attempted upstream call counts."""
import os, sqlite3, time
from contextvars import ContextVar
from datetime import datetime, timedelta, timezone
from pathlib import Path

client_ip = ContextVar("client_ip", default="local")
IST = timezone(timedelta(hours=5, minutes=30))
class QuotaExceeded(RuntimeError):
    pass

def admit(ip=None, *, path=None, now=None, daily=None, minute=None):
    ip = ip or client_ip.get()
    now = time.time() if now is None else now
    day = datetime.fromtimestamp(now, IST).date().isoformat()
    daily = int(os.getenv("YANTRA_DAILY_CALL_CAP","100")) if daily is None else daily
    minute = int(os.getenv("YANTRA_IP_CALLS_PER_MINUTE","20")) if minute is None else minute
    path = Path(path or os.getenv("YANTRA_QUOTA_DB", ".runtime/quota.sqlite3"))
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=5)
    try:
        conn.execute("CREATE TABLE IF NOT EXISTS calls (ts REAL NOT NULL, day TEXT NOT NULL, ip TEXT NOT NULL)")
        conn.execute("CREATE INDEX IF NOT EXISTS calls_day ON calls(day)")
        conn.execute("CREATE INDEX IF NOT EXISTS calls_ip ON calls(ip,ts)")
        conn.execute("BEGIN IMMEDIATE")
        conn.execute("DELETE FROM calls WHERE day < ? AND ts <= ?", (day,now-60))
        count = conn.execute("SELECT count(*) FROM calls WHERE day=?", (day,)).fetchone()[0]
        recent = conn.execute("SELECT count(*) FROM calls WHERE ip=? AND ts>?", (ip,now-60)).fetchone()[0]
        if count >= daily:
            raise QuotaExceeded("Daily Sarvam call cap reached. Demo diagnosis remains available; cap resets at midnight IST.")
        if recent >= minute:
            raise QuotaExceeded("Sarvam rate limit reached. Wait one minute before retrying.")
        conn.execute("INSERT INTO calls VALUES (?,?,?)", (now,day,ip))
        conn.commit()
    finally:
        conn.close()

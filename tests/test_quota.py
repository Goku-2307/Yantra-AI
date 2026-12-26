import tempfile, unittest
from pathlib import Path
from backend.quota import admit, QuotaExceeded
class QuotaTests(unittest.TestCase):
    def test_ip_and_global_caps(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"quota.db"
            for ip in ["one","one","two"]:
                admit(ip,path=p,now=1760000000,minute=2,daily=3)
            with self.assertRaisesRegex(QuotaExceeded,"Daily"): admit("three",path=p,now=1760000001,minute=2,daily=3)
    def test_per_ip_and_expiry(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"quota.db"
            admit("one",path=p,now=1760000000,minute=1,daily=10)
            with self.assertRaisesRegex(QuotaExceeded,"rate limit"): admit("one",path=p,now=1760000001,minute=1,daily=10)
            admit("two",path=p,now=1760000001,minute=1,daily=10)
            admit("one",path=p,now=1760000061,minute=1,daily=10)
    def test_day_reset(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"quota.db"
            admit("one",path=p,now=1760000000,minute=5,daily=1)
            admit("one",path=p,now=1760086400,minute=5,daily=1)

import unittest
from backend.fault_engine import diagnose, DATA
class FaultTreeTest(unittest.TestCase):
    def test_scenarios(self):
        for scenario in DATA["scenarios"]:
            with self.subTest(scenario=scenario["id"]):
                result=diagnose(scenario["values"])
                actual=result["candidates"][0]["id"] if result["candidates"] else None
                self.assertEqual(actual,scenario["expected"])
    def test_evidence(self):
        for scenario in DATA["scenarios"]:
            for candidate in diagnose(scenario["values"])["candidates"]:
                self.assertEqual(candidate["score"],sum(e["weight"] for e in candidate["evidence"]))
                self.assertLessEqual(candidate["score"],100)
if __name__=="__main__": unittest.main()

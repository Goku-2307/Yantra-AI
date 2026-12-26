import unittest
from pathlib import Path
from fastapi.testclient import TestClient
from backend.main import app
from backend.training import CASES, TRAINING, grade, practice_report
from backend.fault_engine import DATA
from backend.observation import assess

class TrainingTests(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app)
    def test_all_cases_have_valid_choices(self):
        catalog={x["id"] for x in DATA["observation_catalog"]}
        self.assertEqual(len(CASES),6)
        for case in CASES.values():
            self.assertEqual(len(case["title"]),3)
            self.assertEqual(len(case["situation"]),3)
            self.assertIn(case["target"],catalog)
            for key,choices in case["choices"].items():
                self.assertEqual(len(set(choices)),3)
                self.assertIn(case["correct"][key],choices)
                self.assertTrue(set(choices).issubset(catalog if key=="cause" else TRAINING["verification"] if key=="evidence" else TRAINING["actions"]))
            self.assertEqual(grade(case["id"],case["correct"])["score"],3)
    def test_grade_partial_and_incorrect(self):
        c=CASES["heat"];answers={**c["correct"],"action":"ignore"}
        r=grade("heat",answers)
        self.assertEqual(r["score"],2);self.assertFalse(r["checks"]["action"])
        self.assertTrue(r["training_only"])
    def test_invalid_choices_rejected(self):
        r=self.client.post("/api/training/grade",json={"case_id":"heat","answers":{"cause":"fire","evidence":"overheat","action":"review"}})
        self.assertEqual(r.status_code,422)
        r=self.client.post("/api/training/grade",json={"case_id":"wrong","answers":{}})
        self.assertEqual(r.status_code,404)
    def test_grade_api(self):
        r=self.client.post("/api/training/grade",json={"case_id":"smoke","answers":CASES["smoke"]["correct"]})
        self.assertEqual(r.status_code,200);self.assertEqual(r.json()["score"],3)
        self.assertEqual(r.json()["correct"]["action"],"emergency")
    def test_voice_practice_is_separate(self):
        for text in ("bearing noise","பேரிங் சத்தம்","बेयरिंग की आवाज"):
            r=self.client.post("/api/training/observation",json={"case_id":"bearing","complaint":text}).json()
            self.assertTrue(r["target_mentioned"]);self.assertTrue(r["training_only"])
            self.assertNotIn("severity",r);self.assertNotIn("candidates",r)
    def test_extra_urgent_flag_does_not_grant_score(self):
        r=practice_report("heat","Overheating and smoke")
        self.assertTrue(r["target_mentioned"]);self.assertTrue(r["urgent"]);self.assertNotIn("score",r)
    def test_v5_safety_phrase_regressions(self):
        for text in ("burnt odor", "எரிந்த நாற்றம்", "जली हुई बदबू"):
            self.assertTrue(assess(text)["urgent"])
        self.assertFalse(assess("புகை இல்லை; அதிர்வு அதிகம்")["urgent"])
    def test_training_assets(self):
        for path in ("/training.json","/training.js","/validation.json"):
            self.assertEqual(self.client.get(path).status_code,200)

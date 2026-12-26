import unittest
import csv
from pathlib import Path
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient
from backend.main import app
from backend.observation import assess
from backend import sarvam

class ReportedFaultTests(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app)
        self.body={"values":{"temp":62,"current":8.5,"vibration":2.2,"rpm":1500},"language":"en-IN","observation_source":"voice","complaint":"Motor will not start."}
    def ids(self,text):
        return {x["id"] for x in assess(text,"voice")["matches"]}
    def test_multiple_languages(self):
        for text,expected in [
            ("The motor will not start","startup"),("மோட்டார் தொடங்கவில்லை","startup"),
            ("मोटर स्टार्ट नहीं हो रही है","startup"),("bearing is making grinding noise","bearing"),
            ("அதிக வெப்பம்","overheat"),("वोल्टेज कम है","supply"),("rotor bar breakage","rotor"),
            ("VFD error code 17","drive"),("conveyor jammed","jam"),("oil leak","leak"),
        ]:
            with self.subTest(text=text):
                self.assertIn(expected,self.ids(text))
    def test_authored_voice_examples(self):
        path=Path(__file__).resolve().parents[1]/"datasets/voice_test_cases.csv"
        with path.open(encoding="utf-8",newline="") as f:
            rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),55)
        for row in rows:
            with self.subTest(text=row["reported_text"]):
                self.assertIn(row["expected_category"],self.ids(row["reported_text"]) or {"unknown"})
    def test_multiple_events(self):
        self.assertEqual(self.ids("The motor is overheating and vibrating"),{"overheat","vibration"})
    def test_negated_urgent_and_real_urgent(self):
        self.assertFalse(assess("No smoke, but the motor is noisy","voice")["urgent"])
        self.assertFalse(assess("धुआँ नहीं है, मोटर गर्म है","voice")["urgent"])
        self.assertTrue(assess("Smoke and sparks from motor","voice")["urgent"])
    def test_unknown_no_confirmation(self):
        result=assess("Unexpected periodic pump discharge pulsations","voice")
        self.assertEqual(result["status"],"unknown")
        self.assertEqual(result["matches"],[])
    def test_default_demo_remains_unchanged(self):
        self.assertIsNone(assess("Motor overheating","scenario"))
    def test_voice_independent_of_demo(self):
        result=self.client.post("/api/diagnose",json=self.body).json()
        self.assertEqual(result["severity"],"Normal")
        self.assertEqual(result["candidates"],[])
        self.assertEqual(result["observation"]["matches"][0]["id"],"startup")
        self.assertEqual(result["observation"]["status"],"review")
    def test_urgent_bypasses_ai(self):
        with patch.object(sarvam,"explain",AsyncMock()) as m:
            result=self.client.post("/api/diagnose",json={**self.body,"complaint":"Smoke and sparks","use_ai":True}).json()
            self.assertTrue(result["observation"]["urgent"])
            m.assert_not_awaited()
    def test_unknown_ai_excludes_simulated_readings(self):
        with patch.object(sarvam,"explain",AsyncMock(return_value={"explanation":"Ask a qualified technician to review the pump output and clarify the operating pattern.","citations":[]})) as m:
            result=self.client.post("/api/diagnose",json={**self.body,"complaint":"Unexpected periodic pump discharge pulsations","use_ai":True}).json()
            self.assertEqual(result["observation"]["status"],"unknown")
            self.assertIn("pump",result["explanation"])
            context=m.call_args.args[0]
            self.assertNotIn("candidates",context)
            self.assertTrue(context["simulated_sensor_data_excluded"])
    def test_manual_retrieval_uses_voice_not_simulation(self):
        result=self.client.post("/api/diagnose",json={**self.body,"values":{"temp":92,"current":18.5,"vibration":6.2,"rpm":1280},"complaint":"The bearing has failed","manual":"High current and speed loss indicate overload.\nBearing condition must be reviewed."}).json()
        self.assertEqual(result["manual_passages"][0]["id"],"P2")
        self.assertEqual(result["candidates"][0]["id"],"overload")
    def test_ai_failure_preserves_observation(self):
        with patch.object(sarvam,"explain",AsyncMock(side_effect=sarvam.SarvamError("Offline"))):
            result=self.client.post("/api/diagnose",json={**self.body,"use_ai":True}).json()
            self.assertEqual(result["observation"]["matches"][0]["id"],"startup")
            self.assertEqual(result["ai_error"],"Offline")

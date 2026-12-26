import unittest
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient
from backend.main import app
from backend import sarvam
class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app)
        self.payload={"values":{"temp":92,"current":18.5,"vibration":6.2,"rpm":1280},"manual":"High current and speed loss indicate overload."}
    def test_health_and_static(self):
        for path in ["/","/api/status","/i18n.js","/data.json"]:
            self.assertEqual(self.client.get(path).status_code,200)
    def test_deterministic_manual(self):
        r=self.client.post("/api/diagnose",json=self.payload).json()
        self.assertEqual(r["candidates"][0]["id"],"overload")
        self.assertEqual(r["manual_passages"][0]["id"],"P1")
    def test_llm_only_valid_citations(self):
        with patch.object(sarvam,"explain",AsyncMock(return_value={"explanation":"Possible overload","citations":["P99","P1"]})):
            r=self.client.post("/api/diagnose",json={**self.payload,"use_ai":True}).json()
        self.assertEqual(r["citations"],["P1"])
        self.assertEqual(r["candidates"][0]["score"],100)
    def test_ai_failure_preserves_rules(self):
        with patch.object(sarvam,"explain",AsyncMock(side_effect=sarvam.SarvamError("Test error"))):
            r=self.client.post("/api/diagnose",json={**self.payload,"use_ai":True}).json()
        self.assertEqual(r["candidates"][0]["id"],"overload")
        self.assertEqual(r["ai_error"],"Test error")
        self.assertNotIn("explanation",r)
    def test_unknown_job(self):
        self.assertEqual(self.client.get("/api/document/not_my_job").status_code,404)

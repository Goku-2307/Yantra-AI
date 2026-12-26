import unittest
from backend.manual import retrieve, validate_citations
class ManualTests(unittest.TestCase):
    def test_retrieves_only_relevant(self):
        text="Inventory report.\nHigh current and speed loss indicate an overload.\nBearing vibration is a different issue."
        self.assertEqual(retrieve(text,"overload"),[{"id":"P2","text":"High current and speed loss indicate an overload."}])
    def test_tamil_hindi(self):
        self.assertTrue(retrieve("அதிக சுமை மற்றும் மின்னோட்டம்","overload"))
        self.assertTrue(retrieve("बेयरिंग में कंपन","bearing"))
    def test_no_evidence(self):
        self.assertEqual(retrieve("Office leave policy.","cooling"),[])
        self.assertEqual(retrieve("overload",None),[])
    def test_citations(self):
        self.assertEqual(validate_citations(["P2","P99","P2",1],[{"id":"P2","text":"example"}]),["P2"])

"""Static regression checks for the front-end contract and design tokens."""
import re
import unittest
from pathlib import Path

DIST=Path(__file__).resolve().parents[1]/"dist"
HTML=(DIST/"index.html").read_text()
JS=(DIST/"app.js").read_text()
CSS=(DIST/"style.css").read_text()
V2_IDS=set("""aiBadge aiBtn alertCount alertList apiNotice asset assistant audio audioFile
candidates chart clearHistory complaint docFile docStatus download engine evidence
evidenceRows evidenceSubtitle healthNote healthring history historyRows lang manual
manualCitations manualLang message metrics overview record reference refresh report
reportSource runBtn sampleManual scenario severity speak systemDetail systemMode
telemetry voiceFeedback voiceProgress voiceStatus""".split())

def contrast(a,b):
    def lum(s):
        vals=[int(s[i:i+2],16)/255 for i in (1,3,5)]
        return sum(w*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for w,v in zip((.2126,.7152,.0722),vals))
    x,y=sorted((lum(a),lum(b)))
    return (y+.05)/(x+.05)

class UIContracts(unittest.TestCase):
    def test_previous_ids_and_js_references(self):
        ids=re.findall(r'\bid="([^"]+)"',HTML)
        self.assertEqual(len(ids),len(set(ids)))
        self.assertTrue(V2_IDS.issubset(ids))
        self.assertTrue(set(re.findall(r'\$\("([^"]+)"\)',JS)).issubset(ids))
        for key in ("data-key","data-candidate"):
            self.assertIn(key,JS)
    def test_decision_order(self):
        labels=['Machine status','Likely cause','Supporting evidence','Recommended action']
        offsets=[HTML.index('data-i18n="'+label+'"') for label in labels]
        self.assertEqual(offsets,sorted(offsets))
        self.assertIn('Simulated data only. Not certified for real equipment.',HTML)
        self.assertIn('Never bypass machine safety procedures.',HTML)
        self.assertEqual(len(re.findall(r'class="primary\b',HTML)),1)
    def test_palette_contrast(self):
        for fg,bg in [("#18252c","#ffffff"),("#4a5a63","#ffffff"),("#4a5a63","#f2f5f6"),("#005c54","#ffffff"),("#8a4800","#fff2df"),("#b21e2b","#fcecef"),("#ffffff","#18252c"),("#ffffff","#005c54"),("#4a5a63","#fff2df")]:
            self.assertGreaterEqual(contrast(fg,bg),4.5,(fg,bg))
    def test_local_fonts(self):
        for family in ("NotoSans","NotoSansTamil","NotoSansDevanagari"):
            for weight in ("Regular","Bold"):
                self.assertEqual((DIST/"fonts"/f"{family}-{weight}.woff").read_bytes()[:4],b"wOFF")
        self.assertIn("prefers-reduced-motion:reduce",CSS)
        self.assertIn(":focus-visible",CSS)

if __name__=="__main__":
    unittest.main()

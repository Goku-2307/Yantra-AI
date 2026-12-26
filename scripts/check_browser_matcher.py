"""Cross-check browser fallback classifications and practice scores with Python."""
import json, subprocess
from benchmark import ROOT, challenge
from backend.training import CASES, grade
cases=[]
for filename in ("challenge_cases.csv","followup_cases.csv"):
    _,details=challenge(filename)
    cases.extend(details)
data={"reports":[{"text":r["text"],"expected":r["predicted"],"urgent":r["urgent_predicted"]} for r in cases],
      "quizzes":[{"case":c["id"],"answers":c["correct"],"grade":grade(c["id"],c["correct"])} for c in CASES.values()]}
subprocess.run(["node",str(ROOT/"scripts/check_browser_matcher.js")],input=json.dumps(data,ensure_ascii=False),text=True,check=True,cwd=ROOT)

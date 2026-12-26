"""Deterministic practice rubric. Training scores are not operational competence."""
import json
from pathlib import Path
from backend.observation import assess

TRAINING = json.loads((Path(__file__).resolve().parents[1]/"dist/training.json").read_text(encoding="utf-8"))
CASES = {case["id"]:case for case in TRAINING["cases"]}
FIELDS = ("cause", "evidence", "action")

def grade(case_id, answers):
    case=CASES[case_id]
    if set(answers) != set(FIELDS) or any(answers[key] not in case["choices"][key] for key in FIELDS):
        raise ValueError("Choose one listed answer to each question.")
    correct=case["correct"]
    checks={key:answers[key]==correct[key] for key in FIELDS}
    return {"case_id":case_id,"checks":checks,"score":sum(checks.values()),"total":len(FIELDS),
            "correct":correct,"training_only":True}

def practice_report(case_id, complaint):
    match=assess(complaint, "typed")
    ids=[item["id"] for item in match["matches"]] if match else []
    target=CASES[case_id]["target"]
    return {"case_id":case_id,"matched_categories":ids,"target_mentioned":target in ids,
            "urgent":bool(match and match["urgent"]),"training_only":True}

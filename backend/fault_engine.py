"""Deterministic fault-tree candidate scoring; not a validated industrial model."""
import json
from pathlib import Path
DATA = json.loads((Path(__file__).resolve().parents[1]/"dist/data.json").read_text(encoding="utf-8"))
def compare(value, op, threshold):
    return {">": value > threshold, "<": value < threshold, "<=": value <= threshold}[op]
def diagnose(values):
    candidates=[]
    for rule in DATA["rules"]:
        if not all(compare(values[k],op,limit) for k,op,limit in rule["required"]):
            continue
        evidence=[]
        score=0
        for k,op,limit,weight in rule["checks"]:
            if compare(values[k],op,limit):
                score+=weight
                evidence.append({"key":k,"value":values[k],"operator":op,"threshold":limit,"weight":weight})
        if score: candidates.append({**{k:rule[k] for k in ("id","name","ta","hi","reference","action","action_ta","action_hi")},"score":score,"evidence":evidence})
    candidates.sort(key=lambda c:-c["score"])
    alerts=[m["key"] for m in DATA["metrics"] if compare(values[m["key"]],"<" if m["key"]=="rpm" else ">",m["limit"])]
    return {"candidates":candidates,"alerts":alerts,"simulated":True,"severity":"Alert" if len(alerts)>=2 else ("Warning" if alerts else "Normal")}

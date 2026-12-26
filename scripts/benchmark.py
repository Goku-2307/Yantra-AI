"""Reproduce V5 text challenge and external dataset integrity summary.

No training, network calls, synthetic test tuning, or field accuracy claim.
"""
import csv, hashlib, io, json, math, re, sys, zipfile
from collections import Counter
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from backend.observation import assess

def challenge(filename="challenge_cases.csv"):
    rows=list(csv.DictReader((ROOT/"datasets"/filename).open(encoding="utf-8",newline="")))
    details=[]
    for row in rows:
        expected=set(row["expected_categories"].strip().split("|"))- {""}
        result=assess(row["text"],"typed")
        predicted={m["id"] for m in result["matches"]}
        urgent_expected=bool(expected & {"fire","shock"})
        details.append(dict(id=row["id"],language=row["lang"],text=row["text"],expected=sorted(expected),predicted=sorted(predicted),exact=expected==predicted,urgent_expected=urgent_expected,urgent_predicted=result["urgent"],tp=len(expected & predicted),fp=len(predicted-expected),fn=len(expected-predicted)))
    tp=sum(r["tp"] for r in details);fp=sum(r["fp"] for r in details);fn=sum(r["fn"] for r in details)
    summary={"cases":len(details),"exact_matches":sum(r["exact"] for r in details),"exact_misses":sum(not r["exact"] for r in details),
      "true_positive_labels":tp,"false_positive_labels":fp,"false_negative_labels":fn,
      "micro_precision":tp/(tp+fp),"micro_recall":tp/(tp+fn),"micro_f1":2*tp/(2*tp+fp+fn),
      "urgent_actual":sum(r["urgent_expected"] for r in details),"urgent_true_positive":sum(r["urgent_expected"] and r["urgent_predicted"] for r in details),"urgent_false_positive":sum(not r["urgent_expected"] and r["urgent_predicted"] for r in details),
      "unknown_actual":sum(not r["expected"] for r in details),"unknown_correct":sum(not r["expected"] and not r["predicted"] for r in details),
      "by_language":{l:{"cases":sum(r["language"]==l for r in details),"exact_matches":sum(r["language"]==l and r["exact"] for r in details)} for l in ("en-IN","ta-IN","hi-IN")}}
    return summary,details

def source_hash(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def external():
    inputs=ROOT/"datasets"
    ai4i=inputs/"ai4i2020.csv";rotor=inputs/"rotor_startup_currents.zip"
    with ai4i.open(newline="",encoding="utf-8-sig") as f: rows=list(csv.DictReader(f))
    labels=["Machine failure","TWF","HDF","PWF","OSF","RNF"]
    counts={col:sum(int(r[col]) for r in rows) for col in labels}
    condition=Counter();lengths=[]
    with zipfile.ZipFile(rotor) as z:
        if z.testzip() is not None: raise ValueError("Rotor ZIP integrity failure")
        for name in z.namelist():
            if name.startswith("__MACOSX") or "/processed_data/raw/" not in name or not name.endswith(".csv"): continue
            match=re.fullmatch(r"signals_(healthy|damaged_1|damaged_2|damaged_ring)_raw_\d+\.csv",Path(name).name)
            if not match: raise ValueError("Unexpected recording name")
            lines=list(csv.reader(io.StringIO(z.read(name).decode("utf-8"))))
            if len(lines)!=3 or len({len(line) for line in lines})!=1: raise ValueError("Unexpected raw waveform shape")
            if not all(math.isfinite(float(x)) for line in lines for x in line): raise ValueError("Non-finite waveform entry")
            condition[match.group(1)]+=1;lengths.append(len(lines[0]))
    return {"ai4i":{"records":len(rows),"failures":counts["Machine failure"],"label_counts":counts,"sha256":source_hash(ai4i),"synthetic":True},
      "rotor":{"recordings":sum(condition.values()),"conditions":len(condition),"by_condition":dict(sorted(condition.items())),"min_samples_per_recording":min(lengths),"max_samples_per_recording":max(lengths),"sha256":source_hash(rotor),"zip_crc_passed":True}}

def main():
    summary,details=challenge()
    followup,followup_details=challenge("followup_cases.csv")
    baseline=json.loads((ROOT/"datasets/v4_frozen_baseline.json").read_text(encoding="utf-8"))["challenge"]
    report={"method":"Authored text: 60-case development challenge before and after V5 phrase refinements; 30-case separate follow-up challenge. No STT/LLM, simulated sensor scoring, or independent field validation.","baseline":baseline,"challenge":summary,"followup":followup,"external":external()}
    (ROOT/"dist/validation.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    out=ROOT/"datasets/challenge_results.csv"
    with out.open("w",newline="",encoding="utf-8") as f:
        writer=csv.DictWriter(f,fieldnames=list(details[0]));writer.writeheader()
        for detail in details: writer.writerow(detail)
    with (ROOT/"datasets/followup_results.csv").open("w",newline="",encoding="utf-8") as f:
        writer=csv.DictWriter(f,fieldnames=list(followup_details[0]));writer.writeheader();writer.writerows(followup_details)
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__": main()

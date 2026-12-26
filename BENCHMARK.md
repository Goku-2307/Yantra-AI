# Yantra AI V5 — Reproducible validation report

## What is being measured?

The deterministic symptom-family matcher receives text, not audio or sensor readings. Each example has a human-authored expected set of category IDs. Exact match requires the entire predicted set to match. Multi-label micro precision/recall/F1 count predicted and missed category labels across all cases. Urgency checks whether a fire/shock label is reported. All challenge examples are **authored synthetic text**, not sampled real technician speech; some labels are debatable and the author knew the project domain. This is not independent field validation.

## Results (2026-12-25)

| Evaluation | Cases | Exact sets | Micro-F1 | Urgent detected | False urgent flags |
|---|---:|---:|---:|---:|---:|
| Frozen V4 development baseline | 60 | 52/60 (86.7%) | 93.85% | 6/9 | 1 |
| V5, same development cases after targeted fixes | 60 | 59/60 (98.3%) | 99.25% | 9/9 | 0 |
| Separate follow-up challenge, no subsequent tuning | 30 | 28/30 (93.3%) | 95.52% | 7/7 | 0 |

Follow-up: 32 true positive labels, 0 false positive labels, 3 false negative labels. Precision 100%, recall 91.43%, unknown abstention 3/3. Exact by language: English 9/10, Tamil 9/10, Hindi 10/10. **Small, designed samples cannot establish 100% real-world recall or safety.** Do not extrapolate these metrics to spoken language, equipment health, or factory deployment.

### What failed?

- V4 missed three burning-smell paraphrases and falsely flagged a Tamil smoke negation with semicolon punctuation. V5 adds conservative hazard synonyms and punctuation handling. It also adds several speed/noise synonyms and narrows a Tamil generic motor-not-running term to reduce cooling-fan false matches.
- Remaining development miss E02: "The unit trips every time the load increases." Trip is matched; overload is not explicitly supported. An increase in load alone is not proof of overload.
- Follow-up F04: "The motor refuses to turn after the stop." No startup match.
- Follow-up F15: Tamil inflected current/noise terms are missed. These are useful follow-up items for morphology and contextual translation, not hidden failures.
- The follow-up was written after the fixes and is separate from the development challenge, not independently collected or blinded. No additional tuning was made after observing it.

The V5 baseline is stored as the measured V4 output and CSV, so it is not silently overwritten by the post-fix matcher. The source V4 remains the reproducible historical version. The follow-up benchmark is current.

## Reproduce

```bash
python scripts/benchmark.py
```

Outputs: `dist/validation.json`, `datasets/challenge_results.csv`, `datasets/followup_results.csv`. Baseline: `datasets/v4_frozen_baseline.json`, `datasets/v4_frozen_results.csv`. Inputs: `challenge_cases.csv`, `followup_cases.csv`. Each row retains the exact labels, predictions and urgency result.

## External data inspection

The benchmark also checks the original public UCI data and CRC/numeric structure of the Zenodo ZIP. It counts 10,000 UCI synthetic records, 339 labeled machine failures. Experimental current data includes 43 processed raw waveform files: 10 healthy, 10 one damaged bar, 10 two damaged bars, 13 damaged ring; each CSV has header and two numeric rows of equal length. Record lengths range from 807 to 4,811 numeric samples. We do not claim that the 43 recordings are independent motors. The archive contains other preprocessing representations; they are not counted as additional independent experimental trials. Both SHA-256 hashes are in `dist/validation.json`. No model was trained, no recordings merged with speech, no diagnostic-accuracy claim.

## Next validation before field use

Recruit qualified maintenance reviewers; have them independently label new anonymized real-world report transcripts and code missing evidence/ambiguity. Collect consented speech in quiet and noisy conditions, evaluate word error rate and category recall separately per language, assess hazard recall and abstention, and report confidence intervals. For sensor evaluation, use motor-specific labeled data, split by machine/run (not random windows), and compare against qualified evaluation. Set safety requirements and human verification before any actual use. The current prototype must not operate equipment.

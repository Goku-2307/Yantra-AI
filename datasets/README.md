# Public datasets — Yantra AI

These are original public dataset downloads, preserved for offline research.
They do **not** contain technician voice descriptions; no model has been trained on them.
The application uses a separately authored 17-family symptom catalog plus Sarvam contextual reasoning and its unchanged simulated sensor rules.

## Included downloads

| File | Source and license | Use |
| --- | --- | --- |
| ai4i2020.csv | [UCI AI4I 2020 Predictive Maintenance Dataset](https://doi.org/10.24432/C5HS5C), CC BY 4.0 | 10,000 synthetic maintenance records; labels for heat dissipation, power, overstrain, tool wear, random failure |
| rotor_startup_currents.zip | [Baranowski, Jarzyna, Rad and Piątek (2025), Startup currents for mains powered induction motors](https://doi.org/10.5281/zenodo.17048028), CC BY 4.0 | Experimental startup-current recordings for healthy, one/two broken rotor bars and damaged ring |

Both files were downloaded 25 Dec 2026, and the rotor archive's MD5 matches Zenodo's published checksum. See dataset_summary.json for local SHA-256, file sizes, and UCI class counts. Neither dataset is directly compatible with the dashboard's illustrative 4-channel motor metrics: UCI has torque, process/air temperature and rotational speed but no measured motor vibration or motor current; rotor data contains current waveforms, not dashboard RMS vibration or live values. Do not merge them blindly or infer speech-to-fault accuracy.

License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Preserve author credit, DOI and license when redistributing. The original rotor archive includes publisher-provided research notebooks; do not run unfamiliar code without reviewing it. We have not executed it.

## Authored voice test examples

voice_test_cases.csv contains 55 **synthetic, authored** English/Tamil/Hindi text cases with expected categories, including unrecognized symptoms and a negated hazard. These are regression tests of catalog handling, not a statistically independent evaluation corpus or real audio recordings.

## Additional sources to collect for future research
- [Case Western Reserve University Bearing Data Center](https://engineering.case.edu/bearingdatacenter/download-data-file): laboratory accelerometer signals for bearings; review data terms before redistribution.
- [ZZU-MCC5 Motor Fault Diagnosis Dataset](https://doi.org/10.17632/r3yycxfyjf.1): CC BY 4.0; 7.51 GB multi-sensor signals across single and compound faults, including bearing, rotor, winding, imbalance and supply faults. Catalogued, not downloaded because of archive size.
- [University of Ottawa motor vibration and acoustic dataset](https://data.mendeley.com/datasets/msxs4vj48g): laboratory recordings; catalogued, not downloaded.

## Symptom triage design sources
- [ABB Motor Troubleshooting Guide (MN436)](https://library.e.abb.com/public/34ce280700324fe5a067c5a6989031eb/MN436.pdf) — reference for general fault group concepts, not equipment-specific maintenance instructions. Our catalog is original, broad, conservative triage text; not an ABB-approved guide.
- [OSHA hazardous-energy control overview](https://www.osha.gov/control-hazardous-energy/) — general safety background; follow your site's applicable procedures and local laws. No maintenance procedure is inferred from a voice report.

The suggested causes are hypotheses only. A user-reported symptom is not measured evidence; real fault validation needs motor-specific operating and nameplate data, qualified assessment and validation at the target site.

## V5 challenge and inspection

`challenge_cases.csv` contains 60 newly authored text examples for development; `v4_frozen_baseline.json` and `v4_frozen_results.csv` preserve the actual pre-fix results. `followup_cases.csv` contains 30 separate authored examples after the targeted V5 fixes. Run `python scripts/benchmark.py` to produce current per-case results and the dashboard's `dist/validation.json`. These cases are not an independent live voice or industrial validation corpus. Data inspection reads the AI4I CSV and the rotor archive's 43 processed raw recording files; no publisher code is executed. See ../BENCHMARK.md for details, misses, and limits.

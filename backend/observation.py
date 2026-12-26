"""Voice/typed observation triage; never uses the simulated sensor readings."""
import re
import unicodedata
from backend.fault_engine import DATA

def normalize(text):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", text).casefold()).strip()

def term_found(text, original):
    term = normalize(original)
    # ASCII words must match whole words; Indic terms can be inflected.
    pattern = r"(?<![a-z0-9])" + re.escape(term) + r"(?![a-z0-9])" if term.isascii() else re.escape(term)
    for match in re.finditer(pattern, text):
        before = text[max(0, match.start() - 28):match.start()]
        after = text[match.end():match.end()+24]
        if re.search(r"\b(?:no|not|without|never)\s+(?:(?:any|signs? of|visible)\s+)?$", before):
            continue
        if re.match(r"\s*(?:is not present|is absent|இல்லை|கிடையாது|नहीं है|नहीं|नही)(?:\s|[,.;:!?।]|$)", after):
            continue
        return True
    return False

def assess(complaint, source="typed", translated=""):
    text = normalize(complaint)
    if not text or source == "scenario":
        return None
    english = normalize(translated)
    matches = []
    for item in DATA["observation_catalog"]:
        direct = [term for term in item["terms"] if term_found(text, term)]
        inferred = [term for term in item["terms"] if english and term_found(english, term)]
        if direct or inferred:
            matches.append({k:item[k] for k in ("id","name","causes","action","urgent")} | {
                "matched_terms": direct or inferred,
                "match_source": "reported" if direct else "translated",
            })
    matches.sort(key=lambda item: not item["urgent"])
    return {
        "source": source, "reported_text": complaint.strip(),
        "matches": matches, "urgent": any(item["urgent"] for item in matches),
        "status": "urgent" if any(item["urgent"] for item in matches) else "review" if matches else "unknown",
    }

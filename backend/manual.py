"""Deterministic, multilingual keyword retrieval. No embeddings or invented sources."""
import re
from backend.fault_engine import DATA
from backend.sarvam import split_text

def retrieve(text, candidate_id, max_passages=3):
    rule = next((r for r in DATA["rules"] if r["id"] == candidate_id), None)
    if not rule or not text.strip():
        return []
    chunks = [part for paragraph in re.split(r"\n+", text) for part in split_text(paragraph, 550)]
    scored = []
    for i, chunk in enumerate(chunks, 1):
        score = sum(1 for keyword in rule["keywords"] if keyword.casefold() in chunk.casefold())
        if score:
            scored.append((score, i, chunk))
    scored.sort(key=lambda x: (-x[0], x[1]))
    return [{"id": f"P{i}", "text": chunk} for _, i, chunk in scored[:max_passages]]

def validate_citations(ids, passages):
    allowed = {p["id"]: p for p in passages}
    unique = []
    for item in ids:
        if isinstance(item, str) and item in allowed and item not in unique:
            unique.append(item)
    return unique


def retrieve_observation(text, observation, max_passages=3):
    """Keyword-match only the reported categories to a supplied authorized manual."""
    ids = {match["id"] for match in observation["matches"]}
    keywords = [str(term).casefold() for item in DATA["observation_catalog"] if item["id"] in ids for term in item["terms"]]
    if not keywords or not text.strip():
        return []
    chunks = [part for paragraph in re.split(r"\n+", text) for part in split_text(paragraph, 550)]
    scored = [(sum(keyword in chunk.casefold() for keyword in keywords),i,chunk) for i,chunk in enumerate(chunks,1)]
    scored = sorted((row for row in scored if row[0]),key=lambda row:(-row[0],row[1]))
    return [{"id":f"P{i}","text":chunk} for _,i,chunk in scored[:max_passages]]

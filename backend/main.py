import os, re, secrets, time
from pathlib import Path
from typing import Literal
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from backend.fault_engine import diagnose, DATA
from backend import sarvam
from backend.observation import assess
from backend.training import CASES, grade, practice_report
from backend.manual import retrieve, retrieve_observation, validate_citations
from backend.quota import client_ip, QuotaExceeded
ROOT=Path(__file__).resolve().parents[1]
load_dotenv(ROOT/".env")
app=FastAPI(title="Yantra AI",version="0.5.0")
jobs = {}
@app.middleware("http")
async def identify_client(request: Request, call_next):
    # Uvicorn may use trusted proxy headers only when deployment config explicitly enables them.
    token = client_ip.set(request.client.host if request.client else "unknown")
    try:
        response = await call_next(request)
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response
    finally:
        client_ip.reset(token)

Lang=Literal["en-IN","ta-IN","hi-IN"]
class Values(BaseModel):
    temp:float=Field(ge=0,le=200)
    current:float=Field(ge=0,le=100)
    vibration:float=Field(ge=0,le=100)
    rpm:float=Field(ge=0,le=5000)
class Diagnose(BaseModel):
    values:Values
    complaint:str=Field(default="",max_length=2500)
    manual:str=Field(default="",max_length=8000)
    language:Lang="en-IN"
    use_ai:bool=False
    observation_source:Literal['scenario','voice','typed']='scenario'
class Speech(BaseModel):
    text:str=Field(min_length=1,max_length=2400)
    language:Lang="en-IN"
def failure(e): return HTTPException(429 if isinstance(e,QuotaExceeded) else 502, str(e) if isinstance(e,(sarvam.SarvamError,QuotaExceeded)) else "Sarvam request failed. Check connectivity and configuration.")
@app.get("/api/status")
def status(): return {"backend":"Python / FastAPI","sarvam":sarvam.configured(),"simulated":True}
@app.post("/api/diagnose")
async def run(body:Diagnose):
    result=diagnose(body.values.model_dump())
    top = result["candidates"][0]["id"] if result["candidates"] else None
    passages = retrieve(body.manual, top)
    result["manual_passages"] = passages
    result["manual_supplied"] = bool(body.manual.strip())
    result["citations"] = []
    observation = assess(body.complaint, body.observation_source)
    if observation:
        result["observation"] = observation
        result["manual_passages"] = retrieve_observation(body.manual, observation)
    if body.use_ai and not (observation and observation["urgent"]):
        try:
            complaint=await sarvam.translate(body.complaint,body.language,"en-IN") if body.complaint else ""
            if observation:
                observation = assess(body.complaint, body.observation_source, complaint)
                result["observation"] = observation
                # Never offer a fabricated sensor reading or an unrelated simulated candidate to the voice model.
                if observation["urgent"]:
                    return result
                voice_context = {"observation": observation, "simulated_sensor_data_excluded": True}
                # The original manual extraction remains a separate simulation panel; no false grounding.
                # Supply only passages matched to the reported symptom, not the demo scenario.
                voice_passages = retrieve_observation(body.manual, observation)
                generated = await sarvam.explain(voice_context, complaint, voice_passages)
                result["manual_passages"] = voice_passages
                result["citations"] = validate_citations(generated["citations"], voice_passages)
            else:
                generated = await sarvam.explain(result, complaint, passages)
                result["citations"] = validate_citations(generated["citations"], passages)
            result["explanation"] = await sarvam.translate(generated["explanation"], "en-IN", body.language)
            result["source"] = "Sarvam-105B + translation"
        except Exception as e:
            result["ai_error"]=failure(e).detail
    return result
class TrainingAnswer(BaseModel):
    case_id:str=Field(max_length=30)
    answers:dict[str,str]
class TrainingObservation(BaseModel):
    case_id:str=Field(max_length=30)
    complaint:str=Field(min_length=1,max_length=2500)
@app.post("/api/training/grade")
def grade_training(body:TrainingAnswer):
    if body.case_id not in CASES:
        raise HTTPException(404,"Training case not found.")
    try: return grade(body.case_id,body.answers)
    except ValueError as e: raise HTTPException(422,str(e))
@app.post("/api/training/observation")
def assess_training(body:TrainingObservation):
    if body.case_id not in CASES:
        raise HTTPException(404,"Training case not found.")
    return practice_report(body.case_id,body.complaint)
@app.post("/api/speech")
async def transcribe(file:UploadFile=File(...),language:Lang=Form("en-IN")):
    data=await file.read(15*1024*1024+1)
    if len(data)>15*1024*1024: raise HTTPException(413,"Audio too large.")
    try: return {"transcript":await sarvam.transcribe(file.filename or "clip.webm",data,file.content_type or "audio/webm",language)}
    except Exception as e: raise failure(e)
@app.post("/api/tts")
async def tts(body:Speech):
    try: return {"audio":await sarvam.speak(body.text,body.language)}
    except Exception as e: raise failure(e)
@app.post("/api/document")
async def upload(file:UploadFile=File(...),language:Lang=Form("en-IN")):
    if file.content_type not in ("application/pdf","image/png","image/jpeg"): raise HTTPException(415,"Upload PDF, PNG or JPEG.")
    data=await file.read(5*1024*1024+1)
    if len(data)>5*1024*1024: raise HTTPException(413,"Document too large.")
    try:
        # Bound document page costs: require a small, readable PDF with at most five pages.
        if file.content_type == "application/pdf":
            from pypdf import PdfReader
            from io import BytesIO
            try:
                reader = PdfReader(BytesIO(data))
                if reader.is_encrypted or len(reader.pages) > 5:
                    raise HTTPException(400, "Upload an unencrypted PDF with at most five pages.")
            except HTTPException: raise
            except Exception: raise HTTPException(400, "Invalid PDF.")
        created = await sarvam.document(file.filename or "manual",data,file.content_type,language)
        if not created.get("job_id"): raise sarvam.SarvamError("Document AI returned no job ID.")
        for key in list(jobs):
            if jobs[key][1] < time.time(): jobs.pop(key, None)
        # Unpredictable capability token; never expose Sarvam's actual job ID.
        handle = secrets.token_urlsafe(24)
        jobs[handle] = (created["job_id"], time.time() + 600)
        return {"job_id": handle, "status": created.get("status","pending")}
    except HTTPException: raise
    except Exception as e: raise failure(e)
@app.get("/api/document/{job}")
async def doc_status(job:str):
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,128}",job): raise HTTPException(400,"Invalid job ID.")
    record = jobs.get(job)
    if not record or record[1] < time.time(): raise HTTPException(404, "Document job expired or not found.")
    try:
        result = await sarvam.document_status(record[0])
        return {k: result[k] for k in ("status","text") if k in result}
    except Exception as e: raise failure(e)
app.mount("/",StaticFiles(directory=ROOT/"dist",html=True),name="frontend")

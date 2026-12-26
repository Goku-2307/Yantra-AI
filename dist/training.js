"use strict";
// Session-only practice. It never mutates main diagnosis or telemetry.
let trainingData=null, trainingCaseId="", trainingAnswers={}, trainingGrade=null, practiceResult=null;
let completedCases=new Set(), practiceRecorder=null, practiceTimer, practiceBusy=false, trainingBusy=false;
let validationData=null;
const trainingCase=()=>trainingData?.cases.find(c=>c.id===trainingCaseId);
const trainingLabel=(type,id)=>type==="cause"?data.observation_catalog.find(c=>c.id===id)?.name[langIndex()]:type==="evidence"?trainingData.verification[id]?.[langIndex()]:trainingData.actions[id]?.[langIndex()];
const verificationFor=id=>trainingData?.verification[id]?.[langIndex()];
const trainingFields=["cause","evidence","action"];
const trainingQuestions={cause:"Which symptom family best fits?",evidence:"What evidence is still needed?",action:"What is the safest next response?"};
function localGrade(c,answers){
 if(trainingFields.some(k=>!c.choices[k].includes(answers[k])))return null;
 const checks=Object.fromEntries(trainingFields.map(k=>[k,answers[k]===c.correct[k]]));
 return {case_id:c.id,checks,score:Object.values(checks).filter(Boolean).length,total:3,correct:c.correct,training_only:true};
}
function localPractice(c,text){
 const normalized=normalizeObservation(text);
 const hits=data.observation_catalog.filter(m=>m.terms.some(term=>termFound(normalized,term)));
 return {case_id:c.id,matched_categories:hits.map(m=>m.id),target_mentioned:hits.some(m=>m.id===c.target),urgent:hits.some(m=>m.urgent),training_only:true};
}
function lockTraining(on){
 if(!trainingData)return;
 ["trainingCase","trainingReset","trainingSubmit","trainingNext","practiceComplaint","practiceCheck","trainingListen","practiceRecord"].forEach(id=>$(id).disabled=on||trainingBusy);
 $("trainingQuestions").querySelectorAll("input").forEach(el=>el.disabled=on||trainingBusy);
}
function renderTraining(){
 if(!trainingData){renderValidation();return}
 const c=trainingCase(), j=langIndex();
 $("trainingCase").innerHTML=trainingData.cases.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.title[j])+'</option>').join("");
 $("trainingCase").value=c.id;$("trainingTitle").textContent=c.title[j];$("trainingSituation").textContent=c.situation[j];
 $("trainingProgress").max=trainingData.cases.length;$("trainingProgress").value=completedCases.size;
 $("trainingProgressText").textContent=completedCases.size+" / "+trainingData.cases.length;
 $("trainingQuestions").innerHTML=trainingFields.map(k=>'<fieldset class="training-question"><legend>'+esc(t(trainingQuestions[k]))+'</legend>'+c.choices[k].map(id=>'<label class="practice-choice"><input type="radio" name="'+k+'" value="'+esc(id)+'" '+(trainingAnswers[k]===id?"checked":"")+' required><span>'+esc(trainingLabel(k,id))+'</span></label>').join("")+'</fieldset>').join("");
 $("trainingQuestions").querySelectorAll("input").forEach(el=>el.onchange=()=>{trainingAnswers[el.name]=el.value;trainingGrade=null;$("trainingFeedback").textContent="";});
 renderGrade();renderPractice();renderValidation();lockTraining(voiceBusy||practiceBusy);
}
function renderGrade(){
 const node=$("trainingFeedback");node.replaceChildren();if(!trainingGrade)return;
 const heading=document.createElement("h3");heading.textContent=trainingGrade.score+" / 3 · "+t(trainingGrade.score===3?"All three decisions match the practice rubric":"Review the feedback and try again");node.append(heading);
 for(const k of trainingFields){
  const row=document.createElement("p");row.className=trainingGrade.checks[k]?"practice-pass":"practice-review";
  row.textContent=(trainingGrade.checks[k]?"✓ ":"! ")+t(trainingQuestions[k])+" "+trainingLabel(k,trainingGrade.correct[k]);node.append(row);
 }
 const note=document.createElement("p");note.textContent=t("Training examples are fictional. A practice score is not a qualification.");node.append(note);
}
function renderPractice(){
 if(!practiceResult)return;
 const j=langIndex(), names=practiceResult.matched_categories.map(id=>data.observation_catalog.find(m=>m.id===id)?.name[j]).filter(Boolean);
 const expected=data.observation_catalog.find(m=>m.id===trainingCase().target).name[j];
 $("practiceFeedback").textContent=(practiceResult.target_mentioned?t("Expected symptom family mentioned."):t("Try describing the expected symptom more clearly."))+" "+expected+". "+t("Matched symptom families")+": "+(names.join(", ")||t("More details needed"))+". "+t("This checks symptom words only, not causal reasoning or safety.")+(practiceResult.urgent?" "+t("If this is a real hazard, keep clear and notify the site response team."):"");
}
function selectTraining(id){
 trainingCaseId=id;trainingAnswers={};trainingGrade=null;practiceResult=null;
 $("practiceComplaint").value="";$("practiceFeedback").textContent="";
 $("trainingAudio").pause();$("trainingAudio").removeAttribute("src");$("trainingAudio").hidden=true;
 renderTraining();
}
async function checkPractice(){
 const complaint=$("practiceComplaint").value.trim(),c=trainingCase();if(!complaint){$("practiceFeedback").textContent=t("Type or record an observation first.");return;}
 practiceResult=localPractice(c,complaint);renderPractice();
 if(backend&&navigator.onLine){
  try{const remote=await api("training/observation",{case_id:c.id,complaint});if(trainingCaseId===c.id&&$("practiceComplaint").value.trim()===complaint){practiceResult=remote;renderPractice();}}catch{/* local rubric remains available */}
 }
}
async function practiceListen(){
 if(voiceBusy||trainingBusy)return;
 if(!sarvam||!navigator.onLine){$("practiceFeedback").textContent=t("Audio needs a connected Sarvam server. Read the case or type your response.");return;}
 trainingBusy=true;lockTraining(true);$("practiceFeedback").textContent=t("Generating speech…");
 try{const r=await api("tts",{text:trainingCase().situation[langIndex()],language:lang()});$("trainingAudio").src="data:audio/wav;base64,"+r.audio;$("trainingAudio").hidden=false;try{await $("trainingAudio").play()}catch{}$("practiceFeedback").textContent=t("Audio ready; tap play if autoplay is blocked.");}
 catch(e){$("practiceFeedback").textContent=t("Audio could not be generated. Read the case instead.")+" "+e.message;}
 finally{trainingBusy=false;lockTraining(voiceBusy);}
}
async function practiceRecordStart(){
 if(practiceRecorder?.state==="recording"){practiceRecorder.stop();return;}
 if(voiceBusy||practiceBusy||trainingBusy)return;
 if(!sarvam||!navigator.onLine){$("practiceFeedback").textContent=t("Audio needs a connected Sarvam server. Read the case or type your response.");return;}
 let stream,parts=[];practiceBusy=true;lockVoice(true);
 const restore=()=>{clearTimeout(practiceTimer);stream?.getTracks().forEach(track=>track.stop());practiceBusy=false;lockVoice(false);$("practiceRecord").setAttribute("aria-pressed","false");$("practiceRecord").textContent=t("Record practice observation");};
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});practiceRecorder=new MediaRecorder(stream);
  practiceRecorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  practiceRecorder.onerror=()=>{restore();$("practiceFeedback").textContent=t("Microphone unavailable. Type your practice observation.");};
  practiceRecorder.onstop=async()=>{
   clearTimeout(practiceTimer);stream.getTracks().forEach(track=>track.stop());$("practiceRecord").disabled=true;$("practiceFeedback").textContent=t("Transcribe")+"…";
   try{const type=practiceRecorder.mimeType||"audio/webm",ext=type.includes("mp4")?"m4a":type.includes("ogg")?"ogg":"webm",f=new FormData();f.append("file",new File(parts,"practice."+ext,{type}));f.append("language",lang());const r=await api("speech",f);if(!r.transcript?.trim())throw Error(t("No speech detected. Try again or type your observation."));$("practiceComplaint").value=r.transcript;await checkPractice();}
   catch(e){$("practiceFeedback").textContent=t("Voice transcription failed. Try another recording or type your observation.")+" "+e.message;}
   finally{restore();}
  };
  practiceRecorder.start();$("practiceRecord").disabled=false;$("practiceRecord").setAttribute("aria-pressed","true");$("practiceRecord").textContent=t("Stop recording");$("practiceFeedback").textContent=t("Recording… speak for up to 29 seconds.");practiceTimer=setTimeout(()=>{if(practiceRecorder?.state==="recording")practiceRecorder.stop()},29000);
 }catch(e){restore();$("practiceFeedback").textContent=t("Microphone unavailable. Type your practice observation.");}
}
async function initTraining(){
 try{
  const r=await fetch("training.json");if(!r.ok)throw Error("training");
  trainingData=await r.json();trainingCaseId=trainingData.cases[0].id;
  renderTraining();if(result?.observation)renderObservation();
  $("trainingCase").onchange=e=>selectTraining(e.target.value);
  $("trainingNext").onclick=()=>selectTraining(trainingData.cases[(trainingData.cases.findIndex(c=>c.id===trainingCaseId)+1)%trainingData.cases.length].id);
  $("trainingReset").onclick=()=>{completedCases.clear();selectTraining(trainingData.cases[0].id);};
  $("trainingForm").onsubmit=async e=>{
   e.preventDefault();const c=trainingCase(),answers={...trainingAnswers},g=localGrade(c,answers);
   if(!g){$("trainingFeedback").textContent=t("Choose one answer for each question.");return;}
   trainingGrade=g;if(g.score===3)completedCases.add(c.id);renderGrade();$("trainingProgress").value=completedCases.size;$("trainingProgressText").textContent=completedCases.size+" / "+trainingData.cases.length;
   if(backend&&navigator.onLine){try{const remote=await api("training/grade",{case_id:c.id,answers});if(c.id===trainingCaseId&&trainingFields.every(k=>trainingAnswers[k]===answers[k])){trainingGrade=remote;renderGrade();}}catch{}}
  };
  $("practiceCheck").onclick=checkPractice;$("practiceRecord").onclick=practiceRecordStart;$("trainingListen").onclick=practiceListen;
  $("practiceComplaint").oninput=()=>{practiceResult=null;$("practiceFeedback").textContent="";};
 }catch(e){$("trainingSituation").textContent=t("Training could not load. Reload the page to try again.");}
 try{const r=await fetch("validation.json");if(!r.ok)throw Error("validation");validationData=await r.json();renderValidation();}catch(e){$("validationResults").textContent=t("Validation report unavailable. See the project benchmark files.");}
}
function renderValidation(){
 if(!validationData)return;
 const v=validationData.followup, r=validationData.external, b=validationData.baseline, c=validationData.challenge;
 $("validationResults").innerHTML='<article class="panel validation-panel"><h3>'+esc(t("Authored text challenge"))+'</h3><div class="validation-metrics"><div><strong>'+v.exact_matches+'/'+v.cases+'</strong><span>'+esc(t("Exact category sets"))+'</span></div><div><strong>'+(v.micro_f1*100).toFixed(1)+'%</strong><span>'+esc(t("Category micro-F1"))+'</span></div><div><strong>'+v.urgent_true_positive+'/'+v.urgent_actual+'</strong><span>'+esc(t("Urgent reports detected"))+'</span></div><div><strong>'+v.urgent_false_positive+'</strong><span>'+esc(t("False urgent flags"))+'</span></div></div><p>'+esc(t("New authored text examples, not real speech or real-factory data."))+'</p><p>'+esc(t("Missed cases"))+': '+v.exact_misses+'. '+esc(t("Follow-up cases were authored after the rule fixes; no independent field validation."))+'</p><p>'+esc(t("Development challenge: before and after"))+': '+b.exact_matches+'/'+b.cases+' → '+c.exact_matches+'/'+c.cases+'. '+esc(t("Urgent reports detected"))+': '+b.urgent_true_positive+'/'+b.urgent_actual+' → '+c.urgent_true_positive+'/'+c.urgent_actual+'.</p></article>'+
 '<article class="panel validation-panel"><h3>'+esc(t("External dataset check"))+'</h3><div class="validation-metrics"><div><strong>'+r.ai4i.records.toLocaleString()+'</strong><span>'+esc(t("Synthetic records"))+'</span></div><div><strong>'+r.ai4i.failures+'</strong><span>'+esc(t("Labeled failures"))+'</span></div><div><strong>'+r.rotor.recordings+'</strong><span>'+esc(t("Experimental current recordings"))+'</span></div><div><strong>'+r.rotor.conditions+'</strong><span>'+esc(t("Recorded conditions"))+'</span></div></div><p>'+esc(t("Data inspection and integrity checks only; not a trained motor classifier."))+'</p></article>';
}

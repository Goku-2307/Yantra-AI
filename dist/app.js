"use strict";
const $=id=>document.getElementById(id), op=(v,o,t)=>o===">"?v>t:o==="<"?v<t:v<=t;
let observationSource="scenario";
let data, scenario, values, result, selected=0, backend=false, sarvam=false, history=[], samples=[], report="", recorder, recordTimer, chunks=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const lang=()=> $("lang").value;
const names=c=>lang()==="ta-IN"?c.ta:lang()==="hi-IN"?c.hi:c.name;
const scenarioComplaint=(s,l=lang())=>l==="ta-IN"?s.complaint_ta:l==="hi-IN"?s.complaint_hi:s.complaint;
const metric=k=>data.metrics.find(m=>m.key===k);
const normalizeObservation=s=>s.normalize("NFKC").toLowerCase().replace(/\s+/gu," ").trim();
function termFound(text,original){
 const term=normalizeObservation(original), ascii=/^[\x00-\x7f]+$/.test(term), escaped=term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 const pattern=new RegExp(ascii?"(?<![a-z0-9])"+escaped+"(?![a-z0-9])":escaped,"gu");
 for(const match of text.matchAll(pattern)){
  const before=text.slice(Math.max(0,match.index-28),match.index),after=text.slice(match.index+match[0].length,match.index+match[0].length+24);
  if(/\b(?:no|not|without|never)\s+(?:(?:any|signs? of|visible)\s+)?$/.test(before))continue;
  if(/^\s*(?:is not present|is absent|இல்லை|கிடையாது|नहीं है|नहीं|नही)(?:\s|[,.;:!?।]|$)/u.test(after))continue;
  return true;
 }
 return false;
}
function localObservation(){
 const original=$("complaint").value.trim().slice(0,2500);
 if(observationSource==="scenario"||!original)return null;
 const text=normalizeObservation(original),matches=data.observation_catalog.map(item=>({...item,matched_terms:item.terms.filter(term=>termFound(text,term)),match_source:"reported"})).filter(item=>item.matched_terms.length).sort((a,b)=>Number(b.urgent)-Number(a.urgent));
 const urgent=matches.some(m=>m.urgent);
 return {source:observationSource,reported_text:original,matches,urgent,status:urgent?"urgent":matches.length?"review":"unknown"};
}
const langIndex=()=>lang()==="ta-IN"?1:lang()==="hi-IN"?2:0;
const obsLabel=o=>t(o.urgent?"Urgent reported hazard":o.matches.length?"Review required":"More details needed");
const unrecognizedAction=()=>t("Describe the affected part, what changed, and any alarm code. Ask qualified personnel to assess; do not assume it is safe.");
function observationReport(o){
 const locale=langIndex(),matches=o.urgent?o.matches.filter(m=>m.urgent):o.matches;
 const rows=matches.slice(0,o.urgent?1:2).map(m=>m.name[locale]+": "+m.causes[locale]+" "+m.action[locale]);
 return obsLabel(o)+". "+(rows.length?rows.join("\n\n"):unrecognizedAction())+"\n\n"+t("Based on your observation, not on simulated readings.")+" "+t("No voice assessment certifies equipment as safe.");
}
function renderObservation(){
 const o=result.observation, panel=$("observationPanel");panel.hidden=!o;$("simulationHeading").hidden=!o;
 if(!o)return;
 const j=langIndex();
 $("observationStatus").textContent=obsLabel(o);$("observationStatus").className="pill "+(o.urgent?"bad":"warn");
 panel.dataset.urgent=String(o.urgent);
 $("reportedText").textContent=o.reported_text;
 $("observationFindings").innerHTML=o.matches.length?o.matches.map(m=>'<article class="observation-finding'+(m.urgent?' urgent':'')+'"><h3>'+esc(m.name[j])+'</h3><ol class="causal-chain"><li><b>'+esc(t(m.match_source==="translated"?"Matched translated words":"Matched reported words"))+'</b><span>'+esc(m.matched_terms.join(", "))+'</span></li><li><b>'+esc(t("Possible cause (not confirmed)"))+'</b><span>'+esc(m.causes[j])+'</span></li><li><b>'+esc(t("Evidence still needed"))+'</b><span>'+esc(verificationFor(m.id)||t("Qualified assessment is required."))+'</span></li><li><b>'+esc(t("Recommended action"))+'</b><span>'+esc(m.action[j])+'</span></li></ol></article>').join(""):'<p class="observation-action">'+esc(unrecognizedAction())+'</p>';
 const ai=result.explanation&&!o.urgent;
 $("observationAI").hidden=!ai;$("observationAIText").textContent=ai?result.explanation:"";
}
function localDiagnosis(){
 const candidates=data.rules.filter(r=>r.required.every(([k,o,t])=>op(values[k],o,t))).map(r=>{
  const evidence=r.checks.filter(([k,o,t])=>op(values[k],o,t)).map(([key,operator,threshold,weight])=>({key,value:values[key],operator,threshold,weight}));
  return {...r,evidence,score:evidence.reduce((n,e)=>n+e.weight,0)};
 }).sort((a,b)=>b.score-a.score);
 const alerts=data.metrics.filter(m=>op(values[m.key],m.key==="rpm"?"<":">",m.limit)).map(m=>m.key);
 const observation=localObservation(),manual=$("manual").value.slice(0,8000), keywords=observation?observation.matches.flatMap(m=>m.terms):data.rules.find(r=>r.id===candidates[0]?.id)?.keywords||[];
 const chunks=manual.split(/\n+/).flatMap(p=>{const a=[];let rest=p.trim();while(rest.length>550){let cut=rest.lastIndexOf(" ",550);if(cut<1)cut=550;a.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim()}if(rest)a.push(rest);return a;});
 const manual_passages=chunks.map((text,i)=>({id:"P"+(i+1),text,score:keywords.filter(k=>text.toLowerCase().includes(k.toLowerCase())).length})).filter(p=>p.score).sort((a,b)=>b.score-a.score||Number(a.id.slice(1))-Number(b.id.slice(1))).slice(0,3).map(({id,text})=>({id,text}));
 return {candidates,alerts,severity:alerts.length>=2?"Alert":alerts.length?"Warning":"Normal",simulated:true,manual_passages,manual_supplied:!!manual.trim(),citations:[],observation};
}
async function api(path,body,method="POST"){
 const opts={method};if(body instanceof FormData)opts.body=body;else if(body!==undefined){opts.headers={"Content-Type":"application/json"};opts.body=JSON.stringify(body)}
 const res=await fetch("/api/"+path,opts);if(!res.ok){let msg;try{msg=(await res.json()).detail}catch{}throw Error(typeof msg==="string"?msg:"Request failed ("+res.status+").")}return res.json();
}
function setScenario(id){
 scenario=data.scenarios.find(s=>s.id===id);values={...scenario.values};$("asset").textContent=scenario.asset;if(observationSource==="scenario")$("complaint").value=scenarioComplaint(scenario);$("manual").value="";$("docStatus").textContent=t("Sarvam Vision · Document AI");samples=[];resample(false);renderMetrics();run(false);
}
function resample(change=true){
 if(change){for(const m of data.metrics){const span=m.key==="rpm"?18:m.key==="temp"?2:0.4;values[m.key]=Math.max(m.min,Math.min(m.max,Math.round((values[m.key]+(Math.random()-.5)*span)*10)/10));}}
 samples=Array.from({length:12},(_,i)=>Object.fromEntries(data.metrics.map(m=>[m.key,i===11?values[m.key]:values[m.key]*(.84+.015*i+(Math.random()-.5)*.09)])));
 renderMetrics();drawChart();if(change)run(false);
}
function renderMetrics(){
 $("metrics").innerHTML=data.metrics.map(m=>{const bad=op(values[m.key],m.key==="rpm"?"<":">",m.limit);return '<div class="metric '+(bad?'out-of-range':'')+'"><div class="label">'+esc(t(m.label))+'</div><div class="value '+(bad?"bad":"")+'">'+values[m.key]+' <small>'+esc(m.unit)+'</small></div><div class="foot"><span>'+t("Limit")+' '+(m.key==="rpm"?"≥":"≤")+' '+m.limit+'</span><span class="'+(bad?"bad":"good")+'">'+(bad?"! "+t("Abnormal"):"✓ "+t("In range"))+'</span></div><input aria-label="'+esc(t("Adjust"))+' '+esc(t(m.label))+'" type="range" data-key="'+m.key+'" min="'+m.min+'" max="'+m.max+'" step="'+(m.key==="rpm"?10:.1)+'" value="'+values[m.key]+'"></div>'}).join("");
 document.querySelectorAll("[data-key]").forEach(el=>{el.disabled=voiceBusy;el.addEventListener("change",()=>{values[el.dataset.key]=Number(el.value);resample(false);run(false)})})
}
function drawChart(){
 const canvas=$("chart"),rect=canvas.getBoundingClientRect(),dpr=devicePixelRatio||1; if(!rect.width)return;
 canvas.width=rect.width*dpr;canvas.height=218*dpr;const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);const w=rect.width,h=218, x=i=>36+(w-49)*i/11,y=v=>h-29-v*(h-45)/2.4;
 ctx.font="13px "+getComputedStyle(document.body).fontFamily;ctx.lineWidth=1;for(let v=0;v<=2.01;v+=.5){ctx.strokeStyle="#d8e1e4";ctx.beginPath();ctx.moveTo(36,y(v));ctx.lineTo(w-10,y(v));ctx.stroke();ctx.fillStyle="#4a5a63";ctx.fillText(Math.round(v*100)+"%",1,y(v)+4)}
 ctx.setLineDash([5,5]);ctx.strokeStyle="#4a5a63";ctx.beginPath();ctx.moveTo(36,y(1));ctx.lineTo(w-10,y(1));ctx.stroke();ctx.setLineDash([]);
 ["temp","current","vibration"].forEach((key,i)=>{ctx.strokeStyle=["#005c54","#8a4800","#4b5297"][i];ctx.lineWidth=2.5;ctx.setLineDash(i===1?[7,4]:i===2?[2,4]:[]);ctx.beginPath();samples.forEach((s,j)=>{const yy=y(Math.min(2.4,s[key]/metric(key).limit));j?ctx.lineTo(x(j),yy):ctx.moveTo(x(j),yy)});ctx.stroke()});ctx.setLineDash([]);
 ctx.fillStyle="#4a5a63";ctx.fillText(t("11 min ago"),36,h-7);ctx.fillText(t("Now"),w-49,h-7);
}
function fallbackReport(){
 const c=result.candidates[0];if(lang()==="ta-IN")return c?"சாத்தியமான காரணம்: "+c.ta+"\n\nவிதி மதிப்பெண்: "+c.score+"/100. இது நிகழ்தகவு அல்ல. உருவகப்படுத்தப்பட்ட சென்சார் தரவின் அடிப்படையில் இந்த முடிவு வழங்கப்பட்டுள்ளது. தகுதியான தொழில்நுட்ப நிபுணரின் பரிசோதனை தேவை.\n\nபரிந்துரை: "+c.action_ta:"இந்த விதிகளில் எந்தக் கோளாறும் கண்டறியப்படவில்லை. இது பாதுகாப்பிற்கான சான்று அல்ல.";
 if(lang()==="hi-IN")return c?"संभावित कारण: "+c.hi+"\n\nनियम स्कोर: "+c.score+"/100। यह संभावना नहीं है। निष्कर्ष सिमुलेटेड सेंसर डेटा पर आधारित है। योग्य तकनीशियन से जाँच करवाएँ।\n\nसुझाव: "+c.action_hi:"इन नियमों में कोई खराबी नहीं मिली। यह सुरक्षा का प्रमाण नहीं है।";
 return c?"Possible root cause: "+c.name+"\n\nRule match: "+c.score+"/100. "+c.evidence.length+" supporting checks matched the simulated sensor readings. This is not a probability or a confirmed diagnosis.\n\n"+c.reference+"\n\nRecommended next step: "+c.action:"No configured fault tree matches the current readings. This does not certify the machine as safe; continue approved inspections.";
}
function renderDecision(){
 const top=result.candidates[0], state=result.severity;
 $("decisionSummary").setAttribute("aria-busy","false");
 $("statusPanel").dataset.state=state;
 $("severity").textContent=t(state==="Alert"?"Motor alert":state==="Warning"?"Motor warning":"Within demo limits");
 $("severity").className="pill "+(state==="Alert"?"bad":state==="Warning"?"warn":"good");
 $("statusMark").textContent=state==="Normal"?"✓":"!";
 $("alertCount").textContent=result.alerts.length;
 $("healthNote").textContent=t(result.alerts.length?"Threshold deviations detected":"No threshold deviations detected.");
 $("alertList").innerHTML=result.alerts.map(k=>'<div class="alertitem">'+esc(t(metric(k).label))+'<b>'+esc(values[k])+' '+esc(metric(k).unit)+'</b></div>').join("");
 $("topCause").textContent=top?names(top):t("No matching candidate");
 $("topScore").textContent=top?top.score+"/100":"—";
 $("scoreLabel").hidden=!top;
 const evidence=top?top.evidence:data.metrics.map(m=>({key:m.key,value:values[m.key],operator:m.key==="rpm"?"≥":"≤",threshold:m.limit,baseline:true}));
 $("summaryEvidence").innerHTML=evidence.length?evidence.map(e=>{
  const m=metric(e.key),bad=result.alerts.includes(e.key);
  const sign=e.operator===">"?">":e.operator==="<"?"<":e.operator==="<="?"≤":e.operator;
  return '<div class="evidence-chip '+(bad?'bad-check':'')+'"><span class="chip-key">'+esc(t(m.label))+'</span><strong>'+esc(e.value)+' '+esc(m.unit)+'</strong><span class="chip-limit">'+esc(e.baseline?t("Limit")+" "+sign+" "+e.threshold:(sign+" "+e.threshold+" "+m.unit+" · +"+e.weight+" "+t("points")))+'</span></div>';
 }).join(""):'<p>'+esc(t("No matched rule"))+'</p>';
 $("nextAction").textContent=top?(lang()==="ta-IN"?top.action_ta:lang()==="hi-IN"?top.action_hi:top.action):t(result.alerts.length?"No rule matches the abnormal readings. Ask a qualified technician to review them.":"Continue approved monitoring. This is not a safety certification.");
}
function renderResult(){
 renderDecision();renderObservation();
 $("candidates").innerHTML=result.candidates.length?result.candidates.map((c,i)=>'<button class="candidate '+(i===selected?"selected":"")+'" data-candidate="'+i+'" aria-pressed="'+(i===selected)+'"><div class="candidateTop"><span>'+esc(names(c))+'</span><span class="good">'+c.score+'/100</span></div><div class="progress"><div style="width:'+c.score+'%"></div></div><small>'+c.evidence.length+' '+t('matching evidence checks')+'</small></button>').join(""):'<h3 class="good">'+t('No matching candidate')+'</h3><p>'+t('Try a different scenario or adjust the sensor values.')+'</p>';
 document.querySelectorAll("[data-candidate]").forEach(el=>el.onclick=()=>{selected=Number(el.dataset.candidate);renderResult();document.querySelectorAll("[data-candidate]")[selected]?.focus({preventScroll:true})});
 const c=result.candidates[selected];$("evidenceSubtitle").textContent=c?names(c)+" · "+t("matched conditions"):t("No matched rule");$("evidenceRows").innerHTML=c?c.evidence.map(e=>'<div class="rule"><span>'+esc(t(metric(e.key).label))+' · '+e.value+' '+esc(metric(e.key).unit)+' '+esc(e.operator)+' '+e.threshold+'</span><b>+'+e.weight+' '+esc(t('points'))+'</b></div>').join(""):"";$("reference").textContent=c?c.reference:t("No configured rule matches. Use approved monitoring and inspection.");
 report=result.observation?(observationReport(result.observation)+(result.explanation&&!result.observation.urgent?"\n\n"+t("Additional AI interpretation")+": "+result.explanation:"")):result.explanation||fallbackReport();$("report").textContent=report;$("reportSource").textContent=result.observation?(result.explanation?t("Observation + AI"):t("Reported observation")):result.source||t("Rule-based");renderCitations();
}
function renderCitations(){
 const panel=$("manualCitations"), passages=result.manual_passages||[], cited=new Set(result.citations||[]);
 panel.textContent="";const title=document.createElement("h3");title.textContent=t("Manual passages");panel.append(title);
 if(!passages.length){const p=document.createElement("p");p.textContent=t(result.manual_supplied?"No relevant manual passage found.":"No manual provided.");panel.append(p);return;}
 for(const passage of passages){const article=document.createElement("article"),header=document.createElement("b"),body=document.createElement("div");header.textContent=passage.id+" · "+t(cited.has(passage.id)?"Cited by Sarvam":"Relevant passage (not cited)");body.textContent=passage.text;article.append(header,body);panel.append(article);}
}
function addHistory(){history.unshift({time:new Date().toLocaleTimeString(),scenario:scenario.id,observation:result.observation||null,status:result.severity,candidate:result.candidates[0]?.id||null,engine:backend?"Python":"Browser demo"});history=history.slice(0,30);renderHistory()}
function renderHistory(){$("historyRows").innerHTML=history.length?history.map(h=>'<tr>'+[h.time,h.observation?t("Reported observation"):names(data.scenarios.find(s=>s.id===h.scenario)),h.observation?obsLabel(h.observation):t(h.status),h.observation?(h.observation.matches[0]?.name[langIndex()]||t("More details needed")):h.candidate?names(data.rules.find(r=>r.id===h.candidate)):t("None"),t(h.engine)].map(v=>'<td>'+esc(v)+'</td>').join("")+'</tr>').join(""):'<tr><td colspan="5">'+t('No saved diagnosis yet. Select Run diagnosis.')+'</td></tr>'}
let runID=0;
async function run(save=true,ai=false){
 const id=++runID;selected=0;setMessage(ai?t("Requesting Sarvam analysis…"):"");
 result=localDiagnosis();renderResult();
 if(backend&&navigator.onLine){try{const r=await api("diagnose",{values,complaint:$("complaint").value.slice(0,2500),manual:$("manual").value.slice(0,8000),language:lang(),use_ai:ai,observation_source:observationSource});if(id!==runID)return;result=r;$("engine").textContent=t("Python fault tree");renderResult();if(r.ai_error)setMessage(t("Explanation unavailable. The rule-based diagnosis is still available.")+" "+r.ai_error,true)}catch(e){if(id!==runID)return;$("engine").textContent=t("Local demo engine");setMessage(t("Connection lost. The simulated diagnosis is still available.")+" "+e.message,true);}}
 if(id===runID&&save)addHistory();return id===runID?result:null;
}
function setMessage(text,error=false){$("message").textContent=text;$("message").classList.toggle("error",error)}
function voiceFeedback(text,error=false){$("voiceFeedback").textContent=text;$("voiceFeedback").classList.toggle("feedback-error",error)}
function needSarvam(){
 if(sarvam&&navigator.onLine)return true;
 const text=t(!backend||!navigator.onLine?"Offline demo: voice needs a connected Python server. Type an observation or use the simulated diagnosis.":"Voice is unavailable right now. Check the server connection and API key, or type an observation.");
 setMessage(text,true);voiceFeedback(text,true);return false;
}
const stepNames=["Record","Transcribe","Diagnose","Explain","Speak"];
let steps=Array(5).fill("Waiting"),voiceBusy=false,previousLang="en-IN",voiceErrors=[];
function renderSteps(){
 $("voiceProgress").hidden=steps.every(v=>v==="Waiting");
 $("voiceProgress").innerHTML=steps.map((v,i)=>'<div class="voice-step '+v.toLowerCase()+'"><b>'+esc(t(stepNames[i]))+'</b><small><span class="step-icon" aria-hidden="true">'+({Waiting:"○",Running:"…",Done:"✓",Failed:"!",Skipped:"—"}[v])+'</span> '+esc(t(v))+'</small></div>').join("");
}
function step(i,v){steps[i]=v;renderSteps();if(v==="Running")voiceFeedback(t(stepNames[i])+" · "+t(v));}
function lockVoice(on){
 voiceBusy=on;
 ["scenario","lang","refresh","runBtn","aiBtn","speak","audioFile","docFile","manualLang","sampleManual","complaint","manual","analyzeObservation","clearObservation"].forEach(id=>$(id).disabled=on);
 document.querySelectorAll("[data-key]").forEach(el=>el.disabled=on);
 $("record").disabled=on;
 if(typeof lockTraining==="function")lockTraining(on);
}
function recordingState(on){
 $("record").classList.toggle("recording",on);
 $("record").setAttribute("aria-pressed",String(on));
 $("record").textContent=t(on?"Stop recording":"Speak your problem");
}
async function playReport(){
 const r=await api("tts",{text:report.slice(0,2400),language:lang()});
 $("audio").src="data:audio/wav;base64,"+r.audio;$("audio").hidden=false;
 try{await $("audio").play()}catch{}setMessage(t("Audio ready; tap play if autoplay is blocked."));
}
async function voiceFlow(file){
 if(!voiceBusy){if(!needSarvam())return;steps=Array(5).fill("Waiting");voiceErrors=[];lockVoice(true);}
 step(0,"Done");step(1,"Running");let transcribed=false;
 try{
  const f=new FormData();f.append("file",file);f.append("language",lang());
  const r=await api("speech",f);if(!r.transcript?.trim())throw Error(t("No speech detected. Try again or type your observation."));$("complaint").value=r.transcript;observationSource="voice";transcribed=true;step(1,"Done");
 }catch(e){step(1,"Failed");voiceErrors.push(t("Voice transcription failed. Try another recording or type your observation.")+" "+e.message);$("voiceStatus").textContent=voiceErrors.at(-1);}
 try{
  if(!transcribed){step(2,"Skipped");step(3,"Skipped");step(4,"Skipped");return;}
  step(2,"Running");const first=await run(true,false);step(2,"Done");
  $("observationPanel").scrollIntoView({block:"start",behavior:"instant"});
  if(!first?.observation?.urgent){step(3,"Running");const r=await run(false,true);step(3,r?.observation?.urgent?"Skipped":r?.explanation?"Done":"Failed");if(!r?.explanation&&!r?.observation?.urgent)voiceErrors.push(t("Explanation unavailable. The rule-based diagnosis is still available.")+(r?.ai_error?" "+r.ai_error:""));}
  else step(3,"Skipped");
  step(4,"Running");await playReport();step(4,"Done");
 }catch(e){step(4,"Failed");voiceErrors.push(t("Audio could not be generated. Read the report or try Listen again.")+" "+e.message);}
 finally{
  lockVoice(false);recordingState(false);
  if(voiceErrors.length){setMessage(voiceErrors.join("\n"),true);voiceFeedback(voiceErrors[0],true);}
  else voiceFeedback(t("Voice response ready. Listen in the report."));
 }
}
async function startRecording(){
 if(recorder?.state==="recording"){recorder.stop();clearTimeout(recordTimer);return;}
 if(voiceBusy||!needSarvam())return;
 steps=Array(5).fill("Waiting");voiceErrors=[];step(0,"Running");lockVoice(true);
 let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});recorder=new MediaRecorder(stream);chunks=[];
  recorder.ondataavailable=e=>chunks.push(e.data);
  recorder.onstop=()=>{clearTimeout(recordTimer);stream.getTracks().forEach(t=>t.stop());recordingState(false);$("record").disabled=true;const type=recorder.mimeType||"audio/webm";const ext=type.includes("mp4")?"m4a":type.includes("ogg")?"ogg":"webm";voiceFlow(new File(chunks,"recording."+ext,{type}));};
  recorder.start();recordingState(true);$("record").disabled=false;voiceFeedback(t("Recording… speak for up to 29 seconds."));recordTimer=setTimeout(()=>{if(recorder.state==="recording")recorder.stop()},29000);
 }catch(e){
  stream?.getTracks().forEach(track=>track.stop());step(0,"Failed");steps.slice(1).forEach((_,i)=>step(i+1,"Skipped"));lockVoice(false);recordingState(false);
  const text=t("Microphone unavailable. Upload a short audio file instead.");$("voiceStatus").textContent=text;setMessage(text,true);voiceFeedback(text,true);
 }
}
function renderConnection(){
 const live=sarvam&&navigator.onLine;
 $("systemMode").textContent=t(backend&&navigator.onLine?"Python backend":"Demo mode");
 $("systemDetail").textContent=t(live?"Sarvam API configured":backend&&navigator.onLine?"Simulated data · no API key":"Simulated sensor feed");
 $("apiNotice").textContent=t(live?"Connected · server key configured":backend&&navigator.onLine?"Voice unavailable · server key missing":"Offline demo · voice unavailable");
 $("aiBadge").textContent=t(live?"Sarvam · Configured":backend&&navigator.onLine?"Sarvam · API key missing":"Sarvam · Not connected");
 $("engine").textContent=t(backend&&navigator.onLine?"Python fault tree":"Local demo engine");
}
function renderScenarioOptions(){const id=scenario?.id||data.scenarios[0].id;$("scenario").innerHTML=data.scenarios.map(s=>'<option value="'+s.id+'">'+esc(names(s))+'</option>').join("");$("scenario").value=id;}
async function docUpload(file){if(!needSarvam())return;const originalScenario=scenario.id;$("docStatus").textContent=t("Sending document…");const f=new FormData();f.append("file",file);f.append("language",$("manualLang").value);try{let r=await api("document",f);const job=r.job_id;if(!job)throw Error("Missing document job ID");for(let i=0;i<18;i++){await new Promise(resolve=>setTimeout(resolve,5000));r=await api("document/"+encodeURIComponent(job),undefined,"GET");if(["completed","partially_completed"].includes(r.status)){if(scenario.id!==originalScenario){$("docStatus").textContent=t("Scenario changed; upload the document again.");return;}$("manual").value=r.text||"";$("docStatus").textContent=t("Document ready.")+ (r.status==="partially_completed"?" ("+r.status+")":"");run(false);return}if(["failed","rejected"].includes(r.status))throw Error("Document job "+r.status);$("docStatus").textContent=t("Reading document…")}throw Error(t("Document still processing. Retry later or paste an excerpt."))}catch(e){$("docStatus").textContent=t("Document processing failed. Try a shorter authorized PDF or paste an excerpt.")+" "+e.message}}
async function init(){
 const response=await fetch("data.json");if(!response.ok)throw Error("Data request failed");data=await response.json();
 translateUI();renderScenarioOptions();renderSteps();renderConnection();setScenario(data.scenarios[0].id);renderHistory();lockVoice(false);
 $("scenario").onchange=e=>setScenario(e.target.value);$("refresh").onclick=()=>resample();$("runBtn").onclick=()=>run();$("lang").onchange=()=>{if(observationSource==="scenario")$("complaint").value=scenarioComplaint(scenario);previousLang=lang();translateUI();if(typeof renderTraining==="function")renderTraining();renderConnection();renderScenarioOptions();renderMetrics();renderHistory();renderSteps();drawChart();voiceFeedback("");run(false);};$("aiBtn").onclick=()=>{if(needSarvam())run(true,true)};$("sampleManual").onclick=()=>{$("manual").value=data.rules.map(r=>r.reference).join("\n\n"); $("docStatus").textContent=t("Loaded synthetic guide, not a manufacturer manual."); $("manualLang").value="en-IN";run(false)};$("audioFile").onchange=e=>{if(e.target.files[0])voiceFlow(e.target.files[0]);e.target.value=""};$("docFile").onchange=e=>{if(e.target.files[0])docUpload(e.target.files[0]);e.target.value=""};
 $("complaint").addEventListener("input",()=>{observationSource="typed";runID++;selected=0;result=localDiagnosis();renderResult();$("audio").pause();$("audio").hidden=true;});
 $("analyzeObservation").onclick=async()=>{observationSource="typed";await run(true,sarvam&&navigator.onLine);if(!$("observationPanel").hidden)$("observationPanel").scrollIntoView({block:"start"});};
 $("clearObservation").onclick=()=>{observationSource="scenario";$("complaint").value=scenarioComplaint(scenario);run(false);};
 $("manual").onchange=()=>run(false);$("record").onclick=startRecording;
 $("speak").onclick=async()=>{if(!needSarvam())return;$("speak").disabled=true;setMessage(t("Generating speech…"));try{await playReport()}catch(e){setMessage(t("Audio could not be generated. Read the report or try Listen again.")+" "+e.message,true)}finally{$("speak").disabled=false}};
 $("download").onclick=()=>{const blob=new Blob([JSON.stringify({date:new Date().toISOString(),scenario:scenario.id,values,diagnosis:result,report,language:lang(),simulated:true},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="yantra-diagnosis.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};$("clearHistory").onclick=()=>{history=[];renderHistory()};window.addEventListener("resize",drawChart);
 const navLinks=[...document.querySelectorAll("nav a[href^='#']")];
 for(const link of navLinks)link.addEventListener("click",()=>{for(const item of navLinks){const active=item.hash===link.hash;item.classList.toggle("active",active);if(active)item.setAttribute("aria-current","location");else item.removeAttribute("aria-current");}});
 if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>{const h=$("voiceDock").offsetHeight;document.body.style.setProperty("--dock-height",h+"px");document.documentElement.style.setProperty("--dock-height",h+"px")}).observe($("voiceDock"));
 const checkStatus=async()=>{try{const r=await api("status",undefined,"GET");backend=!!r.backend;sarvam=!!r.sarvam;}catch{backend=false;sarvam=false;}renderConnection();if(!voiceBusy)run(false);};
 window.addEventListener("offline",()=>{renderConnection();voiceFeedback(t("Connection lost. The simulated diagnosis is still available."),true);});
 window.addEventListener("online",()=>{checkStatus();voiceFeedback("");});
 checkStatus();
 if(typeof initTraining==="function")initTraining();
}
init().catch(e=>{
 const text=t("Unable to load demo. Reload the page to try again.");
 $("asset").textContent=text;$("severity").textContent=t("Unable to load demo. Reload the page to try again.");$("decisionSummary").setAttribute("aria-busy","false");
 $("apiNotice").textContent=text;$("record").disabled=true;setMessage(text+" "+e.message,true);voiceFeedback(text,true);
});

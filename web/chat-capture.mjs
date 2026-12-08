import {MAX_MEDIA,mediaAllowed} from './send-protection.mjs?v=73';
const stopTracks=stream=>stream?.getTracks().forEach(t=>t.stop());
export function recorderMime(kind,Recorder=globalThis.MediaRecorder){
 const candidates=kind==='video'?['video/webm;codecs=vp8,opus','video/webm','video/mp4']:['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'];
 if(!Recorder)return '';return candidates.find(m=>Recorder.isTypeSupported?.(m))||'';
}
export function recordStream(stream,kind,{onLimit=()=>{},onError=()=>{}}={}){
 const mime=recorderMime(kind);if(!mime)throw Error('Recording format is not supported on this device');
 const recorder=new MediaRecorder(stream,{mimeType:mime,...(kind==='video'?{videoBitsPerSecond:850000,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000})});
 const chunks=[];let bytes=0,settled=false,discarded=false;let resolve,reject;
 const done=new Promise((res,rej)=>{resolve=res;reject=rej});done.catch(()=>{});
 recorder.ondataavailable=e=>{if(discarded||!e.data?.size)return;bytes+=e.data.size;if(bytes<=MAX_MEDIA)chunks.push(e.data);else{discarded=true;onError(Error('Recording exceeds 4 MiB. Record a shorter clip.'));if(recorder.state!=='inactive')recorder.stop();return}if(bytes>=MAX_MEDIA*.82&&recorder.state!=='inactive'){recorder.stop();onLimit()}};
 recorder.onerror=e=>{if(!settled){settled=true;reject(e.error||Error('Recording interrupted'));onError(e.error||Error('Recording interrupted'))}};
 recorder.onstop=()=>{if(settled)return;settled=true;const type=(recorder.mimeType||mime).split(';')[0];const blob=new Blob(chunks,{type});if(discarded||!mediaAllowed(blob))reject(Error('No usable recording. Try again.'));else resolve(new File([blob],(kind==='video'?'Video':'Voice message')+'.'+(type.includes('mp4')?'mp4':type.includes('ogg')?'ogg':'webm'),{type}))};
 recorder.start(250);
 return {done,stop(){if(recorder.state!=='inactive')recorder.stop();return done},cancel(){discarded=true;if(recorder.state!=='inactive')recorder.stop()}};
}
export async function takePhoto(video){if(!video.videoWidth||!video.videoHeight)throw Error('Camera is still starting');const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(video.videoWidth,video.videoHeight));canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));if(!blob||!mediaAllowed(blob))throw Error('Could not capture picture');return new File([blob],'Picture.jpg',{type:'image/jpeg'})}
export function bindCapturePress(button,{tap,hold,release,cancel},ms=340){
 let timer=0,down=false,held=false,suppress=false;
 function clear(){clearTimeout(timer);timer=0}
 button.addEventListener('pointerdown',e=>{if(e.button!==0||button.disabled)return;down=true;held=false;suppress=false;try{button.setPointerCapture(e.pointerId)}catch{}clear();timer=setTimeout(()=>{if(down){held=true;suppress=true;hold()}},ms)});
 button.addEventListener('pointerup',()=>{if(!down)return;down=false;clear();if(held){release();suppress=true;setTimeout(()=>{suppress=false},500)}});
 button.addEventListener('pointercancel',()=>{down=false;clear();if(held)cancel();suppress=true;setTimeout(()=>{suppress=false},500)});
 button.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();suppress=false;return}tap()});
 button.addEventListener('contextmenu',e=>e.preventDefault());
 return ()=>{down=false;clear()};
}
export function waveform(stream,input,row){
 const canvas=document.createElement('canvas');canvas.className='iris-voice-waveform';canvas.setAttribute('aria-hidden','true');row.append(canvas);input.classList.add('iris-voice-recording');
 let audio,analyser,source,frame=0,closed=false;const history=[];
 try{audio=new (globalThis.AudioContext||globalThis.webkitAudioContext)();analyser=audio.createAnalyser();analyser.fftSize=512;source=audio.createMediaStreamSource(stream);source.connect(analyser);void audio.resume().catch(()=>{})}catch{}
 const sample=new Uint8Array(512),ctx=canvas.getContext('2d');let last=0;
 function draw(now){if(closed)return;if(!input.isConnected){close();return}const naturalLine=parseFloat(getComputedStyle(input).lineHeight)||20;const perLine=Math.max(1,Math.floor(input.clientWidth/4));const voiceLines=Math.min(7,Math.max(1,Math.ceil(history.length/perLine)));const priorHeight=input.offsetHeight;const wanted=Math.min(160,Math.max(priorHeight,voiceLines*naturalLine+8));if(wanted>priorHeight)input.style.height=wanted+'px';const b=input.getBoundingClientRect(),r=row.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);Object.assign(canvas.style,{left:(b.left-r.left)+'px',top:(b.top-r.top)+'px',width:b.width+'px',height:b.height+'px'});const w=Math.max(1,Math.round(b.width*dpr)),h=Math.max(1,Math.round(b.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}if(now-last>=32){last=now;let rms=0;if(analyser){analyser.getByteTimeDomainData(sample);rms=Math.sqrt(sample.reduce((v,x)=>v+((x-128)/128)**2,0)/sample.length)}history.push(Math.min(1,rms*4));if(history.length>1024)history.shift()}
 ctx.clearRect(0,0,w,h);const line=(parseFloat(getComputedStyle(input).lineHeight)||20)*dpr,step=4*dpr,count=Math.max(1,Math.floor(w/step)),lines=Math.max(1,Math.ceil((h-4*dpr)/line)),visible=history.slice(-count*lines);ctx.fillStyle='rgba(189,147,249,.38)';for(let j=0;j<lines;j++){const mid=Math.min(h-line/2,3*dpr+line*(j+.5));for(let k=0;k<count;k++){const v=visible[j*count+k];if(v===undefined)continue;const height=Math.max(dpr,v*line*.84);ctx.fillRect(k*step+1*dpr,mid-height/2,Math.max(1,2*dpr),height)}}frame=requestAnimationFrame(draw)}
 function close(){if(closed)return;closed=true;cancelAnimationFrame(frame);try{source?.disconnect()}catch{}if(audio)void audio.close().catch(()=>{});canvas.remove();input.classList.remove('iris-voice-recording');if(input.isConnected){input.style.height='var(--chat-control-size)';input.style.height=Math.min(160,Math.max(input.offsetHeight,input.scrollHeight+2))+'px'}}
 frame=requestAnimationFrame(draw);return close;
}
export function createChatCapture({kind,button,input,row,valid,busy,send,chooseFile,notify,onDone,acquireAudio}){
 let stream=null,recording=null,panel=null,preview=null,recordButton=null,status=null,sendButton=null,closePress=null,waveStop=null,url='',file=null,id='',pending=false,closed=false,starting=false,finishing=false,held=false,monitor=0,request=0;
 const alive=()=>!closed&&valid()&&button.isConnected&&!document.hidden&&!window.__irisUpdating&&!window.__irisVoiceBusy?.();
 function captureIcon(b,label,path){b.setAttribute('aria-label',label);b.title=label;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','currentColor');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',path);svg.append(p);b.replaceChildren(svg)}
 function mark(on){button.classList.toggle('iris-capture-active',on);button.setAttribute('aria-pressed',String(on));if(recordButton){captureIcon(recordButton,on?'Stop':kind==='picture'?'Capture':'Record',on?'M6 6h12v12H6z':kind==='picture'?'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z':'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z');recordButton.setAttribute('aria-pressed',String(on))}}
 function say(text){if(status)status.textContent=text;else notify(text)}
 function clearMedia(){waveStop?.();waveStop=null;stopTracks(stream);stream=null;if(preview){preview.srcObject=null}mark(false)}
 function finish(cancelled=false){if(closed)return;closed=true;request++;clearInterval(monitor);document.removeEventListener('visibilitychange',visibility);closePress?.();if(recording&&cancelled)recording.cancel();recording=null;clearMedia();if(url)URL.revokeObjectURL(url);panel?.remove();button.classList.remove('iris-capture-active');button.removeAttribute('aria-pressed');button.title=button.getAttribute('aria-label')||'';busy(false);onDone?.()}
 function visibility(){if(document.hidden)finish(true)}
 function observe(){busy(true);document.addEventListener('visibilitychange',visibility);monitor=setInterval(()=>{if(!alive())finish(true)},150)}
 async function getStream(){
  if(stream)return stream;const token=++request;
  const result=kind==='voice'&&acquireAudio?await acquireAudio(()=>alive()&&token===request):await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:kind==='video'});
  if(!alive()||token!==request){stopTracks(result);throw Error('Capture cancelled')}
  stream=result;return result;
 }
 async function submit(){
  if(!file||pending||!alive())return;pending=true;if(sendButton)sendButton.disabled=true;
  try{await send(file,id);finish()}
  catch(e){if(!closed){say('Not sent. '+(e.message||'Try again.'));if(sendButton)sendButton.disabled=false;else{button.title='Retry voice message';button.classList.add('iris-capture-active')}}}
  finally{pending=false}
 }
 function captured(f){
  if(!alive())return;file=f;id=crypto.randomUUID();clearMedia();if(kind==='voice'){void submit();return}if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);const output=document.createElement(kind==='picture'?'img':'video');output.className='iris-capture-preview';output.src=url;if(kind==='video')output.controls=true;else output.alt='Captured picture';preview.replaceWith(output);preview=output;recordButton.hidden=true;sendButton.hidden=false;say('Ready to send');
 }
 async function stopRecording(){
  if(starting){request++;starting=false;mark(false);if(kind==='voice')finish(true);return}
  if(!recording||finishing)return;finishing=true;const r=recording;recording=null;mark(false);try{const f=await r.stop();captured(f)}catch(e){if(!closed){say(e.message||'Recording failed');if(kind==='voice')finish(true)}}finally{finishing=false}
 }
 async function startRecording(){
  if(starting||recording||finishing||file||!alive())return;starting=true;try{const st=await getStream();if(!alive()||!starting)return;recording=recordStream(st,kind,{onLimit:()=>void stopRecording(),onError:e=>{if(!closed){say(e.message);finish(true)}}});mark(true);if(kind==='voice')waveStop=waveform(st,input,row);if(kind!=='voice')say('Recording…')}
  catch(e){if(!closed){say(e.message||'Allow camera and microphone access');if(kind==='voice')finish(true)}}finally{starting=false}
 }
 async function photo(){if(starting||file||!alive())return;try{captured(await takePhoto(preview))}catch(e){say(e.message)}}
 function voiceTap(){if(file){void submit();return}if(recording||starting)void stopRecording();else void startRecording()}
 function build(){
  observe();
  if(kind==='voice'){void startRecording();return}
  panel=document.createElement('section');panel.className='iris-capture-panel';panel.setAttribute('aria-label',kind==='picture'?'Picture capture':'Video capture');
  const header=document.createElement('div');header.className='iris-capture-head';const title=document.createElement('strong');title.textContent=kind==='picture'?'Picture':'Video';const close=document.createElement('button');close.type='button';close.className='ghost compact';close.textContent='×';close.setAttribute('aria-label','Close capture');close.onclick=()=>finish(true);header.append(close);
  preview=document.createElement('video');preview.className='iris-capture-preview';preview.autoplay=true;preview.muted=true;preview.playsInline=true;
  const actions=document.createElement('div');actions.className='iris-capture-actions';recordButton=document.createElement('button');recordButton.type='button';recordButton.className='primary compact';captureIcon(recordButton,kind==='picture'?'Capture':'Record','M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z');recordButton.disabled=true;
  sendButton=document.createElement('button');sendButton.type='button';sendButton.className='primary compact';captureIcon(sendButton,'Send','M2 3l20 9-20 9 4-9z');sendButton.hidden=true;sendButton.onclick=()=>void submit();
  const library=document.createElement('button');library.type='button';library.className='ghost compact';captureIcon(library,'Gallery','M3 4h18v16H3z M5 17l5-6 4 4 3-3 2 5z');library.onclick=()=>{finish(true);chooseFile()};
  status=document.createElement('small');status.className='sub';status.textContent='Starting camera…';actions.append(recordButton,sendButton,library);panel.append(header,preview,actions,status);row.append(panel);
  closePress=bindCapturePress(recordButton,{tap:()=>kind==='picture'?void photo():recording||starting?void stopRecording():void startRecording(),hold:()=>{held=true;if(kind==='video')void startRecording()},release:()=>{if(held){held=false;if(kind==='picture')void photo();else void stopRecording()}},cancel:()=>{held=false;if(kind==='video')void stopRecording()}});
  void getStream().then(st=>{if(!alive())return;preview.srcObject=st;void preview.play().catch(()=>{});recordButton.disabled=false;say('')}).catch(e=>{if(!closed)say(e.message||'Allow camera access, or choose Gallery')});
 }
 return {build,tap:voiceTap,hold(){if(!recording&&!starting&&!file)void startRecording()},release(){void stopRecording()},cancel(){finish(true)}};
}

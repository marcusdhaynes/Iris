// Transcribe only from a saved, consented recording and only with a local speech engine.
// No recording is uploaded, no microphone recognition fallback.
export async function transcribeRecording(blob,lang='en-US',{Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition,Audio=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
 if(!Recognition||!Audio||typeof Recognition.available!=='function')throw Error('On-device transcription is unavailable on this device. You can enter or paste a transcript instead.');
 const recognizer=new Recognition();if(!('processLocally' in recognizer))throw Error('On-device transcription is unavailable on this device.');
 if(await Recognition.available({langs:[lang],processLocally:true})!=='available')throw Error('The on-device speech language pack is not available.');
 // This API is experimental and not available on all Android WebViews.
 recognizer.processLocally=true;recognizer.lang=lang;recognizer.continuous=true;recognizer.interimResults=false;
 const context=new Audio();let source,destination;
 try{await context.resume();const buffer=await context.decodeAudioData(await blob.arrayBuffer());if(buffer.duration>7200)throw Error('Recording is too long to transcribe.');
 destination=context.createMediaStreamDestination();source=context.createBufferSource();source.buffer=buffer;source.connect(destination);const track=destination.stream.getAudioTracks()[0];if(!track||track.readyState!=='live')throw Error('Recording audio is unavailable.');
 return await new Promise((resolve,reject)=>{const parts=[];let finished=false,played=false;const timer=setTimeout(()=>finish(Error('Transcription timed out.')),Math.max(20000,(buffer.duration+20)*1000));function finish(error){if(finished)return;finished=true;clearTimeout(timer);try{recognizer.abort()}catch{}if(error)reject(error);else resolve(parts.join(' ').trim())}
 recognizer.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)parts.push(e.results[i][0].transcript)};
 recognizer.onerror=e=>finish(Error('On-device transcription failed: '+e.error));
 recognizer.onstart=()=>{try{source.start()}catch(e){finish(e)}};
 recognizer.onend=()=>finish(played?null:Error('Speech engine stopped before the recording finished.'));
 source.onended=()=>{played=true;try{recognizer.stop()}catch{finish(null)}};
 try{recognizer.start(track)}catch(e){finish(e)}
 });
 }finally{try{source?.stop()}catch{}destination?.stream.getTracks().forEach(t=>t.stop());await context.close().catch(()=>{})}
}

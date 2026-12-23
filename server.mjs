import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {validatePacket} from './workflow.mjs';
const html=await readFile(new URL('./Mabishion-Workflow.html',import.meta.url));
const port=Number(process.env.PORT||8787);
const origin='http://127.0.0.1:'+port;
const providers={ollama:'http://127.0.0.1:11434/v1/chat/completions',compatible:process.env.MODEL_CHAT_URL};
function endpoint(raw,{internal=false}={}){
 if(!raw)return null;const u=new URL(raw);
 const local=internal&&u.protocol==='http:'&&u.hostname==='127.0.0.1';
 if(!(u.protocol==='https:'||local)||u.username||u.password||u.hash)throw Error('Endpoint not allowed.');
 return u.href;
}
const relay=endpoint(process.env.DRAFT_RELAY_URL);
const relayChannels=new Set((process.env.DRAFT_CHANNELS||'custom').split(',').map(s=>s.trim()));
const inFlight=new Set(),receipts=new Map();
function json(res,code,data){res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(data))}
async function body(req){let n=0;const chunks=[];for await(const chunk of req){n+=chunk.length;if(n>250000)throw Error('Body too large.');chunks.push(chunk)}return JSON.parse(Buffer.concat(chunks).toString())}
async function safeFetch(url,b,key){
 return fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json',...(key?{'Authorization':'Bearer '+key}:{})},body:JSON.stringify(b)});
}
async function readSmall(r,max=200000){const reader=r.body.getReader();let size=0,parts=[];try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('Reply too large.');parts.push(value)}return JSON.parse(Buffer.concat(parts).toString())}finally{await reader.cancel().catch(()=>{})}}
const server=http.createServer(async (req,res)=>{
 res.setHeader('x-content-type-options','nosniff');res.setHeader('referrer-policy','no-referrer');res.setHeader('x-frame-options','DENY');
 if(req.headers.host!=='127.0.0.1:'+port)return json(res,403,{error:'Use the printed local address.'});
 const path=req.url;
 if(req.method==='GET'&&path==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});return res.end(html)}
 if(req.method==='GET'&&path==='/api/capabilities')return json(res,200,{ollama:true,compatible:!!providers.compatible,draftChannels:relay?[...relayChannels]:[]});
 if(req.method!=='POST'||!['/api/model','/api/draft'].includes(path))return json(res,404,{error:'Not supported.'});
 if(req.headers.origin!==origin||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return json(res,403,{error:'Only same-origin browser calls are allowed.'});
 let x;try{x=await body(req)}catch{return json(res,400,{error:'Invalid JSON or oversized request.'})}
 if(!x||typeof x!=='object')return json(res,400,{error:'Expected a JSON object.'});
 if(path==='/api/model'){
  try{
   if(!Object.hasOwn(providers,x.provider)||!providers[x.provider]||typeof x.model!=='string'||!x.model.trim()||x.model.length>160||typeof x.prompt!=='string'||!x.prompt.trim()||x.prompt.length>125000)return json(res,400,{error:'Choose a configured provider and valid model/prompt.'});
   if(x.provider==='ollama'&&/:cloud\b/i.test(x.model))return json(res,400,{error:'Choose a downloaded local model, not an Ollama cloud tag.'});
   const u=endpoint(providers[x.provider],{internal:true});
   const reply=await safeFetch(u,{model:x.model.trim(),messages:[{role:'user',content:x.prompt}],stream:false},x.provider==='compatible'?process.env.MODEL_API_KEY:null);
   if(!reply.ok)return json(res,502,{error:'Model returned HTTP '+reply.status+'. Check that the endpoint and model are correct.'});
   const data=await readSmall(reply);const text=data.choices?.[0]?.message?.content;
   if(typeof text!=='string'||!text.trim())return json(res,502,{error:'The endpoint did not return a text answer.'});
   return json(res,200,{text:text.slice(0,12000)});
  }catch{return json(res,502,{error:'Model unavailable, incompatible, or timed out. Nothing was recorded.'})}
 }
 if(!relay)return json(res,409,{error:'No draft relay configured. Export JSON instead.'});
 let d;try{d=validatePacket(x)}catch{return json(res,400,{error:'Invalid draft packet.'})}
 if(!relayChannels.has(d.channel))return json(res,409,{error:'This channel is not enabled on the configured draft relay.'});
 const key=createHash('sha256').update(JSON.stringify(d)).digest('hex');
 if(receipts.has(key))return json(res,200,{...receipts.get(key),duplicate:true});
 if(inFlight.has(key))return json(res,409,{status:'unknown',error:'Handoff already in progress. Check the receiver before retrying.'});
 if(inFlight.size>=2||receipts.size>=500)return json(res,429,{error:'Draft queue is busy or full.'});
 inFlight.add(key);
 try{
  const response=await safeFetch(relay,{...d,idempotencyKey:key},process.env.DRAFT_RELAY_TOKEN);
  if(!response.ok)throw Error('Non-OK response');
  const data=await readSmall(response,16000);
  if(data.status!=='draft_saved'||data.idempotencyKey!==key||typeof data.receiptId!=='string'||!/^[\w.-]{1,120}$/.test(data.receiptId))throw Error('Missing draft receipt');
  const receipt={status:'draft_saved',receiptId:data.receiptId,idempotencyKey:key};
  receipts.set(key,receipt);return json(res,200,receipt);
 }catch{
  const receipt={status:'unknown',error:'No verified draft receipt. Check the receiver before retrying.',idempotencyKey:key};
  receipts.set(key,receipt);return json(res,502,receipt);
 }finally{inFlight.delete(key)}
});
server.listen(port,'127.0.0.1',()=>console.log('Mabishion private workflow: '+origin+'/'));

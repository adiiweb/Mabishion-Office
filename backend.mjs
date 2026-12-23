import {fresh,validate,advance,steps,packet} from './workflow.mjs';
const METHODS=['GET','POST','OPTIONS'];
const ID=/^[A-Za-z0-9_-]{1,100}$/;
const agents=['mickii','research','planner','design','builder','qa','marketing'];
const fields=['prompt','knowledge','model','tools','subagents'];
export function createHandler({url,serviceKey,publishableKey,ownerEmail,allowedOrigin,fetcher=fetch}){
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
 const reply=(d,status=200,origin)=>Response.json(d,{status,headers:{...headers,...(origin===allowedOrigin?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}:{})}});
 return async req=>{
  const origin=req.headers.get('origin');
  if(!url||!serviceKey||!publishableKey||!ownerEmail||!allowedOrigin)return reply({error:'Private service not configured.'},503,origin);
  if(origin&&origin!==allowedOrigin)return reply({error:'Origin denied.'},403,origin);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Origin':allowedOrigin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}});
  if(!METHODS.includes(req.method))return reply({error:'Method denied.'},405,origin);
  const token=req.headers.get('authorization')||'';
  if(!/^Bearer [A-Za-z0-9._~-]+$/.test(token)||token.length>10000)return reply({error:'Sign in first.'},401,origin);
  try{
   const auth=await fetcher(url+'/auth/v1/user',{headers:{apikey:publishableKey,authorization:token}});
   if(!auth.ok)return reply({error:'Sign in first.'},401,origin);
   const user=await auth.json();
   if(user.email?.toLowerCase()!==ownerEmail.toLowerCase()||!user.email_confirmed_at||!/^[0-9a-f-]{36}$/i.test(user.id||''))return reply({error:'Owner only.'},403,origin);
   const owner=user.id;
   const rest=async(table,query='',options={})=>{
    const res=await fetcher(url+'/rest/v1/'+table+'?'+query,{...options,headers:{apikey:serviceKey,authorization:'Bearer '+serviceKey,'Content-Type':'application/json',...options.headers}});
    if(res.status===409)return {conflict:true};
    if(!res.ok)throw Error('Database request failed.');
    return res.status===204?null:res.json();
   };
   const latest=async run=>(await rest('office_events',new URLSearchParams({owner:'eq.'+owner,run:'eq.'+run,select:'seq,snapshot',order:'seq.desc',limit:'1'})))[0];
   const history=async()=>rest('office_events',new URLSearchParams({owner:'eq.'+owner,select:'run,seq,snapshot,at',order:'at.desc,seq.desc',limit:'500'}));
   if(req.method==='GET'){
    const rows=await history(), seen=new Set(),projects=[];
    for(const row of rows){if(!seen.has(row.run)){seen.add(row.run);projects.push({revision:row.seq,record:validate(row.snapshot)});}}
    const configurations=await rest('office_agents',new URLSearchParams({owner:'eq.'+owner,select:'agent_id,version,configuration',order:'agent_id.asc'}));
    return reply({projects,configurations},200,origin);
   }
   if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'Invalid content type.'},415,origin);
   const reader=req.body?.getReader();if(!reader)return reply({error:'Missing request.'},400,origin);
   let count=0,chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>180000)return reply({error:'Request too large.'},413,origin);chunks.push(value)}}finally{await reader.cancel().catch(()=>{})}
   const bytes=new Uint8Array(count);let n=0;for(const c of chunks){bytes.set(c,n);n+=c.length}let d;
   try{d=JSON.parse(new TextDecoder().decode(bytes))}catch{return reply({error:'Invalid request.'},400,origin)}
   if(d.kind==='agent.save'){
    if(!agents.includes(d.agent)||!Number.isInteger(d.revision)||d.revision<0||!d.configuration||typeof d.configuration!=='object')return reply({error:'Invalid agent configuration.'},422,origin);
    const configuration={};for(const field of fields){const v=d.configuration[field];if(typeof v!=='string'||v.length>8000)return reply({error:'Invalid configuration field.'},422,origin);configuration[field]=v;}
    // Configuration is data only. It never authorizes tools, account connections or execution.
    const q=new URLSearchParams({owner:'eq.'+owner,agent_id:'eq.'+d.agent,version:'eq.'+d.revision});
    const row={owner,agent_id:d.agent,version:d.revision+1,configuration,updated:new Date().toISOString()};
    const saved=d.revision===0?await rest('office_agents','',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(row)}):await rest('office_agents',q,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({version:row.version,configuration,updated:row.updated})});
    if(saved?.conflict||!Array.isArray(saved)||saved.length!==1)return reply({error:'Agent configuration changed. Reload.'},409,origin);
    return reply({version:row.version,configuration},200,origin);
   }
   if(!ID.test(d.run||'')||!Number.isInteger(d.revision)||d.revision<0)return reply({error:'Invalid project or version.'},422,origin);
   const prior=await latest(d.run);
   if((prior?.seq||0)!==d.revision)return reply({error:'Project changed. Reload.'},409,origin);
   let record,action;
   try{
    if(d.kind==='project.create'&&!prior){record=fresh(d.run,d.title);action='create';}
    else if(d.kind==='project.advance'&&prior){
     const p=validate(prior.snapshot),stage=steps[p.events.length];
     if(!stage||stage[0]!==d.stage)throw Error('Stage locked.');
     if(stage[1]==='Founder'&&d.confirmed!==true)throw Error('Founder confirmation required.');
     // These are manual evidence records, not claimed model execution or automated QA.
     record=advance(p,d.stage,d.value);action=d.stage;
    }else throw Error('Action unavailable.');
   }catch(e){return reply({error:e.message},422,origin)}
   const revision=d.revision+1;
   const saved=await rest('office_events','',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({owner,run:d.run,seq:revision,action,snapshot:record})});
   if(saved?.conflict||!Array.isArray(saved)||saved.length!==1)return reply({error:'Project changed. Reload.'},409,origin);
   return reply({revision,record},201,origin);
  }catch{return reply({error:'Private backend unavailable; reload before retrying.'},503,origin)}
 }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from './backend.mjs';
const OWNER='60bb3abc-1c89-4ae8-924d-91ba9b3dc5e0';
const OTHER='8774e4d1-44b2-4d15-8a90-7755b33662e7';
const email='mabishion@gmail.com',origin='https://office.example';
function fixture(){
 const events=[],agents=[];
 const fetcher=async (raw,opts={})=>{
  const u=new URL(raw),token=opts.headers.authorization;
  if(u.pathname==='/auth/v1/user'){
   if(token==='Bearer invalid')return new Response(null,{status:401});
   if(token==='Bearer other')return Response.json({id:OTHER,email:'another@example.org',email_confirmed_at:'yes'});
   if(token==='Bearer unconfirmed')return Response.json({id:OWNER,email});
   return Response.json({id:OWNER,email,email_confirmed_at:'yes'});
  }
  assert.equal(token,'Bearer secret');const rows=u.pathname.endsWith('office_events')?events:agents;
  const method=opts.method||'GET';
  if(method==='GET'){
   const filtered=rows.filter(x=>x.owner===u.searchParams.get('owner')?.slice(3)&&(!u.searchParams.has('run')||x.run===u.searchParams.get('run').slice(3))).sort((a,b)=>(b.seq||0)-(a.seq||0));
   return Response.json(filtered.slice(0,Number(u.searchParams.get('limit')||500)));
  }
  if(method==='POST'){
   const x=JSON.parse(opts.body);
   if(rows.some(y=>y.owner===x.owner&&(x.run?y.run===x.run&&y.seq===x.seq:y.agent_id===x.agent_id)))return new Response(null,{status:409});
   rows.push(x);return Response.json([x]);
  }
  if(method==='PATCH'){
   const x=rows.find(y=>y.owner===u.searchParams.get('owner').slice(3)&&y.agent_id===u.searchParams.get('agent_id').slice(3)&&y.version===Number(u.searchParams.get('version').slice(3)));
   if(!x)return Response.json([]);Object.assign(x,JSON.parse(opts.body));return Response.json([x]);
  }
  throw Error('unexpected');
 };
 const handle=createHandler({url:'https://db.example',serviceKey:'secret',publishableKey:'public',ownerEmail:email,allowedOrigin:origin,fetcher});
 const call=(d,token='valid',o=origin)=>handle(new Request('https://api.example',{method:d?'POST':'GET',headers:{...(token?{authorization:'Bearer '+token}:{}),'content-type':'application/json',origin:o},...(d?{body:JSON.stringify(d)}:{})}));
 return {call,events,agents};
}
test('anonymous, invalid identity, unconfirmed owner and other origins denied',async()=>{
 const {call,events}=fixture();
 assert.equal((await call(null,null)).status,401);
 assert.equal((await call(null,'invalid')).status,401);
 assert.equal((await call(null,'other')).status,403);
 assert.equal((await call(null,'unconfirmed')).status,403);
 assert.equal((await call(null,'valid','https://evil.example')).status,403);
 assert.equal(events.length,0);
});
test('create, reload, strict stage ordering and explicit owner decision',async()=>{
 const {call}=fixture();const run='fictional-test';
 assert.equal((await call({kind:'project.create',run,title:'Sample',revision:0})).status,201);
 assert.equal((await call({kind:'project.advance',run,revision:1,stage:'build',value:'no'})).status,422);
 assert.equal((await call({kind:'project.advance',run,revision:1,stage:'research',value:'fictional shortlist'})).status,201);
 assert.equal((await call({kind:'project.advance',run,revision:2,stage:'select',value:'pick'})).status,422);
 assert.equal((await call({kind:'project.advance',run,revision:2,stage:'select',value:'pick',confirmed:true})).status,201);
 const state=await (await call(null)).json();
 assert.equal(state.projects[0].revision,3);assert.equal(state.projects[0].record.events[1].stage,'select');
 assert.equal((await call({kind:'project.advance',run,revision:2,stage:'select',value:'again',confirmed:true})).status,409);
});
test('agent editor records versioned configuration, not permissions',async()=>{
 const {call,agents}=fixture();
 const config={prompt:'role',knowledge:'docs',model:'manual',tools:'none',subagents:'qa'};
 assert.equal((await call({kind:'agent.save',agent:'mickii',revision:0,configuration:config})).status,200);
 assert.equal((await call({kind:'agent.save',agent:'mickii',revision:0,configuration:config})).status,409);
 assert.equal((await call({kind:'agent.save',agent:'mickii',revision:1,configuration:{...config,prompt:'updated'}})).status,200);
 assert.equal(agents[0].version,2); assert.equal(agents[0].configuration.prompt,'updated');
});

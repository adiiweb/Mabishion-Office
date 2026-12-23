import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {once} from 'node:events';
test('loopback UI and model transport with a mock provider; denies cross-origin and unconfigured relay',async t=>{
 const mock=createServer((req,res)=>{let b='';req.on('data',x=>b+=x);req.on('end',()=>{const q=JSON.parse(b);assert.equal(req.url,'/v1/chat/completions');assert.equal(req.headers.authorization,'Bearer fake-test-key');assert.equal(q.stream,false);assert.equal(q.model,'mock');assert.equal(q.messages[0].content,'dummy');res.setHeader('content-type','application/json');res.end(JSON.stringify({choices:[{message:{content:'Draft from fixture'}}]}));})});
 mock.listen(0,'127.0.0.1');await once(mock,'listening');t.after(()=>mock.close());
 const port=18971, origin='http://127.0.0.1:'+port;
 const p=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),MODEL_CHAT_URL:'http://127.0.0.1:'+mock.address().port+'/v1/chat/completions',MODEL_API_KEY:'fake-test-key',DRAFT_RELAY_URL:''}});
 t.after(()=>p.kill());await new Promise((ok,fail)=>{const timer=setTimeout(()=>fail(Error('Server start timed out')),4000);p.stdout.once('data',()=>{clearTimeout(timer);ok()});p.once('error',fail);p.once('exit',c=>{clearTimeout(timer);fail(Error('Server quit '+c))});});
 const app=await fetch(origin);assert.equal(app.status,200);assert.match(await app.text(),/Product workflow/);
 const post=(route,body,source=origin)=>fetch(origin+route,{method:'POST',headers:{Origin:source,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await post('/api/model',{},'https://invalid.example')).status,403);
 assert.equal((await post('/api/model',{provider:'ollama',model:'demo:cloud',prompt:'Do not send'})).status,400);
 const model=await post('/api/model',{provider:'compatible',model:'mock',prompt:'dummy'});assert.equal(model.status,200);assert.equal((await model.json()).text,'Draft from fixture');
 assert.equal((await post('/api/draft',{})).status,409);
 assert.equal((await post('/api/publish',{})).status,404);
});

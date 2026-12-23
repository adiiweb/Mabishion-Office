import fs from 'node:fs';
const core=fs.readFileSync(new URL('./workflow.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
const tpl=fs.readFileSync(new URL('./index.template.html',import.meta.url),'utf8');
const key=process.env.SUPABASE_PUBLISHABLE_KEY||'__PUBLIC_KEY__';
if(key!=='__PUBLIC_KEY__'&&!/^(sb_publishable_[A-Za-z0-9_-]+|ey[A-Za-z0-9._-]+)$/.test(key))throw Error('Expected a publishable key');
fs.writeFileSync(new URL('./index.html',import.meta.url),tpl.replace('/* WORKFLOW_CORE */',()=>core).replace('__PUBLIC_KEY__',key));

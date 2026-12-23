import {readFile,writeFile} from 'node:fs/promises';
const core=(await readFile('workflow.mjs','utf8')).replace(/^export /gm,'');
const page=await readFile('page.html','utf8');
await writeFile('Mabishion-Workflow.html',page.replace('/* CORE_PLACEHOLDER */',()=>core));

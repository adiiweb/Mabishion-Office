import fs from 'node:fs';
const workflow=fs.readFileSync(new URL('./workflow.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
const backend=fs.readFileSync(new URL('./backend.mjs',import.meta.url),'utf8').replace(/^import[^\n]*\n/,'').replace(/^export /gm,'');
fs.writeFileSync(new URL('./office-api.ts',import.meta.url),workflow+'\n'+backend+'\nDeno.serve(createHandler({url:Deno.env.get("SUPABASE_URL"), serviceKey:Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),publishableKey:Deno.env.get("SUPABASE_ANON_KEY"),ownerEmail:"mabishion@gmail.com",allowedOrigin:Deno.env.get("OFFICE_ORIGIN")}));\n');

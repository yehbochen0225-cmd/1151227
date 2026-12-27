import {readFile,writeFile,mkdir} from 'node:fs/promises';
const [page,engine,client,api]=await Promise.all(['page.html','engine.js','client.js','api.js'].map(x=>readFile(new URL('../src/'+x,import.meta.url),'utf8')));
const html=page.replace('/*ENGINE*/',()=>engine).replace('/*CLIENT*/',()=>client);
await mkdir(new URL('../worker',import.meta.url),{recursive:true});
await writeFile(new URL('../worker/index.js',import.meta.url),engine+'\n'+api+'\nconst HTML='+JSON.stringify(html)+';\nexport default {async fetch(req,env){const url=new URL(req.url);if(url.pathname.startsWith("/api/"))return handleApi(req,env,url);if(req.method!=="GET"&&req.method!=="HEAD")return new Response("Method not allowed",{status:405});if(url.pathname==="/favicon.ico")return new Response(null,{status:204});return new Response(req.method==="HEAD"?null:HTML,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin"}})}};\n');
await mkdir(new URL('../gh',import.meta.url),{recursive:true});await writeFile(new URL('../gh/index.html',import.meta.url),html);
console.log('Compiled HTML '+Buffer.byteLength(html)+' bytes');

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import account from '../netlify/functions/account.mjs';
const origin='https://lucky-churros-8dfac9.netlify.app';
const req=(path,source=origin)=>new Request(origin+path,{method:'POST',headers:{origin:source,'Content-Type':'application/json'},body:'{}'});
assert.equal((await account(req('/api/me','https://example.org'))).status,403);
assert.equal((await account(req('/api/other'))).status,404);
const html=readFileSync('dist/index.html','utf8');
assert(!html.includes('RESEND_API_KEY')&&!html.includes('访问测试版'));
const code=readFileSync('production/test.cjs','utf8').replace('https://www.jobwinglobal.com',origin)
.replace('const r=await site.fetch(new Request','const r=await account(new Request')
.replace("let cookie=",`const mail=()=>global.fetch;
let cookie=`)
.replace('async function call(',`const send=mail();
global.fetch=async (url,options)=>{
 if(url==='https://api.resend.com/emails')return send(url,options);
 assert.equal(new URL(url).origin,'https://jobwin-global.edwardxcj.chatgpt.site');
 return site.fetch(new Request(url,options),{DB,RESEND_API_KEY:'mock'});
};
async function call(`);
Function('require','__dirname','account',code)(createRequire(import.meta.url),resolve('production'),account);

// Exercise the packaged account client in isolation with a fake store. No
// network, real accounts, job applications or personal records are used.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {legacyApplyKey,validApplyProfile} from '../accounts/applyProfile.mjs';
import account from '../netlify/functions/account.mjs';

const profile={role:'工程师',mode:'onsite',city:'成都',resumeId:'r1',intro:'Sample bio'};
const limits={resumeId:160,role:100,city:100,name:120,email:180,phone:60,web:300,
  availability:120,salary:120,authorization:180,intro:1200};
for(const [key,max] of Object.entries(limits)){
  assert(validApplyProfile({[key]:'x'.repeat(max)}));
  assert(!validApplyProfile({[key]:'x'.repeat(max+1)}));
}
for(const mode of ['','remote','hybrid','onsite'])assert(validApplyProfile({mode}));
const bad=[[],null,{email:1},{mode:'other'},{cv:'file'},{constructor:'test'},{intro:'a'.repeat(1201)}];
const origin='https://localhost';
globalThis.fetch=()=>{throw Error('Unexpected network request')};
for(const value of bad){
  for(const body of [{key:'applyProfile',value},{key:'notes',value:{[legacyApplyKey]:value}}]){
    const request=new Request(origin+'/api/save',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await account(request)).status,400);
  }
}

const html=readFileSync('dist/index.html','utf8');
const start=html.indexOf('const applyLimits ='),end=html.indexOf('function notifyChange()',start);
assert(start>0&&end>start);
const client=Function('document','window','button','init','fetch','setTimeout',
  html.slice(start,end)+'\nreturn startAccount().then(()=>({state,flush:()=>queue}));');
const node={classList:{add(){},remove(){}},setAttribute(){},after(){},append(){}};
const document={addEventListener(){},createElement:()=>node,querySelector:()=>node};
const window={addEventListener(){}};
async function open(owner,data,applyProfileV1){
  let rev=0;
  const writes=[];
  const fetch=async(route,opts)=>{
    if(route==='/api/me')return Response.json({owner,rev,data,applyProfileV1});
    const body=JSON.parse(opts.body);
    assert.equal(route,'/api/save');
    assert(owner);assert.equal(body.owner,owner);
    if(body.rev!==rev)return Response.json({},{status:409});
    if(!applyProfileV1)assert.equal(body.key,'notes');
    writes.push(body.key);
    if('value' in body)data[body.key]=body.value;
    else delete data[body.key];
    return Response.json({rev:++rev});
  };
  return {...await client(document,window,()=>{},()=>{},fetch,()=>{}),writes,conflict(){rev++}};
}
const guest=await open(undefined,{});
assert(await guest.state.writeApplyProfile(profile));
assert.deepEqual(guest.state.get('applyProfile'),profile);
assert.deepEqual(guest.writes,[]);
assert.deepEqual((await open(undefined,{})).state.get('applyProfile',{}),{});

for(const supported of [false,true]){
  const saved={notes:{question:'First answer'},resumeDraft:{version:2,items:[]}};
  const a=await open('A',saved,supported);
  for(const value of bad)assert.equal(await a.state.writeApplyProfile(value),false);
  assert.deepEqual(a.writes,[]);
  assert(await a.state.writeApplyProfile(profile));
  assert.deepEqual(a.writes,[supported?'applyProfile':'notes']);
  const b=await open('A',saved,supported);
  assert.deepEqual(b.state.get('applyProfile'),profile);
  assert.deepEqual(b.state.get('notes'),{question:'First answer'});
  assert(b.state.remove('notes'));await b.flush();
  const c=await open('A',saved,supported);
  assert.deepEqual(c.state.get('applyProfile'),profile);
  assert.deepEqual(c.state.get('notes',{}),{});
  assert(c.state.set('notes',{another:'Second answer'}));
  assert(await c.state.writeApplyProfile({}));
  assert.deepEqual(saved.notes,supported?{another:'Second answer'}:{another:'Second answer',[legacyApplyKey]:{}});
  assert.deepEqual(saved.resumeDraft,{version:2,items:[]});
  const d=await open('A',saved,supported);
  assert.deepEqual(d.state.get('applyProfile',{}),{});
  assert(await d.state.writeApplyProfile(profile));
  d.conflict();
  assert.equal(await d.state.writeApplyProfile({city:'北京'}),false);
  assert.deepEqual(d.state.get('applyProfile'),profile);
}
console.log('Quick apply profile validation, guest scope, legacy sync, clear and conflict handling passed');

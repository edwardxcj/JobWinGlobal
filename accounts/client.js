const sessionKey='jobwin-session';
let ticket=sessionStorage.getItem(sessionKey)||'',account=null,revision=0,busy=0,failed=false;
let queue=Promise.resolve();
async function api(route,payload={}){
  const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+ticket},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
  const v=await r.json();
  if(!r.ok){const e=new Error(v.error||'无法保存数据');e.code=r.status;throw e}
  return v;
}
const bar=document.createElement('div');
bar.className='account-bar';
const sync=document.createElement('span');sync.role='status';
function save(key,value){
  if(failed||!account)return false;
  if(key==='applyProfile'&&value!==undefined&&!validApplyProfile(value))return false;
  const snapshot=value===undefined?undefined:JSON.parse(JSON.stringify(value));
  let write={key,value:snapshot};
  if(account.owner&&!account.applyProfileV1&&(key==='applyProfile'||key==='notes')){
    const drafts=key==='notes'?snapshot:account.data.notes;
    const profile=key==='applyProfile'?snapshot:account.data.applyProfile;
    if(drafts!==undefined&&(!drafts||typeof drafts!=='object'||Array.isArray(drafts)))return false;
    const notes={...drafts};
    delete notes[legacyApplyKey];
    // Include an explicit empty value on clear, including when the Worker
    // has been upgraded since this tab opened.
    if(profile&&(key==='applyProfile'||Object.keys(profile).length))notes[legacyApplyKey]=profile;
    write={key:'notes',value:Object.keys(notes).length?notes:undefined};
  }
  if(key==='applyProfile'&&account.owner){
    const next={...account.data,[write.key]:write.value};
    if(write.key==='notes')delete next.applyProfile;
    if(new Blob([JSON.stringify(next)]).size>1800000)return false;
  }
  if(snapshot===undefined)delete account.data[key];else account.data[key]=snapshot;
  busy++;sync.textContent='正在同步…';
  queue=queue.then(async()=>{
    if(failed)return;
    revision=(await api('save',{...write,rev:revision})).rev;
  }).catch(e=>{
    failed=true;sync.textContent=(e.code?e.message:'连接中断')+' · 修改未同步，请保留输入并刷新';
    bar.classList.add('sync-error');
  }).finally(()=>{if(!--busy&&!failed)sync.textContent='已同步'});
  return true;
}
async function writeAccountValue(key,value){
  const previous=account.data[key];
  if(!save(key,value))return false;
  if(state.resumeScope==='guest')return true;
  await queue;
  if(!failed)return true;
  if(previous===undefined)delete account.data[key];
  else account.data[key]=previous;
  return false;
}
const state={
  get applicationOwner(){return account.owner&&account.verified?account.owner:'';},
  get resumeScope(){return account.owner||account.name?'account':'guest';},
  canStoreResumes(value){
    // Mirror the hosted profile limit before enqueuing a write. A rejected
    // write would otherwise stop all subsequent saves, including cleanup.
    return !account.owner||new Blob([JSON.stringify({...account.data,resumeDraft:value})]).size<=1800000;
  },
  writeResumes:value=>writeAccountValue('resumeDraft',value),
  writeApplyProfile:value=>writeAccountValue('applyProfile',value),
  get:(k,f)=>Object.hasOwn(account.data,k)?account.data[k]:f,set:save,remove:k=>save(k)};
let persistent=true;
window.addEventListener('beforeunload',e=>{if(busy||failed){e.preventDefault();e.returnValue=''}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function resetSession(){
  sessionStorage.removeItem(sessionKey);failed=false;busy=0;document.body.replaceChildren();location.reload();
}
function enter(v){
  account=v;revision=v.rev;ticket=v.token;sessionStorage.setItem(sessionKey,ticket);
  const who=document.createElement('strong');who.textContent=v.name;
  sync.textContent='已同步';
  const out=button('退出登录','secondary',async()=>{
    if(!confirm('退出当前账号？未保存的输入将丢失。'))return;
    out.disabled=true;await queue;
    try{await api('logout')}catch(e){if(e.code!==401){out.disabled=false;sync.textContent='退出失败，请检查连接后重试';return}}
    resetSession();
  });
  const refresh=button('重新同步','secondary',()=>{if(!busy&&confirm('载入账号最新记录？未保存的输入将丢失。')){failed=false;location.reload()}});
  bar.append(who,sync,refresh,out);
  document.querySelector('.site-header').after(bar);
  setInterval(async()=>{
    if(busy||document.hidden)return;
    try{
      const check=await api('check');
      if(check.rev!==revision&&!busy&&!failed)sync.textContent='其他窗口有更新，请重新同步';
    }catch(e){if(e.code===401&&!busy)resetSession()}
  },20000);
  init();
}
async function startAccount(){
  document.querySelector('.site-header').hidden=true;
  document.querySelector('.site-footer').hidden=true;
  function open(v){
    document.querySelector('.site-header').hidden=false;
    document.querySelector('.site-footer').hidden=false;
    enter(v);
  }
  if(ticket){
    try{return open(await api('me'))}catch(e){if(e.code===401)sessionStorage.removeItem(sessionKey)}
  }
  root.innerHTML='<section class="auth-card"><div class="auth-brand">JobWin 职得</div><h1>登录账号</h1><p>浏览全球职位，继续你的申请和面试练习。</p><form><label>用户名<input required autocomplete="username" minlength="3" maxlength="36" placeholder="3 至 36 位，支持中文、字母和数字"></label><label>密码<input required type="password" minlength="10" maxlength="128" autocomplete="current-password" placeholder="至少 10 个字符"></label><label hidden>确认密码<input type="password" autocomplete="new-password" placeholder="再次输入密码"></label><div role="alert"></div><button class="primary">登录</button></form><button class="switch-account">没有账号？创建账号</button><small>账号和记录存放在这台电脑的 JobWin 服务中。共用设备请在使用后退出。请妥善保存密码，当前不支持找回。</small></section>';
  const f=root.querySelector('form'),[name,pw,repeat]=f.querySelectorAll('input'),alert=f.querySelector('div'),submit=f.querySelector('button'),toggle=root.querySelector('.switch-account');
  let signup=false;
  toggle.onclick=()=>{
    signup=!signup;repeat.parentElement.hidden=!signup;repeat.required=signup;
    submit.textContent=signup?'注册并登录':'登录';root.querySelector('h1').textContent=signup?'创建账号':'登录账号';
    toggle.textContent=signup?'已有账号？去登录':'没有账号？创建账号';
    pw.autocomplete=signup?'new-password':'current-password';pw.value=repeat.value=alert.textContent='';
  };
  f.onsubmit=async e=>{
    e.preventDefault();
    if(signup&&pw.value!==repeat.value){alert.textContent='两次输入的密码不一致';return}
    submit.disabled=toggle.disabled=true;
    try{open(await api(signup?'register':'login',{name:name.value.trim(),password:pw.value}))}
    catch(err){alert.textContent=err.code?err.message:'无法连接，请检查账号服务是否运行';submit.disabled=toggle.disabled=false}
  };
}

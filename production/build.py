from pathlib import Path
import json, subprocess, sys, os
base=Path(__file__).resolve().parent
os.chdir(base)
subprocess.run([sys.executable,'build.py'],cwd=base.parent,check=True)
subprocess.run([sys.executable,'accounts/package.py'],cwd=base.parent,check=True)
Path('worker').mkdir(exist_ok=True)
s=Path('../accounts/account.html').read_text()
assert s.count('<!-- account-actions -->') == 1
s=s.replace('<!-- account-actions -->','<div class="account-bar" role="group" aria-label="账号操作"></div>')
a=s.index("const sessionKey='jobwin-session'")
b=s.index('function save(key,value)',a)
s=s[:a]+"""let account=null,revision=0,busy=0,failed=false;
let queue=Promise.resolve();
async function api(route,payload={}){
 const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,owner:account?.owner})});
 const v=await r.json();
 if(!r.ok){const e=new Error(v.error||'同步失败');e.code=r.status;throw e}
 return v;
}
const actions=document.querySelector('.header-actions .account-bar');
const bar=document.createElement('div');
bar.className='account-notice';
const sync=document.createElement('span');sync.setAttribute('role','status');
bar.append(sync);
document.querySelector('.site-header').after(bar);
let guestNotified=false;
function guestNotice(){
  if(guestNotified)return;
  guestNotified=true;
  bar.classList.add('guest-change');
  sync.textContent='访客记录仅保留在本页';
  setTimeout(()=>{bar.classList.remove('guest-change');sync.textContent=''},4500);
}
"""+s[b:]
s=s.replace("  busy++;sync", """  if(!account.owner){guestNotice();return true}
  busy++;sync""")
s=s[:s.index('function resetSession()')]+"""async function startAccount(){
 try{account=await api('me')}catch{root.textContent='暂时无法读取账号，请刷新重试。';return}
 unpackApplyProfile(account.data);
 revision=account.rev;
 const link=button(account.owner?'退出登录':'登录',account.owner?'account-logout':'account-login',async()=>{
   if(!account.owner)return showLogin();
   if(!confirmUI('退出当前账号？未同步的内容将丢失。'))return;
   link.disabled=true;await queue;
   try{await api('logout');if(location.hash.startsWith('#progress'))history.replaceState(null,'','/');notifyChange();failed=false;document.body.replaceChildren();location.reload()}
   catch{bar.classList.add('sync-error');sync.textContent='退出失败，请检查网络后重试';link.disabled=false}
 });
 window.addEventListener('storage',e=>{if(e.key==='jw-auth-change'&&!busy&&!failed)location.reload()});
 actions.append(link);
 if(!account.owner)actions.append(button('注册','primary account-register',()=>showLogin('register')));
 if(!account.owner){
   // Don't throw away a guest's search or unsaved work just to open sign-in.
   document.addEventListener('click',event=>{
     if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
     const target=event.target.closest('a[href="#progress"],a[href="#progress/favorite"]');
     if(!target||target.target==='_blank')return;
     event.preventDefault();
     showLogin('login',target.hash);
   });
 }
 await init();
 if(!account.owner)document.querySelector('.footer-inner span:last-child').textContent='访客记录仅保留在本页，登录后才可同步。';
}
"""+Path("login.js").read_text()+s[s.index('function renderNode(',a):]
s=s.replace('草稿已保存到当前账号。','草稿已更新。')
s=s.replace('  footer.textContent = persistent','  if(!account.owner){footer.textContent="访客记录仅保留在本页，登录后才可同步。";return}\n  footer.textContent = persistent')
s=s.replace('</head>','<style>'+Path('login.css').read_text()+'\n'+Path('../assets/nightAccount.css').read_text()+'</style></head>')
gate='  if (route === "progress") showProgress(mode);'
assert s.count(gate)==1
s=s.replace(gate,'''  if (route === "progress") {
    if(!account.owner){
      selectSection("home");
      showHome();
      showLogin();
      return;
    }
    showProgress(mode);
    if(account.configured&&!account.verified)root.append(button('验证邮箱，方便找回密码','secondary',()=>showLogin('verify')));
  }''')
assert '127.0.0.1:8765' not in s and '/Users/changjianxiong' not in s
profile=Path('../accounts/applyProfile.mjs').read_text().replace('export ','')
Path('worker/index.js').write_text("const page="+json.dumps(s,ensure_ascii=False)+";\n"+profile+"\n"+Path('handler.js').read_text())

from pathlib import Path
import json, subprocess, sys, os
base=Path(__file__).resolve().parent
os.chdir(base)
subprocess.run([sys.executable,'build.py'],cwd=base.parent,check=True)
subprocess.run([sys.executable,'accounts/package.py'],cwd=base.parent,check=True)
Path('worker').mkdir(exist_ok=True)
s=Path('../accounts/account.html').read_text()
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
const bar=document.createElement('div');
bar.className='account-bar';
const sync=document.createElement('span');sync.role='status';
"""+s[b:]
s=s.replace("  busy++;sync", """  if(!account.owner){bar.classList.add('guest-change');sync.textContent='访客记录仅保留在本页';return true}
  busy++;sync""")
s=s[:s.index('function resetSession()')]+"""async function startAccount(){
 try{account=await api('me')}catch{root.textContent='暂时无法读取账号，请刷新重试。';return}
 revision=account.rev;
 const link=button(account.owner?'退出登录':'登录',account.owner?'secondary':'primary',async()=>{
   if(!account.owner)return showLogin();
   if(!confirm('退出当前账号？未同步的内容将丢失。'))return;
   link.disabled=true;await queue;
   try{await api('logout');if(location.hash.startsWith('#progress'))history.replaceState(null,'','/');notifyChange();failed=false;document.body.replaceChildren();location.reload()}
   catch{bar.classList.add('sync-error');sync.textContent='退出失败，请检查网络后重试';link.disabled=false}
 });
 window.addEventListener('storage',e=>{if(e.key==='jw-auth-change'&&!busy&&!failed)location.reload()});
 bar.append(sync,link);
 if(!account.owner)bar.append(button('注册','secondary',()=>showLogin('register')));
 document.querySelector('.site-header').after(bar);
 await init();
 if(!account.owner)document.querySelector('.footer-inner span:last-child').textContent='访客记录仅保留在本页，登录后才可同步。';
}
"""+Path("login.js").read_text()+s[s.index('function renderNode(',a):]
s=s.replace('header class="site-header"', 'header class="site-header"').replace('草稿已保存到当前账号。','草稿已更新，请查看顶部同步状态。').replace('文件只在当前浏览器解析，不会上传。','文件只在浏览器解析。登录后手动保存草稿会同步简历文字到线上账号。')
s=s.replace('  footer.textContent = persistent','  if(!account.owner){footer.textContent="访客记录仅保留在本页，登录后才可同步。";return}\n  footer.textContent = persistent')
s=s.replace('</head>','<style>'+Path('login.css').read_text()+'</style></head>').replace('草稿已更新，请查看顶部同步状态。','草稿已更新。')
s=s.replace('  if (route === "progress") showProgress(mode);','''  if (route === "progress") {
    if(!account.owner){
      showHome();
      if(!document.querySelector('.jw-access'))showLogin();
      return;
    }
    showProgress(mode);
    if(account.configured&&!account.verified)root.append(button('验证邮箱，方便找回密码','secondary',()=>showLogin('verify')));
  }''')
assert '127.0.0.1:8765' not in s and '/Users/changjianxiong' not in s
Path('worker/index.js').write_text("const page="+json.dumps(s,ensure_ascii=False)+";\n"+Path('handler.js').read_text())

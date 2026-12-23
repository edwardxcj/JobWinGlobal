function notifyChange(){try{localStorage.setItem('jw-auth-change',String(Date.now()))}catch{}}
function showLogin(mode='login',destination=''){
 if(document.querySelector('.jw-access[open]'))return;
 const panel=document.createElement('dialog');
 panel.className='jw-access';
 panel.setAttribute('aria-describedby','access-hint');
 panel.setAttribute('aria-labelledby','access-title');
 let name='',pending=false;
 const finish=()=>{
   panel.remove();
   if(destination==='#progress'||destination==='#progress/favorite')history.pushState(null,'',destination);
   notifyChange();
   location.reload();
 };
 panel.oncancel=e=>{if(pending)e.preventDefault()};
 panel.onclose=()=>{
   panel.remove();
   if(!account.owner&&location.hash.split('/')[0]==='#progress'){
     history.replaceState(null,'',location.pathname+location.search+'#home');navigate();
   }
 };
 const icon=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 const eye=icon('M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0');
 const eyeOff=icon('M3 3l18 18M9 5.5Q16 3 22 12l-2.5 3.2M5.4 7.2L2 12q7 10 15 5M10 10a3 3 0 0 0 4 4');
 function secret(key,label,placeholder,existing=false){
   return '<div class="access-secret"><div class="access-caption"><label for="access-'+key+'">'+label+'</label></div>'+
     '<div class="access-input"><input id="access-'+key+'" name="'+key+'" type="password" required minlength="10" maxlength="128" autocomplete="'+(existing?'current-password':'new-password')+'" placeholder="'+placeholder+'"></div></div>';
 }
 function draw(step){
   const login=step==='login',bind=step==='verify',reset=step==='reset',mail=bind||reset;
   const title=login?'欢迎回来':bind?'验证邮箱':reset?'重设密码':'创建账号';
   const hint=login?'登录后可同步收藏、申请记录和学习进度。':bind?'验证后可通过这个邮箱找回密码。':reset?'请使用已验证的邮箱。重设后，所有设备都需要重新登录。':'在「我的进度」验证邮箱后可找回密码。';
   panel.innerHTML='<div class="brandline"><span>JobWin 职得</span></div><h1 id="access-title">'+title+'</h1><p id="access-hint">'+hint+'</p><form>'+
     (mail?'<label>邮箱<input name="email" required type="email" autocomplete="email" placeholder="请输入邮箱"></label>':
     '<label>用户名或邮箱<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="80" placeholder="请输入用户名或邮箱"></label>')+
     (bind?secret('current','当前密码','请输入当前密码',true):'')+
     (mail?'<div><label for="access-code">邮箱验证码</label><div class="access-code"><input id="access-code" name="code" required inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="one-time-code" placeholder="8 位验证码"><button type="button" class="plain request">获取验证码</button></div><div role="status"></div></div>':'')+
     (bind?'':secret('password',reset?'新密码':'密码',login?'请输入密码':'10 至 128 个字符',login)+
       (login?'':secret('repeat','确认密码','请再次输入密码')))+
     (mail||login?'':'<small>账号为 3–80 个字符，支持中英文、数字及 _ . @ + -<span>访客记录不会自动转入新账号。</span></small>')+
     '<div role="alert"></div><button class="primary">'+(login?'登录':bind?'验证并绑定':reset?'确认重设密码':'注册并登录')+'</button></form>';
   const f=panel.querySelector('form'),fields=f.elements,error=f.querySelector('[role=alert]');
   const brand=panel.querySelector('.brandline');
   const mark=document.querySelector('.site-header .brand img').cloneNode(false);
   mark.width=mark.height=30;
   brand.prepend(mark);
   const close=button('','plain close',()=>{if(!pending)panel.close()});
   close.innerHTML=icon('M6 6l12 12M18 6 6 18');
   close.setAttribute('aria-label','关闭');brand.append(close);
   const change=next=>{if(!pending){name=fields.username?.value||name;draw(next)}};
   for(const input of f.querySelectorAll('input[type="password"]')){
     const label=input.labels[0].textContent;
     const toggle=button('','plain access-reveal',()=>{
       input.type=input.type==='password'?'text':'password';
       refresh();
     });
     function refresh(){
       const hidden=input.type==='password';
       toggle.innerHTML=hidden?eye:eyeOff;
       toggle.setAttribute('aria-label',(hidden?'显示':'隐藏')+label);
     }
     refresh();
     toggle.setAttribute('aria-controls',input.id);
     input.after(toggle);
   }
   if(login&&account.configured)f.querySelector('.access-caption').append(button('忘记密码？','plain forgot',()=>change('reset')));
   if(!bind){
     const line=document.createElement('div');
     line.className='access-switch';
     line.append(login?'还没有账号？':reset?'':'已有账号？',
       button(login?'立即注册':reset?'返回登录':'直接登录','plain switch-account',()=>change(login?'register':'login')));
     panel.append(line);
   }
   panel.scrollTop=0;
   if(!panel.open&&window.matchMedia?.('(pointer: fine)').matches)(mail?fields.email:fields.username).autofocus=true;
   if(mail){
     const send=f.querySelector('.request');
     send.onclick=async()=>{
       if(!fields.email.reportValidity()||(bind&&!fields.current.reportValidity()))return;
       error.textContent='';send.disabled=true;
       try{
         await api('request',{email:fields.email.value,bind,password:fields.current?.value});
         f.querySelector('[role=status]').textContent=bind?'请查看邮箱，验证码 10 分钟内有效。':'如果邮箱已验证，你将收到 10 分钟内有效的验证码。';
         setTimeout(()=>send.disabled=false,60000);
       }catch(e){error.textContent=e.message;send.disabled=false}
     };
     fields.email.focus();
   }else{fields.username.value=name;fields.username.focus()}
   f.onsubmit=async e=>{
     e.preventDefault();if(pending)return;
     const password=fields.password?.value;
     if(!login&&!bind&&password!==fields.repeat.value){error.textContent='两次输入的密码不一致';return}
     name=fields.username?.value.trim();
     const payload={name,password,email:fields.email?.value,code:fields.code?.value};
     pending=true;error.textContent='';
     const submit=f.querySelector('.primary'),label=submit.textContent;
     for(const el of fields)el.disabled=true;
     submit.textContent='正在处理…';
     try{
       const result=await api(step,payload);
       if(reset){pending=false;notifyChange();draw('login');panel.querySelector('p').textContent='密码已重设，请用原账号和新密码登录。';return}
       if(!(await api('me')).owner)throw new Error();
       finish();
     }catch(err){
       pending=false;error.textContent=err.code?err.message:'请求未完成，请检查网络与浏览器 Cookie 设置。';
       for(const el of fields)el.disabled=false;
       submit.textContent=label;
     }
   };
 }
 const routeSignal=openRoute.controller?.signal;
 const leave=()=>panel.remove();
 routeSignal?.addEventListener('abort',leave,{once:true});
 panel.addEventListener('close',()=>routeSignal?.removeEventListener('abort',leave),{once:true});
 document.body.append(panel);draw(mode);panel.showModal();
}

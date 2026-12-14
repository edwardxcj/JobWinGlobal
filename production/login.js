function notifyChange(){try{localStorage.setItem('jw-auth-change',String(Date.now()))}catch{}}
function showLogin(mode='login'){
 const panel=document.createElement('dialog');
 panel.className='jw-access';
 panel.setAttribute('aria-labelledby','access-title');
 let name='',pending=false;
 const finish=()=>{panel.remove();notifyChange();location.reload()};
 panel.oncancel=e=>{if(pending)e.preventDefault()};
 panel.onclose=()=>{
   panel.remove();
   if(!account.owner&&location.hash.split('/')[0]==='#progress'){
     history.replaceState(null,'',location.pathname+location.search+'#home');navigate();
   }
 };
 const brand='<div class="brandline">JobWin 职得</div>';
 function draw(step){
   const login=step==='login',bind=step==='verify',reset=step==='reset',mail=bind||reset;
   const title=login?'欢迎回来':bind?'验证邮箱':reset?'重设密码':'创建账号';
   const hint=login?'登录后，继续查看收藏、申请记录和学习进度。':bind?'验证后可通过邮箱重设密码。':reset?'使用已验证的邮箱重设密码。所有设备都需要重新登录。':'注册后可在我的进度中验证邮箱，用于重设密码。';
   panel.innerHTML=brand+'<h1 id="access-title">'+title+'</h1><p>'+hint+'</p><form>'+
     (mail?'<label>邮箱<input name="email" required type="email" autocomplete="email" placeholder="请输入邮箱"></label>':'<label>用户名或邮箱<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="80" placeholder="请输入账号"></label>')+
     (bind?'<label>当前密码<input name="current" type="password" required maxlength="128" autocomplete="current-password"></label>':'')+
     (mail?'<button type="button" class="plain request">获取邮箱验证码</button><div role="status"></div><label>验证码<input name="code" required inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="one-time-code" placeholder="8 位验证码"></label>':'')+
     (bind?'':(
     '<label>'+(reset?'新密码':'密码')+'<input name="password" type="password" required minlength="10" maxlength="128" autocomplete="'+(login?'current-password':'new-password')+'" placeholder="'+(login?'请输入密码':'10 至 128 个字符')+'"></label>'+
     (login?'':'<label>确认密码<input name="repeat" type="password" required maxlength="128" autocomplete="new-password" placeholder="再次输入密码"></label>')+
     ''))+
     '<div class="options"><label class="check"><input type="checkbox" name="visible">显示密码</label></div>'+
     (mail||login?'':'<small>账号支持 3 至 80 位中英文、数字及 _ . @ + -。访客记录不会自动转入账号。</small>')+
     '<div role="alert"></div><button class="primary">'+(login?'登录':bind?'验证并绑定':reset?'确认重设密码':'注册并登录')+'</button></form>';
   const f=panel.querySelector('form'),fields=f.elements,error=f.querySelector('[role=alert]');
   const close=button('×','plain close',()=>{if(!pending)panel.close()});
   close.setAttribute('aria-label','关闭');panel.querySelector('.brandline').append(close);
   const change=next=>{if(!pending){name=fields.username?.value||name;draw(next)}};
   if(login&&account.configured)f.querySelector('.options').append(button('忘记密码？','plain forgot',()=>change('reset')));
   if(!bind)panel.append(button(login?'还没有账号？立即注册':'返回登录','plain switch-account',()=>change(login?'register':'login')));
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
   fields.visible.onchange=()=>{for(const el of [fields.current,fields.password,fields.repeat])if(el)el.type=fields.visible.checked?'text':'password'};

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
 document.body.append(panel);draw(mode);panel.showModal();
}

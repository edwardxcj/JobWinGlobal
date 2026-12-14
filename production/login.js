function notifyChange(){try{localStorage.setItem('jw-auth-change',String(Date.now()))}catch{}}
function showLogin(mode='login'){
 const panel=document.createElement('dialog');
 panel.className='jw-access';
 panel.setAttribute('aria-labelledby','access-title');
 let name='',pending=false;
 const finish=()=>{panel.remove();notifyChange();location.reload()};
 panel.oncancel=e=>{if(pending)e.preventDefault()};
 panel.onclose=()=>panel.remove();
 const brand='<div class="brandline">JobWin 职得</div>';
 function showCode(code,reset){
   panel.innerHTML=brand+'<h1 id="access-title">保存你的恢复码</h1><p>忘记密码时，用账号和此码重设密码。恢复码仅显示一次，请存入密码管理器，切勿分享。此前的恢复码已失效。</p><code></code><button class="plain copy">复制恢复码</button><button class="primary">'+(reset?'已保存，返回登录':'已保存，进入 JobWin')+'</button>';
   panel.querySelector('code').textContent=code;
   const copy=panel.querySelector('.copy');
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(code);copy.textContent='已复制'}catch{copy.textContent='请选中上方恢复码手动复制'}};
   panel.querySelector('.primary').onclick=()=>{if(reset){pending=false;notifyChange();draw('login')}else finish()};
   copy.focus();
 }
 function draw(step){
   const login=step==='login',reset=step==='reset';
   const title=login?'欢迎回来':reset?'重设密码':'创建账号';
   const hint=login?'登录后，继续查看收藏、申请记录和学习进度。':reset?'输入保存的一次性恢复码。重设后，所有设备都需要重新登录。':'在不同设备上管理求职进度。注册后请保存恢复码。';
   panel.innerHTML=brand+'<h1 id="access-title">'+title+'</h1><p>'+hint+'</p><form>'+
     '<label>用户名或邮箱<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="80" placeholder="请输入账号"></label>'+
     (reset?'<label>恢复码<input name="recovery" required autocomplete="off" spellcheck="false" placeholder="输入保存的 32 位恢复码"></label>':'')+
     '<label>'+(reset?'新密码':'密码')+'<input name="password" type="password" required minlength="10" maxlength="128" autocomplete="'+(login?'current-password':'new-password')+'" placeholder="'+(login?'请输入密码':'10 至 128 个字符')+'"></label>'+
     (login?'':'<label>确认密码<input name="repeat" type="password" required maxlength="128" autocomplete="new-password" placeholder="再次输入密码"></label>')+
     '<div class="options"><label class="check"><input type="checkbox" name="visible">显示密码</label></div>'+
     (login?'<label class="check"><input type="checkbox" name="rotate">登录时生成新恢复码，旧码将失效</label>':reset?'<small>没有恢复码？如果还记得密码，请返回登录并勾选生成新恢复码。邮箱仅用作账号名，无法接收重置邮件。</small>':'<small>账号支持 3 至 80 位中英文、数字及 _ . @ + -。邮箱仅作账号名。访客记录不会自动转入账号。</small>')+
     '<div role="alert"></div><button class="primary">'+(login?'登录':reset?'确认重设密码':'注册并登录')+'</button></form>';
   const f=panel.querySelector('form'),fields=f.elements,error=f.querySelector('[role=alert]');
   const close=button('×','plain close',()=>{if(!pending)panel.close()});
   close.setAttribute('aria-label','关闭');panel.querySelector('.brandline').append(close);
   const change=next=>{if(!pending){name=fields.username.value;draw(next)}};
   if(login)f.querySelector('.options').append(button('忘记密码？','plain forgot',()=>change('reset')));
   panel.append(button(login?'还没有账号？立即注册':'返回登录','plain switch-account',()=>change(login?'register':'login')));
   fields.username.value=name;
   fields.visible.onchange=()=>{for(const el of [fields.password,fields.repeat])if(el)el.type=fields.visible.checked?'text':'password'};
   fields.username.focus();
   f.onsubmit=async e=>{
     e.preventDefault();if(pending)return;
     const password=fields.password.value;
     if(!login&&password!==fields.repeat.value){error.textContent='两次输入的密码不一致';return}
     name=fields.username.value.trim();
     const payload={name,password,rotate:!!fields.rotate?.checked,code:fields.recovery?.value};
     pending=true;error.textContent='';
     const submit=f.querySelector('.primary'),label=submit.textContent;
     for(const el of fields)el.disabled=true;
     submit.textContent='正在处理…';
     try{
       const result=await api(step,payload);
       if(result.recovery)return showCode(result.recovery,reset);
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

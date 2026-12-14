function notifyChange(){try{localStorage.setItem('jw-auth-change',String(Date.now()))}catch{}}
function showLogin(){
  const panel=document.createElement('dialog');
  panel.setAttribute('aria-label','JobWin 账号');
  panel.style.cssText='border:0;padding:0;border-radius:24px;width:min(454px,94vw);max-height:92dvh;margin:auto';
  panel.innerHTML='<section class="auth-card" style="margin:0"><div class="auth-brand">JobWin 职得</div><h1>登录账号</h1><p>浏览全球职位，继续你的申请和面试练习。</p><form><label>账号（用户名或邮箱）<input required autocomplete="username" minlength="3" maxlength="80" placeholder="3 至 80 位，不含空格"></label><label>密码<input required type="password" minlength="10" maxlength="128" autocomplete="current-password" placeholder="至少 10 个字符"></label><label hidden>确认密码<input type="password" autocomplete="new-password" placeholder="再次输入密码"></label><div role="alert"></div><button class="primary">登录</button></form><button class="switch-account">没有账号？创建账号</button><small>邮箱仅作为账号名，不验证归属。访客记录不会转入账号。共用设备请在使用后退出。请妥善保存密码，当前不支持找回。</small><br></section>';
  const f=panel.querySelector('form'),[name,pw,repeat]=f.querySelectorAll('input'),alert=f.querySelector('div'),submit=f.querySelector('button'),toggle=panel.querySelector('.switch-account');
  const back=button('返回浏览','secondary',()=>panel.close());
  panel.querySelector('section').append(back);
  panel.onclose=()=>panel.remove();
  document.body.append(panel);panel.showModal();
  let signup=false;
  toggle.onclick=()=>{
    signup=!signup;repeat.parentElement.hidden=!signup;repeat.required=signup;
    submit.textContent=signup?'注册并登录':'登录';panel.querySelector('h1').textContent=signup?'创建账号':'登录账号';
    toggle.textContent=signup?'已有账号？去登录':'没有账号？创建账号';
    pw.autocomplete=signup?'new-password':'current-password';pw.value=repeat.value=alert.textContent='';
  };
  f.onsubmit=async e=>{
    e.preventDefault();
    if(signup&&pw.value!==repeat.value){alert.textContent='两次输入的密码不一致';return}
    submit.disabled=toggle.disabled=true;
    try{await api(signup?'register':'login',{name:name.value.trim(),password:pw.value});
      const v=await api('me');
      if(!v.owner)throw new Error();
      notifyChange();location.reload()
    }
    catch(err){alert.textContent=err.code?err.message:'登录未完成，请检查网络和浏览器 Cookie 设置';submit.disabled=toggle.disabled=false}
  };
}

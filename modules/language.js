import {studyEnglish, postingEnglish, postingChinese, contentQueue} from './contentLanguage.js';
import {localePractice, practicePatterns} from './localePractice.js';
import {localeResume, resumePatterns} from './localeResume.js';
import {localeJobs, jobsPatterns} from './localeJobs.js';

const common={
  '这段 AI 语音暂不可用，请在朗读设置中选择设备语音。':'This AI recording is unavailable. Choose a device voice in Voice settings.',
  '练习面试问答，跟读 AI 对话':'Listen and practice with AI voices',
  'AI 对话 · 美式英语':'AI voices · US English','AI 人声':'AI voices',
  '面试官和应聘者分别由两种 AI 人声朗读。':'Two AI voices play the interviewer and the candidate.',
  'AI 语音加载失败，请重试或在朗读设置里选择设备语音。':'Couldn’t load the audio. Try again or choose a device voice in Voice settings.',
  '面试问答':'Interview Q&A','面试主题':'Topic','全部主题':'All topics',
  '面试英语掌握进度':'Interview English progress','搜索中英文题目或回答':'Search questions & answers',
  '搜索面试英语':'Search Interview English','听问题':'Play question','听回答':'Play answer','听发音':'Listen',
  '示范回答':'Sample answer','例句':'Example','更多练习':'Show more','没有符合条件的练习。':'No exercises match these filters.',
  '先听问题，自己试答，再听示范回答，练习语气和停顿。':'Listen to the question, try your own answer, then compare your pacing and tone with the sample.',
  '自我介绍与动机':'Background & motivation','团队与沟通':'Teamwork & communication','项目与管理':'Projects & leadership',
  '产品与运营':'Product & operations','数据与分析':'Data & analytics','技术与研发':'Engineering',
  '市场与销售':'Marketing & sales','客户与服务':'Customer service','人力与求职':'HR & job logistics',
  '岗位要求译文':'Job requirements in English','招聘方原文':'Original posting',
  '译文仅供参考，分析和编辑仍使用原文。':'For reference only. The editor and matching tools use the original text.',
  '查看英文译文':'Read in English','收起英文译文':'Hide English translation',
  '以下是招聘方原文，可在下方查看英文译文。':'The editor contains the original posting. Expand the English translation below.',
  '跳至内容':'Skip to content','JobWin 职得首页':'JobWin home','主导航':'Main navigation',
  '首页':'Home','外企求职':'Global firms','中国企业':'Chinese firms','全球职位':'Global jobs',
  '简历中心':'Resume center','我的进度':'My progress','进度':'Progress','我的':'My',
  'JobWin 职得':'JobWin','进入题库':'Browse questions','我的收藏':'Saved',
  'JobWin 职得｜求职与面试训练':'JobWin | Job search and interview practice',
  '正在载入 JobWin 职得…':'Loading JobWin…','题库暂未载入':'Questions unavailable',
  '请重新打开 JobWin 职得本地体验版。':'Please reopen JobWin.',
  '中英双语面试训练':'English & Chinese interview practice',
  '下一场面试，':'Interview ','从容开口':'with confidence',
  '按目标企业和岗位选题，练习回答，打磨你的面试表达。':'Choose a role, practice your answers and refine your delivery.',
  '开始准备':'Start practicing','双语面试精练':'Bilingual drills','查看上次的题':'Resume practice',
  '选择求职方向':'Choose a career path','外企求职中心':'Global companies','中国企业求职中心':'Chinese companies',
  '部分题目和职位使用机器翻译，招聘要求以用人单位原文为准。':'Some questions and job listings use machine translation. Check the original posting for requirements.',
  '求职工具':'Career tools','面试英语':'Interview English','跟读例句，积累常用表达':'Practice useful phrases out loud',
  '制作简历，导出 PDF 和 Word':'Build and export a PDF or Word resume',
  '按国家找工作，跟进申请进度':'Explore jobs and track applications',
  '匹配职位':'Job matches','公务员招录':'Civil service jobs','我的申请':'My applications','邮箱回执':'Email receipts',
  '全球职位地图':'Global job map','岗位面试精讲':'Interview guide','面试练习':'Interview practice',
  '账号操作':'Account','登录':'Log in','注册':'Sign up','退出登录':'Log out','关闭':'Close',
  '访客记录仅保留在本页，登录后才可同步。':'Guest activity stays on this page. Log in to sync your progress.',
  '访客记录仅保留在本页':'Guest activity stays on this page.',
  '收藏、进度、申请记录和草稿仅保存在当前浏览器。':'Saved items, progress, applications and drafts stay in this browser.',
  '收藏、进度、申请记录和已保存的草稿随账号同步。':'Saved items, progress, applications and drafts sync with your account.',
  '浏览器当前限制了本地存储，记录仅保留到页面关闭。':'Storage is restricted. Your progress will be lost when you close this page.',
  '当前为本地体验版 · 记录由此浏览器共用':'Offline preview · Data is shared in this browser',
  '登录 / 注册 ↗':'Log in / Sign up ↗','首次使用请先双击「启动 JobWin 账号版.command」':'First, open “启动 JobWin 账号版.command”.',
  '登录账号':'Log in','用户名':'Username','用户名或邮箱':'Username or email','请输入用户名或邮箱':'Enter your username or email',
  '欢迎回来':'Welcome back','创建账号':'Create an account','验证邮箱':'Verify email','重设密码':'Reset password',
  '登录后可同步收藏、申请记录和学习进度。':'Log in to sync saved items, applications and progress.',
  '验证后可通过这个邮箱找回密码。':'Verify your email to enable password recovery.',
  '请使用已验证的邮箱。重设后，所有设备都需要重新登录。':'Use your verified email. After the reset, log in again on all devices.',
  '在「我的进度」验证邮箱后可找回密码。':'Verify your email in My progress to enable password recovery.',
  '邮箱':'Email','请输入邮箱':'Enter your email','邮箱验证码':'Email code','8 位验证码':'8-digit code','获取验证码':'Send code',
  '当前密码':'Current password','请输入当前密码':'Enter your current password',
  '密码':'Password','新密码':'New password','确认密码':'Confirm password','请输入密码':'Enter your password',
  '10 至 128 个字符':'10–128 characters','请再次输入密码':'Re-enter your password',
  '账号为 3–80 个字符，支持中英文、数字及 _ . @ + -':'Use 3–80 characters. Chinese characters, letters, numbers and _ . @ + - are allowed.',
  '访客记录不会自动转入新账号。':'Guest activity does not transfer automatically.',
  '验证并绑定':'Verify and link','确认重设密码':'Reset password','注册并登录':'Create account',
  '忘记密码？':'Forgot password?','还没有账号？':'New to JobWin?','已有账号？':'Already have an account?',
  '立即注册':'Sign up','返回登录':'Back to login','直接登录':'Log in','验证邮箱，方便找回密码':'Verify email for account recovery',
  '请查看邮箱，验证码 10 分钟内有效。':'Check your inbox. Your code expires in 10 minutes.',
  '如果邮箱已验证，你将收到 10 分钟内有效的验证码。':'If your email is verified, you’ll get a code valid for 10 minutes.',
  '两次输入的密码不一致':'Passwords do not match.','正在处理…':'Working…',
  '密码已重设，请用原账号和新密码登录。':'Password reset. Log in with your new password.',
  '请求未完成，请检查网络与浏览器 Cookie 设置。':'Check your connection and cookie settings, then try again.',
  '退出失败，请检查网络后重试':'Could not log out. Check your connection and try again.',
  '暂时无法读取账号，请刷新重试。':'Unable to load your account. Refresh to try again.',
  '邮件服务尚未启用':'Email service is unavailable.','请填写有效邮箱':'Enter a valid email address.',
  '请登录尚未绑定邮箱的账号':'Log in to an account without a linked email address.',
  '操作频繁，请十分钟后再试':'Too many requests. Try again in 10 minutes.',
  '验证码无效或已过期，请重新获取':'Invalid or expired code. Request a new one.',
  '当前密码不正确':'Incorrect current password.','邮件服务暂不可用，请稍后再试':'Email is unavailable. Try again later.',
  '无法绑定此邮箱，请换一个邮箱':'Cannot link this address. Try another email.',
  '密码应为 10 至 128 位':'Use 10–128 characters for your password.',
  '请输入有效账号和 10 至 128 位密码':'Enter a valid username and a password of 10–128 characters.',
  '尝试次数过多，请十分钟后再试':'Too many attempts. Try again in 10 minutes.',
  '账号已被使用，请登录或更换账号':'Account already exists. Log in or use another username.',
  '账号或密码错误':'Incorrect username or password.','请登录后重试':'Please log in and try again.',
  '其他窗口有更新，请刷新页面':'Another tab made changes. Refresh the page.',
  '账号空间不足，请精简内容':'Account storage is full. Reduce the amount of saved content.',
  '连接中断':'Connection lost','正在同步…':'Syncing…','同步失败':'Sync failed','已同步':'Synced',
  '确定清空企业职位收藏？公务员职位和招聘平台收藏将保留。':'Clear saved company jobs? Saved civil service posts and job sites will stay.',
  '已读取新文件。替换导入框中的原文？编辑器的栏目会先保留。':'Replace the import text with the new file? Your editor sections will stay.',
  '将此表中的回执、备注和原信链接保存到当前账号，替换之前的回执？':'Replace saved receipts with these receipts, notes and message links?',
  '删除当前账号保存的全部回执？原文件和邮箱不受影响。':'Delete all receipts saved to this account? Your files and email will stay untouched.',
  '退出当前账号？未同步的内容将丢失。':'Log out? Unsynced changes will be lost.',
};
const entries=Object.assign(Object.create(null),localePractice,localeJobs,localeResume,common);
const patterns=[
  [/^匹配 (\d+) 条练习$/,(_,n)=>n+' exercise'+(n==='1'?'':'s')],
  [/^(.+)｜JobWin 职得$/,(_,title)=>(entries[title]||title)+' | JobWin'],
  [/^(\d+) 道双语题$/,'$1 bilingual questions'],[/^(\d+) 道中文题$/,'$1 interview questions'],
  [/^(\d+) 道追问$/,'$1 follow-ups'],[/^已学 (\d+) 题$/,'$1 studied'],
  [/^(\d+) 个岗位方向 · 主问题均含精讲$/,'$1 career paths with answer guides'],
  [/^(显示|隐藏)(当前密码|新密码|确认密码|密码)$/,(_,action,field)=>(action==='显示'?'Show ':'Hide ')+entries[field].toLowerCase()],
  [/^(.+) · 修改未同步，请保留输入并刷新$/,(_,error)=>(entries[error]||error)+'. Changes have not synced. Copy your input before refreshing.'],
  [/^确定删除「(.+)」的(?:本机|账号)记录？此操作不会撤回官网申请。$/,'Delete the record for “$1”? This will not withdraw your application.'],
  ...resumePatterns,...jobsPatterns,...practicePatterns,
];
export function englishLabel(key){
  return typeof key==='string'?entries[key]||key:'';
}

const nav={home:'Home',interviews:'Interviews',foreign:'Global firms',chinese:'Chinese firms',recruitment:'Jobs',resume:'Resume'};
const excluded=[
  'script','style','noscript','textarea','[translate=no]','[contenteditable=true]',
  '.job-zh','.jw-app-notes','.jw-receipt-note','.rc-sheet','.rc-entry-info strong',
  '.ri-check small','.ri-remap>span','.rm-answer','.rm-prompt','.rm-translation','.rp-signal q','.ri-source-dialog pre',
  '.jw-tool-evidence blockquote','.ra-before','.ra-finding blockquote','.ra-answer','.ra-details pre',
  '.rp-excerpt','.rt-source blockquote','.rv-pair p','.rv-pair pre','.rm-source',
].join(',');
const attrs=['placeholder','title','aria-label','aria-valuetext','label','alt'];
const pref='jw-ui-language';

function translate(text,parent,attr){
  const key=text.trim();
  if(!key||key.length>1600)return text;
  if(attr==='aria-label'&&/ · (查看岗位|查询实时职位|刷新实时职位|重试查询|取消查询)$/.test(key)){
    return key.split(' · ').map(part=>entries[part]||postingEnglish(part,'company')||part).join(' · ');
  }
  if(!attr){
    if(key==='为此岗位优化简历'&&parent.closest('.live-row'))return 'Tailor resume';
    if(key==='下载 PDF'&&parent.id==='jw-resume-pdf')return 'PDF';
    if(parent.matches('.rc-tab'))return ({导入简历:'Import',编辑内容:'Edit',面试练习:'Practice',预览:'Preview'})[key]||entries[key]||text;
    if(key==='收藏'&&parent.matches('.wb-stat'))return 'Saved';
    if(parent.matches('.site-nav a'))return nav[parent.dataset.route]||text;
    if(parent.matches('.path-type'))return key==='Foreign Companies'?'Bilingual practice':'Interview practice';
    if(parent.matches('.atlas-label[data-iso]'))return parent.dataset.iso;
    if(parent.matches('.jw-app-company,.jw-resume-ref'))return text;
  }
  return lookup(text,key);
}
export function confirmUI(message){
  return window.confirm(document.documentElement.lang==='en'?lookup(message,message):message);
}
function lookup(text,key){
  if(!/[\u3400-\u9fff]/.test(key))return text;
  let result=entries[key];
  if(!result){
    for(const [re,replace] of patterns){
      if(!re.test(key))continue;
      result=key.replace(re,replace);
      if(result!==key)break;
    }
  }
  if(!result||result===key)return text;
  return text.replace(key,()=>result);
}

// A view-only layer shared by the static, account and offline builds.
// Keep each original on its own DOM node. Identical English labels may have
// different Chinese sources, and re-rendered nodes may have changed values.
export function installLanguage(){
  const control=document.getElementById('jw-language');
  if(!control)return;
  const label=control.querySelector('span');
  const originals=new WeakMap();
  let english=false;
  const queue=contentQueue(node=>apply(node));
  function localize(input,parent,node,attr){
    if(attr){
      const ui=english?translate(input,parent,attr):input;
      if(attr!=='aria-label'||!parent.matches('a,button'))return ui;
      const row=parent.closest('.live-row,.civil-card,tr');
      if(!row)return ui;
      const heading=row.querySelector('[data-jw-job=title]');
      const source=heading&&originals.get(heading.firstChild)?.['']?.source||heading?.textContent;
      if(!source||!ui.includes(source))return ui;
      const replacement=english?postingEnglish(source,'title'):heading.dataset.jwZh||postingChinese(source,'title');
      return replacement?ui.replace(source,()=>replacement):ui;
    }
    const key=input.trim();
    const kind=parent.dataset.jwJob;
    const direct=english?parent.dataset.jwEn:parent.dataset.jwZh;
    if(direct)return input.replace(key,()=>direct);
    if(kind){
      const label=english?postingEnglish(key,kind):postingChinese(key,kind);
      if(label)return input.replace(key,()=>label);
      const chinese=/[\u3400-\u9fff]/.test(key);
      if((english&&chinese)||(!english&&['title','description'].includes(kind)&&!chinese&&/[a-z]{3}/i.test(key))){
        const result=queue.request(node,key,input,english);
        if(result)return input.replace(key,()=>result);
      }
      return input;
    }
    if(!english)return input;
    const ui=translate(input,parent,attr);
    if(!/[\u3400-\u9fff]/.test(ui)||!parent.closest('[data-jw-study]'))return ui;
    const result=studyEnglish(key)||queue.request(node,key,input,true);
    return result?input.replace(key,()=>result):ui;
  }
  function apply(node,attr=''){
    const live=attr?node.getAttribute(attr):node.data;
    const saved=originals.get(node);
    const pair=saved?.[attr];
    if(!live||pair&&english===pair.en&&live===pair.output)return;
    const input=pair&&live===pair.output?pair.source:live;
    if(saved)delete saved[attr];
    const parent=attr?node:node.parentElement;
    if(!attr){
      queue.remove(node);
      if(parent.dataset.jwTranslation)delete parent.dataset.jwTranslation;
    }
    const output=localize(input,parent,node,attr);
    if(output!==live){
      if(attr)node.setAttribute(attr,output);
      else {
        // A native option with no value attribute uses its text as data.
        if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.value;
        node.data=output;
      }
    }
    if(output!==input){
      const record=saved||Object.create(null);
      record[attr]={source:input,output,en:english};
      originals.set(node,record);
    }
  }
  function visit(node){
    if(node.nodeType===3){if(node.data.trim())apply(node);return;}
    if(node.nodeType!==1||node.matches('script,style,noscript,[translate=no]'))return;
    for(const name of attrs)if(node.hasAttribute(name))apply(node,name);
    if(node.matches(excluded))return;
    for(const child of node.childNodes)visit(child);
  }
  const title=document.querySelector('title');
  const watcher=new MutationObserver(records=>{
    if(!control.isConnected)return;
    const changed=new Set();
    for(const {target,type,addedNodes} of records){
      if(!target.isConnected)continue;
      if(type==='childList'){
        for(const node of addedNodes)if(node.isConnected)changed.add(node);
      }else changed.add(target);
    }
    queue.prune();
    if(!changed.size)return;
    watcher.disconnect();
    try{
      for(const node of changed){
        if(!node.parentElement?.closest(excluded))visit(node);
      }
    }finally{watch();}
  });
  function watch(){
    watcher.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
    if(title)watcher.observe(title,{subtree:true,childList:true,characterData:true});
  }
  function setLanguage(en){
    watcher.disconnect();
    queue.reset();
    english=en;
    document.documentElement.lang=en?'en':'zh-CN';
    control.lang=en?'zh-CN':'en';
    control.title=en?'切换为中文':'Switch to English';
    control.setAttribute('aria-label',control.title);
    label.textContent=en?'中文':'EN';
    if(title)visit(title);
    visit(document.body);
    // After switching back, catch previously translated nodes reattached
    // by a cached view (e.g. a dialog or an expanded question).
    watch();
  }
  control.addEventListener('click',()=>{
    setLanguage(!english);
    try{const preferences=window.localStorage;preferences.setItem(pref,english?'en':'zh-CN');}catch{}
  });
  let initial;
  try{const preferences=window.localStorage;initial=preferences.getItem(pref);}catch{}
  setLanguage(initial!=='zh-CN');
}

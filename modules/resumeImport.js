// Import only what can be attributed to a field. The UI keeps the original
// separately and shows unmatched lines to the user before they save anything.
const sections={
  summary:'个人介绍|个人简介|个人概述|自我介绍|自我评价|简介|个人总结|个人优势|核心优势|职业概要|职业概述|职业总结|职业简介|profile|personal profile|summary|professional summary|career summary|executive summary|professional profile|about me|professional overview',
  experience:'工作经历|工作经验|工作背景|工作履历|实习经历|实习经验|职业经历|任职经历|工作与实习经历|工作及实习经历|社会实践|实践经历|校内经历|校园经历|工作|experience|professional experience|work experience|work history|employment|employment history|employment experience|relevant experience|career history|internships|internship experience|industry experience|professional background',
  projects:'项目经历|项目经验|项目|个人项目|主要项目|项目实践|科研经历|代表项目|实践项目|project|projects|project experience|selected projects|key projects|personal projects|research projects',
  education:'教育经历|教育背景|教育|学历|学习经历|学历背景|学习背景|education|education & training|education history|educational background|academic background|academic qualifications|qualifications',
  skills:'专业技能|核心技能|技能|技能专长|专业能力|个人技能|专业特长|专业知识|技能特长|技术栈|技能清单|技术能力|相关技能|技能与工具|skills|key skills|technical skills|professional skills|core skills|core competencies|skills and tools|tools|skills & interests|technical expertise',
  achievements:'荣誉与成果|主要成果|个人成果|成果|工作成果|项目成果|业绩|成就|荣誉奖项|获奖情况|奖项|获奖经历|获奖荣誉|所获荣誉|荣誉|奖项与荣誉|荣誉与奖项|achievements|key achievements|accomplishments|awards|awards & honors|honors and awards|honors|honours and awards|awards and honours',
  certificates:'职业资格|资质证书|资格证书|专业证书|证书|技能证书|证书与资质|相关证书|证书及荣誉|证书及技能|培训与证书|certifications|certificates|professional certifications|licenses and certifications|licences and certifications',
  languages:'语言|语言能力|外语能力|语言水平|语言技能|语言及水平|language|languages|language skills|language proficiency',
};
const labels={
  name:'姓名|名字|name|full name',
  target:'目标岗位|求职意向|求职岗位|求职目标|求职方向|目标职位|应聘岗位|应聘职位|意向岗位|意向职位|目标|target role|target position|job title|objective|career objective|desired role',
  city:'所在城市|城市|意向城市|居住地|现居地|现居|所在地|住址|地址|location|city|based in|address',
  email:'邮箱|电子邮箱|个人邮箱|邮件|电子邮件|email|e-mail',
  phone:'电话|联系电话|手机|手机号|手机号码|联系手机|phone|phone number|tel|telephone|mobile|cell',
  web:'主页|个人主页|作品集地址|作品集|个人网站|website|portfolio|linkedin|github|web',
  header:'个人简历|简历|求职简历|个人信息|基础信息|基本信息|个人资料|联系信息|联系方式|resume|résumé|curriculum vitae|cv|personal information|personal details|contact|contact information|contact details',
  extra:'性别|年龄|生日|出生日期|出生年月|民族|籍贯|证件号|身份证号|身份证号码|身份证|婚姻状况|政治面貌|微信|微信号|工作年限|期望薪资|gender|date of birth|dob|age|marital status|nationality',
  unknown:'个人爱好|兴趣爱好|兴趣|其他|其它|其他信息|推荐人|参考人|附加信息|hobbies|interests|references|additional information|referees|other',
};
const canon=s=>s.toLowerCase().replace(/&/g,'and').replace(/[\s·/|_-]/g,'');
const index=new Map();
for(const [key,names] of Object.entries({...sections,...labels})){
  for(const name of names.split('|'))index.set(canon(name),key);
}
const fieldLabel='公司名称|任职公司|公司|组织|学校名称|毕业院校|院校|学校|项目名称|company|organization|employer|school|university|project name|职位名称|职位|岗位|职务|担任角色|项目角色|角色|专业|学位|学历|职称|title|role|position|degree|major|起止时间|任职时间|工作时间|项目时间|时间|dates?';
const splitLabel=new RegExp('(?:^|[\\t |·,，;；])(?:'+
  Object.values({...sections,...labels}).join('|')+'|'+fieldLabel+')\\s*[:：]','gi');
const recordField=new RegExp('^(?:'+fieldLabel+')[：:]?$','i');
const recordKeys=new Set(['experience','education','projects']);
const item=(details='')=>({org:'',position:'',dates:'',details});
const bullet=/^(?:[-*•▪●◆○◦‣➢►✓▶–]|\d{1,2}[.)、](?!\d))\s*/;
const separator=/\s*(?:[|｜·•▪●◆]|\t+| {2,})\s*/;
const strip=s=>s.replace(/^[\s:：,，•·|;；—–-]+|[\s,，•·|;；—–-]+$/g,'');
const squash=s=>s.replace(/\s+/g,' ').trim();
function normalize(text){
  return text.replace(/\r\n?|\v|\f|\u2028|\u2029/g,'\n')
    .replace(/[\u00ad\u200b\u200e\u200f\ufeff]/g,'')
    .replace(/[\u00a0\u2000-\u200a\u202f\u3000]/g,' ')
    .replace(/[０-９Ａ-Ｚａ-ｚ＠＋｜．－]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))
    .replace(/ {2,}/g,'  ').replace(/\t+/g,'\t')
    .replace(/(?<!\p{Script=Han})(?:\p{Script=Han} ){2,}\p{Script=Han}(?!\p{Script=Han})/gu,s=>s.replaceAll(' ',''));
}
function heading(line){
  const s=line.replace(/^[#*•◆■▪▶\s]+|[*\s]+$/g,'').replace(/^(?:[一二三四五六七八九十]|\d{1,2})[、.)]\s*/,'');
  const direct=s.length<=72&&index.get(canon(s));
  if(direct)return {key:direct,rest:'',english:/^[a-z]/i.test(s)};
  const [,head,rest]=s.match(/^[【\[]([^】\]]{1,72})[】\]][\s:：]*(.*)$/)||
    s.match(/^([^:\t：]{1,72}?)\**[:：\t]\**\s*(.*)$/)||
    s.match(/^(姓名|目标岗位|求职意向|应聘岗位|所在城市|现居地|联系方式|联系电话|手机号码?|电子邮箱|邮箱|phone|tel|email|location|target role|name)\s+(.+)$/i)||
    s.match(/^(.{1,55}?)  +(.+)$/)||
    s.match(/^(.{1,35}?)\s+[-—–]\s+(.+)$/)||['',s,''];
  let key=head.length<=80&&index.get(canon(head));
  if(!key&&head.length<=80){
    const parts=head.split(/(?<=[\u3400-\u9fff])[\s/|(]*(?=[a-z])|(?<=[a-z])[\s/|(]*(?=[\u3400-\u9fff])/i);
    if(parts.length===2){
      const first=index.get(canon(parts[0]));
      if(first&&first===index.get(canon(parts[1].replace(/\)$/,''))))key=first;
    }
  }
  if(!key)return null;
  return {key,rest,english:/^[a-z]/i.test(head)};
}

// Limit all numeric runs so a malformed token cannot swallow a second field.
const dateYear='(?:19|20)\\d{2}', month='(?:0?[1-9]|1[0-2])';
const monthName='(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const endpoint='(?:'+monthName+'[ ,/-]{1,3}'+dateYear+'|'+month+'[/.\\-]'+dateYear+'|'+dateYear+
  '(?:\\s{0,2}(?:年(?:\\s{0,2}'+month+'\\s{0,2}月?)?|[./-]\\s{0,2}'+month+'(?:[./-]\\d{1,2})?))?)';
const dateRange=new RegExp('(?<!\\d)'+endpoint+'\\s*(?:[-‐‑‒–—−~～]{1,3}|至|到|to\\b|through\\b)\\s*(?:'+endpoint+'|present\\b|current(?:ly)?\\b|now\\b|today\\b|[至迄如]?今|现在|目前|在职)(?!\\d)','i');
const dateOnly=new RegExp('^'+endpoint+'$','i');
const orgPattern=/公司|集团|工作室|有限合伙|企业|事务所|研究所|研究院|银行|大学|学院|学校|中学|医院|平台|科技|中心|实验室|\b(?:university|academy|college|school|institute|inc|ltd|llc|co|corp|company|group|partners|solutions|studio|technologies|pty|labs|systems|bank|consulting)\b/i;
const rolePattern=/工程师|开发|经理|主管|运营|助理|设计师|专员|分析师|架构师|顾问|实习生|总监|主任|负责人|研究员|会计|策划|编辑|教师|销售|硕士|博士|学士|本科|大专|\b(?:manager|director|intern|developer|engineer|specialist|consultant|analyst|designer|lead|coordinator|assistant|founder|associate|architect|officer|supervisor|accountant|administrator|teacher|scientist|executive|researcher|sales|marketing|bachelor|master|[bm]\.?(?:s\.?c|a|s)|mba|ph\.?d)\b/i;
const narrative=/^(?:负责|通过|跟进|整理|改善|建立|搭建|支持|协调|梳理|开发了|维护|在|使用|协助|担任|参与|带领|主导|设计并|任职于|完成|实现|独立|项目描述|工作职责|主要职责|工作内容|项目内容|主修课程|课程|[•●-]|(?:I |led |built |managed |worked |created |developed |coordinated |implemented |improved |designed |handled |responsible |supported |delivered |achieved |collaborated |assisted |reduced |increased |completed |used |in \d|courses?:|coursework:|gpa[: ]))/i;
function titleLike(s){
  return s.length<=135&&!bullet.test(s)&&!narrative.test(s)&&!/[。！？!?；;%]/.test(s);
}
function extractDate(line){
  const s=line.replace(/^(?:起止时间|任职时间|工作时间|项目时间|时间|dates?)\s*[:：\t]\s*/i,'');
  const range=s.match(dateRange);
  if(range){
    const left=s.slice(0,range.index),right=s.slice(range.index+range[0].length);
    const wrapped=/[（(]$/.test(left)&&/^[)）]/.test(right);
    return [range[0],strip((wrapped?left.slice(0,-1):left)+'\t'+(wrapped?right.slice(1):right))];
  }
  if(dateOnly.test(s))return [s,''];
  const fields=s.split(separator);
  if(fields.length>1){
    if(dateOnly.test(fields.at(-1)))return [fields.pop(),fields.join('\t')];
    if(dateOnly.test(fields[0]))return [fields.shift(),fields.join('\t')];
  }
  return ['',line];
}
function implicitSection(line){
  if(line.length>180||!titleLike(line)||!dateRange.test(line)||!orgPattern.test(line)||line.includes('@'))return '';
  if(/大学|学院|中学|学校|\b(?:university|academy|college|school)\b/i.test(line)&&
     /硕士|学士|博士|本科|大专|主修|专业|\b(?:diploma|bachelor|master|[bm]\.?(?:s\.?c|a|s)|mba|ph\.?d)\b/i.test(line))return 'education';
  return rolePattern.test(line)?'experience':'';
}
function splitHeader(text,key){
  let fields=text.split(separator).filter(Boolean);
  if(fields.length===1){
    if(/\s+at\s+/i.test(text)){
      const [position,...rest]=text.split(/\s+at\s+/i);
      return {org:rest.join(' at '),position};
    }
    fields=text.split(/\s+[-–—/]\s+|\s*@\s+|[，,]\s+(?!Inc\b|Ltd\b|LLC\b|Co\b|Pty\b)/i);
    if(fields.length===1){
      const match=text.match(/^(.+(?:公司|集团|工作室|科技|事务所|银行|大学|学院|医院|学校|研究院))\s*(.+)$/);
      if(match&&!/有限公司$|有限责任公司$|集团$|大学$|学院$/.test(match[2])&&(rolePattern.test(match[2])||text.includes(' ')||key==='education'))fields=match.slice(1);
      else if(text.includes(' ')&&/[\u3400-\u9fff]/.test(text)){
        const [org,...rest]=text.split(' ');
        if(rolePattern.test(rest.join(' '))||rolePattern.test(org)&&orgPattern.test(rest.join(' ')))fields=[org,rest.join(' ')];
      }
    }
  }
  const first=fields.shift()||'';
  if(!fields.length){
    if(rolePattern.test(first)&&!orgPattern.test(first))return {position:first,org:''};
    return {org:first,position:''};
  }
  const second=fields.join(' · ');
  if(rolePattern.test(first)&&!orgPattern.test(first)&&(!rolePattern.test(second)||orgPattern.test(second)))
    return {org:second,position:first};
  return {org:first,position:second};
}
function details(lines){
  const output=[];
  let inPoint=false;
  for(const raw of lines){
    const line=squash(raw);
    const isPoint=bullet.test(line);
    const last=output.at(-1);
    // PDF line wraps should not create extra bullet points. Never collapse
    // numbered statements, headings or successive complete sentences.
    if(!isPoint&&last&&(last.length>42||inPoint||/[，,]$/.test(last))&&
      !/[.。;；?!？！:]$/.test(last)&&!narrative.test(line)&&!/^.{1,9}[:：]/.test(line)&&
      (/^[a-z\u3400-\u9fff]/.test(line)||/[-,，]$/.test(last))){
      const join=/[\u3400-\u9fff-]$/.test(last)||/^[\u3400-\u9fff]/.test(line)?'':' ';
      output[output.length-1]+=join+line;
    }else{
      output.push(line);
      inPoint=isPoint;
    }
  }
  return output.join('\n');
}

// Date columns may occur first, last or on either of the two lines around a
// title. Only start a new record when a heading or a distinct date supports it.
function records(lines,key){
  const result=[];
  let row=item(),body=[],metadata=[];
  function flush(){
    row.details=details([...metadata,...body]);
    if(row.org||row.position||row.dates||row.details)result.push(row);
    row=item();body=[];metadata=[];
  }
  const parts=lines.map(raw=>{
    const line=raw.trim();
    const inspect=line.length<=240&&!bullet.test(line)&&!narrative.test(line);
    let [dates,name]=inspect?extractDate(line):['',line];
    if(dates&&name&&!titleLike(name)){dates='';name=line;}
    const org=name.match(/^(?:公司名称|任职公司|公司|组织|学校名称|毕业院校|院校|学校|项目名称|company|organization|employer|school|university|project name)\s*[:：\t]\s*(.+)$/i);
    const job=name.match(/^(?:职位名称|职位|岗位|职务|担任角色|项目角色|角色|专业|学位|学历|职称|title|role|position|degree|major)\s*[:：\t]\s*(.+)$/i);
    const header=titleLike(name)&&!!name;
    const strong=header&&(separator.test(name)||orgPattern.test(name)||rolePattern.test(name));
    return {line,dates,name,org:org?.[1],job:job?.[1],header,strong};
  });
  for(let i=0;i<parts.length;i++){
    const {line,dates,name,org,job,header,strong}=parts[i];
    const next=parts[i+1];
    if(!body.length&&/^(?:工作地点|项目地点|location|所在城市|工作城市|公司地址)\s*[:：\t]/i.test(line)){
      metadata.push(line);
      continue;
    }
    if(org||job){
      if(body.length||org&&row.org||dates&&row.dates)flush();
      if(dates)row.dates=dates;
      if(org)row.org=org;
      if(job)row.position=[row.position,job].filter(Boolean).join(' · ');
      continue;
    }
    if(dates&&(row.dates||body.length))flush();
    const beforeDate=!dates&&header&&!!next?.dates&&(!next.name||strong);
    const beforeJob=!dates&&header&&next?.strong&&!!parts[i+2]?.dates&&!next.dates&&
      !parts[i+2].name&&line.length<=50&&(!row.org||body.length||row.dates);
    const hasTitle=!!(row.org||row.position);
    const pair=header&&next?.header&&next.strong&&!next.dates&&!body.length&&!hasTitle;
    const incomplete=!!row.dates&&(!row.org||!row.position)&&!body.length&&line.length<=45&&
      (!hasTitle||key==='education'||key==='projects'&&rolePattern.test(name)||!row.org);
    const likely=header&&(dates||beforeDate||beforeJob||pair||strong||incomplete);
    if(likely&&body.length&&(beforeDate||beforeJob||separator.test(name)||orgPattern.test(name)&&next?.strong))flush();
    if(dates)row.dates=dates;
    if(!name)continue;
    if(likely&&!body.length){
      const fields=splitHeader(name,key);
      if(fields.org&&fields.position&&(row.org||row.position)){
        if(dates)row.dates='';
        flush();row.dates=dates;
      }
      if(!row.org&&!row.position){Object.assign(row,fields);continue;}
      if(!row.position&&(!orgPattern.test(name)||fields.position)){row.position=name;continue;}
      if(!row.org&&!fields.position){row.org=name;continue;}
      if(strong&&orgPattern.test(name)&&row.org){
        if(dates)row.dates='';
        flush();Object.assign(row,fields,{dates});continue;
      }
    }
    body.push(dates?name:line);
  }
  flush();
  return result;
}

const email=/[a-z\d._%+-]{1,80}@[a-z\d.-]{1,100}\.[a-z]{2,24}/gi;
const url=/(?:https?:\/\/|www\.|(?:linkedin|github|gitee|behance|dribbble)\.(?:com|net)\/)[^\s•·|，,；;]+/gi;
const phone=/(?<![\d.])(?:\+\s*)?(?:\(?\d[\d() .-]{5,23}\d)(?!\d)/g;
const phoneLike=s=>{
  const digits=s.replace(/\D/g,'');
  return digits.length>=7&&digits.length<=15&&!dateRange.test(s)&&!dateOnly.test(s)&&
    !/^(?:19|20)\d{2}[- .]?[01]?\d[- .]?[0-3]?\d$/.test(s)&&!/^(\d{4}-){2}\d{4}$/.test(s)&&
    !/^(?:(?:19|20)\d{2}(?:[01]\d){0,2}){2}$/.test(digits);
};
const cityLike=s=>/^(?:北京|上海|杭州|深圳|广州|天津|成都|重庆|南京|武汉|苏州|西安|香港|台北|厦门|宁波|长沙|青岛|郑州|合肥|佛山|东莞|无锡|大连|济南|福州|沈阳|昆明|珠海|南昌|哈尔滨|石家庄|长春|南宁|贵阳|太原|温州|乌鲁木齐|海口|中山|澳门|新加坡|悉尼|墨尔本|纽约|伦敦|多伦多|温哥华|东京|[\u3400-\u9fff]{2,10}市|(?:shanghai|beijing|shenzhen|hangzhou|guangzhou|wuhan|hong kong|taipei|chengdu|suzhou|nanjing|sydney|melbourne|london|brisbane|perth|adelaide|singapore|tokyo|new york|san francisco|los angeles|boston|seattle|vancouver|toronto|auckland|paris|berlin)(?:[,\s]+[a-z .]{2,22})?)$/i.test(s);
const nameLike=s=>!rolePattern.test(s)&&!orgPattern.test(s)&&!narrative.test(s)&&(
  /^\p{Script=Han}{2,4}$/u.test(s)&&!/求职|简历|经验|在读|在职|共青|党员|技能|已婚|未婚|本科|应届|全职|兼职|男$|女$|资料|申请|联系/.test(s)||
  /^(?:[\p{Lu}][\p{L}'’-]{0,24}\.?\s+){1,3}[\p{Lu}][\p{L}'’-]{0,24}$/u.test(s));
function contactLine(source,key,contact,unassigned,nearTop,hasContact,explicit){
  function put(field,value){
    let s=squash(strip(value));
    if(field==='name'&&/^\p{Script=Han} \p{Script=Han}$/u.test(s))s=s.replace(' ','');
    if(!s)return;
    if(s.length>({name:70,phone:60,web:400}[field]||160)){unassigned.push(s);return;}
    // A labeled target or name overrides a previous guess. Keep both visible.
    if(key===field&&!explicit.has(field)){
      if(contact[field]&&contact[field]!==s)unassigned.push(contact[field]);
      explicit.add(field);
      contact[field]=s;
    }else if(!contact[field])contact[field]=s;
    else if(contact[field]!==s)unassigned.push(s);
  }
  const parts=source.split(separator).filter(Boolean);
  for(const text of parts){
    let s=text.trim();
    if(!s)continue;
    if(s.length>450){unassigned.push(s);continue;}
    const found=[];
    const take=(field,pattern,check=()=>true)=>{
      s=s.replace(pattern,value=>{
        if(!check(value))return value;
        found.push(field);
        put(field,value);
        return ' | ';
      });
    };
    take('email',email);
    take('web',url);
    take('phone',phone,phoneLike);
    for(const word of s.split('|')){
      const token=strip(word).replace(/^\/\s+|\s+\/$/g,'');
      if(!token)continue;
      if(/^(?:personal|contact|telephone|phone|mobile|tel|email|linkedin|github|e-mail|cell|web|portfolio|mailto|电话|邮箱|邮件|手机|网址|个人主页)[:：]?$/i.test(token)&&found.length)continue;
      if(key&&key!=='header'&&!found.includes(key)&&!['email','phone'].includes(key))put(key,token);
      else if(cityLike(token))put('city',token);
      else if(nearTop&&!contact.name&&hasContact&&nameLike(token.replace(/^(\p{Script=Han}) (\p{Script=Han})$/u,'$1$2')))put('name',token);
      else if(nearTop&&!contact.target&&titleLike(token)&&rolePattern.test(token)&&
        !/本科|硕士|学士|博士|大专|\b(?:ba|bs|bsc|mba|msc|phd|bachelor|master)\b/i.test(token))put('target',token);
      else if(nearTop&&!contact.city&&found.length&&/^[A-Z][a-zA-Z .'-]{1,30},\s*[A-Z][a-zA-Z .'-]{1,25}$/.test(token))put('city',token);
      else unassigned.push(token);
    }
  }
}

export function parseResume(text){
  const result={
    contact:{name:'',target:'',city:'',phone:'',email:'',web:''},
    groups:Object.fromEntries(Object.keys(sections).map(k=>[k,[]])),
    language:'zh',unassigned:[],warnings:[]
  };
  const {contact,groups,unassigned,warnings}=result;
  const source=normalize(String(text??''));
  const lines=[];
  for(const raw of source.split('\n')){
    const line=raw.trim();
    if(!line||/^[-─━═=_•· \t]{3,}$/.test(line))continue;
    if(line.length>650||bullet.test(line)||narrative.test(line)){lines.push(line);continue;}
    // A row from a Word table may contain several label/value pairs.
    const pieces=line.split(/\t/);
    if(pieces.length>1&&pieces.some(p=>heading(p)||recordField.test(p))){
      let merged='';
      for(const p of pieces){
        if(merged&&(heading(p)||recordField.test(p))){lines.push(merged);merged='';}
        merged+=(merged?'\t':'')+p;
      }
      if(merged)lines.push(merged);
      continue;
    }
    let from=0;
    for(const match of line.matchAll(splitLabel)){
      if(match.index>from){
        lines.push(line.slice(from,match.index).trim().replace(/[|·]$/,'').trim());
        from=match.index+1;
      }
    }
    lines.push(line.slice(from).trim());
  }
  let current='',pending='',buffer=[],english=0,chinese=0,first=true,inferred=false;
  const explicit=new Set();
  const hint=lines.slice(0,12).join('\n');
  const hasContact=/[@]|(?:\d[ ()-]?){7}|姓名|求职|邮箱|教育|工作|技能|联系方式|简历|\b(?:cv|resume|profile|experience|education|skills|email|contact|summary)\b/i.test(hint);
  function flush(){
    if(buffer.length){
      if(recordKeys.has(current))groups[current].push(...records(buffer,current));
      else if(Object.hasOwn(groups,current)){
        if(!groups[current].length)groups[current].push(item());
        const row=groups[current][0];
        row.details=[row.details,details(buffer)].filter(Boolean).join('\n');
      }else unassigned.push(...buffer);
    }
    buffer=[];
  }
  for(let i=0;i<lines.length;i++){
    let line=lines[i];
    // Job details and location labels within an entry describe that job.
    // They should not overwrite the applicant's target title or city.
    if((current==='education'&&/^学历[:：\t]/.test(line))||
      (recordKeys.has(current)&&/^(?:job title|工作地点|项目地点|location|所在城市|工作城市|公司地址|工作成果|项目成果)\s*[:：\t]/i.test(line))){
      buffer.push(line.replace(/^job title/i,'Title'));
      continue;
    }
    const h=heading(line);
    if(h?.key==='extra'){
      unassigned.push(line);
      pending='';
      continue;
    }
    if(h){
      flush();pending='';inferred=false;
      current=h.key;
      line=h.rest.trim();
      if(Object.hasOwn(groups,current)){
        first=false;
        if(h.english)english++;else chinese++;
        if(line)buffer.push(line);
        continue;
      }
      if(current==='unknown'){
        unassigned.push(lines[i]);
        continue;
      }
      if(current!=='header')pending=current;
      current='header';
      if(!line)continue;
    }
    if(current==='unknown'){unassigned.push(line);continue;}
    if((inferred||!current||current==='header')&&!pending){
      const inferredKey=implicitSection(line);
      if(inferredKey){
        if(!inferred&&!warnings.length)warnings.push('部分经历缺少小标题，已按日期及单位名称归类，请核对。');
        if(current!==inferredKey)flush();
        current=inferredKey;inferred=true;first=false;
      }
    }
    if(!current||current==='header'){
      contactLine(line,pending,contact,unassigned,first&&i<9,hasContact,explicit);
      pending='';
      continue;
    }
    buffer.push(line);
  }
  flush();
  // Keep extreme or malformed pasted data from creating thousands of DOM
  // controls. Overflow remains recoverable as text in the review panel.
  for(const key of recordKeys){
    const rows=groups[key];
    if(rows.length>75){
      unassigned.push(rows.splice(75).map(r=>[r.org,r.position,r.dates,r.details].filter(Boolean).join('\t')).join('\n'));
      warnings.push('某一栏目识别出超过 75 段经历，多出的内容已单独列出。');
    }
  }
  if(unassigned.length>100)unassigned.push(unassigned.splice(99).join('\n'));
  const han=source.match(/[\u3400-\u9fff]/g)?.length||0,latin=source.match(/[a-z]/gi)?.length||0;
  if(english>chinese||english===chinese&&latin>han*2)result.language='en';
  if(unassigned.length)warnings.push('有些文字还没归入简历，请对照原文选择合适的栏目。');
  if(!Object.values(groups).some(list=>list.length)&&source.trim())warnings.push('未能识别正文栏目。请在经历和技能前加上工作经历、教育背景或 Skills 等独立小标题。');
  return result;
}

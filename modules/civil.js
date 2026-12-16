import { postingEnglish } from './contentLanguage.js';
// Official recruitment tables are separate from company vacancies and map totals.
const number=n=>n.toLocaleString('zh-CN');
const normalize=s=>String(s||'').normalize('NFKC').toLowerCase();
const date=s=>s.slice(0,10).replaceAll('-','/')+' '+s.slice(11,16);
function item(tag,style,text){
  const node=document.createElement(tag);
  if(style)node.className=style;
  if(text!==undefined)node.textContent=text;
  return node;
}
function posting(tag,style,field,text){
  const node=item(tag,style,text);
  node.dataset.jwJob=field;
  return node;
}
function button(label,run){
  const b=item('button','jw-tool-button jw-tool-button--secondary',label);
  b.type='button';
  b.addEventListener('click',run);
  return b;
}
function external(label,href){
  const a=item('a','live-link',label+' ↗');
  a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';
  return a;
}
async function get(url,signal){
  const response=await fetch(url,{credentials:'omit',signal});
  if(!response.ok)throw Error('Missing table');
  return response;
}
async function loadTable(batch,signal){
  const inline=document.getElementById('civil-'+batch.key);
  let table;
  if(inline?.dataset.file){
    table=await (await get('data/civil/'+inline.dataset.file,signal)).json();
  }else{
    // The offline preview contains the same table, gzipped to keep the file small.
    const encoded=inline?.textContent||(await (await get('data/civil/'+batch.key+'.b64',signal)).text());
    const raw=Uint8Array.from(atob(encoded.trim()),c=>c.charCodeAt(0));
    const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
    table=await new Response(stream).json();
  }
  return table.rows.map(row=>Object.fromEntries(table.fields.map((k,i)=>[k,row[i]])));
}
async function loadRows(batch,signal){
  const rows=batch.listings||await loadTable(batch,signal);
  if(rows.length!==batch.count)throw Error('Incomplete table');
  return rows.map(row=>{
    const r={...row};
    r.id=['civil',batch.key,r.departmentCode,r.code].join(':');
    r.text=normalize([r.department,r.unit,r.code,r.departmentCode,r.location,r.name,r.kind,r.description,r.remarks].join(' '));
    r.study=normalize(r.major);
    return r;
  });
}

export async function createCivilPanel(panel,state,saved,signal,route,tailor){
  const picker=item('div','civil-batches');
  picker.setAttribute('role','group');picker.setAttribute('aria-label','招录批次');
  const header=item('div','civil-overview'),content=item('div','civil-content');
  const status=item('p','civil-status','正在读取招录批次…');
  status.setAttribute('role','status');
  panel.replaceChildren(picker,header,status,content);
  let batches,version=0,active,delay,expiry;
  const accepting=r=>Date.now()<Date.parse(r.end);
  function updateTime(){
    const entries=active.listings||[active];
    const remaining=entries.filter(accepting);
    const flag=header.querySelector('.civil-flag');
    flag.textContent=!remaining.length?'报名已结束':active.listings?remaining.length+' 个职位报名中':
      Date.now()<Date.parse(active.start)?'报名未开始':'报名期内';
    flag.classList.toggle('civil-open',!!remaining.length&&(!active.start||Date.now()>=Date.parse(active.start)));
    for(const link of content.querySelectorAll('[data-until]')){
      link.textContent=Date.now()<Date.parse(link.dataset.until)?'查看公告与申请方式 ↗':'报名已结束 · 查看公告 ↗';
    }
    clearTimeout(expiry);
    const times=entries.flatMap(r=>[Date.parse(r.start),Date.parse(r.end)]).filter(t=>t>Date.now());
    if(times.length)expiry=setTimeout(updateTime,Math.min(2147483647,Math.min(...times)-Date.now()+50));
  }
  async function init(){
    try{
      const embedded=document.getElementById('data-civil');
      batches=embedded?JSON.parse(embedded.textContent):await (await get('data/civil/index.json',signal)).json();
      picker.replaceChildren(...batches.map(batch=>{
        const control=button(batch.label,()=>choose(batch));
        control.dataset.batch=batch.key;
        return control;
      }));
      await choose(batches.find(b=>b.key===route)||batches[0]);
    }catch{
      if(!signal?.aborted)status.replaceChildren('暂时无法读取招录批次。',button('重试',init));
    }
  }
  async function choose(batch){
    const stamp=++version;
    clearTimeout(delay);
    active=batch;
    for(const b of picker.children)b.setAttribute('aria-pressed',String(b.dataset.batch===batch.key));
    const title=item('div','civil-intro');
    title.append(item('span','civil-flag'),item('h2','',batch.title));
    const meta=item('div','civil-meta');
    if(batch.listings)meta.append(item('span','','各岗位单独申请，截止时间按香港时间显示。公告未列明招聘人数。'));
    else meta.append(item('strong','',number(batch.count)+' 个职位  ·  招录 '+number(batch.seats)+' 人'),
      item('span','','报名时间（北京时间） '+date(batch.start)+' 至 '+date(batch.end)));
    const sources=item('div','civil-links');
    if(batch.notice)sources.append(external('官方公告',batch.notice));
    sources.append(external(batch.sourceLabel,batch.source));
    const link=item('a','live-link','本批次链接');
    link.href='#recruitment/civil/'+batch.key;
    sources.append(link);
    header.replaceChildren(title,meta,sources,item('p','civil-notes',
      (batch.listings?'':'本批次单独统计，不计入可申请职位。')+(batch.note||'含参照公务员法管理的职位，完整报考条件见招考简章。')));
    content.replaceChildren();
    updateTime();
    status.textContent='正在读取 '+batch.label+' 职位表…';
    try{
      const rows=await loadRows(batch,signal);
      if(stamp!==version||signal?.aborted)return;
      show(rows);
    }catch{
      if(stamp===version&&!signal?.aborted)status.replaceChildren('未能加载职位表，可查看上方原表或重试。',button('重试',()=>choose(batch)));
    }
  }
  function show(rows){
    const form=item('div','civil-filters');
    function field(label,key,placeholder){
      const wrap=item('label','jw-tool-field');
      const control=item(placeholder?'input':'select');
      if(placeholder){
        control.type='search';control.placeholder=placeholder;control.maxLength=100;
      }else{
        const values=[...new Set(rows.map(r=>r[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
        control.add(new Option('不限',''));
        for(const v of values)control.add(new Option(v,v));
      }
      control.id='civil-'+key;
      control.setAttribute('aria-label',label);
      wrap.append(item('span','',label),control);
      form.append(wrap);
      return control;
    }
    const keyword=field('职位或机关','query','职位、部门、城市或代码');
    const degree=field('专业要求','study','专业名称或专业代码');
    const region=field('工作地区','region');
    const education=field('学历要求（原文）','education');
    const kind=field('职位类别','kind');
    const only=item('input');only.type='checkbox';only.id='civil-saved';
    const onlyLabel=item('label','jw-tool-check');onlyLabel.append(only,'只看本批次收藏');
    const notice=item('span','civil-notes');notice.setAttribute('role','status');
    const clear=button('清除筛选',()=>{
      for(const c of [keyword,degree,region,education,kind])c.value='';
      only.checked=false;filter();keyword.focus();
    });
    const toolbar=item('div','civil-toolbar');
    toolbar.append(onlyLabel,clear,notice);
    const list=item('div','civil-results');
    const pages=item('div','live-pagination');
    const count=item('h3','civil-total');
    count.tabIndex=-1;
    content.append(form,toolbar,count,list,pages);
    let matches=[],page=0;
    const pageSize=25;
    function card(r){
      const article=item('article','civil-card');
      const head=item('div','civil-cardhead');
      const body=item('div');
      const unit=item('p','civil-unit');
      for(const name of new Set([r.department,r.unit].filter(Boolean))){
        if(unit.childNodes.length)unit.append(' · ');
        unit.append(posting('span','','company',name));
      }
      body.append(posting('h3','','title',r.name),unit);
      const favorite=button('',()=>{
        if(saved.has(r.id))saved.delete(r.id);else saved.add(r.id);
        const ok=state.set('savedJobs',[...saved]);
        notice.textContent=ok===false?'保存失败，请检查当前登录状态。':saved.has(r.id)?'已收藏此职位。':'已取消收藏。';
        sync();
        if(only.checked)filter();
      });
      function sync(){
        favorite.textContent=saved.has(r.id)?'已收藏':'收藏职位';
        favorite.setAttribute('aria-pressed',String(saved.has(r.id)));
        favorite.setAttribute('aria-label',favorite.textContent+' '+r.code+' '+r.name);
      }
      sync();head.append(body,favorite);
      const facts=item('div','civil-facts');
      if(r.location)facts.append(posting('span','','location',r.location));
      if(r.headcount)facts.append(item('span','','招录 '+number(r.headcount)+' 人'));
      for(const value of [r.education,r.kind])if(value)facts.append(posting('span','','body',value));
      const codes=item('p','civil-codes',(r.departmentCode?'部门代码 '+r.departmentCode+'　':'')+'职位代码 '+r.code);
      const more=item('details','civil-more');
      more.append(item('summary','','专业及报考要求'));
      const dl=item('dl');
      for(const [title,key] of [['专业','major'],['学位','degree'],['职位简介','description'],['政治面貌','party'],['基层工作最低年限','years'],
        ['服务基层项目经历','service'],['考试类别','exam'],['落户地点','residence'],['备注','remarks']]){
        if(r[key])dl.append(item('dt','',title),posting('dd','',key==='residence'?'location':'body',r[key]));
      }
      article.append(head,facts,codes);
      if(r.announcement){
        const link=external('查看公告与申请方式',r.announcement);
        link.dataset.until=r.end;
        article.append(item('p','civil-deadline','截止时间 '+date(r.end)+'（香港时间）'),dl,link);
      }else{
        more.append(dl,item('p','civil-notes','完整条件与限制见本批次招录文件。'),external('官方公告',active.notice),'　',external(active.sourceLabel,active.source));
        article.append(more);
      }
      if(tailor){
        const apply=button('为此岗位优化简历',()=>tailor({
          id:r.id,title:r.name,company:r.unit||r.department||active.title,location:r.location,
          url:r.announcement||'',notice:active.notice,
          description:[r.description,r.major,r.education,r.degree,r.years,r.remarks].filter(Boolean).join('\n')
        }));
        apply.classList.add('jw-tailor');
        article.append(apply);
      }
      return article;
    }
    function render(){
      const total=Math.ceil(matches.length/pageSize);
      const start=page*pageSize;
      list.replaceChildren(...matches.slice(start,start+pageSize).map(card));
      updateTime();
      pages.replaceChildren();
      if(!total)list.append(item('p','jw-tool-empty',only.checked?'没有符合条件的收藏。':'没有匹配的职位，请更换关键词或清除筛选。'));
      if(total<=1)return;
      function jump(to){
        if(to<0||to>=total)return;
        page=to;render();count.focus({preventScroll:true});count.scrollIntoView({block:'start'});
      }
      const back=button('上一页',()=>jump(page-1)),next=button('下一页',()=>jump(page+1));
      back.disabled=page===0;next.disabled=page+1===total;
      const input=item('input');input.type='number';input.value=page+1;input.min=1;input.max=total;
      input.setAttribute('aria-label','招录职位页码');
      input.addEventListener('change',()=>{if(Number.isInteger(input.valueAsNumber))jump(input.valueAsNumber-1);input.value=page+1;});
      pages.append(back,input,item('span','','/ '+total+' 页'),next);
    }
    // Index only requested fields, once per loaded batch. Never change the
    // original strings passed to the application tracker or resume editor.
    const localized=new Map();
    function displayIndex(raw,field){
      if(!raw||typeof postingEnglish!=='function')return '';
      if(!localized.has(field))localized.set(field,new Map());
      const index=localized.get(field);
      if(!index.has(raw))index.set(raw,normalize(postingEnglish(raw,field)));
      return index.get(raw);
    }
    function englishJob(r){
      return r.englishSearch??=[displayIndex(r.name,'title'),displayIndex(r.department,'company'),
        displayIndex(r.unit,'company'),displayIndex(r.location,'location'),displayIndex(r.kind,'body'),
        displayIndex(r.description,'body')].join(' ');
    }
    function filter(){
      clearTimeout(delay);
      const terms=normalize(keyword.value).trim().split(/\s+/).filter(Boolean);
      const major=normalize(degree.value).trim();
      matches=rows.filter(r=>(!only.checked||saved.has(r.id))&&(!region.value||r.region===region.value)&&
        (!education.value||r.education===education.value)&&(!kind.value||r.kind===kind.value)&&
        (!major||r.study.includes(major)||(/[a-z]/.test(major)&&displayIndex(r.major,'body').includes(major)))&&
        terms.every(t=>r.text.includes(t)||(/[a-z]/.test(t)&&englishJob(r).includes(t))));
      count.textContent=number(matches.length)+' 个匹配职位'+(active.listings?'':' · 招录 '+number(matches.reduce((n,r)=>n+r.headcount,0))+' 人');
      page=0;render();
    }
    for(const input of [keyword,degree])input.addEventListener('input',()=>{clearTimeout(delay);delay=setTimeout(filter,130);});
    for(const select of [region,education,kind,only])select.addEventListener('change',filter);
    status.textContent='';filter();
  }
  signal?.addEventListener('abort',()=>{version++;clearTimeout(delay);clearTimeout(expiry);},{once:true});
  await init();
}

import { nightMap } from './nightMap.js';
import { titleZh } from './titles.js';
import { englishLabel } from './language.js';

// Both layouts share a single vacancy cache and actions from the live results.
export function nightJobs({ui,page,world,signal,live,keyword,region,city,otherCity,role,mode,clearPlaceFilters,
  available,matches,mine,civilButton,civilPanel,receipts,showView,defaultMarket,employerRoute,initial,
  setMarket,getMarket,updateCity,syncOptions,showDirectory,more:extraFilters,pending}){
  const {h,duo,button,icon}=ui;
  let jobs=[], selectedId='', results=[], amount=0, timer;
  const geo=live.geo;
  const english=()=>document.documentElement.lang==='en';
  const pair=(zh,en)=>duo(zh,en);
  const cityNames={'东京':'Tokyo','上海':'Shanghai','伦敦':'London','新加坡':'Singapore','北京':'Beijing','广州':'Guangzhou','深圳':'Shenzhen','杭州':'Hangzhou','纽约':'New York','悉尼':'Sydney','香港':'Hong Kong','成都':'Chengdu','柏林':'Berlin','巴黎':'Paris','旧金山':'San Francisco','慕尼黑':'Munich'};
  const getCity=()=>city.value==='other'?otherCity.value:city.value;
  function chooseCity(name){
    clearPlaceFilters();live.dropLocation();
    if(name){
      city.value='other';otherCity.value=name;
      city.dispatchEvent(new Event('change'));
    }
    geo.selectCountry('',false);
  }
  function chooseRegion(id){
    clearPlaceFilters();live.dropLocation();geo.selectCountry(id,false);
  }
  function fromGlobe(fn,value){
    compact.setAttribute('aria-expanded','false');
    top.classList.remove('nj-expanded');
    if(search.value!==keyword.value){clearTimeout(timer);keyword.value=search.value}
    fn(value);
  }
  const map=nightMap({world,signal,onCity:name=>fromGlobe(chooseCity,name),onCountry:id=>fromGlobe(chooseRegion,id),
    onExit:()=>{switchTo(available,true);back.focus({preventScroll:true})}});
  const heading=h('h1',{},pair('全球职位','Global jobs'));
  const menu=h('details',{class:'nj-menu'},h('summary',{},pair('更多','More'),icon('chevron',15)));
  const go=control=>switchTo(control,control===available);
  const classic=()=>{
    extraFilters.open=true;
    go(available);
  };
  menu.append(h('div',{},
    button([pair('全部筛选','All filters'),icon('filter')],'nj-text',classic),
    button([pair('公务员招录','Civil service'),icon('chevron',15)],'nj-text',()=>go(civilButton)),
    button([pair('我的申请','Applications'),icon('chevron',15)],'nj-text',()=>go(mine)),
    button([pair('邮箱回执','Email receipts'),icon('chevron',15)],'nj-text',()=>go(receipts))));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false},{signal});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.open=false},{signal});
  const search=h('input',{type:'search',maxlength:120,translate:'no'});
  const placeholder=()=>{search.placeholder=english()?'Search jobs or companies':'搜索岗位或公司';search.setAttribute('aria-label',search.placeholder)};
  placeholder();
  search.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{keyword.value=search.value;live.refresh()},145)};
  search.onkeydown=e=>{if(e.key==='Enter'){clearTimeout(timer);keyword.value=search.value;live.refresh()}};
  signal.addEventListener('abort',()=>clearTimeout(timer));
  const newDialog=(label,cl='')=>{
    const close=button(icon('close',20),'icon-button',()=>d.close());
    close.setAttribute('aria-label',english()?'Close':'关闭');
    const d=h('dialog',{class:'jw-tool nj-modal '+cl},h('div',{class:'dialog-title'},h('h2',{},label),close));
    d.querySelector('h2').id='nj-dialog-title';d.setAttribute('aria-labelledby','nj-dialog-title');
    document.body.append(d);
    d.onclose=()=>d.remove();
    d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)d.close()}});
    const cleanup=()=>d.close();
    signal.addEventListener('abort',cleanup,{once:true});
    d.addEventListener('close',()=>signal.removeEventListener('abort',cleanup));
    return d;
  };
  function cityDialog(){
    const d=newDialog(pair('选择城市','Choose a city'));
    const input=h('input',{type:'search',maxlength:60,placeholder:english()?'Enter a city':'输入城市名称',translate:'no'});
    input.value=getCity();
    const use=name=>{d.close();chooseCity(name)};
    d.append(h('form',{class:'nj-query'},input,button(pair('确定','Apply'),'primary',()=>use(input.value.trim()))),
      h('div',{class:'nj-cities'},button(pair('全部城市','Any city'),'secondary',()=>use('')),
       ...Object.entries(cityNames).map(([c,e])=>button(pair(c,e),'secondary',()=>use(c)))));
    d.querySelector('form').onsubmit=e=>{e.preventDefault();use(input.value.trim())};
    d.showModal();input.focus();input.select();
  }
  const select=(title,en,original)=>{
    const f=h('select',{'aria-label':english()?en:title},...[...original.options].map(v=>v.cloneNode(true)));
    f.value=original.value;
    f.onchange=()=>{original.value=f.value;original.dispatchEvent(new Event('change',{bubbles:true}))};
    return h('label',{class:'nj-pick'},pair(title,en),icon('chevron',16),f);
  };
  const pick=(key,txt,act)=>button([pair(key,txt),icon('chevron',16)],'nj-pick',act);
  const filters=h('div',{class:'nj-filters'},pick('城市','City',cityDialog),select('岗位','Role',role),select('办公方式','Work mode',mode));
  const total=h('span',{class:'nj-count',translate:'no','aria-live':'polite'});
  const saved=(value)=>{live.savedOnly.checked=value;live.refresh()};
  const allBtn=button(pair('探索职位','Explore'),'nj-tab',()=>saved(false));
  const favBtn=button(pair('已收藏','Saved'),'nj-tab',()=>saved(true));
  const chips=h('div',{class:'nj-tags'});
  const listing=h('div',{class:'nj-list'});
  const tabs=h('div',{class:'nj-tabs'},allBtn,favBtn,total);
  const match=button([pair('匹配我的简历','Match my resume'),icon('upRight',21)],'primary',()=>go(matches));
  const compact=button([icon('filter',16),pair('筛选','Filters')],'nj-compact',()=>{
    const show=compact.getAttribute('aria-expanded')!=='true';
    compact.setAttribute('aria-expanded',String(show));
    top.classList.toggle('nj-expanded',show);
  });
  compact.setAttribute('aria-expanded','false');
  const top=h('div',{class:'nj-top'},h('div',{class:'nj-title'},heading,compact,menu),h('label',{class:'nj-search'},icon('search',22),search),filters,chips,tabs);
  menu.querySelector('div').prepend(button([pair('匹配我的简历','Match my resume'),icon('upRight',16)],'nj-text nj-mobile-match',()=>go(matches)));
  const rail=h('section',{class:'nj-rail'},top,listing,h('div',{class:'nj-foot'},match));
  const root=h('div',{class:'nj'},rail,map);

  const feature=[
    ['figma',/^Account Executive, Enterprise/,/Tokyo/i],['wolt',/^Software Engineer$/i,/London/i],
    ['tencent',/产品经理|产品运营|前端开发/,/上海/],['pinterest',/^Editor$/,/Tokyo/i],['stripe',/Data Analyst|Data Scientist/,/Singapore/i],
    ['alibaba',/产品|设计|技术/,/杭州/],['airbnb',/Engineer/,/United States|Remote/i],['riotgames',/Brand Manager/,/Shanghai/i]
  ];
  const features=()=>feature.map(([t,p,c])=>jobs.find(j=>j.token===t&&p.test(j.title)&&c.test(j.location))).filter(Boolean);
  // Only use curated employer feeds. Some group feeds also name an independent
  // hiring entity, so require a recognised employer name on those feeds.
  const logos=new Map(), byEmployer=new Map();
  for(const entry of ui.employerLogos||[]){
    for(const token of entry.tokens)logos.set(token,entry);
    for(const name of entry.aliases||[])byEmployer.set(name,entry);
  }
  function logo(job){
    const tile=h('span',{class:'nj-mark','aria-hidden':'true',translate:'no','data-company':job.token});
    // Mixed job boards may only use an exact, verified legal name.
    const entry=byEmployer.get(job.company)||logos.get(job.token);
    const fallback=()=>{
      tile.classList.remove('nj-brand');
      tile.replaceChildren(icon('city',22));
    };
    if(!entry || (entry.match && !entry.match.some(name=>job.company.includes(name)))){
      fallback();
      return tile;
    }
    const image=h('img',{alt:'',loading:'lazy',decoding:'async',draggable:'false',class:entry.wide?'nj-wordmark':null});
    image.addEventListener('error',fallback,{once:true});
    tile.classList.add('nj-brand');
    tile.append(image);
    image.src=entry.icon;
    return tile;
  }
  function openJob(j,card){
    selectedId=j.id;
    listing.querySelector('.nj-active')?.classList.remove('nj-active');card.classList.add('nj-active');
    const dialog=newDialog(pair('职位详情','Job details'),'nj-job');
    const row=live.row(j), original=row.parentNode?document.createComment('job'):null;
    if(original)row.replaceWith(original);
    dialog.append(row,duo('招聘状态和申请要求以招聘方官网为准。','Check the employer’s site for current availability and requirements.','p','muted'));
    const trigger=card.querySelector('.nj-open');
    dialog.addEventListener('close',()=>{
      if(original?.isConnected)original.replaceWith(row);
      else if(row.parentElement===dialog)row.remove();
      if(!signal.aborted&&page.classList.contains('is-night')){
        const refocus=document.activeElement===trigger;
        paint(false);
        if(refocus)listing.querySelector('.nj-active .nj-open')?.focus({preventScroll:true});
      }
    });
    const dismiss=e=>{if(e.target.closest('.qa-row-actions button:not(:first-child)'))dialog.close()};
    row.addEventListener('click',dismiss,true);
    dialog.addEventListener('close',()=>row.removeEventListener('click',dismiss,true));
    dialog.showModal();
  }
  const makeCard=j=>{
    const title=h('strong',{'data-jw-job':'title'},j.title);
    if(j.title==='Account Executive, Enterprise (Tokyo, Japan)')title.dataset.jwEn='Enterprise Account Executive';
    if(j.title==='知名IP游戏-产品运营经理')title.dataset.jwEn='Product Operations Manager, Games';
    const zh=j.title==='Editor'?'编辑':j.title==='Account Executive, Enterprise (Tokyo, Japan)'?'大客户经理':titleZh(j.title);
    if(zh)title.dataset.jwZh=zh;
    const found=Object.entries(cityNames).find(([name,en])=>j.location.includes(name)||j.location.toLowerCase().includes(en.toLowerCase()));
    const place=found&&!/[;/、]/.test(j.location)?pair(...found):h('span',{'data-jw-job':'location'},j.location);
    const info=h('span',{class:'nj-content'},title,
      h('span',{class:'nj-meta'},j.token==='tencent'?pair('腾讯','Tencent'):h('span',{'data-jw-job':'company'},j.company),' · ',place));
    const card=h('article',{class:'nj-card'+(selectedId===j.id?' nj-active':'')});
    const favorite=button(icon('bookmark',21),'nj-fav',()=>{live.row(j).querySelector('.qa-row-actions button').click();if(!live.savedOnly.checked)sync()});
    function sync(){favorite.setAttribute('aria-pressed',String(live.saved.has(j.id)));favorite.setAttribute('aria-label',live.saved.has(j.id)?'取消收藏':'收藏职位')}
    sync();
    card.append(button([logo(j),info],'nj-open',()=>openJob(j,card)),favorite);
    return card;
  };
  const more=button(pair('加载更多','Load more'),'text-button',()=>append());
  function append(){
    more.remove();
    const chunk=results.slice(amount,amount+32);
    amount+=chunk.length;listing.append(...chunk.map(makeCard));
    if(amount<results.length)listing.append(more);
  }
  function paint(reset=true){
    const y=listing.scrollTop;
    if(search!==document.activeElement)search.value=keyword.value;
    const [r,m]=filters.querySelectorAll('select');r.value=role.value;m.value=mode.value;
    const star=live.savedOnly.checked;
    allBtn.setAttribute('aria-pressed',String(!star));favBtn.setAttribute('aria-pressed',String(star));
    total.textContent=jobs.length.toLocaleString('en-US');
    compact.classList.toggle('nj-filtered',!!(keyword.value||role.value||mode.value));
    chips.replaceChildren();
    function tag(label,fn){chips.append(button([label,icon('close',14)],'nj-tag',fn))}
    if(getCity())tag(pair(getCity(),map.cityName(getCity())||cityNames[getCity()]||englishLabel(getCity())),()=>chooseCity(''));
    if(geo.current()){
      const label=geo.current()==='ZZ'?'Other':new Intl.DisplayNames('en',{type:'region'}).of(geo.current());
      tag(pair(geo.name(),geo.located()?'My location':label),()=>chooseRegion(''));
    }
    if(keyword.value){
      const q=h('span',{translate:'no'},keyword.value);
      tag(q,()=>{clearTimeout(timer);search.value=keyword.value='';live.refresh()});
      chips.lastChild.classList.add('nj-compact-query');
    }
    if(role.value)tag(role.selectedOptions[0].textContent,()=>{role.value='';live.refresh()});
    if(mode.value)tag(mode.selectedOptions[0].textContent,()=>{mode.value='';live.refresh()});
    if(region.value)tag(region.selectedOptions[0].textContent,()=>{clearPlaceFilters();live.refresh()});
    if(live.board.value)tag(live.board.selectedOptions[0].textContent,()=>{live.board.value='';live.refresh()});
    if(getMarket()!=='all')tag(getMarket()==='chinese'?pair('中国企业','Chinese firms'):pair('外企与国际','Global firms'),()=>{
      const previous=getCity(),saved=live.savedOnly.checked;
      setMarket('all');
      live.savedOnly.checked=saved;
      if(previous)chooseCity(previous);else live.refresh();
    });
    map.select(geo.located()?geo.currentCity():getCity(),geo.current(),jobs.length,live.globeJobs());
    const pins=star||keyword.value||role.value||mode.value?[]:features();
    results=pins.length?[...pins,...jobs.filter(j=>!pins.includes(j))]:jobs;
    const target=reset?1:amount;
    if(reset||!results.some(j=>j.id===selectedId))selectedId=results[0]?.id||'';
    listing.replaceChildren();amount=0;
    if(!results.length)listing.append(h('div',{class:'nj-empty'},icon(star?'bookmark':'search',23),
       star?pair('当前筛选下还没有收藏的职位。','No saved jobs match these filters.'):pair('暂无匹配职位，试试其他地点或关键词。','No matches. Try another location or search.'),
       button(pair('查看全部职位','See all jobs'),'secondary',()=>{clearTimeout(timer);keyword.value=role.value=mode.value='';clearPlaceFilters();live.resetCountry();setMarket('all')})));
    else do{append()}while(amount<Math.min(results.length,target));
    listing.scrollTop=reset?0:y;
  }
  const lang=new MutationObserver(()=>{
    if(!page.isConnected)return;
    placeholder();
    const [roleSel,modeSel]=filters.querySelectorAll('select');
    roleSel.setAttribute('aria-label',english()?'Role':'岗位');
    modeSel.setAttribute('aria-label',english()?'Work mode':'办公方式');
  });lang.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  signal.addEventListener('abort',()=>lang.disconnect());
  // History entries contain filter preferences only. Never persist a GPS fix,
  // account data, live results, application inputs, or resume text in them.
  const base='#recruitment';
  const routes=new Map([[available,base],[matches,base+'/matches'],[mine,base+'/applications'],
    [civilButton,base+'/civil'],[receipts,base+'/receipts']]);
  const advanced=base+'/filters';
  const back=button([icon('globe',19),pair('全屏地图','Full map')],'secondary nj-to-map',()=>switchTo(available,false));
  page.querySelector('.atlas-hero .jw-tool-heading').append(back);
  // Use the original atlas for the jobs tab. Shared city and region links still
  // open the full map, which owns a distinct URL even without a place selected.
  let current=initial,expanded=initial===available&&!['map','city','region'].includes(defaultMarket);
  if(defaultMarket==='filters'||(defaultMarket==='chinese'&&employerRoute))extraFilters.open=true;
  function filterState(){
    return {market:getMarket(),board:live.board.value,keyword:keyword.value,
      region:region.value,city:city.value,custom:city.value==='other'?otherCity.value:'',
      country:geo.located()?'':geo.current(),role:role.value,mode:mode.value,saved:live.savedOnly.checked};
  }
  function url(){
    if(current===civilButton){
      const batch=civilPanel.querySelector('.civil-batches [aria-pressed=true]')?.dataset.batch;
      return routes.get(civilButton)+(batch?'/'+batch:'');
    }
    if(current!==available)return routes.get(current);
    if(expanded){
      if(getMarket()==='chinese'){
        const token=live.board.value;
        const company=({'company:华为国内':'huaweicn','company:字节跳动':'bytedance','company:阿里巴巴':'alibaba'})[token]||token;
        if(['alibaba','bytedance','huaweicn'].includes(company))return base+'/chinese/'+company;
        if(token.startsWith('sector:')){
          const sector=token.slice(7);
          return base+'/chinese/'+sector+(sector==='regional'&&region.value==='中国大陆'&&city.value&&city.value!=='other'?'/'+encodeURIComponent(city.value):'');
        }
      }
      if(extraFilters.open)return advanced;
      return getMarket()==='all'?base:base+'/'+getMarket();
    }
    if(!geo.located()&&geo.current()&&geo.current()!=='ZZ')return base+'/region/'+geo.current();
    if(!geo.located()&&(map.cityName(getCity())||Object.hasOwn(cityNames,getCity())))return base+'/city/'+encodeURIComponent(getCity());
    return base+'/map';
  }
  function remember(push=false){
    if(signal.aborted||location.hash.split('/')[0]!==base)return;
    const hash=url(),filters=filterState();
    const state={...history.state,jwJobs:{hash,filters}};
    try{
      if(push&&hash!==location.hash)history.pushState(state,'',hash);
      else history.replaceState(state,'',hash);
    }catch{
      // File previews and restricted webviews may not allow writing history.
      if(push&&hash!==location.hash)location.hash=hash;
    }
  }
  function restore(){
    const previous=pending?.filters||history.state?.jwJobs;
    if(previous?.hash===location.hash&&previous.filters){
      const f=previous.filters;
      if(['all','chinese','foreign'].includes(f.market)&&f.market!==getMarket())setMarket(f.market);
      const set=(field,value)=>{field.value=value||'';if(field.selectedIndex<0)field.value=''};
      set(live.board,f.board);set(region,f.region);updateCity();set(city,f.city);
      otherCity.value=String(f.custom||'').slice(0,60);set(role,f.role);set(mode,f.mode);
      keyword.value=String(f.keyword||'').slice(0,120);live.savedOnly.checked=!!f.saved;
      updateCity();syncOptions();showDirectory();
      const iso=f.country==='ZZ'||world.some(item=>item.id===f.country)?f.country:'';
      geo.selectCountry(iso,false);
    }else if(defaultMarket==='city'&&employerRoute){
      try{chooseCity(decodeURIComponent(employerRoute).slice(0,60))}catch{/* malformed deep link */}
    }else if(defaultMarket==='region'&&world.some(x=>x.id===employerRoute))chooseRegion(employerRoute);
  }
  function display(){
    const visible=current===available&&!expanded;
    page.classList.toggle('is-night',visible);
    if(visible)page.prepend(root);else if(root.isConnected){map.suspend();root.remove();}
    if(expanded){
      if(getCity()||region.value)extraFilters.open=true;
      syncOptions();
    }
    showView(current);
  }
  function switchTo(control,advancedView){
    if(signal.aborted)return;
    clearTimeout(timer);
    if(page.classList.contains('is-night')&&keyword.value!==search.value){
      keyword.value=search.value;live.refresh();
    }
    menu.open=false;
    current=control;expanded=advancedView;display();remember(true);
    if(page.classList.contains('is-night'))paint(!amount);
    window.scrollTo(0,0);
    const title=page.querySelector('h1');
    title.tabIndex=-1;title.focus({preventScroll:true});
  }
  for(const control of routes.keys())control.addEventListener('click',()=>go(control));
  civilPanel.addEventListener('click',e=>{
    if(e.target.closest('[data-batch]'))remember();
  });

  restore();
  display();
  live.observe(items=>{
    jobs=items;
    if(page.classList.contains('is-night'))paint();
    remember();
  });
}

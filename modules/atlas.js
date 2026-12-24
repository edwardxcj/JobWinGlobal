import { titleZh } from './titles.js';
// 国家边界来自 Natural Earth，底图数据和许可见 data/world.json 与 vendor/world。
import { jobCountries } from './countries.js';
import { locateRegion } from './geolocate.js';
import { nearbyCity } from './nearby.js';
import { matchesJob } from './live.js';

const number = value => Number(value).toLocaleString('zh-CN');
const special = {CN:'中国大陆', HK:'中国香港', MO:'中国澳门', TW:'中国台湾', GB:'英国', US:'美国',
  KR:'韩国', AE:'阿联酋', CZ:'捷克', PS:'巴勒斯坦', ZZ:'未明确国家', XK:'科索沃'};
const aliases = {US:'USA United States of America 美利坚', GB:'UK Britain England 大不列颠 英格兰',
  AU:'澳洲 澳洲本地', NZ:'纽西兰', SG:'新国', DE:'Deutschland', HK:'香港', JP:'Japan 日本', CN:'中国 内地 大陆',
  KR:'South Korea', AE:'UAE', ZZ:'全球远程 未注明 区域 remote unknown 未指定'};
const zh = typeof Intl.DisplayNames==='function' && new Intl.DisplayNames(['zh-CN'],{type:'region'});
const en = typeof Intl.DisplayNames==='function' && new Intl.DisplayNames(['en'],{type:'region'});
const label = id => special[id] || (zh && zh.of(id)) || id;
const searchName = id => [label(id),id,en && en.of(id),aliases[id]].join(' ').toLowerCase();
const color = n => n === 0 ? 0 : n < 10 ? 1 : n < 50 ? 2 : n < 200 ? 3 : n < 1000 ? 4 : 5;
const landmark = new Set('US CA BR DE GB IN CN AU JP MX ZA SG AR PL AE ES FR ID TR KR NZ'.split(' '));

function el(tag, cls='', text='') {
  const n=document.createElement(tag);
  if (cls) n.className=cls;
  if (text) n.textContent=text;
  return n;
}
function svg(tag, attrs) {
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [k,v] of Object.entries(attrs)) n.setAttribute(k,String(v));
  return n;
}
function button(cls, text, click, title) {
  const n=el('button',cls,text); n.type='button';
  if (title) {n.title=title;n.setAttribute('aria-label',title);}
  n.addEventListener('click',click);
  return n;
}
function icon(source) {
  const i=svg('svg',{width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.85,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true});
  i.append(svg('path',{d:source}));return i;
}
export function createJobAtlas(world, onChange, browse, signal, clearPlaceFilters) {
  const mapData = new Map(world.map(g=>[g.id,g]));
  const elements = new Map();
  let counts=new Map(), sorted=[], chosen='', zoom=1, panX=0, panY=0, grab=null, suppress=false, lastHit=null;
  const shell=el('div','atlas-shell');
  const region=el('section','atlas-region');
  region.setAttribute('aria-label','按工作地点浏览全球职位');
  const box=el('div','atlas-box');
  const total=el('div','atlas-counts');
  const status=el('span','atlas-age');
  const upper=el('div','atlas-upper');
  let fix=null, pending=null;
  const locateText=el('span','','定位到我');
  const locate=button('atlas-locate','',requestLocation);
  locate.title='定位后直接查看本市职位。JobWin 不上传或保存坐标。';
  locate.append(icon('M12 2v3m0 14v3M2 12h3m14 0h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'),locateText);
  const privacy=el('span','atlas-privacy','坐标仅在本页使用');
  const locationRow=el('div','atlas-location');
  const note=el('span','atlas-location-note');
  note.setAttribute('role','status');
  const nearby=button('atlas-nearby','',()=>{
    if(!fix?.city)return;
    cancelLocation();
    fix.cityOnly=!fix.cityOnly;
    onChange();
  });
  nearby.hidden=true;
  locationRow.append(note,nearby);
  const marker=el('span','atlas-marker');
  marker.setAttribute('aria-hidden','true');
  marker.hidden=true;
  const surface=el('div','atlas-surface');
  const canvas=svg('svg',{viewBox:'0 0 1000 490',class:'atlas-svg',role:'img','aria-label':'世界职位分布。点击地块或在国家列表中选择工作地点。'});
  const land=svg('g',{});canvas.append(land);
  const captions=el('div','atlas-captions');
  const tooltip=el('div','atlas-tooltip');tooltip.hidden=true;tooltip.setAttribute('aria-hidden','true');
  const side=el('div','atlas-side');
  const sideTitle=el('div','atlas-side-top');
  const sideHead=el('h2','','国家和地区');
  const searchWrap=el('label','atlas-search');
  const search=el('input');
  search.type='search';search.placeholder='搜索国家或地区';search.autocomplete='off';search.maxLength=65;
  search.setAttribute('aria-label','搜索国家或地区，支持中文、英文或国家代码');
  searchWrap.append(icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6'),search);
  const ranked=el('div','atlas-ranked');
  const extras=el('div','atlas-extras');
  const options=el('div','atlas-directory');
  const counter=el('span');
  sideTitle.append(sideHead,counter);
  options.append(sideTitle,searchWrap,ranked,extras);
  const detail=el('div','atlas-detail');detail.hidden=true;
  side.append(options,detail);
  const resultTitle=el('div','atlas-focus');
  const back=button('atlas-back','全部国家',()=>choose(''));
  back.prepend(icon('M20 12H4m6-6-6 6 6 6'));
  const localList=el('div','atlas-local');
  const seeAll=button('atlas-show','',browse);
  const blurb=el('p','atlas-desc');
  detail.append(back,resultTitle,blurb,localList,seeAll);
  const lower=el('div','atlas-lower');
  const legend=el('div','atlas-key');
  const scale=el('div','atlas-scale');
  for(let n=1;n<=5;n++){
    const swatch=el('i');swatch.dataset.tone=n;
    swatch.title=['','1–9 个职位','10–49 个职位','50–199 个职位','200–999 个职位','1,000 个职位以上'][n];
    scale.append(swatch);
  }
  legend.append(el('span','','少'),scale,el('span','','多'),el('i','atlas-none'),el('span','','暂无职位'));
  const zoomers=el('div','atlas-zoom');
  const minus=button('','−',()=>scaleTo(zoom/1.6),'缩小地图');
  const plus=button('','+',()=>scaleTo(zoom*1.6),'放大地图');
  const home=button('','',()=>scaleTo(1),'恢复世界范围');
  home.append(icon('M8 3H3v5m18 0V3h-5M3 16v5h5m8 0h5v-5'));
  const visibility=button('atlas-visibility','隐藏标签',()=>{
    captions.hidden=!captions.hidden;
    visibility.textContent=captions.hidden?'显示标签':'隐藏标签';
    changeHover(null);
  });
  zoomers.append(visibility,minus,plus,home);
  const picked=button('atlas-reset','',()=>choose(''));
  picked.hidden=true;
  const tips=el('div','atlas-instruction','点击国家查看当地职位');
  tips.prepend(icon('M5 4l4 16 3-7 7-3L5 4ZM14 14l5 5'));
  lower.append(legend,tips,picked,zoomers);
  upper.append(total,locate,status,privacy);
  surface.append(canvas,captions,marker,tooltip);
  box.append(upper,locationRow,surface,lower);
  region.append(box,side);
  shell.append(region);
  function locationStatus(message='') {
    locateText.textContent=pending?'取消定位':fix?'重新定位':'定位到我';
    locate.classList.toggle('is-locating',!!pending);
    let summary='';
    if(fix){
      summary='已定位到'+label(fix.id);
      if(fix.city)summary+=' · '+fix.city+(fix.id==='CN'?'':'附近');
      else if(!['SG','HK','MO'].includes(fix.id))summary+='，未能确定城市，可在「更多筛选」中选择';
    }
    note.textContent=message || summary;
    note.classList.toggle('is-error',!!message&&!pending);
  }
  // getCurrentPosition has no abort handle. Invalidate its callbacks when
  // the user cancels, navigates away, or makes a manual selection.
  function cancelLocation() {
    if(pending)clearTimeout(pending.timer);
    pending=null;
    locationStatus();
  }
  function dropLocation() {
    if(fix){
      fix=null;chosen='';nearby.hidden=true;
      nearby.textContent='';
      zoom=1;panX=panY=0;reposition(false);
    }
    cancelLocation();
  }
  function requestLocation() {
    if(pending){cancelLocation();return;}
    if(signal?.aborted)return;
    const attempt={};
    pending=attempt;
    locationStatus('正在获取位置，请在浏览器中允许定位…');
    function fail(error) {
      if(pending!==attempt)return;
      cancelLocation();
      const reason={1:'未获得定位权限',2:'暂时无法获取位置',3:'定位超时',
        unsupported:'当前浏览器不支持定位',insecure:'请通过 HTTPS 打开网站后定位',
        uncertain:'无法准确判断所在地区'}[error?.code] || '暂时无法获取位置';
      locationStatus(reason+'，可重试或手动选择国家和地区。');
    }
    function success(position) {
      if(pending!==attempt)return;
      const point=locateRegion(world,position?.coords);
      if(!point){fail({code:'uncertain'});return;}
      const {id,x,y}=point;
      const city=['HK','MO','SG'].includes(id)?'':nearbyCity(id,position.coords);
      // Keep only an approximate map point and filter names in this view.
      fix={id,x:Math.round(x*10)/10,y:Math.round(y*10)/10,city,cityOnly:!!city};
      cancelLocation();
      clearPlaceFilters?.();
      zoom=3;panX=500-fix.x*zoom;panY=245-fix.y*zoom;
      reposition(false);
      selectCountry(id);
    }
    try {
      if(window.isSecureContext===false){fail({code:'insecure'});return;}
      if(!navigator.geolocation?.getCurrentPosition){fail({code:'unsupported'});return;}
      attempt.timer=setTimeout(()=>fail({code:3}),20000);
      navigator.geolocation.getCurrentPosition(success,fail,{enableHighAccuracy:false,timeout:10000,maximumAge:0});
    } catch {fail({code:2});}
  }
  function changeHover(id, ev) {
    if (lastHit && lastHit!==id) elements.get(lastHit)?.classList.remove('is-hover');
    lastHit=id;
    if (!id || grab) { tooltip.hidden=true;return; }
    elements.get(id)?.classList.add('is-hover');
    if (!ev || ev.pointerType==='touch') return;
    const bounds=surface.getBoundingClientRect();
    tooltip.replaceChildren(el('strong','',label(id)), el('span','',number(counts.get(id)||0)+' 个职位'));
    tooltip.hidden=false;
    const w=tooltip.offsetWidth;
    tooltip.style.left=Math.max(6,Math.min(bounds.width-w-6,ev.clientX-bounds.left-w/2))+'px';
    const y=ev.clientY-bounds.top;
    tooltip.style.top=(y<58?y+19:y-51)+'px';
  }
  for (const geo of world) {
    const path=svg('path',{d:geo.d,'data-iso':geo.id,'vector-effect':'non-scaling-stroke'});
    land.append(path); elements.set(geo.id,path);
  }
  function hit(event) {return event.target.closest?.('[data-iso]')?.getAttribute('data-iso');}
  surface.addEventListener('pointerleave',()=>changeHover(null));
  surface.addEventListener('pointerdown',e=>{
    suppress=false;
    if (e.button!==0||zoom<=1||grab)return;
    grab={x:e.clientX,y:e.clientY,id:e.pointerId,px:panX,py:panY};
    surface.setPointerCapture?.(e.pointerId);
    grab.hit=hit(e);
    changeHover(null);surface.classList.add('is-moving');
  });
  surface.addEventListener('pointermove',e=>{
    if(!grab){changeHover(hit(e),e);return;}
    if (grab.id!==e.pointerId) return;
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
    if (Math.hypot(dx,dy)>4) suppress=true;
    if (!suppress) return;
    panX=grab.px+dx*1000/surface.clientWidth;
    panY=grab.py+dy*490/surface.clientHeight;
    reposition(false);
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) surface.addEventListener(name,e=>{
    if (!grab || grab.id!==e.pointerId)return;
    const old=grab;grab=null;surface.classList.remove('is-moving');reposition();
    if (name==='pointerup' && !suppress && old.hit) {suppress=true;choose(old.hit);}
  });
  surface.addEventListener('click',e=>{
    if(suppress){suppress=false;return;}
    const id=hit(e);if (id) choose(id);
  });
  surface.addEventListener('wheel',e=>{
    if(!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r=surface.getBoundingClientRect();
    scaleTo(zoom*Math.exp(-e.deltaY/220), (e.clientX-r.left)/r.width*1000,(e.clientY-r.top)/r.height*490);
  },{passive:false});
  function scaleTo(next,x=500,y=245){
    next=Math.min(10,Math.max(1,next));
    panX=x-(x-panX)*next/zoom;panY=y-(y-panY)*next/zoom;
    zoom=next;reposition();
  }
  function reposition(draw=true) {
    panX=Math.min(0,Math.max(1000*(1-zoom),panX));panY=Math.min(0,Math.max(490*(1-zoom),panY));
    land.setAttribute('transform','translate('+panX+' '+panY+') scale('+zoom+')');
    surface.classList.toggle('is-zoomed',zoom>1);
    marker.hidden=!fix;
    if(fix){
      marker.style.left=(fix.x*zoom+panX)/10+'%';
      marker.style.top=(fix.y*zoom+panY)/4.9+'%';
    }else marker.removeAttribute('style');
    minus.disabled=home.disabled=zoom===1;plus.disabled=zoom===10;
    if(draw) drawLabels();
  }
  function drawLabels() {
    const width=surface.clientWidth || 760, height=width*.49, slim=width<530;
    const limit=slim?6:zoom>1.05?18:12;
    const ids=[...new Set([chosen,...sorted.filter(id=>landmark.has(id)),...sorted])];
    const placed=[], fragment=document.createDocumentFragment();
    if(fix)placed.push({x:(fix.x*zoom+panX)*width/1000,y:(fix.y*zoom+panY)*height/490,w:20});
    for (const id of ids) {
      if (!id || !mapData.has(id) || (id!==chosen && !counts.has(id))) continue;
      const local=fix?.cityOnly && id===chosen;
      const geo=local?fix:mapData.get(id);
      const x=(geo.x*zoom+panX)*width/1000, y=(geo.y*zoom+panY)*height/490;
      const n=local?fix.count:counts.get(id)||0;
      if(x<0||x>width||y<0||y>height)continue;
      const name=local?fix.city:label(id), short=slim&&id!==chosen;
      if (name.length>6 && id!==chosen)continue;
      const txt=short?name:name+' '+number(n);
      const w=(short?11:12)*name.length+(short?11:23+number(n).length*7);
      const h=short?20:25;
      const yLabel=local?y+(y<55?38:-38):y;
      const left=Math.min(width-w/2-3,Math.max(w/2+3,x)), top=Math.min(height-h/2-2,Math.max(h/2+2,yLabel));
      if(placed.some(b=>Math.abs(left-b.x)<(w+b.w)/2+9&&Math.abs(top-b.y)<h+9))continue;
      if (id!==chosen && !landmark.has(id) && zoom===1 && n<40) continue;
      const tag=el('span','atlas-label'+(id===chosen?' is-current':''),short?txt:name);
      if (!short) tag.append(el('b','',number(n)));
      if(local)tag.classList.add('is-city');
      else tag.setAttribute('data-iso',id);
      tag.style.left=left/width*100+'%';tag.style.top=top/height*100+'%';
      if(id===chosen)tag.setAttribute('aria-current','true');
      fragment.append(tag);placed.push({x:left,y:top,w});
      if (placed.length>=limit)break;
    }
    captions.replaceChildren(fragment);
  }
  function choose(id) {
    const next=chosen===id?'':id;
    dropLocation();
    selectCountry(next);
  }
  function selectCountry(id,scroll=true) {
    chosen=id;
    changeHover(null);search.value='';
    onChange();
    if (scroll && !fix && chosen && window.matchMedia?.('(max-width: 780px)').matches) {
      detail.scrollIntoView({block:'nearest',behavior:'auto'});
    }
  }
  function rankItem(id) {
    const n=counts.get(id)||0;
    const b=button('atlas-country','',()=>choose(id));
    b.dataset.country=id;
    const code=el('span','atlas-code',id==='ZZ'?'···':id);
    b.append(code,el('span','atlas-country-name',label(id)),el('b','',number(n)),icon('M9 5l7 7-7 7'));
    b.setAttribute('aria-label',label(id)+'，'+n+' 个职位');
    b.addEventListener('mouseenter',()=>changeHover(id));
    b.addEventListener('mouseleave',()=>changeHover(null));
    return b;
  }
  const names=new Map([...mapData.keys(),'ZZ'].map(id=>[id,searchName(id)]));
  function fillRanks(){
    const q=search.value.trim().toLowerCase();
    const keys=q?[...new Set([...sorted,...mapData.keys(),'ZZ'])].filter(id=>(names.get(id)||searchName(id)).includes(q))
      .sort((a,b)=>Number(b.toLowerCase()===q)-Number(a.toLowerCase()===q)):sorted;
    ranked.replaceChildren(...keys.map(rankItem));
    if (!keys.length) ranked.append(el('p','atlas-quiet',q?'没有匹配的国家或地区':'当前条件下没有可定位的职位'));
    ranked.scrollTop=0;
    extras.hidden=!!q || !counts.get('ZZ');
    extras.replaceChildren(...(extras.hidden?[]:[rankItem('ZZ')]));
  }
  search.addEventListener('input',()=>{cancelLocation();fillRanks();});
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();ranked.querySelector('button')?.click();}
    if(e.key==='Escape'){search.value='';fillRanks();}
  });
  function placeName() {
    return chosen?label(chosen)+(fix?.cityOnly?' · '+fix.city:''):'';
  }
  function fillDetail(jobs) {
    const head=el('h2','',placeName());
    resultTitle.replaceChildren(head,el('span','atlas-n',number(jobs.length)+' 个职位'));
    const boards=new Set(jobs.map(j=>j.token));
    blurb.textContent=!jobs.length?(fix?.cityOnly?fix.city+' 暂无符合条件的职位。':'当前数据和筛选下暂无职位。'):chosen==='ZZ'?'仅标明大区、远程或未能定位，请核对原文。':'来自 '+boards.size+' 个招聘站点，按更新时间排列';
    localList.replaceChildren();
    for(const j of jobs.slice(0,3)){
      const a=el('a','atlas-post');
      a.href=j.url;a.target='_blank';a.rel='noreferrer noopener';a.referrerPolicy='no-referrer';
      const title=el('b','',j.title),company=el('span','',j.company),location=el('span','',j.location);
      title.dataset.jwJob='title';
      const zh=titleZh(j.title);
      if(zh)title.dataset.jwZh=zh;
      company.dataset.jwJob='company';
      location.dataset.jwJob='location';
      const info=el('span');
      info.append(company,' · ',location);
      a.append(title,info);
      localList.append(a);
    }
    if(!jobs.length)localList.append(el('p','atlas-quiet',fix?.cityOnly?'可放宽筛选条件，或查看'+label(chosen)+'全部职位。':'可清除部分筛选条件，或选择其他国家。'));
    seeAll.hidden=!jobs.length;
    seeAll.textContent='查看全部 '+number(jobs.length)+' 个职位 ↓';
  }
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>drawLabels()):null;
  observer?.observe(surface);
  signal?.addEventListener('abort',()=>{observer?.disconnect();dropLocation();},{once:true});
  reposition();
  function update(jobs, sourceText) {
    counts=new Map();
    const filtered=[], boards=new Set();
    for (const j of jobs) {
      const ids=jobCountries(j);
      boards.add(j.token);
      for(const id of ids.length?ids:['ZZ'])counts.set(id,(counts.get(id)||0)+1);
      if (!chosen || (chosen==='ZZ'?!ids.length:ids.includes(chosen)))filtered.push(j);
    }
    sorted=[...counts.keys()].filter(id=>id!=='ZZ').sort((a,b)=>counts.get(b)-counts.get(a)||label(a).localeCompare(label(b),'zh-CN'));
    let results=filtered;
    nearby.hidden=!fix?.city;
    if(fix?.city){
      const local=filtered.filter(job=>matchesJob(job,{city:fix.city}));
      fix.count=local.length;
      nearby.textContent=fix.cityOnly?'查看'+label(chosen)+'全部职位':'只看'+fix.city+' · '+number(local.length);
      nearby.setAttribute('aria-pressed',String(fix.cityOnly));
      if(fix.cityOnly)results=local;
    }
    total.replaceChildren();
    const stats=fix?.cityOnly
      ? [[results.length,'个本地职位'],[new Set(results.map(j=>j.token)).size,'个招聘站点']]
      : [[jobs.length,'个职位'],[sorted.length,'个国家和地区'],[boards.size,'个招聘站点']];
    for(const [v,key] of stats){
      const stat=el('span');stat.append(el('b','',number(v)),key);total.append(stat);
    }
    counter.textContent=String(sorted.length);
    status.textContent=sourceText;
    for(const [id,path] of elements) {
      const n=counts.get(id)||0;
      path.dataset.tone=color(n);
      path.classList.toggle('is-selected',id===chosen);
      path.setAttribute('aria-label',label(id)+'，'+n+' 个职位');
    }
    drawLabels();options.hidden=!!chosen;detail.hidden=!chosen;
    tips.hidden=!!chosen;picked.hidden=!chosen;
    if(chosen) {picked.textContent=(fix?'清除定位':label(chosen))+' ×';fillDetail(results);}
    else fillRanks();
    return results;
  }
  function countries(job) {
    return jobCountries(job).map(label).join(' / ') || label('ZZ');
  }
  return {shell,update,countries,name:placeName,selectCountry,current:()=>chosen,currentCity:()=>fix?.cityOnly?fix.city:'',located:()=>!!fix,cancelLocation,dropLocation,reset:()=>{
    dropLocation();
    chosen='';search.value='';captions.hidden=false;visibility.textContent='隐藏标签';scaleTo(1);
  }};
}

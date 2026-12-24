import { globeCities, countGlobeJobs } from './globeCities.js';
import { globeSurface, globeProjection, atlasCenter } from './globeSurface.js';
import { locateRegion } from './geolocate.js';
import { nearbyCity } from './nearby.js';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const wrap=lon=>((lon+180)%360+360)%360-180;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const number=n=>n.toLocaleString('en-US');
const home={lon:100,lat:24,zoom:1};
const localNames={CN:'中国大陆',TW:'中国台湾',HK:'中国香港',MO:'中国澳门',GB:'英国',US:'美国',KR:'韩国',AE:'阿联酋',XK:'科索沃'};
const synonyms={CN:'中国 内地 PRC mainland',GB:'UK Britain England 英格兰',US:'USA America 美利坚',AE:'UAE',AU:'澳洲',NZ:'纽西兰'};
const icons={
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  reset:'M3 11a9 9 0 1 1 2.6 7.5M3 4v7h7',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink:'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
  exit:'M10 5l-7 7 7 7M4 12h17',
  move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3'
};
function symbol(name){
  return '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
}
function element(tag,cls,text){
  const el=document.createElement(tag);
  el.className=cls;
  if(text)el.textContent=text;
  if(tag==='button')el.type='button';
  return el;
}

export function nightMap({world,signal,onCity,onCountry,onExit}) {
  const node=element('section','nwm jg');
  node.setAttribute('translate','no');
  const en=()=>document.documentElement.lang.startsWith('en');
  const t=(cn,eng)=>en()?eng:cn;
  const locale=['zh-CN','en'].map(lang=>typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(lang,{type:'region'}):{of:id=>id});
  const countries=world.map(g=>({
    id:g.id, zh:localNames[g.id]||locale[0].of(g.id),en:locale[1].of(g.id),
    ...atlasCenter(g),city:false
  }));
  const cities=globeCities().map(c=>({...c,city:true}));
  const regions=new Map(countries.map(p=>[p.id,p]));
  const towns=new Map(cities.map(p=>[p.zh,p]));
  const places=[...countries,...cities];
  for(const p of places){
    p.label=()=>en()?p.en:p.zh;
    p.alias=[p.zh,p.en,...(p.city?[]:[p.id,synonyms[p.id]||''])].filter(Boolean).map(norm);
    p.count=0;
  }
  const listen=(el,event,fn,opts)=>el.addEventListener(event,fn,{...opts,signal});
  const area=element('div','jg-stage'),sky=element('div','jg-sky');
  const disc=element('div','jg-disc'),canvas=element('canvas','jg-earth'),marks=element('div','jg-marks');
  const hover=element('div','jg-tip'),hint=element('div','jg-hint'),summary=element('div','jg-summary');
  const unavailable=element('button','jg-unavailable');unavailable.hidden=true;
  const searchBox=element('div','jg-search'),input=element('input','jg-input'),menu=element('div','jg-options');
  const controls=element('div','jg-controls'),status=element('span','jg-status');
  area.tabIndex=0;area.setAttribute('role','region');
  status.setAttribute('role','status');
  hover.hidden=menu.hidden=true;
  menu.id='jg-places';menu.setAttribute('role','listbox');
  input.type='search'; input.autocomplete='off';input.maxLength=60;
  input.setAttribute('role','combobox');input.setAttribute('aria-controls',menu.id);
  input.setAttribute('aria-expanded','false');input.setAttribute('aria-autocomplete','list');
  searchBox.innerHTML=symbol('search');searchBox.append(input,menu);
  area.append(sky,disc,canvas,marks,hover);
  node.append(area,searchBox,controls,hint,summary,status,unavailable);
  listen(unavailable,'click',onExit);
  let selected=null, ranked=[], camera={...home}, box, surface, frame=0, anim, velocity, wheelTimer;
  let focusOnly=false, selectedCount=0, pickIndex=-1, drag=false, anchor, last, origin;
  const touches=new Map(), reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const iconButton=(where,name,action)=>{
    const b=element('button','jg-'+name);
    b.innerHTML=symbol(name);
    listen(b,'click',action);
    where.append(b);return b;
  };
  const leave=iconButton(node,'exit',onExit);
  const expand=iconButton(controls,'expand',()=>focusMode(!focusOnly));
  const plus=iconButton(controls,'plus',()=>zoomBy(1.55));
  const minus=iconButton(controls,'minus',()=>zoomBy(1/1.55));
  const reset=iconButton(controls,'reset',()=>flyTo(home));
  const label=(el,txt)=>{el.title=txt;el.setAttribute('aria-label',txt)};
  function focusMode(next){
    focusOnly=next;
    node.parentElement?.classList.toggle('jg-wide',next);
    expand.innerHTML=symbol(next?'shrink':'expand');
    label(expand,next?t('显示职位列表','Show jobs'):t('放大地球视图','Expand globe'));
    expand.setAttribute('aria-pressed',String(next));
  }
  function language(){
    unavailable.textContent=t('无法绘制地球，返回平面地图','Globe unavailable. Open the flat map');
    label(leave,t('退出全屏地图','Exit full map'));
    leave.innerHTML=symbol('exit')+'<span>'+t('退出全屏','Exit map')+'</span>';
    label(plus,t('放大','Zoom in'));label(minus,t('缩小','Zoom out'));
    label(reset,t('重置视角','Reset view'));
    focusMode(focusOnly);
    input.placeholder=t('搜索国家、地区或城市','Find a country, region or city');
    input.setAttribute('aria-label',input.placeholder);
    menu.setAttribute('aria-label',t('地点','Places'));
    node.setAttribute('aria-label',t('全球职位地球仪','Global jobs globe'));
    area.setAttribute('aria-label',t('拖动旋转，方向键移动，加减键缩放，回车选择中心地点。','Drag or use the arrow keys to rotate. Plus and minus zoom. Enter selects the centre.'));
    hint.innerHTML=symbol('move')+t('拖动旋转 · 点击地点看职位','Drag to rotate · Select a place for jobs');
    updateSummary();options();layout();
  }
  function countText(n){return en()?number(n)+(n===1?' job':' jobs'):number(n)+' 个职位'}
  function updateSummary(){
    summary.replaceChildren();
    hint.hidden=!unavailable.hidden;summary.hidden=false;
    if(selected){
      const country=regions.get(selected.id);
      const btn=element('button','jg-breadcrumb',selected.city&&country?country.label():t('全球','World'));
      btn.onclick=()=>selectPlace(selected.city&&country?country:null);
      summary.append(btn,element('span','','/'),element('b','',selected.label()),element('span','',countText(selectedCount)));
      status.textContent=selected.label()+' · '+countText(selectedCount);
      hint.hidden=true;
    }else{
      status.textContent='';
      summary.hidden=true;
    }
  }
  function selectPlace(p){
    closeOptions();input.blur();hover.hidden=true;
    if(focusOnly)focusMode(false);
    const refocus=selected===p;
    if(p?.city)onCity(p.zh);else onCountry(p?.id||'');
    if(refocus&&p)focusPlace(p);
  }
  // A text alternative also reaches tiny islands, obscured markers, and
  // locations with no results under the current filters.
  function options(){
    const q=norm(input.value);
    let list;
    if(q){
      const priority=p=>p.alias.includes(q)?0:p.alias.some(s=>s.startsWith(q))?1:2;
      list=places.filter(p=>p.alias.some(a=>a.includes(q)))
        .sort((a,b)=>priority(a)-priority(b)||b.count-a.count).slice(0,35);
    }else{
      const local=selected?ranked.filter(p=>p.city&&p.id===selected.id).slice(0,8):[];
      list=[...new Set([...local,...['东京','伦敦','上海','新加坡'].map(c=>towns.get(c)||regions.get('SG')),...ranked.filter(p=>!p.city).slice(0,12)])].filter(Boolean);
    }
    pickIndex=-1;input.removeAttribute('aria-activedescendant');
    menu.replaceChildren();
    list.forEach((p,i)=>{
      const b=element('button','jg-option');
      b.setAttribute('role','option');b.tabIndex=-1;b.id='jg-place-'+i;
      b.dataset.place=p.city?p.zh:p.id;
      b.append(element('span','',p.label()),element('small','',p.city?regions.get(p.id)?.label():p.id),
        element('b','',number(p.count)));
      b.onclick=()=>selectPlace(p);
      menu.append(b);
    });
    if(!list.length)menu.append(element('p','',t('没有匹配的地点','No places found')));
  }
  function openOptions(){
    options();menu.hidden=false;input.setAttribute('aria-expanded','true');
  }
  function closeOptions(){
    menu.hidden=true;input.value='';pickIndex=-1;
    input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
  }
  listen(input,'focus',openOptions);listen(input,'click',openOptions);listen(input,'input',openOptions);
  listen(searchBox,'focusout',e=>{if(!searchBox.contains(e.relatedTarget))closeOptions()});
  listen(menu,'mousedown',e=>e.preventDefault());
  listen(document,'pointerdown',e=>{if(!menu.hidden&&!searchBox.contains(e.target))closeOptions()});
  listen(input,'keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){e.stopPropagation();closeOptions();input.blur();return}
    if(e.key==='Enter'){e.preventDefault();menu.querySelectorAll('button')[Math.max(0,pickIndex)]?.click();return}
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    if(menu.hidden)openOptions();
    const els=menu.querySelectorAll('button');if(!els.length)return;
    pickIndex=clamp(pickIndex+(e.key==='ArrowUp'?-1:1),0,els.length-1);
    els.forEach((b,i)=>b.setAttribute('aria-selected',String(i===pickIndex)));
    els[pickIndex].scrollIntoView({block:'nearest'});
    input.setAttribute('aria-activedescendant',els[pickIndex].id);
  });

  const dots=new Map();
  function markers(){
    if(!box)return;
    const {cx,cy,w,h,r}=box,small=w<620;
    const projection=globeProjection(camera);
    const close=camera.zoom>=2, labels=[], used=new Set();
    const order=selected?[selected,...ranked]:ranked;
    const limit=small?6:10;
    for(const place of order){
      if(used.has(place)||used.size>=limit)continue;
      if(place!==selected&&place.city!==close)continue;
      // The highlighted country already has a breadcrumb. At city scale its
      // centroid would cover nearby city targets and suggest a false job site.
      if(close&&!place.city&&place===selected&&ranked.some(p=>p.city&&p.id===place.id))continue;
      const pos=projection.project(place);
      if(pos.z<.17)continue;
      const x=cx+r*pos.x,y=cy+r*pos.y;
      const name=place.label(),count=place===selected?selectedCount:place.count;
      const width=36+(en()?7.8:13)*name.length+number(count).length*7;
      if(width>w-14&&place!==selected)continue;
      if(x<12||x>w-12||y<(small?101:121)||y>h-58)continue;
      const left=clamp(x-width/2,7,Math.max(7,w-width-7)),right=left+width;
      if(right>w-(small?61:86)&&y>h-(small?181:214))continue;
      if(labels.some(b=>Math.abs(y-b.y)<(small?49:55)&&left<b.right+6&&right>b.left-6))continue;
      labels.push({left,right,y});used.add(place);
      let pin=dots.get(place);
      if(!pin){
        pin=element('button','jg-pin');pin.dataset.place=place.city?place.zh:place.id;
        pin.append(element('i',''),element('span',''),element('b',''));
        pin.onclick=e=>{if(e.detail===0)selectPlace(place)};
        dots.set(place,pin);marks.append(pin);
      }
      if(pin.children[1].textContent!==name)pin.children[1].textContent=name;
      if(pin.lastChild.textContent!==number(count))pin.lastChild.textContent=number(count);
      pin.setAttribute('aria-label',name+' · '+countText(count));
      pin.setAttribute('aria-pressed',String(place===selected));
      pin.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
      pin.style.setProperty('--shift',(left+width/2-x)+'px');
    }
    for(const [p,b] of dots)if(!used.has(p)){b.remove();dots.delete(p)}
  }
  function layout(){
    if(!node.isConnected||!area.clientWidth||!area.clientHeight){stop();return}
    const w=area.clientWidth,h=area.clientHeight;
    const radius=Math.min(w*.472,(h-72)*.48);
    box={w,h,cx:w/2,cy:h/2+5,radius:Math.max(65,radius)};
    if(!surface&&unavailable.hidden){
      if(typeof Path2D==='function'){
        try{surface=globeSurface(canvas,world,requestDraw)}catch{surface=null}
      }
      if(!surface){
        unavailable.hidden=false;controls.hidden=area.hidden=hint.hidden=true;
      }
    }
    requestDraw();
  }
  function draw(moving=false){
    if(!box||!node.isConnected||!surface)return;
    const {cx,cy,radius}=box,r=box.r=radius*camera.zoom;
    Object.assign(disc.style,{left:cx-r+'px',top:cy-r+'px',width:r*2+'px',height:r*2+'px'});
    try{surface.draw(camera,box,selected?.id,moving)}
    catch{
      stop();surface.destroy();surface=null;
      unavailable.hidden=false;controls.hidden=area.hidden=hint.hidden=true;
      return;
    }
    markers();
    minus.disabled=camera.zoom<=.76;plus.disabled=camera.zoom>=14;
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;anim=velocity=null;
    clearTimeout(wheelTimer);wheelTimer=null;
  }
  function requestDraw(){
    if(!frame&&node.isConnected&&box&&!signal.aborted)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!node.isConnected||signal.aborted)return;
    if(anim){
      const t=clamp((now-anim.time)/anim.ms,0,1),smooth=t*t*(3-2*t);
      camera={lon:wrap(anim.from.lon+anim.delta*smooth),lat:anim.from.lat+(anim.to.lat-anim.from.lat)*smooth,
        zoom:anim.from.zoom+(anim.to.zoom-anim.from.zoom)*smooth};
      if(t===1)anim=null;
    }
    if(velocity){
      const dt=clamp(now-velocity.time,0,48);
      velocity.time=now;
      rotate(velocity.x*dt,velocity.y*dt);
      const fade=Math.exp(-dt/150);
      velocity.x*=fade;velocity.y*=fade;
      if(Math.hypot(velocity.x,velocity.y)<.02)velocity=null;
    }
    draw(!!(anim||velocity||drag||wheelTimer));
    if(anim||velocity)requestDraw();
  }
  function flyTo(to,ms=540){
    stop();hover.hidden=true;
    if(reduced?.matches||!box||!node.isConnected)camera={...to};
    else anim={from:camera,to,delta:wrap(to.lon-camera.lon),ms,time:performance.now()};
    requestDraw();
  }
  function focusPlace(p){
    const zoom=p.city?5.4:['RU','CA','US','CN','AU','BR'].includes(p.id)?2.35:
      ['HK','MO','SG'].includes(p.id)?7:3.5;
    flyTo({lon:p.lon,lat:p.lat,zoom});
  }
  function rotate(dx,dy){
    const degrees=57.296/(box.radius*camera.zoom);
    camera.lon=wrap(camera.lon-dx*degrees/Math.max(.4,Math.cos(camera.lat*Math.PI/180)));
    camera.lat=clamp(camera.lat+dy*degrees,-89,89);
  }
  function zoomBy(factor,point){
    if(!box)return;
    const next=clamp(camera.zoom*factor,.76,14);
    const target={...camera,zoom:next};
    if(!point){flyTo(target,230);return}
    // Re-centre around the cursor or the midpoint of a two-finger gesture.
    const x=(point.x-box.cx)/box.radius,y=(point.y-box.cy)/box.radius;
    const before=globeProjection(camera).invert(x/camera.zoom,y/camera.zoom);
    if(before){
      for(let i=0;i<2;i++){
        const after=globeProjection(target).invert(x/next,y/next);
        if(!after)break;
        target.lon=wrap(target.lon+wrap(before.lon-after.lon));
        target.lat=clamp(target.lat+before.lat-after.lat,-89,89);
      }
    }
    camera=target;requestDraw();
  }
  function local(e){
    const rect=area.getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  }
  function hit(point){
    if(!box?.r)return;
    const p=globeProjection(camera).invert((point.x-box.cx)/box.r,(point.y-box.cy)/box.r);
    if(!p)return;
    const coords={latitude:p.lat,longitude:p.lon,accuracy:0};
    const id=locateRegion(world,coords)?.id;
    if(!id)return;
    if(camera.zoom>=2){
      const city=towns.get(nearbyCity(id,coords));
      if(city)return city;
    }
    return regions.get(id);
  }
  function midpoint(){
    const [a,b=a]=touches.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  listen(area,'pointerdown',e=>{
    if(e.button!==0||!box)return;
    stop();hover.hidden=true;
    touches.set(e.pointerId,local(e));
    area.setPointerCapture?.(e.pointerId);
    anchor=midpoint();drag=touches.size>1;
    origin=e.target.closest('.jg-pin')?.dataset.place;
    last={time:performance.now(),x:0,y:0};
  });
  listen(area,'pointermove',e=>{
    if(!box)return;
    if(!touches.has(e.pointerId)){
      if(e.pointerType!=='mouse'||touches.size||anim||velocity||wheelTimer)return;
      const pt=local(e);
      const place=e.target.closest('button')?null:hit(pt);
      hover.hidden=!place;
      if(place){
        hover.textContent=place.label()+' · '+countText(place.count);
        hover.style.left=clamp(pt.x-hover.offsetWidth/2,5,box.w-hover.offsetWidth-5)+'px';
        hover.style.top=(pt.y<70?pt.y+18:pt.y-47)+'px';
      }
      return;
    }
    touches.set(e.pointerId,local(e));
    const pt=midpoint(),dx=pt.x-anchor.x,dy=pt.y-anchor.y;
    if(!drag&&Math.hypot(dx,dy)<6)return;
    drag=true;area.classList.add('jg-dragging');
    rotate(dx,dy);
    if(anchor.d&&pt.d)zoomBy(pt.d/anchor.d,pt);
    const time=performance.now(),dt=Math.max(9,time-last.time);
    last={time,x:last.x*.3+.7*dx/dt,y:last.y*.3+.7*dy/dt};
    anchor=pt;requestDraw();
  });
  function release(e){
    if(!touches.delete(e.pointerId))return;
    if(touches.size){anchor=midpoint();last={time:0,x:0,y:0};return}
    area.classList.remove('jg-dragging');
    const end=local(e);
    const moved=drag||Math.hypot(end.x-anchor.x,end.y-anchor.y)>=6;
    drag=false;
    if(e.type==='pointerup'){
      if(!moved){
        const place=origin?(towns.get(origin)||regions.get(origin)):hit(end);
        if(place)selectPlace(place);
      }else if(!reduced?.matches&&performance.now()-last.time<75&&Math.hypot(last.x,last.y)>.13){
        velocity={time:performance.now(),x:clamp(last.x,-1.6,1.6),y:clamp(last.y,-1.6,1.6)};
      }
    }
    requestDraw();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(area,event,release);
  listen(area,'pointerleave',()=>{hover.hidden=true});
  listen(area,'wheel',e=>{
    if(!e.deltaY||!box||touches.size)return;
    e.preventDefault();
    stop();hover.hidden=true;
    zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1),-180,180)*.0025),local(e));
    wheelTimer=setTimeout(()=>{wheelTimer=null;requestDraw()},110);
  },{passive:false});
  listen(area,'keydown',e=>{
    if(e.target!==area||!box)return;
    if(e.key==='+'||e.key==='=')zoomBy(1.55);
    else if(e.key==='-')zoomBy(1/1.55);
    else if(e.key==='Home')flyTo(home);
    else if(e.key==='Enter'){
      const p=hit({x:box.cx,y:box.cy});
      if(p)selectPlace(p);
    }else if(e.key.startsWith('Arrow')){
      stop();rotate(e.key==='ArrowRight'?-58:e.key==='ArrowLeft'?58:0,e.key==='ArrowDown'?-58:e.key==='ArrowUp'?58:0);
      requestDraw();
    }else return;
    e.preventDefault();
  });
  listen(document,'keydown',e=>{
    if(e.key!=='Escape'||!node.isConnected||document.querySelector('dialog[open]')||e.defaultPrevented||
       document.querySelector('.nj-menu[open]')||e.target.closest('input,select,textarea,[contenteditable]'))return;
    if(focusOnly)focusMode(false);else onExit();
  },{capture:true});
  node.cityName=name=>towns.get(name)?.en;
  node.select=(city,id,jobs,totals)=>{
    hover.hidden=true;
    const old=selected;
    selected=towns.get(city)||regions.get(id)||null;
    selectedCount=jobs;
    if(totals){
      const counts=countGlobeJobs(totals);
      for(const p of places)p.count=(p.city?counts.cities.get(p.zh):counts.countries.get(p.id))||0;
      ranked=places.filter(p=>p.count>0).sort((a,b)=>b.count-a.count);
      if(!menu.hidden)options();
    }
    updateSummary();
    if(old!==selected){
      if(selected)focusPlace(selected);else flyTo(home);
    }
    layout();
  };
  node.suspend=()=>{
    stop();touches.clear();drag=false;area.classList.remove('jg-dragging');
    hover.hidden=true;closeOptions();focusMode(false);
    surface?.destroy();surface=null;box=null;
  };
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(layout):null;
  if(resize)resize.observe(area);else listen(window,'resize',layout);
  const lang=new MutationObserver(language);
  lang.observe(document.documentElement,{attributeFilter:['lang']});
  signal.addEventListener('abort',()=>{lang.disconnect();resize?.disconnect();node.suspend()},{once:true});
  language();
  return node;
}

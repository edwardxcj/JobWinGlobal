import { resumeData } from './resumeData.js';
// The preview and PDF share one layout in A4 points. Text coordinates are
// alphabetic baselines; each text operation also carries its measured width.
const PAGE = 595, BOTTOM = 804;
const SANS = 'Arial, "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", "Noto Sans CJK SC", sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Songti SC", SimSun, serif';
const SONG = '"Times New Roman", "Songti SC", SimSun, serif';
const NAVY = '#162b41', INK = '#202c3a', MUTED = '#49596c', RULE = '#c5d1dd';
const themes = {
  classic:   {font:SERIF, centered:true, size:26},
  corporate: {font:SANS, size:25},
  formal:    {font:SONG, centered:true, size:25},
  campus:    {font:SANS, size:25},
  global:    {font:SANS, size:26},
  executive: {font:SERIF, size:27},
  minimalInk:{font:SANS, size:28},
  timeline:  {font:SANS, size:26},
  editorial: {font:SERIF, size:29},
};
const clean = value => String(value ?? '').replace(/\r\n?/g,'\n').replace(/\t/g,'    ').trim();
const rect = (x,y,w,h,color) => ({type:'rect',x,y,w,h,color});
const graphemes = typeof Intl!=='undefined' && typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, {granularity:'grapheme'}) : null;

// Find the last fitting grapheme without measuring the entire remaining
// paragraph on each line. Prefer a word boundary and keep closing punctuation
// off the next line. Unbroken identifiers and long URLs can still wrap.
function wrap(text, limit, width) {
  if(text.length < 140 && width(text)<=limit)return [text];
  const chars = graphemes ? Array.from(graphemes.segment(text), s=>s.segment) : Array.from(text);
  const lines=[];
  for(let start=0;start<chars.length;){
    const slice=end=>chars.slice(start,end).join('');
    let fit=start, end=Math.min(start+96,chars.length);
    while(width(slice(end))<=limit){
      fit=end;
      if(end===chars.length)break;
      end=Math.min(chars.length,start+(end-start)*2);
    }
    while(end-fit>1){
      const mid=Math.floor((fit+end)/2);
      if(width(slice(mid))<=limit)fit=mid;
      else end=mid;
    }
    fit=Math.max(start+1,fit);
    if(fit<chars.length){
      const earliest=start+Math.ceil((fit-start)*.55);
      for(let i=fit;i>=earliest;i--){
        if(/^[，。；：、！？”’）》】」』….,;:!?%)}\]]/.test(chars[i]) || /[（“‘《【「『({\[]$/u.test(chars[i-1]))continue;
        if(/[\s\-–—\/]/.test(chars[i-1]) || /\s/.test(chars[i]) ||
           /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(chars[i-1]+chars[i])){
          fit=i;
          break;
        }
      }
    }
    const line=slice(fit).trimEnd();
    if(line)lines.push(line);
    start=fit;
    while(start<chars.length && /^\s+$/.test(chars[start]))start++;
  }
  return lines;
}

export function resumeLayout(model,measure) {
  const kind=Object.hasOwn(themes,model.template)?model.template:'classic';
  const theme=themes[kind];
  const settings=resumeData.resolveStyle(kind,{accent:model.accent,...model.style});
  const {accent,margin,size:bodySize,spacing}=settings;
  const executive=kind==='executive', formal=kind==='formal', corporate=kind==='corporate';
  const campus=kind==='campus', global=kind==='global';
  const minimal=kind==='minimalInk', timeline=kind==='timeline', editorial=kind==='editorial';
  const overrideFont=settings.font==='serif'?SERIF:settings.font==='sans'?SANS:null;
  const bodyFont=overrideFont||(formal?SONG:editorial?SERIF:SANS);
  const titleFont=overrideFont||theme.font;
  const left=margin+(timeline?17:0), right=PAGE-margin, span=right-left;
  const pitch=bodySize*spacing;
  const density=Math.min(1.15,pitch/16);
  const rows=[];
  const style=(size,bold,color,font=bodyFont)=>({size,bold,color,font});
  const width=(s,t)=>measure(t,s.size,s.bold,s.font);
  const text=(s,t,x,y)=>({type:'text',...s,text:t,x,y,width:width(s,t)});
  const row=(h,gap,ops,keep=false,hero=false)=>rows.push({h,gap:gap*density,ops,keep,hero});
  const split=(s,t,w)=>t.split('\n').flatMap(p=>p.trim()?wrap(p.trim(),w,v=>width(s,v)):[]);

  // Put contact fields on the same line when possible. Never break a field
  // across two lines merely to squeeze it into a partially occupied row.
  const inset=corporate?14:0;
  const headerWidth=span-inset-(campus?38:0);
  function header(value,s,gap){
    for(const line of split(s,clean(value),headerWidth)){
      const x=theme.centered?(PAGE-width(s,line))/2:left+inset;
      row(s.size*1.24,rows.length?gap:0,[text(s,line,x,s.size*.95)],true,true);
    }
  }
  header(model.name,style(theme.size,true,executive?'#ffffff':campus||theme.centered||minimal||editorial||timeline?accent:INK,titleFont),2);
  header(model.target,style(12.4,corporate||campus,executive?'#f4deaf':corporate?accent:INK),3);
  const contact=style(9.6,false,executive?'#e6edf4':MUTED);
  let fields=[], fieldWidth=0;
  function flush(){
    if(!fields.length)return;
    let x=theme.centered?(PAGE-fieldWidth)/2:left+inset;
    const ops=[];
    for(const t of fields){
      if(ops.length)ops.push(rect(x-9,3,.7,9,executive?accent:'#a5b2c0'));
      ops.push(text(contact,t,x,11));
      x+=width(contact,t)+18;
    }
    row(15,rows.length?5:0,ops,true,true);
    fields=[];fieldWidth=0;
  }
  for(const field of model.contacts||[]){
    for(const line of split(contact,clean(field),headerWidth)){
      const w=width(contact,line);
      if(fieldWidth+w+18>headerWidth)flush();
      fieldWidth+=w+(fields.length?18:0);
      fields.push(line);
    }
  }
  flush();
  if(rows.length){
    const last=rows.at(-1);
    last.keep=false;
    last.h+=executive?20:12;
  }

  function sectionTitle(title) {
    const s=style(Math.max(bodySize+1.4,editorial?14:formal?13.5:12.5),true,executive?NAVY:accent,titleFont);
    const offset=corporate?11:campus?15:executive?10:0;
    const lines=split(s,title,span-offset);
    lines.forEach((t,i)=>{
      const h=corporate?24:21, x=formal?(PAGE-width(s,t))/2:left+offset;
      const ops=[];
      if(corporate)ops.push(rect(left,0,span,h,'#edf4fc'),rect(left,0,3,h,accent));
      if(campus)ops.push(rect(left,6,8,8,accent));
      if(executive)ops.push(rect(left,3,2.5,14,accent));
      if(timeline)ops.push(rect(margin+1,7,7,7,accent),rect(margin+3,9,3,3,'#ffffff'));
      if(editorial)ops.push(rect(left,0,span,.6,accent));
      if(global)ops.push(rect(left,h-1,span,.8,accent));
      if(formal && x-left>21){
        ops.push(rect(left,10,x-left-12,.65,accent),rect(PAGE-x+12,10,x-left-12,.65,accent));
      }else if(!corporate&&!global&&!formal&&!minimal&&!timeline&&!editorial){
        const end=x+width(s,t)+11;
        if(end<right-10)ops.push(rect(end,10,right-end,.7,RULE));
      }
      ops.push(text(s,t,x,h/2+s.size*.33));
      row(h,i?0:14,ops,true);
    });
  }

  function itemRows(item,gap){
    const first=rows.length;
    const heading=clean(item.heading), meta=clean(item.meta);
    const label=style(bodySize+.6,true,global?'#111820':INK);
    const labelHeight=Math.max(15,bodySize+6.4), baseline=labelHeight*.735;
    const note=style(9.7,false,MUTED);
    const body=style(bodySize,false,INK);
    const side=heading && meta && !meta.includes('\n') && width(note,meta)<=span*.38;
    const lines=split(label,heading,span-(side?width(note,meta)+15:0));
    lines.forEach((line,i)=>{
      const ops=[text(label,line,left,baseline)];
      if(side&&i===lines.length-1)ops.push(text(note,meta,right-width(note,meta),baseline));
      row(labelHeight,i?0:gap,ops,true);
    });
    if(!side)for(const t of split(note,meta,span)){
      row(15,rows.length===first?gap:0,[text(note,t,left,11)],true);
    }
    let blank=0;
    const detailsStart=rows.length;
    for(const paragraph of clean(item.details).split('\n')){
      const t=paragraph.trim();
      if(!t){blank=5;continue;}
      const marker=t.match(/^(?:[-*•●▪◦–—]|\d{1,3}[.)、])\s*/u)?.[0];
      const indent=marker?Math.min(width(body,marker),32):0;
      wrap(t,span-indent,v=>width(body,v)).forEach((line,i)=>{
        const space=rows.length===first?gap:i?0:blank+1.6;
        row(pitch,space,[text(body,line,left+(i?indent:0),pitch*.5+bodySize*.34)]);
      });
      blank=0;
    }
    // Keep a compact entry together and avoid a loose first or last line of
    // a longer description at a page boundary.
    const last=rows.length-1;
    if(last>=first){
      if(last-first<=3)for(let i=first;i<last;i++)rows[i].keep=true;
      if(last>detailsStart)rows[detailsStart].keep=rows[last-1].keep=true;
      rows[last].keep=false;
    }
  }
  for(const section of model.sections||[]){
    const items=(section.items||[]).filter(r=>clean(r.heading)||clean(r.meta)||clean(r.details));
    if(!items.length)continue;
    const title=clean(section.title);
    if(title)sectionTitle(title);
    items.forEach((entry,i)=>itemRows(entry,i?8:title?5:13));
  }

  // A row carries its required space for a break decision. Bound the lookahead
  // so that oversized user-supplied headings can always spill onto another page.
  for(let i=rows.length-1;i>=0;i--){
    const r=rows[i], next=rows[i+1];
    const follow=r.keep&&next?next.gap+next.need:0;
    r.need=r.h+(follow>180?next.h+next.gap:follow);
  }
  const pages=[[]];
  let page=pages[0],y=executive?29:34, heroTop=y, heroBottom=0, railStart=0;
  function decorate(){
    if(railStart)page.unshift(rect(margin+4,railStart,1,y-railStart,'#c4ddd7'));
    if(!heroBottom)return;
    if(executive){
      page.unshift(rect(0,0,PAGE,heroBottom,NAVY),rect(0,heroBottom-2.5,PAGE,2.5,accent));
    }else if(minimal){
      page.unshift(rect(left,heroBottom-2,43,2,accent));
    }else if(timeline){
      page.unshift(rect(margin+1,heroTop+4,7,Math.max(10,heroBottom-heroTop-16),accent));
    }else if(editorial){
      page.unshift(rect(left,heroTop-11,span,4,accent));
    }else if(corporate){
      page.unshift(rect(left,heroTop+2,4,Math.max(8,heroBottom-heroTop-12),accent));
    }else if(campus){
      page.unshift(rect(right-24,heroTop+2,15,15,accent),rect(right-7,heroTop+19,7,7,accent));
    }else{
      page.unshift(rect(left,heroBottom-1,span,global ? .85 : 1.25,accent));
      if(formal)page.unshift(rect(left,heroBottom-4,span,.45,accent));
    }
  }
  for(const r of rows){
    if(page.length&&y+r.gap+r.need>BOTTOM){
      decorate();
      page=[];pages.push(page);
      y=heroTop=36;heroBottom=railStart=0;
    }
    if(page.length)y+=r.gap;
    if(timeline&&!r.hero&&!railStart)railStart=y+6;
    for(const op of r.ops)page.push({...op,y:op.y+y});
    y+=r.h;
    if(r.hero)heroBottom=y;
  }
  decorate();
  return pages;
}

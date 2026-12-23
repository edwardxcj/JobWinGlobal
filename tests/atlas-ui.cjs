// 真实快照的离线交互与逐国核对。无需联网，不读取求职者记录。
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const data = require('../data/positions.json');
data.groups.tencent=require('../data/tencent.json');
const extra=[...require('../data/companies.json').boards,...require('../data/regional.json').boards];
for(const b of extra){
  if(b.regional||b.sector)b.rows=b.rows.filter(r=>!r[6]||Date.parse(r[6])>Date.now());
  data.groups[b.token]=b.rows;
}
const world = require('../data/world.json');
const html = fs.readFileSync(require('node:path').join(__dirname, '../preview.html'),'utf8');
const wait = n=>new Promise(resolve=>setTimeout(resolve,n));
(async()=>{
  const {jobCountries}=await import('../modules/countries.js');
  const {jobBoards,matchesJob}=await import('../modules/live.js');
  const {postingEnglish,postingChinese}=await import('../modules/contentLanguage.js');
  const sample=Object.freeze({title:'数据分析师',company:'腾讯',location:'广东省深圳市南山区，中国大陆'});
  assert.equal(postingEnglish(sample.title,'title'),'Data Analyst');
  assert.equal(postingEnglish(sample.location,'location'),'Nanshan District, Shenzhen, Guangdong, Mainland China');
  assert(matchesJob(sample,{keyword:'data analyst tencent nanshan'}));
  assert.equal(postingChinese('Market Manager, Europe','title'),'市场经理（欧洲）');
  assert.equal(postingChinese('San Francisco, CA, US','location'),'旧金山，加利福尼亚州，美国');
  assert(matchesJob({title:'Manager',location:'Berlin, Germany',company:'Test'},{keyword:'柏林'}));
  const urls=new Set(), groups=new Map(), problems=[];
  for(const b of [...jobBoards,...extra.map(b=>({...b,postingTemplate:b.template}))]) {
    for(const [id,title,location] of data.groups[b.token]){
      const url=b.postingTemplate.replaceAll('{id}',String(id));
      assert(!urls.has(url));urls.add(url);
      const ids=jobCountries({location});
      for(const iso of ids.length?ids:['ZZ']){
        if(!groups.has(iso))groups.set(iso,new Set());
        groups.get(iso).add(url);
      }
    }
  }
  let csv, name;
  const dom=new JSDOM(html,{url:'https://localhost/index.html#recruitment',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
    w.localStorage.setItem('jw-ui-language', 'zh-CN');
    w.Blob=Blob;
    w.URL.createObjectURL=blob=>{csv=blob;return 'blob:test';};
    w.HTMLAnchorElement.prototype.click=function(){name=this.download;};
    w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.fetch=()=>{problems.push('unexpected network');throw Error('Offline')};
    w.addEventListener('error',e=>problems.push(String(e.error)));
  }});
  const w=dom.window, q=s=>w.document.querySelector(s), all=s=>Array.from(w.document.querySelectorAll(s));
  const input=(s,v,ev='input')=>{const t=q(s);t.value=v;t.dispatchEvent(new w.Event(ev,{bubbles:true}));};
  const mapClick=iso=>q('path[data-iso="'+iso+'"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  const num=t=>Number(t.textContent.replace(/\D/g,''));
  const links=()=>all('.live-row .jw-tool-actions a').map(a=>a.href);
  await wait(80);
  assert.deepEqual(problems,[]);
  assert.equal(all('path[data-iso]').length, world.length);
  assert.equal(all('.atlas-ranked button').length,groups.size-1);
  assert.equal(num(q('.atlas-counts b')), urls.size);
  assert.equal(links().length,50);
  assert(q('.atlas-age').textContent.includes('快照'));
  for(const el of all('.atlas-country')) assert.equal(num(el.querySelector('b')),groups.get(el.dataset.country).size,el.dataset.country);
  const check=iso=>{
    const group=groups.get(iso);
    assert.equal(num(q('.atlas-n')),group.size);
    assert.equal(num(q('.live-head h2')),group.size);
    assert.equal(num(q('.atlas-show')),group.size);
    assert.deepEqual(all('.atlas-post').map(a=>a.href),links().slice(0,3));
    assert(links().every(u=>group.has(u)));
  };
  mapClick('AU');check('AU');
  assert.equal(q('path.is-selected').dataset.iso,'AU');
  q('.atlas-export').click();
  assert.match(name,/澳大利亚.*csv/);
  const exported=await csv.text();
  const exportLinks=Array.from(exported.matchAll(/"(https:[^"]+)"/g),m=>m[1]);
  assert.equal(exportLinks.length,groups.get('AU').size);
  assert.deepEqual(new Set(exportLinks),groups.get('AU'));
  const seen=new Set(links());
  while(q('.live-pagination button:last-child') && !q('.live-pagination button:last-child').disabled) {
    q('.live-pagination button:last-child').click();
    for(const url of links()) {assert(!seen.has(url));seen.add(url);}
  }
  assert.deepEqual(seen,groups.get('AU'));
  mapClick('CN');check('CN');q('.atlas-reset').click();
  for (const term of ['SG','新加坡','Singapore']) {
    input('.atlas-search input',term);
    assert.equal(q('.atlas-ranked button').dataset.country,'SG');
    q('.atlas-ranked button').click();check('SG');q('.atlas-back').click();
  }
  q('.atlas-extras button').click();check('ZZ');
  q('#jw-my-applications').click();q('#jw-available').click();check('ZZ');
  q('.atlas-reset').click();
  q('.atlas-visibility').click();assert(q('.atlas-captions').hidden);
  q('.atlas-visibility').click();assert(!q('.atlas-captions').hidden);
  q('button[aria-label="放大地图"]').click();assert(q('.atlas-surface.is-zoomed'));
  q('button[aria-label="恢复世界范围"]').click();assert(!q('.atlas-surface.is-zoomed'));
  mapClick(world.find(g=>!groups.has(g.id)).id);
  assert.equal(links().length,0);assert(q('.atlas-show').hidden);
  mapClick('US');check('US');
  input('#jw-jobs-keyword','zzzzq-no-such-job');await wait(250);
  assert.equal(links().length,0);
  q('.atlas-actions button[type=reset]').click();
  assert.equal(num(q('.live-head h2')),urls.size);
  assert.equal(q('.atlas-detail').hidden,true);
  input('#jw-jobs-keyword','运营基础平台方向');await wait(360);
  const wolt=q('.live-row h3[data-jw-zh="高级软件工程师（运营基础平台方向）"]');
  assert(wolt);
  assert.equal(wolt.textContent,'高级软件工程师（运营基础平台方向）');
  const originalLink=wolt.closest('article').querySelector('.jw-tool-actions a').href;
  q('#jw-language').click();
  assert.equal(wolt.textContent,'Senior Software Engineer, Operations Foundations');
  assert.equal(wolt.closest('article').querySelector('.jw-tool-actions a').href,originalLink);
  q('#jw-language').click();
  assert.equal(wolt.textContent,'高级软件工程师（运营基础平台方向）');
  input('#jw-jobs-keyword','腾讯');await wait(360);
  assert(links().some(url=>/^https:\/\/careers.tencent.com\/jobdesc.html\?postId=\d{19}$/.test(url)));
  q('.atlas-actions button[type=reset]').click();
  input('#jw-jobs-limit','all','change');assert.equal(links().length,200);
  q('.live-pagination button').click();assert.equal(links().length,400);
  assert.deepEqual(problems,[]);
  input('#jw-jobs-limit','20','change');
  input('#jw-jobs-keyword','故意无匹配记录');
  q('button[aria-label="小红书 · 查看岗位"]').click();
  assert.equal(q('#jw-jobs-keyword').value,'');
  assert.equal(q('#jw-jobs-board').value,'company:小红书');
  assert.equal(num(q('.live-head h2')),data.groups.xhscampus.length+data.groups.xhssocial.length);
  assert(links().every(url=>url.startsWith('https://job.xiaohongshu.com/')));
  assert.equal(q('.atlas-employers').hidden,false);
  const chip=name=>all('.atlas-employers button').find(b=>b.textContent.startsWith(name));
  assert.equal(chip('小红书').getAttribute('aria-pressed'),'true');
  chip('京东').click();
  assert.equal(num(q('.live-head h2')),data.groups.jdcn.length);
  assert(links().every(url=>url.startsWith('https://zhaopin.jd.com/web/job-info-detail?requementId=')));
  for(const b of extra){
    input('#jw-jobs-board',b.token,'change');
    assert.equal(num(q('.live-head h2')),b.rows.length);
    const expected=new Set(b.rows.map(r=>b.template.replace('{id}',r[0])));
    assert(links().length===Math.min(b.rows.length,20)&&links().every(u=>expected.has(u)),b.name);
  }
  assert.deepEqual(problems,[]);
  input('#jw-jobs-board','mihoyo','change');
  const query=q('.atlas-refresh button');
  w.fetch=async(url,options)=>{
    assert.equal(url,'/jobs/china/mihoyo');
    assert.equal(options.credentials,'omit');
    return {ok:true,json:async()=>({token:'mihoyo',rows:[['999','测试用职位','上海，中国大陆','','','']]})};
  };
  query.click();await wait(80);
  assert.deepEqual(links(),['https://jobs.mihoyo.com/position/999']);
  w.fetch=async()=>({ok:false});
  query.click();await wait(80);
  assert.match(q('.live-summary').textContent,/保留上次结果/);
  assert.equal(links().length,1);
  assert.deepEqual(problems,[]);
  w.close();
  console.log('Map counts, snapshot links, AU pages, country switching, search, zoom, empty state, reset and offline mode passed.',urls.size,groups.size-1);
})().catch(e=>{console.error(e);process.exitCode=1;});

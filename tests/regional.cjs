// Exercise a built page with no outbound requests and no persistent user state.
const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {boards,titles}=require('../data/regional.json');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../preview.html'),'utf8');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
  const {matchesJob}=await import('../modules/live.js');
  const {jobCountries}=await import('../modules/countries.js');
  const {titleZh,setTitles}=await import('../modules/titles.js');
  const {mainlandCities}=await import('../modules/mainland.js');
  setTitles(titles);
  const posts=new Map(), places=new Map(), problems=[];
  for(const b of boards){
    assert(b.regional&&b.snapshotOnly&&!b.sector);
    for(const [id,title,location,,,company,end] of b.rows){
      const url=b.template.replace('{id}',id);
      assert(url!==b.url&&url.startsWith('https://')&&company&&title);
      assert(!posts.has(url));
      if(!/[一-龥]/.test(title))assert(titleZh(title));
      if(end&&Date.parse(end)<=Date.now())continue;
      posts.set(url,{title,company,location});
      if(!places.has(location)){
        assert.deepEqual(jobCountries({location}),['CN']);
        const names=mainlandCities.map(r=>r[0]).filter(city=>matchesJob({location},{city}));
        assert(names.length,location);
        places.set(location,names);
      }
    }
  }
  const covered=new Set([...places.values()].flat());
  assert(covered.size>250);
  const {window:w}=new JSDOM(html,{
    url:'https://www.jobwinglobal.com/#recruitment/chinese/regional/潍坊',
    runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
      w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
      w.fetch=async url=>{
        if(url==='/api/me')return Response.json({data:{},rev:0,configured:true});
        problems.push(url);
        throw Error('Unexpected network access');
      };
      w.addEventListener('error',e=>problems.push(String(e.error)));
    }
  });
  try{
    const q=s=>w.document.querySelector(s),all=s=>[...w.document.querySelectorAll(s)];
    const change=(k,v)=>{
      const control=q('#jw-jobs-'+k);
      control.value=v;
      control.dispatchEvent(new w.Event('change',{bubbles:true}));
    };
    const number=()=>Number(q('.live-head h2').textContent.replace(/\D/g,''));
    const check=city=>{
      assert.equal(q('#jw-jobs-board').value,'sector:regional');
      assert.equal(q('#jw-jobs-region').value,'中国大陆');
      assert.equal(q('#jw-jobs-city').value,city);
      assert(q('.atlas-more').open);
      assert(q('.live-head h2').textContent.includes(city));
      const expected=[...posts.values()].filter(p=>places.get(p.location).includes(city)).length;
      assert(expected>0);
      assert.equal(number(),expected);
      assert.equal(all('.live-row').length,Math.min(50,expected));
      for(const row of all('.live-row')){
        const url=row.querySelector('.jw-tool-actions a').href;
        const post=posts.get(url);
        assert(post&&places.get(post.location).includes(city));
        assert.equal(row.querySelector('h3').textContent,post.title);
        assert.equal(row.querySelector('.live-meta a').textContent,post.company);
      }
    };
    await wait(180);
    assert.deepEqual(problems,[]);
    check('潍坊');
    for(const city of ['吉安','柳州','曲靖','龙岩','荆门','巴彦淖尔','滨州']){
      change('city',city);
      check(city);
    }
    change('keyword','京博');
    assert(number()>0&&all('.live-row').every(n=>n.textContent.includes('京博')));
    q('.atlas-refresh button').click();
    await wait(45);
    assert.match(q('.live-summary').textContent,/快照/);
    if(!process.argv[2]){
      q('.live-row button').click();
      assert.equal(q('.live-row button').getAttribute('aria-pressed'),'true');
      const link=q('.live-row .jw-tool-actions a').href;
      q('.live-row button:nth-child(2)').click();
      q('dialog[open] button[type=submit]').click();
      assert.equal(q('.jw-app-job a').href,link);
    }
    change('keyword','');
    change('city','');
    assert.equal(number(),posts.size);
    q('[data-sector=regional]').click();
    assert.equal(q('#jw-jobs-board').value,'');
    assert(number()>posts.size);
    q('[data-sector=regional]').click();
    assert.equal(number(),posts.size);
    assert.deepEqual(problems,[]);
    console.log('Regional job links, filters and offline refresh passed.',posts.size,'jobs in',covered.size,'locations');
  } finally {w.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

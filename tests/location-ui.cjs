// Offline only. Pass a built production HTML file as argv[2] to test that bundle.
const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(process.argv[2] || path.join(__dirname,'../preview.html'),'utf8');
const sydney={coords:{latitude:-33.8688,longitude:151.2093,accuracy:35}};
const beijing={coords:{latitude:39.9042,longitude:116.4074,accuracy:42}};
const london={coords:{latitude:51.5074,longitude:-.1278,accuracy:45}};
const ocean={coords:{latitude:-40,longitude:-130,accuracy:30}};

(async()=>{
  const fixes=[],problems=[];
  const {window:w}=new JSDOM(html,{
    url:'https://localhost/index.html#recruitment',runScripts:'dangerously',pretendToBeVisual:true,
    beforeParse(w){
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.addEventListener('error',e=>problems.push(String(e.error)));
      w.fetch=async url=>{
        if(url==='/api/me')return Response.json({data:{},rev:0,configured:true});
        problems.push('Unexpected fetch: '+url);
        throw Error('Offline');
      };
      w.XMLHttpRequest.prototype.send=()=>{problems.push('Unexpected XHR');};
      w.navigator.sendBeacon=()=>{problems.push('Unexpected beacon');return false;};
      Object.defineProperty(w,'isSecureContext',{value:true});
      Object.defineProperty(w.navigator,'geolocation',{value:{
        getCurrentPosition(ok,fail,options){fixes.push({ok,fail,options});},
        watchPosition(){problems.push('Unexpected continuous location access');},
      }});
    },
  });
  try{
    const q=s=>w.document.querySelector(s);
    const click=s=>q(s).click();
    const country=()=>q('path.is-selected')?.dataset.iso;
    const map=id=>q('path[data-iso="'+id+'"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
    const change=(key,value)=>{
      const control=q('#jw-jobs-'+key);
      control.value=value;
      assert.equal(control.value,value,key);
      control.dispatchEvent(new w.Event('change',{bubbles:true}));
    };
    const filters=()=>['region','city','other-city','keyword'].map(k=>q('#jw-jobs-'+k).value);
    const total=()=>Number(q('.live-head h2').textContent.replace(/\D/g,''));
    const choices=()=>[country(),...filters(),total(),q('.atlas-marker').hidden];
    let requested=0;
    function start(){
      click('.atlas-locate');
      assert.equal(fixes.length,++requested,'Exactly one fix per explicit request');
      return fixes.at(-1);
    }
    // Compare every result URL, including later pages, against the same local snapshot.
    function listed(){
      const jobs=new Map();
      for(;;){
        const before=jobs.size;
        for(const row of w.document.querySelectorAll('.live-row')){
          jobs.set(row.querySelector('.jw-tool-actions a').href,row.querySelector('.live-meta').textContent);
        }
        assert(jobs.size>before && jobs.size<=total());
        const next=q('.live-pagination button:last-child');
        if(!next || next.disabled)break;
        next.click();
      }
      assert.equal(jobs.size,total());
      return jobs;
    }

    await new Promise(resolve=>setTimeout(resolve,100));
    assert.deepEqual(problems,[]);
    assert(q('.atlas-locate'),'Build the HTML with the location controls before running this test');
    assert.equal(fixes.length,0,'No automatic location prompt');
    assert.equal(q('.atlas-marker').hidden,true);
    assert.equal(q('.atlas-nearby').hidden,true);
    const initial=choices();
    const cancelled=start();
    assert.equal(cancelled.options.enableHighAccuracy,false);
    assert.equal(cancelled.options.maximumAge,0);
    assert(cancelled.options.timeout>0);
    click('.atlas-locate');
    assert.equal(fixes.length,1);
    const retry=start();
    cancelled.ok(london);
    assert.deepEqual(choices(),initial,'A cancelled fix cannot supersede a retry');
    retry.ok(sydney);
    assert.equal(country(),'AU');
    assert.equal(q('.atlas-marker').hidden,false);
    assert.equal(q('.atlas-nearby').hidden,false);
    assert.match(q('.atlas-nearby').textContent,/只看悉尼/);
    const australia=listed();
    const expected=new Map([...australia].filter(([,meta])=>/悉尼|sydney/i.test(meta)));
    assert(expected.size>0 && expected.size<australia.size);
    click('.atlas-nearby');
    assert.equal(country(),'AU');
    assert.deepEqual(listed(),expected);
    click('.atlas-nearby');
    assert.deepEqual(listed(),australia);
    start().ok(sydney);
    assert.equal(country(),'AU','Locating twice in one country keeps it selected');
    assert.equal(q('.atlas-marker').hidden,false);
    click('.atlas-reset');
    assert.deepEqual(choices(),initial);
    assert.equal(q('.atlas-nearby').hidden,true);

    change('region','英国');
    change('city','other');
    change('other-city','London');
    change('keyword','Engineer');
    map('GB');
    const manual=choices();
    for(const [code,message] of [[1,/拒绝|权限|允许|授权/],[2,/无法|获取|不可用|未能|定位失败/],[3,/超时/],[0,/识别|确定|判断|匹配|地区|范围/]]){
      const fix=start();
      if(code)fix.fail({code});
      else fix.ok(ocean);
      const note=q('.atlas-location-note');
      assert.equal(note.hidden,false);
      assert.match(note.textContent,message);
      assert.deepEqual(choices(),manual,'Failed location must keep manual selections');
    }
    start().ok(sydney);
    assert.equal(country(),'AU');
    assert.deepEqual(filters(),['','','','Engineer']);
    assert(total()>0 && total()<australia.size);

    function stale(action){
      const pending=start();
      action();
      const after=choices();
      pending.ok(london);
      assert.deepEqual(choices(),after,'Late callback overwrote a newer action');
    }
    stale(()=>map('US'));
    assert.equal(country(),'US');
    stale(()=>change('region','澳大利亚'));
    stale(()=>click('.atlas-actions button[type=reset]'));
    assert.deepEqual(choices(),initial);
    map('AU');
    stale(()=>click('.atlas-reset'));
    assert.deepEqual(choices(),initial);
    stale(()=>{click('#jw-my-applications');click('#jw-available');});
    assert.deepEqual(choices(),initial);
    start().ok(beijing);
    assert.equal(country(),'CN');
    assert.match(q('.atlas-location-note').textContent,/北京附近/);
    const cnTotal=total();
    click('.atlas-nearby');
    const bjTotal=total();
    assert(bjTotal>0 && bjTotal<cnTotal);
    assert.match(q('.live-head h2').textContent,/中国大陆 · 北京/);
    for(const row of w.document.querySelectorAll('.live-row .live-meta'))assert.match(row.textContent,/北京|beijing/i);
    change('region','英国');
    assert.equal(country(),undefined);
    assert(q('.atlas-marker').hidden && q('.atlas-nearby').hidden);
    assert.equal(q('.atlas-location-note').textContent,'');
    click('.atlas-actions button[type=reset]');
    start().ok({coords:{...sydney.coords,accuracy:6000}});
    assert.equal(country(),'AU');
    assert(q('.atlas-nearby').hidden,'A coarse fix must not suggest a city');
    click('.atlas-reset');
    w.navigator.geolocation.getCurrentPosition=undefined;
    click('.atlas-locate');
    assert.match(q('.atlas-location-note').textContent,/不支持/);
    assert.deepEqual(choices(),initial);
    const stored=JSON.stringify([w.localStorage,w.sessionStorage,w.location.href]);
    assert(!stored.includes('151.2093')&&!stored.includes('116.4074'));
    console.log('Beijing',bjTotal,'of',cnTotal);
    assert.equal(fixes.length,requested);
    assert.deepEqual(problems,[]);
    console.log('Offline geolocation, cancellation, retries, filters, errors and stale callbacks passed.',expected.size,'Sydney jobs of',australia.size);
  }finally{w.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

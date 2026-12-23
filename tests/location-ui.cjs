// Offline only. Pass a built production HTML file as argv[2] to test that bundle.
const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(process.argv[2] || path.join(__dirname,'../preview.html'),'utf8');
const sydney={coords:{latitude:-33.8688,longitude:151.2093,accuracy:35}};
const beijing={coords:{latitude:39.9042,longitude:116.4074,accuracy:42}};
const jinan={coords:{latitude:36.6512,longitude:117.1201,accuracy:50}};
const london={coords:{latitude:51.5074,longitude:-.1278,accuracy:45}};
const ocean={coords:{latitude:-40,longitude:-130,accuracy:30}};

(async()=>{
  const fixes=[],problems=[];
  let csv,filename;
  const {window:w}=new JSDOM(html,{
    url:'https://localhost/index.html#recruitment',runScripts:'dangerously',pretendToBeVisual:true,
    beforeParse(w){
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.Blob=Blob;
      w.URL.createObjectURL=blob=>{csv=blob;return 'blob:test';};
      w.URL.revokeObjectURL=()=>{};
      w.HTMLAnchorElement.prototype.click=function(){filename=this.download;};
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
    function cityView(id,region,city){
      assert.equal(country(),id);
      assert.equal(q('.atlas-marker').hidden,false);
      const toggle=q('.atlas-nearby');
      assert(!toggle.hidden && !toggle.disabled);
      assert.equal(toggle.getAttribute('aria-pressed'),'true');
      assert(toggle.textContent.includes('查看'+region+'全部职位'));
      assert(q('.atlas-location-note').textContent.includes(city));
      assert(q('.live-head h2').textContent.includes(region+' · '+city));
      assert(q('.atlas-label.is-city').textContent.includes(city));
      assert.equal(Number(q('.atlas-counts b').textContent.replace(/\D/g,'')),total());
      assert.equal(Number(q('.atlas-n').textContent.replace(/\D/g,'')),total());
    }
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
    cityView('AU','澳大利亚','悉尼');
    const firstCity=listed();
    click('.atlas-nearby');
    assert.equal(country(),'AU');
    assert.equal(q('.atlas-nearby').getAttribute('aria-pressed'),'false');
    assert.match(q('.atlas-nearby').textContent,/只看悉尼/);
    const australia=listed();
    const expected=new Map([...australia].filter(([,meta])=>/悉尼|sydney/i.test(meta)));
    assert(expected.size>0 && expected.size<australia.size);
    assert.deepEqual(firstCity,expected,'First successful fix shows city jobs immediately');
    click('.atlas-nearby');
    cityView('AU','澳大利亚','悉尼');
    assert.deepEqual(listed(),expected);
    click('.atlas-nearby');
    assert.deepEqual(listed(),australia);
    start().ok(sydney);
    assert.equal(country(),'AU','Locating twice in one country keeps it selected');
    cityView('AU','澳大利亚','悉尼');
    assert.equal(total(),expected.size);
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
    cityView('AU','澳大利亚','悉尼');
    assert.deepEqual(filters(),['','','','Engineer']);
    assert(total()>0 && total()<expected.size);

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
    cityView('CN','中国大陆','北京');
    const bjTotal=total();
    for(const row of w.document.querySelectorAll('.live-row .live-meta'))assert.match(row.textContent,/北京|beijing/i);
    click('.atlas-nearby');
    const cnTotal=total();
    assert(bjTotal>0 && bjTotal<cnTotal);
    click('.atlas-nearby');
    assert.equal(total(),bjTotal);
    change('region','英国');
    assert.equal(country(),undefined);
    assert(q('.atlas-marker').hidden && q('.atlas-nearby').hidden);
    assert.equal(q('.atlas-location-note').textContent,'');
    click('.atlas-actions button[type=reset]');

    // Jinan appears as a standalone city, a suffixed city and in multi-city listings.
    start().ok(jinan);
    cityView('CN','中国大陆','济南');
    const local=listed();
    assert(local.size>0 && local.size<cnTotal);
    for(const meta of local.values())assert.match(meta,/济南|jinan/i);
    assert([...local.values()].some(meta=>/[、/;；]济南|济南市?[、/;；]/.test(meta)),'Keep jobs with multiple locations');
    click('.atlas-export');
    assert.match(filename,/中国大陆.*济南.*csv/);
    const urls=Array.from((await csv.text()).matchAll(/"(https:[^"]+)"/g),m=>m[1]);
    assert.deepEqual(urls,[...local.keys()],'CSV reflects the city subset on all pages');
    const impossible='zz-no-location-matches-9001';
    change('keyword',impossible);
    start().ok(jinan);
    cityView('CN','中国大陆','济南');
    assert.equal(total(),0);
    assert.equal(q('.live-row'),null);
    assert.equal(q('.atlas-export').hidden,true);
    assert.match(q('.atlas-desc').textContent,/济南/);
    assert.match(q('.atlas-desc').textContent,/暂无/);
    click('.atlas-nearby');
    assert.equal(q('.atlas-nearby').getAttribute('aria-pressed'),'false');
    assert.equal(filters()[3],impossible);
    change('keyword','');
    assert.equal(total(),cnTotal);
    click('.atlas-nearby');
    cityView('CN','中国大陆','济南');
    assert.equal(total(),local.size);
    click('.atlas-reset');
    assert.deepEqual(choices(),initial);

    change('region','中国大陆');
    assert.equal(w.document.querySelectorAll('#jw-jobs-city optgroup option').length,370);
    change('city','济南');
    assert.deepEqual(listed(),local,'Manual and automatic city selection must show the same jobs');
    change('region','澳大利亚');
    change('city','黄金海岸');
    assert.equal(q('#jw-jobs-city').value,'黄金海岸');
    click('.atlas-actions button[type=reset]');
    assert.deepEqual(choices(),initial);

    start().ok({coords:{...sydney.coords,accuracy:6000}});
    assert.equal(country(),'AU');
    assert(q('.atlas-nearby').hidden,'A coarse fix must not suggest a city');
    assert.equal(total(),australia.size);
    click('.atlas-reset');
    w.navigator.geolocation.getCurrentPosition=undefined;
    click('.atlas-locate');
    assert.match(q('.atlas-location-note').textContent,/不支持/);
    assert.deepEqual(choices(),initial);
    const stored=JSON.stringify([w.localStorage,w.sessionStorage,w.location.href]);
    assert(!stored.includes('151.2093')&&!stored.includes('116.4074')&&!stored.includes('117.1201'));
    console.log('Beijing',bjTotal,'Jinan',local.size,'of',cnTotal);
    assert.equal(fixes.length,requested);
    assert.deepEqual(problems,[]);
    console.log('Offline geolocation, cancellation, retries, filters, errors and stale callbacks passed.',expected.size,'Sydney jobs of',australia.size);
  }finally{w.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

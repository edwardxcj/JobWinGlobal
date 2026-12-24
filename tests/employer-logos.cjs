// Run after netlify_build.py. No live jobs, third-party images or accounts needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {JSDOM} = require('jsdom');
const catalog = require('../data/employerLogos.json');
const html = fs.readFileSync('dist/index.html', 'utf8');
const published = JSON.parse(html.match(/id="data-employerLogos">([^<]+)<\/script>/)[1]);
const urls = new Map();
assert.equal(published.length, catalog.length);
for (const [i, mark] of published.entries()) {
  const raw = Buffer.from(catalog[i].icon.split(',')[1], 'base64');
  const hash = createHash('sha256').update(raw).digest('hex').slice(0,20);
  assert.match(mark.icon, /^\/logos\/[a-f0-9]{20}\.(png|webp)$/);
  assert(mark.icon.includes(hash));
  assert.equal(mark.source, undefined);
  assert.deepEqual(fs.readFileSync('dist' + mark.icon), raw);
  for (const token of mark.tokens) {
    assert(!urls.has(token));
    urls.set(token, mark.icon);
  }
}
const distinct = ['databricks','datadog','dataiku','decimainternational','deliveroo','discord','donorbox','dropbox','duolingo'];
assert(distinct.every(key=>urls.has(key)));
assert.equal(new Set(distinct.map(k=>urls.get(k))).size, distinct.length);
assert(!urls.has('rncss'));
assert.equal(urls.get('hwsocial'), urls.get('hwcampus'));
const errors = [];
const dom = new JSDOM(html, {
  url:'https://localhost/#recruitment/map', runScripts:'dangerously', pretendToBeVisual:true,
  beforeParse(w) {
    w.localStorage.setItem('jw-ui-language','zh-CN');
    w.scrollTo = w.HTMLElement.prototype.scrollIntoView = ()=>{};
    w.HTMLCanvasElement.prototype.getContext = ()=>null;
    w.addEventListener('error',e=>errors.push(e.error));
    w.fetch = async url=>{
      assert.equal(url,'/api/me');
      return Response.json({owner:null, rev:0, data:{}, configured:true, verified:false});
    };
  }
});
const w=dom.window, q=s=>w.document.querySelector(s);
async function until(ok) {
  for (let n=0;n<100 && !ok();n++) await new Promise(r=>setTimeout(r,35));
  assert.deepEqual(errors,[]);
  assert(ok(),'Expected job card did not render');
}
async function search(query) {
  const box=q('.nj-search input');
  box.value=query;
  box.dispatchEvent(new w.Event('input',{bubbles:true}));
  await until(()=>q('.nj-meta')?.textContent.includes(query));
}
(async()=>{
  await until(()=>q('.nj-mark'));
  for(const token of ['figma','wolt','tencent','pinterest','stripe','alibaba','airbnb','riotgames']){
    const tile=q('.nj-mark[data-company="'+token+'"]');
    assert(tile,token);
    assert.equal(tile.textContent,'');
    assert.equal(tile.getAttribute('aria-hidden'),'true');
    const img=tile.querySelector('img');
    assert.equal(img.getAttribute('src'),urls.get(token));
    assert.equal(img.alt,'');
    assert.equal(img.getAttribute('loading'),'lazy');
  }
  await search('Datadog');
  assert.equal(q('.nj-mark img').getAttribute('src'), urls.get('datadog'));
  const tile=q('.nj-mark'), title=q('.nj-content').textContent;
  tile.querySelector('img').dispatchEvent(new w.Event('error'));
  assert(!tile.querySelector('img') && tile.querySelector('svg.city'));
  assert.equal(tile.textContent,'');
  assert.equal(q('.nj-content').textContent,title);
  await search('Dropbox');
  assert.equal(q('.nj-mark img').getAttribute('src'),urls.get('dropbox'));
  await search('北京京东世纪贸易有限公司');
  assert.equal(q('.nj-mark img').getAttribute('src'),urls.get('jdcn'));
  await search('南京东华智能转向系统有限公司');
  assert(q('.nj-mark svg.city') && !q('.nj-mark img'));
  assert.equal(q('.nj-mark').textContent,'');
  assert.deepEqual(errors,[]);
  console.log('Employer logos verified:',published.length,'entries. Card search, local assets and fallback passed.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());

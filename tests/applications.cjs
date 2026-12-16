// 使用合成职位，验证本机申请记录，不会访问任何招聘服务或下载文件。
const {JSDOM} = require('jsdom');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../modules/applications.js'), 'utf8');
const {window:w} = new JSDOM('<main></main>', {runScripts: 'outside-only', url: 'https://localhost/'});
const errors = [], changes = [];
w.addEventListener('error', e => errors.push(e.error));
w.HTMLDialogElement.prototype.showModal = function() { this.open = true; };
w.HTMLDialogElement.prototype.close = function() { this.open = false; this.dispatchEvent(new w.Event('close')); };
let csv, name, stored = true, confirmed = false;
w.Blob = Blob;
w.URL.createObjectURL = blob => { csv = blob; return 'blob:test'; };
w.HTMLAnchorElement.prototype.click = function() { name = this.download; };
w.confirm = () => confirmed;
w.confirmUI = message => w.confirm(message);
const store = new Map();
const state = {
  get(k, fallback) { return structuredClone(store.get(k) ?? fallback); },
  set(k,v) { store.set(k,structuredClone(v)); return stored; },
};
const get = s => w.document.querySelector(s);
const all = s => Array.from(w.document.querySelectorAll(s));
const click = label => {
  const btn = all('button').find(b => b.textContent.trim() === label);
  assert(btn, 'No button ' + label);
  btn.click();
};
function change(k, value) {
  const input = get('#jw-app-' + k);
  input.value = value;
  assert.equal(input.value,value);
  input.dispatchEvent(new w.Event(input.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true}));
}
const boot = () => {
  w.eval(fs.readFileSync(path.join(__dirname,'../modules/titles.js'),'utf8').replaceAll('export ','')+'\n'+src.replace(/^import .*?;/gm,'').replace('export function createApplications', 'window.createApplications = function'));
  const tracker = w.createApplications(state, info => changes.push(info));
  get('main').replaceChildren(tracker.panel);
  return tracker;
};
const job = {
  id: 'test-123', company: 'Company', title: '<img src=x> Data Analyst',
  location: 'Sydney', url: 'https://job-boards.greenhouse.io/test/jobs/123'
};
(async () => {
  let tracker = boot();
  assert.equal(tracker.count(),0);
  tracker.panel.hidden = true;
  tracker.open(job);
  assert.ok(get('body > dialog[open]'));
  assert.ok(get('#jw-app-appliedOn').disabled);
  click('取消');
  assert.equal(tracker.count(),0);
  tracker.open(job);
  click('保存记录');
  assert.equal(tracker.get(job.id).status,'准备投递');
  assert.equal(changes[0].id,job.id);
  tracker.open(job);
  change('status', '已申请');
  change('appliedOn','2025-03-11');
  change('notes','@demo "quoted"\n测试');
  click('保存记录');
  assert.equal(tracker.count(),1);
  assert.equal(tracker.get(job.id).appliedOn,'2025-03-11');
  tracker = boot();
  assert.equal(tracker.get(job.id).status,'已申请');
  assert.ok(!get('img'));
  assert.equal(get('.jw-app-job a').href, job.url);
  click('补录申请');
  change('title','=test');
  change('company','+Company');
  change('url','javascript:alert(2)');
  click('保存记录');
  assert.match(get('dialog [role=alert]').textContent,/HTTPS/);
  change('url',job.url+'?utm_medium=test');
  click('保存记录');
  assert.match(get('dialog [role=alert]').textContent,/已经记录/);
  change('url','https://example.org/position/2');
  change('status','面试中');
  change('appliedOn','2025-02-27');
  click('保存记录');
  assert.equal(tracker.count(),2);
  change('sort','applied');
  assert.ok(get('.jw-app-job').textContent.includes('Data Analyst'));
  change('search','sydney');
  assert.equal(all('tbody tr').length,1);
  click('面试中 1');
  assert.ok(get('.jw-app-table').hidden);
  click('清除筛选');
  click('已申请 1');
  assert.equal(all('tbody tr').length,1);
  click('导出全部 CSV');
  assert.match(name,/\.csv$/);
  const text = await csv.text();
  for (const part of ["'=test", "'+Company", "'@demo", '""quoted""', '面试中', '已申请']) assert.ok(text.includes(part),part);
  click('编辑');
  click('删除记录');
  assert.equal(tracker.count(),2);
  confirmed = true;
  click('删除记录');
  assert.equal(tracker.count(),1);
  assert.equal(tracker.get(job.id),undefined);
  click('清除筛选');
  click('编辑');
  stored = false;
  change('status','未通过');
  click('保存记录');
  assert.match(changes.at(-1).message,/浏览器/);
  tracker.open(job);
  tracker.cleanup();
  assert.ok(!get('dialog'));
  assert.deepEqual(errors,[]);
  console.log('Applications: local add/edit/reopen, manual entries, URL safety, filters, CSV, deletion and quota fallback passed.');
})().catch(error => {console.error(error); process.exitCode = 1;}).finally(() => w.close());

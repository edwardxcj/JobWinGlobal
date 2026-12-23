// 单文件应用的职位与申请交互。仅构造测试响应，无真实请求或个人记录。
const {JSDOM} = require('jsdom');
const fs = require('node:fs');
const assert = require('node:assert/strict');
// 保留真实的企业配置、投递链接模板和地图形状。清空快照后测试首次联网查询。
const source = fs.readFileSync(require('node:path').join(__dirname,'../preview.html'),'utf8')
  .replace(/(<script [^>]*id="data-(?:companies|regional)"[^>]*>)[\s\S]*?(<\/script>)/g,'$1{"boards":[],"titles":{}}$2')
  .replace(/(<script [^>]*id="data-tencent"[^>]*>)[\s\S]*?(<\/script>)/,'$1[]$2')
  .replace(/(<script [^>]*id="data-positions"[^>]*>)[\s\S]*?(<\/script>)/,'$1{"groups":{},"asOf":""}$2');
const channels = require('../data/recruiting.json').channels;
const boards = new Map();
const failed = 'baidu';
const wait = () => new Promise(resolve => setTimeout(resolve, 40));
const requests = [], errors = [];
let offline = false, hold, release;
async function until(test, label) {
  const deadline = Date.now() + 15000;
  while (!test()) {
    if (errors.length) throw errors[0];
    assert.ok(Date.now() < deadline, '等待超时 '+label);
    await wait();
  }
}
const {window:w} = new JSDOM(source,{url:'https://localhost/preview.html#recruitment',runScripts:'dangerously',pretendToBeVisual:true,
  beforeParse(window) {
    window.localStorage.setItem('jw-ui-language', 'zh-CN');
    window.addEventListener('error',e=>errors.push(e.error));
    window.scrollTo=()=>{};
    window.HTMLElement.prototype.scrollIntoView=()=>{};
    window.HTMLDialogElement.prototype.showModal=function(){this.open=true};
    window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new window.Event('close'))};
    window.confirm=()=>true;
    window.fetch=async(url,options)=>{
      const token=url.split('/').at(-2);
      requests.push({url,options,token});
      if (token===hold) await new Promise(resolve => {release = resolve});
      if (offline || token===failed) throw new Error('Test failure');
      if(token==='tencent')return {ok:true,json:async()=>({jobs:[1,2,3].map(n=>({id:'210983787156856422'+n,title:n===1?'Test Data Analyst':'Test Role '+n,location:n===1?'Shenzhen, China':'Sydney, Australia',updatedAt:'2025-01-0'+n}))})};
      return {ok:true,json:async()=>({jobs:[1,2,3].map(n=>({
        id:n,title:n===1?'Test Data Analyst':'Test Role '+n,location:{name:n===1?'Shenzhen, China':'Sydney, Australia'},
        updated_at:'2025-01-0'+n+'T00:00:00Z',absolute_url:boards.get(token).postingTemplate.replaceAll('{id}',String(n))
      }))})};
    };
  }
});
const get=s=>w.document.querySelector(s), all=s=>Array.from(w.document.querySelectorAll(s));
const click=name=>{
  const button=all('button').find(b=>b.textContent===name);
  assert.ok(button,'找不到按钮 '+name);
  button.click();
};
function set(key,value) {
  const node=get('#jw-'+key);
  node.value=value;
  assert.equal(node.value,value);
  node.dispatchEvent(new w.Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}));
}
const rows=()=>all('.live-row');
function showAll(count) {
  set('jobs-limit','all');
  while (rows().length < count) {
    const n = rows().length;
    const more = all('.live-pagination button').find(b=>b.textContent.includes('继续显示'));
    assert.ok(more, '缺少后续职位 '+n+' / '+count);
    more.click();
    assert.ok(rows().length > n);
  }
  assert.equal(rows().length,count);
}
const requestDone=()=>!get('#jw-jobs-board').disabled;
(async()=>{
 const {jobBoards}=await import('../modules/live.js');
 for(const b of jobBoards) boards.set(b.token,b);
 const chinese=jobBoards.filter(b=>b.market==='chinese');
 const foreign=jobBoards.filter(b=>b.market==='foreign');
 const success=jobBoards.filter(b=>b.token!==failed);
 const total=success.length*3;
 const pageSize=50;
 const firstPage=n=>Math.min(pageSize,n);
 await until(()=>get('#jw-jobs-board'),'页面加载');
 assert.equal(requests.length,0);
 assert.equal(get('#jw-jobs-board').value,'');
 assert.equal(get('#jw-jobs-board').options.length,jobBoards.length+1);
 assert.equal(get('#jw-jobs-limit').value,'50');
 assert.equal(all('.jw-tool-channel').length,channels.length);
 assert.equal(get('#jw-application-list').hidden,true);
 assert.equal(get('#jw-available').getAttribute('aria-pressed'),'true');
 hold=jobBoards.at(-1).token;
 click('查询实时职位');
 await until(()=>release && requests.length===jobBoards.length,'等待最后一个来源');
 assert.equal(requests.length,jobBoards.length);
 assert.equal(new Set(requests.map(r=>r.token)).size,jobBoards.length);
 assert(requests.every(({token,url,options})=>boards.has(token)
   && url===(token==='tencent'?'/jobs/tencent/list':'https://boards-api.greenhouse.io/v1/boards/'+token+'/jobs')
   && options.method==='GET' && options.credentials==='omit' && !options.body));
 hold=null;
 release();
 release=null;
 await until(()=>requestDone()&&rows().length===firstPage(total),'首批查询及分页');
 assert.match(get('.live-errors').textContent,/百度/);
 assert(rows().every(row=>row.querySelector('time') && row.querySelector('a[target=_blank].jw-tool-button--secondary') && row.querySelector('button.qa-launch.jw-tool-button--primary')));
 assert.ok(rows()[0].querySelector('h3').textContent.endsWith('3'));
 assert.equal(rows().length,firstPage(total));
 click('下一页');
 assert.equal(rows().length,firstPage(total-pageSize));
 const page=get('.live-pagination input');
 assert.equal(Number(page.max),Math.ceil(total/pageSize));
 page.value=page.max;
 page.dispatchEvent(new w.Event('change',{bubbles:true}));
 assert.equal(rows().length,total%pageSize||pageSize);
 click('上一页');
 set('jobs-limit','20');
 assert.equal(rows().length,20);
 click('下一页');
 assert.equal(rows().length,Math.min(20,total-20));
 set('jobs-limit','100');
 assert.equal(rows().length,Math.min(100,total));
 showAll(total);
 const links=rows().map(row=>row.querySelector('.jw-tool-actions a[target=_blank]').href);
 assert.equal(new Set(links).size,total);
 set('jobs-limit','50');
 set('jobs-keyword','数据');
 await until(()=>rows().length&&rows().every(row=>row.querySelector('h3').textContent==='Test Data Analyst'),'关键词筛选');
 assert.equal(rows().length,firstPage(success.length));
 click('收藏职位');get('#jw-jobs-saved-only').click();assert.equal(rows().length,1);
 click('清空职位收藏');assert.equal(rows().length,firstPage(success.length));
 assert(!get('.live-row button[aria-pressed=true]'));
 set('jobs-keyword','');set('jobs-board','xpengmotors');assert.equal(rows().length,3);
 set('jobs-city','深圳');assert.equal(rows().length,1);
 const row=rows()[0];
 const external=row.querySelector('.jw-tool-actions a[target=_blank]');
 external.addEventListener('click',event=>event.preventDefault());
 external.click();
 assert.equal(get('#jw-my-applications').textContent,'我的申请 (0)');
 click('记录申请');
 assert(get('body > dialog[open]'));
 set('app-status','已申请');
 set('app-appliedOn','2025-02-21');
 set('app-notes','Local only');
 click('保存记录');
 assert.match(row.textContent,/已申请/);
 click('我的申请 (1)');
 assert(get('#jw-vacancies').hidden);
 assert.equal(get('.jw-app-job a').href,external.href);
 assert.match(get('.jw-app-notes').textContent,/Local only/);
 click('编辑');
 set('app-status','面试中');
 click('保存记录');
 get('#jw-available').click();
 assert.equal(rows()[0],row);
 assert.equal(get('#jw-jobs-city').value,'深圳');
 assert.match(row.textContent,/面试中/);
 click('重置条件');
 set('jobs-limit','50');
 assert.equal(rows().length,firstPage(total));
 click('中国企业');assert.equal(rows().length,firstPage((chinese.length-1)*3));
 assert.equal(get('#jw-jobs-board').options.length,chinese.length+1);
 click('外企与国际');assert.equal(rows().length,firstPage(foreign.length*3));
 assert.equal(get('#jw-jobs-board').options.length,foreign.length+1);
 set('jobs-region','澳大利亚');assert.equal(rows().length,firstPage(foreign.length*2));
 await until(()=>rows().every(row=>row.textContent.includes('悉尼')),'澳大利亚职位地点中文显示');
 get('#jw-language').click();
 assert(rows().every(row=>row.textContent.includes('Sydney')));
 get('#jw-language').click();
 assert(rows().every(row=>row.textContent.includes('悉尼')));
 assert.equal(requests.length,jobBoards.length);
 click('刷新实时职位');
 await until(()=>requestDone()&&requests.length===jobBoards.length+foreign.length,'刷新选定企业');
 assert(requests.slice(jobBoards.length).every(r=>boards.get(r.token).market==='foreign'));
 click('全部企业');
 assert.equal(rows().length,firstPage(total));
 assert.ok(get('.live-summary').textContent.includes(success.length+' / '+jobBoards.length));
 // 刷新外企后扩大范围，未刷新的中国企业记录应保留。
 set('jobs-board','xpengmotors');assert.equal(rows().length,3);
 set('jobs-board','');
 await wait(); // Let the locale observer process newly rendered locations.
 const cached=rows().map(row=>row.textContent);
 hold=jobBoards[0].token;
 click('刷新实时职位');
 await until(()=>release,'等待取消');
 click('取消查询');
 hold=null;
 release();
 await wait();
 assert.deepEqual(rows().map(row=>row.textContent),cached);
 assert.match(get('.live-panel').textContent,/已取消/);
 offline=true;
 // 单一来源刷新失败，只撤掉该来源原有的三条职位，其他来源保留。
 set('jobs-board','xpengmotors');
 assert.equal(rows().length,3);
 const before=requests.length;
 click('刷新实时职位');
 await until(()=>requestDone()&&!rows().length,'单个来源离线');
 assert.equal(requests.length,before+1);
 assert.equal(requests.at(-1).token,'xpengmotors');
 set('jobs-board','');
 assert.ok(get('.live-summary').textContent.includes((success.length-1)+' / '+jobBoards.length));
 showAll(total-3);
 assert(!rows().some(row=>row.querySelector('.live-meta a').href===boards.get('xpengmotors').url));
 set('jobs-limit','50');
 click('刷新实时职位');
 await until(()=>requestDone()&&!rows().length,'离线时清除本次查询范围的旧结果');
 assert.match(get('.live-summary').textContent,/没有取得职位数据/);
 click('我的申请 (1)');
 assert.equal(get('.jw-app-stage').textContent,'面试中');
 click('编辑');
 w.location.hash='#progress';await wait();
 assert(!get('dialog'));
 get('a[href="#recruitment/applications"]').click();
 await wait();
 assert(!get('#jw-application-list').hidden);
 click('编辑');click('删除记录');
 assert.equal(get('#jw-my-applications').textContent,'我的申请 (0)');
 assert.deepEqual(errors,[]);
 console.log('Job list: '+jobBoards.length+' sources, filters, all/page modes, offline, cancellation, application tracking and routing passed.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());

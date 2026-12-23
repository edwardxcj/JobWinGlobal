process.chdir(require('node:path').join(__dirname, '..'));
const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert').strict
const read=pth=>fs.readFileSync(pth,'utf8'),json=pth=>JSON.parse(read('data/'+pth+'.json'));
const {window:w}=new JSDOM('<main/>',{url:'http://localhost/',runScripts:'outside-only'});
const errors=[]; w.addEventListener('error',e=>{console.error(e.error);errors.push(e.error)});w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};w.TextDecoder=TextDecoder
const bundle=(name,bindings)=>'const {'+bindings+'}=(()=>{'+read('modules/'+name+'.js').replace(/^import .*?;$/gm,'').replaceAll('export ','')+';return {'+bindings+'};})();'
const toolJS=bundle('mainland','mainlandCities')+bundle('intlCities','intlCities')+bundle('cityNames','cityNames,indexedCityMatch,placeArea')+
  bundle('titles','titleZh,setTitles')+bundle('countries','jobCountries')+bundle('geolocate','locateRegion,mainlandCity')+bundle('nearby','nearbyCity')+
  bundle('guideCopy','guideCopy')+bundle('localeGuides','localeGuides')+bundle('localePractice','localePractice,practicePatterns')+bundle('localeResume','localeResume,resumePatterns')+
  bundle('localeJobs','localeJobs,jobsPatterns,postingLabel,civilEnglish')+bundle('jobEnglish','jobEnglish')+
  bundle('contentLanguage','studyEnglish,postingEnglish,postingChinese,contentQueue,postingParagraphs')+bundle('language','confirmUI')+
  bundle('atlas','createJobAtlas')+bundle('applications','createApplications')+bundle('live','jobBoards,fetchBoard,matchesJob')+bundle('docx','parseDocx,parseReceipts')+bundle('pdf','parsePdf')+
  bundle('resumeData','resumeData')+bundle('resumeLayout','resumeLayout')+bundle('resumeWord','resumeWord')+bundle('resumePdf','resumePdf')+
  bundle('resumeChecks','resumeChecks, resumeKeywords')+bundle('resumeSignals','resumeSignals')+bundle('resumePolish','resumePolish,reviewRewrite')+
  bundle('resumeTranslate','resumeTranslate')+bundle('resumeEngine','resumeEngine')+bundle('resumeBrain','resumeBrain')+
  bundle('resumeTarget','resumeTarget')+bundle('resumeAssistant','resumeAssistant')+bundle('resumeImport','parseResume')+bundle('resumeReview','resumeReview')+bundle('resumeOCR','recognizeResume')+bundle('jobDescription','jobDescription,descriptionSource')+bundle('resumePhrasing','resumePhrasing')+bundle('resumeRelevance','resumeRelevance')+bundle('resumeTailor','resumeTailor')+bundle('resumePlan','resumePlan')+bundle('resumeStyle','resumeStyle')+bundle('resumeVersions','resumeVersions')+bundle('resumeMock','resumeMock')+bundle('resumeCenter','mountResumeCenter, downloadResume, applicationPDF')+
  bundle('greenhouseForm','greenhouseAnswers')+bundle('officialApply','officialApply')+
  bundle('quickMatch','makeQuickMatcher')+bundle('quickApply','createQuickApply')+
  read('modules/tools.js').replace(/^import .*?;$/gm,'').replaceAll('export function ','function ')
w.eval(toolJS+';window.prep=renderResume;window.jobs=renderRecruitment;window.matches=chooseQuestions');
const main=w.document.querySelector('main'),banks=['foreign','chinese'].flatMap(market=>json(market).questions.map(q=>({...q,market})));
const directory=json('recruiting').channels;
const chinese=directory.filter(c=>c.market==='chinese');
const state={get:(k,d)=>JSON.parse(w.localStorage.getItem(k))||d,set:(k,v)=>w.localStorage.setItem(k,JSON.stringify(v)),remove:(k)=>w.localStorage.removeItem(k)};
const prep=mode=>w.prep(main,state,banks,mode),jobs=(mode='chinese')=>w.jobs(main,directory,state,mode)
const all=s=>Array.from(main.querySelectorAll(s)),qs=s=>main.querySelector(s), get=id=>qs('#jw-'+id),j=id=>get('jobs-'+id),r=id=>get('resume-'+id),btn=name=>all('button').find(b=>b.textContent===name||b.getAttribute('aria-label')===name),submit=name=>btn(name).click()
const val=(el,v)=>{el.value=v;assert.equal(el.value,v);for(let e of ['input','change'])el.dispatchEvent(new w.Event(e,{bubbles:true}))}
;(async()=>{
 jobs()
 assert.equal(all('.jw-tool-channel').length,chinese.length)
 val(j('channel-search'),'国聘');assert.equal(all('.jw-tool-channel').length,1)
 submit('收藏 国聘')
 val(j('channel-search'),''); j('bookmarks').click();assert.equal(all('.jw-tool-channel').length,1)
 jobs()
 assert.equal(btn('收藏 国聘').getAttribute('aria-pressed'),'true')
 val(j('keyword'),'销售专员'); val(j('city'),'上海')
 val(j('mode'),'hybrid')
 val(j('role'),'销售')
 submit('生成搜索词')
 assert.equal(j('search-text').value,'销售专员 上海 混合办公')
 assert.equal(all('.jw-tool-channel').length,chinese.filter(c=>!c.cities||c.cities.includes('上海')).length)
 submit('重置条件');submit('外企与国际')
 assert.equal(all('.jw-tool-channel').length,7)
 val(j('keyword'),'Data Analyst')
 val(j('region'),'澳大利亚')
 val(j('city'),'Sydney')
 submit('生成搜索词')
 assert.equal(j('search-text').value,'Data Analyst Sydney')
 assert(main.textContent.includes('SEEK 澳大利亚'))
 assert(!main.textContent.includes('Jobstreet'))
 val(j('city'),'remote')
 assert.equal(j('search-text').value,'Data Analyst Australia Remote')
 val(j('city'),'other')
 val(j('other-city'),'Geelong')
 console.log('query',j('search-text').value)
 prep('foreign')
 assert.equal(r('market').value,'foreign')
 for(const option of ['zh','en']){
 val(r('language'),option)
 for(const value of all('#jw-resume-role option').map(o=>o.value)){
 val(r('role'),value)
 assert(qs('.jw-tool-guide-example').textContent.length>10)
 }}
 val(r('role'),'数据')
 val(r('text'),'目标岗位：Data Analyst\n工作经历：清洗活动点击数据\n项目经验：核对付费数据和重复记录\n技能：SQL\n成果：解决报表差异\n联系方式：私人号码')
 submit('应用到编辑器')
 assert.equal(r('fact-target').value,'Data Analyst')
 assert.equal(r('fact-achievements').value,'解决报表差异')
 assert(btn('生成练习提纲').disabled)
 r('facts-confirm').click();submit('生成练习提纲')
 const hrefs=all('.jw-tool-practice a').map(a=>a.getAttribute('href'))
 assert(hrefs.length&&hrefs.every(h=>h.startsWith('#foreign/')))
 assert(qs('.jw-tool-practice').textContent.includes('简历依据'))
 console.log(hrefs)
 assert.equal(w.localStorage.getItem('resumeDraft'),null)
 submit('保存简历');await Promise.resolve();assert(btn('保存简历').disabled);assert.equal(JSON.parse(w.localStorage.getItem('resumeDraft')).items.length,1)
 prep('chinese')
 assert.equal(r('market').value,'chinese')
 assert.equal(r('fact-target').value,'Data Analyst')
 r('facts-confirm').click();submit('生成练习提纲')
 assert(qs('.jw-tool-practice a').getAttribute('href').startsWith('#chinese/'))
 val(r('fact-target'),'采购专员')
 assert(btn('生成练习提纲').disabled); assert.equal(all('.jw-tool-practice').length,0)
 val(r('title'),'数据分析');submit('保存简历');await Promise.resolve();qs('.rc-top .rc-btn').click();qs('.rc-delete').click();await Promise.resolve(); assert.equal(w.localStorage.getItem('resumeDraft'),null)
 async function loadfile(name,content){const f=r('file');Object.defineProperty(f,'files',{value:[{name,size:content.length,arrayBuffer:async()=>Buffer.from(content)}],configurable:true});f.dispatchEvent(new w.Event('change'));await new Promise(r=>setTimeout(r,25))}
 await loadfile('test.txt','【目标岗位】采购专员\n【工作经历】参与框架采购项目\n【主要成果】按期交付\n')
 submit('应用到编辑器');assert.equal(r('fact-target').value,'采购专员')
 await loadfile('test.docx','abc')
 assert(main.textContent.includes('无法识别 DOCX'))
 for (const item of banks) {
   const matches=w.matches(banks,{market:item.market,role:''},{target:item.position,experience:'项目'})
   assert.equal(matches[0].item.position,item.position)
   assert.equal(matches[0].item.market,item.market)
 }
 console.log(banks.length+' exact position & direction tests passed')
 assert.deepEqual(errors,[])
 console.log('All tests passed')
})().catch(e=>{console.error(e);process.exitCode=1})

from pathlib import Path
base=Path(__file__).resolve().parent
s=(base.parent/'preview.html').read_text()
s=s[:s.index('<!-- offline-access -->')]+s[s.index('<!-- end-access -->')+len('<!-- end-access -->'):]
profile=(base/'applyProfile.mjs').read_text().replace('export ','')
s=s[:s.index('const memory = new Map();')]+profile+'\n'+(base/'client.js').read_text()+s[s.index('function renderNode('):]
s=s[:s.rindex('\ninit();')]+'\nstartAccount();'+s[s.rindex('\ninit();')+8:]
s=s.replace('</head>','<style>'+(base/'style.css').read_text()+'</style></head>')
for a,b in [
('两套题库分别统计，记录只保存在当前浏览器，不会自动同步。','两套题库分别统计，进度和草稿随当前账号同步。'),
('收藏、进度、申请记录和草稿仅保存在当前浏览器。','收藏、进度、申请记录和已保存的草稿随账号同步。'),
('只显示你在当前浏览器保存的记录','只显示当前账号的记录'),
('保存到当前浏览器','保存到当前账号'),('本地草稿','账号草稿'),('本地练习草稿','账号练习草稿'),('管理本地记录','管理账号记录'),('的本机记录','的账号记录'),
('文件在本机读取，离开「职位申请」就会清除。点击原信链接时才会打开 Gmail。','文件在本机解析。点「保存到账号」会替换此账号的回执，包括原信链接和备注。未保存的回执离开本页后清除。'),
('function createReceiptPanel(routeSignal) {','function createReceiptPanel(routeSignal,storage) {'),
('createReceiptPanel(routeSignal);','createReceiptPanel(routeSignal,state);'),
("  const clear = action('立即清除', 'secondary', {id:'jw-receipt-clear'});","""  const clear = action('清除预览', 'secondary', {id:'jw-receipt-clear'});
  let previewData;
  const keep=action('保存到账号'), erase=action('删除账号回执');
  erase.hidden=!storage.get('receipts',null);
  keep.onclick=()=>{
    if(!previewData||!confirmUI('将此表中的回执、备注和原信链接保存到当前账号，替换之前的回执？'))return;
    if(storage.set('receipts',previewData)){erase.hidden=false;info.textContent='已提交保存，请查看顶部同步状态。'}
  };
  erase.onclick=()=>{
    if(confirmUI('删除当前账号保存的全部回执？原文件和邮箱不受影响。')&&storage.remove('receipts')){
      erase.hidden=true;forget();info.textContent='已提交删除，请查看顶部同步状态。';
    }
  };"""),
('file, choose, clear));','file, choose, keep, clear, erase));'),
('    records = null;\n    selected', '    records = null;previewData=null;keep.hidden=true;\n    selected'),
('  async function load(input) {','  async function load(input,storedData) {'),
('const data = await parseReceipts(input);','const data = storedData || await parseReceipts(input);'),
('      content.hidden = false;\n      resetFilters();','      content.hidden = false;previewData=data;keep.hidden=!!storedData;if(storedData)info.textContent="来自当前账号";\n      resetFilters();'),
('  forget();\n  return panel;',"""  forget();
  const existing=storage.get('receipts',null);
  if(existing)load(null,existing);
  return panel;""")]:
    assert a in s,a
    s=s.replace(a,b)
assert 'localStorage.' not in s
(base/'account.html').write_text(s)

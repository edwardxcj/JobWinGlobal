// Node.js 22.2+、jsdom；执行 node tests/docx.cjs。所有 OOXML 测试包只在内存中合成。
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const {window} = new JSDOM();
const source = fs.readFileSync(path.join(__dirname, '../modules/docx.js'), 'utf8');
const {parseDocx,parseReceipts} = new Function('DOMParser', source.replaceAll('export async function', 'async function') +
  '\nreturn {parseDocx,parseReceipts};')(window.DOMParser);

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const types = '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
const rels = '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
const main = (xml, ns = W) => '<w:document xmlns:w="' + ns + '"><w:body>' + xml + '</w:body></w:document>';
const para = text => '<w:p><w:r><w:t>' + text + '</w:t></w:r></w:p>';
const uint16 = n => {const buf = Buffer.alloc(2); buf.writeUInt16LE(n); return buf;};
const uint32 = n => {const buf = Buffer.alloc(4); buf.writeUInt32LE(n); return buf;};
function docx(xml, {method = 8, flags = 0, badCrc = false, size, settings, comment = '', extra = {}} = {}) {
  const contents = {'[Content_Types].xml': types, '_rels/.rels': rels, 'word/document.xml': xml, ...extra};
  if (settings) contents['word/settings.xml'] = '<w:settings xmlns:w="' + W + '">' + settings + '</w:settings>';
  const locals = [], central = [];
  let offset = 0;
  for (const [name, value] of Object.entries(contents)) {
    const content = Buffer.from(value);
    const file = Buffer.from(name);
    const compressed = method === 8 ? zlib.deflateRawSync(content) : content;
    const body = name === 'word/document.xml';
    const common = Buffer.concat([uint16(20), uint16(flags), uint16(method), uint16(0), uint16(0x5821)]);
    const lengths = Buffer.concat([uint32(body && badCrc ? 0 : zlib.crc32(content)),
      uint32(compressed.length), uint32(body && size !== undefined ? size : content.length)]);
    const fields = Buffer.concat([uint16(file.length), uint16(0)]);
    const descriptor = (flags & 8) ? Buffer.concat([uint32(0x08074b50), lengths]) : Buffer.alloc(0);
    const local = Buffer.concat([uint32(0x04034b50), common, (flags & 8) ? Buffer.alloc(12) : lengths,
      fields, file, compressed, descriptor]);
    locals.push(local);
    central.push(Buffer.concat([uint32(0x02014b50), uint16(20), common, lengths,
      fields, Buffer.alloc(10), uint32(offset), file]));
    offset += local.length;
  }
  const directory = Buffer.concat(central);
  const tail = Buffer.from(comment);
  const zip = Buffer.concat([...locals, directory, uint32(0x06054b50), uint32(0),
    uint16(central.length), uint16(central.length), uint32(directory.length), uint32(offset), uint16(tail.length), tail]);
  return zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength);
}

(async () => {
  const xml = main(
    '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>工作</w:t></w:r><w:r><w:t>经历</w:t></w:r></w:p>' +
    '<w:p><w:pPr><w:numPr><w:numId w:val="2"/></w:numPr></w:pPr>' +
    '<w:r><w:t>Sales &amp; Ops &#x2605;</w:t><w:tab/><w:t>岗位</w:t><w:br/><w:t>负责跟进</w:t></w:r>' +
    '<w:del><w:r><w:t>已删除</w:t></w:r></w:del><w:r><w:rPr><w:vanish/></w:rPr><w:t>隐藏</w:t></w:r></w:p>' +
    '<w:tbl><w:tr><w:tc>' + para('技能') + '</w:tc><w:tc>' + para('Excel') + '</w:tc></w:tr></w:tbl>' +
    '<w:sectPr><w:cols w:num="2"/></w:sectPr>');
  for (const options of [{method: 0}, {method: 8}, {flags: 8, comment: '合成文档'}]) {
    const {text, warning} = await parseDocx(docx(xml, options));
    assert.equal(text, '工作经历\n• Sales & Ops ★\t岗位\n负责跟进\n技能\tExcel');
    assert.match(warning, /分栏/);
  }
  const strict = main(para('目标岗位：采购专员'), 'http://purl.oclc.org/ooxml/wordprocessingml/main');
  // Real-world templates often hide the contact block in a header. Include
  // visible, referenced parts once, ignoring private history and external links.
  const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const section='<w:sectPr xmlns:r="'+R+'"><w:headerReference r:id="h1"/><w:headerReference r:id="h2"/>'+
    '<w:headerReference r:id="remote"/><w:footerReference r:id="f1"/>'+
    '<w:sectPrChange><w:sectPr><w:headerReference r:id="old"/></w:sectPr></w:sectPrChange></w:sectPr>';
  const header = text=>'<w:hdr xmlns:w="'+W+'">'+text+'</w:hdr>';
  const extra={
    'word/_rels/document.xml.rels':'<Relationships>'+
      '<Relationship Id="h1" Type="'+R+'/header" Target="header1.xml"/>'+
      '<Relationship Id="h2" Type="'+R+'/header" Target="/word/header2.xml"/>'+
      '<Relationship Id="remote" Type="'+R+'/header" TargetMode="External" Target="header3.xml"/>'+
      '<Relationship Id="old" Type="'+R+'/header" Target="header4.xml"/>'+
      '<Relationship Id="f1" Type="'+R+'/footer" Target="footer1.xml"/></Relationships>',
    'word/header1.xml':header(para('李婷')+para('li@example.com')+para('13800000000')),
    'word/header2.xml':header(para('李婷')+para('li@example.com')),
    'word/header3.xml':header(para('不应读取外部信息')),
    'word/header4.xml':header(para('不应读取以前的版本')),
    'word/header5.xml':header(para('未引用的内容')),
    'word/footer1.xml':'<w:ftr xmlns:w="'+W+'">'+para('Page 1 of 2')+para('第 1 页 共 2 页')+para('https://example.com')+'</w:ftr>'
  };
  const combined=await parseDocx(docx(main(para('工作经历')+para('北海科技')+section),{extra}));
  assert.equal(combined.text,'李婷\nli@example.com\n13800000000\nhttps://example.com\n工作经历\n北海科技');
  assert.match(combined.warning,/页眉/);
  assert.equal((await parseDocx(docx(main(para('正文')),{extra}))).text,'正文');
  await assert.rejects(parseDocx(docx(main(para('正文')+section),{extra:{
    ...extra,'word/header1.xml':'<!DOCTYPE doc>'+header(para('x'))}})),/声明/);
  const row=(...cells)=>'<w:tr>'+cells.map(cell=>'<w:tc>'+cell+'</w:tc>').join('')+'</w:tr>';
  const table=(...rows)=>'<w:tbl>'+rows.join('')+'</w:tbl>';
  const sidebar=table(row(para('Alex Doe')),row(para('Skills'),para('Experience')),row(para('E\u200Bxcel'),para('Pine Ltd')),
    row(para('SQL'),para('• Built a reporting tool.')));
  const dual=await parseDocx(docx(main(sidebar)));
  assert.equal(dual.text,'Alex Doe\nSkills\nExcel\nSQL\nExperience\nPine Ltd\n• Built a reporting tool.');
  assert.equal(dual.rowText,'Alex Doe\nSkills\tExperience\nExcel\tPine Ltd\nSQL\t• Built a reporting tool.');
  const aligned=table(row(para('北海科技')+para('数据分析师')+para('• 维护客户看板'),para('2023.02 – 至今')));
  const columns=table(row(para('专业技能')+para('SQL'),para('教育背景')+para('明湖大学')));
  assert.equal((await parseDocx(docx(main(aligned+columns)))).text,
    '北海科技\t2023.02 – 至今\n数据分析师\n• 维护客户看板\n专业技能\nSQL\n教育背景\n明湖大学');
  const symbols='<w:p><w:r><w:sym w:font="Symbol" w:char="F0B7"/><w:t>项目复盘</w:t></w:r></w:p>';
  const boxed='<w:p><w:r><w:t>工作经历</w:t><w:drawing><w:txbxContent>'+para('运营主管')+'</w:txbxContent></w:drawing></w:r></w:p>';
  assert.equal((await parseDocx(docx(main(symbols+boxed)))).text,'• 项目复盘\n工作经历\n运营主管');
  const utf16 = Buffer.from('\ufeff' + strict.replaceAll('w:', 'word:').replace('xmlns:w=', 'xmlns:word='), 'utf16le');
  assert.equal((await parseDocx(docx(utf16))).text, '目标岗位：采购专员');
  const fields = main('<w:p><w:hyperlink><w:r><w:t>显示文字</w:t></w:r></w:hyperlink>' +
    '<w:r><w:instrText>字段命令</w:instrText><w:cr/><w:t>新行</w:t></w:r></w:p>');
  assert.equal((await parseDocx(docx(fields, {extra: {'word/_rels/document.xml.rels':
    '<Relationships><Relationship TargetMode="External" Target="https://example.invalid/"/></Relationships>'}}))).text,
    '显示文字\n新行');
  await assert.rejects(parseDocx(docx(main('<w:p><w:r><w:drawing/></w:r></w:p>'))), /扫描件/);
  await assert.rejects(parseDocx(docx(xml, {badCrc: true})), /损坏/);
  await assert.rejects(parseDocx(docx(xml, {size: 20})), /损坏/);
  await assert.rejects(parseDocx(docx(xml, {size: 5 * 1024 * 1024})), /过大/);
  await assert.rejects(parseDocx(docx(xml, {flags: 1})), /加密/);
  await assert.rejects(parseDocx(docx(xml, {settings: '<w:documentProtection w:enforcement="1"/>'})), /受保护/);
  await assert.rejects(parseDocx(docx(xml, {method: 12})), /压缩方式/);
  await assert.rejects(parseDocx(docx(xml, {extra: {'word/vbaProject.bin': 'unused'}})), /含宏/);
  await assert.rejects(parseDocx(docx('<!DOCTYPE doc>' + xml)), /声明/);
  await assert.rejects(parseDocx(docx('<w:document>')), /损坏/);
  await assert.rejects(parseDocx(docx(xml).slice(0, -1)), /损坏/);
  await assert.rejects(parseDocx(Uint8Array.of(0xd0, 0xcf, 0x11, 0xe0).buffer), /旧版/);
  await assert.rejects(parseDocx(new ArrayBuffer(11 * 1024 * 1024)), /超过/);
  // 只构造读取所需的表头、日期和测试链接。
  function sampleSheet(last) {
    const headings=['首封日期','企业或机构','职位名称','来源','最近进展','进展日期','首封原信','进展原信',last];
    const cells=(n,items)=>items.map((value,i)=>'<x:c r="'+'BCDEFGHIJ'[i]+n+'"><x:v>'+value+'</x:v></x:c>').join('');
    return '<x:worksheet xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
      '<x:sheetData><x:row r="6">'+cells(6,headings)+'</x:row><x:row r="7">'+
      cells(7,['46023','测试机构','测试职位','企业','已投递','46024','原始','进展',''])+'</x:row></x:sheetData>'+
      '<x:hyperlinks><x:hyperlink ref="H7" r:id="m1"/><x:hyperlink ref="I7" r:id="m2"/></x:hyperlinks></x:worksheet>';
  }
  const mail='https://mail.google.com/mail/u/0/#all/abcdef';
  const rel='<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" TargetMode="External" ';
  const xlsx=docx(xml,{extra:{
    'xl/worksheets/sheet1.xml':sampleSheet('备注'),
    'xl/worksheets/sheet2.xml':sampleSheet('待核对原因'),
    'xl/worksheets/_rels/sheet1.xml.rels':'<Relationships>'+rel+'Id="m1" Target="'+mail+'"/>'+rel+'Id="m2" Target="https://mail.google.com.example.org/mail/u/0/#all/abcdef"/></Relationships>'
  }});
  const records=await parseReceipts(new File([xlsx],'test.xlsx'));
  assert.equal(records.confirmed[0].url,mail);
  assert.equal(records.confirmed[0].latestUrl,'');
  assert.equal(records.uncertain[0].title,'测试职位');
  assert.equal(records.confirmed[0].date,'2026-01-01');
  await assert.rejects(parseReceipts(new File([docx(xml)],'other.xlsx')),/无法识别/);
  console.log('DOCX 与只读回执表解析测试通过');
})().catch(error => {console.error(error); process.exitCode = 1;}).finally(() => window.close());

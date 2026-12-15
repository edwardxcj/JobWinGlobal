import {resumeData} from '../modules/resumeData.js';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {crc32} from 'node:zlib';
import {resumeWord} from '../modules/resumeWord.js';
import {parseDocx} from '../modules/docx.js';

const {JSDOM} = createRequire(import.meta.url)('jsdom');
const {window} = new JSDOM();
globalThis.DOMParser = window.DOMParser;

// Independently inspect every XML part, including styles and relationships
// which the text importer intentionally ignores.
function inspect(bytes) {
  const data = Buffer.from(bytes), parts = new Map();
  const end = data.length - 22;
  assert.equal(data.readUInt32LE(end), 0x06054b50);
  assert.equal(data.readUInt16LE(end + 10), 5);
  let i = data.readUInt32LE(end + 16);
  while (i < end) {
    assert.equal(data.readUInt32LE(i), 0x02014b50);
    const offset = data.readUInt32LE(i + 42);
    assert.equal(data.readUInt32LE(offset), 0x04034b50);
    const length = data.readUInt16LE(i + 28);
    const name = data.toString('utf8', i + 46, i + 46 + length);
    const start = offset + 30 + length, size = data.readUInt32LE(i + 24);
    const content = data.subarray(start, start + size);
    assert.equal(crc32(content), data.readUInt32LE(i + 16), name);
    const xml = content.toString();
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    assert.equal(doc.querySelector('parsererror'), null, name);
    assert(!xml.includes('TargetMode="External"') && !xml.includes('private draft'));
    parts.set(name, xml);
    i += 46 + length;
  }
  assert.equal(i, end);
  assert.deepEqual([...parts.keys()].sort(), [
    '[Content_Types].xml', '_rels/.rels', 'word/_rels/document.xml.rels', 'word/document.xml', 'word/styles.xml',
  ]);
  assert.match(parts.get('_rels/.rels'), /Target="word\/document.xml"/);
  assert.match(parts.get('word/_rels/document.xml.rels'), /Target="styles.xml"/);
  assert.match(parts.get('word/document.xml'), /<w:pgSz w:w="11906" w:h="16838"/);
  assert(!parts.get('word/document.xml').includes('<w:fldSimple'));
  return parts;
}

for (const language of ['zh', 'en']) {
  const styles = new Set(), zh = language === 'zh';
  for (const [template] of resumeData.templates) {
    const model = {
      template, language, name: zh ? '林安 👩‍💻' : 'Sam Lee', target: zh ? '产品经理' : 'Product Manager',
      contacts: ['sam@example.com', '', zh ? '上海' : 'Sydney'],
      raw: 'private draft',
      sections: [
        {title: 'Hidden empty section', items:[{heading:'',meta:'',details:''}]},
        {title: zh ? '工作经历' : 'Experience', items:[
          {heading: 'R&D <Lab>', meta: '2021–2025', details:'• QA & PM\r\n- <w:fldSimple/> 12%\n\tExcel\u0000'},
          {meta:'Sep 2025', details:'说明文字\nMultilingual text'},
          {heading:'A very long company name '.repeat(6), meta:'2026', details:''},
        ]},
        {title: zh ? '技能' : 'Skills', items:[{details: 'SQL, Figma, Python'}]},
      ],
    };
    const bytes = resumeWord(model);
    assert(bytes instanceof Uint8Array);
    const parts = inspect(bytes);
    styles.add(parts.get('word/styles.xml'));
    const {text, warning} = await parseDocx(bytes);
    assert.equal(warning, '');
    assert(text.startsWith([model.name,model.target,model.contacts.filter(Boolean).join('   ·   ')].join('\n')));
    assert(text.includes('R&D <Lab>\t2021–2025\n• QA & PM\n- <w:fldSimple/> 12%\n\tExcel'));
    assert(text.includes('Sep 2025\n说明文字\nMultilingual text'));
    assert(text.includes('name\n2026\n'));
    assert(text.endsWith('SQL, Figma, Python'));
    assert(!text.includes('Hidden empty section'));
  }
  assert.equal(styles.size, resumeData.templates.length);
}
const empty = inspect(resumeWord({template:'__proto__',accent:'#112233" />', sections:[]}));
assert(!empty.get('word/document.xml').includes('<w:t '));
const custom = inspect(resumeWord({accent:'#123abc', name:'Name'}));
assert(custom.get('word/document.xml').includes('123ABC'));
const edited=inspect(resumeWord(resumeData.example('editorial','en',
  {font:'sans',accent:'#123abc',margin:37,spacing:1.25,size:9.5})));
assert.match(edited.get('word/document.xml'),/w:right="740".*w:left="740"/);
assert.match(edited.get('word/styles.xml'),/w:ascii="Arial"/);
assert.match(edited.get('word/styles.xml'),/<w:sz w:val="19"/);
assert.match(edited.get('word/styles.xml'),/w:line="235"/);
assert.match(edited.get('word/styles.xml'),/123ABC/);
window.close();
console.log('DOCX export passed for '+resumeData.templates.length+' editable A4 templates in Chinese and English, including ZIP CRC, XML validation and text round trips.');

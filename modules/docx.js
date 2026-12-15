// 只解压指定的 XML 部件，不展开附件，不访问外部资源。
// ZIP 字段参见 https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT §4.3
// 正文结构参见 https://learn.microsoft.com/en-us/office/open-xml/word/structure-of-a-wordprocessingml-document
const MiB = 1024 * 1024;
const PART_LIMITS = new Map([
  ['word/document.xml', 4 * MiB],
  ['word/settings.xml', MiB],
  ['word/_rels/document.xml.rels', MiB],
  ['[Content_Types].xml', MiB],
]);
const WORD_NAMESPACES = new Set([
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main',
]);
const INVALID = 'DOCX 文件不完整或已损坏，请用 Word 重新另存为 DOCX，或粘贴文字。';
const PROTECTED = '文件已加密、受保护或为旧版 DOC 格式。请在有权限的情况下另存为未受保护的 DOCX，或粘贴文字。';
const COMPLEX = '文档内容过大或排版过于复杂，请精简后再试，或粘贴简历文字。';

function check(condition, message = INVALID) {
  if (!condition) throw new Error(message);
}

function checksum(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// 以中央目录为准，兼容带 data descriptor 的压缩包。所有偏移量只用于内存切片。
function findParts(bytes, limits = PART_LIMITS) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = pos => view.getUint16(pos, true);
  const u32 = pos => view.getUint32(pos, true);
  check(bytes.length < 4 || u32(0) !== 0xe011cfd0, PROTECTED);
  check(bytes.length >= 22 && u32(0) === 0x04034b50, '无法识别 DOCX 文件。请勿直接修改扩展名，可另存为 DOCX 或粘贴文字。');
  let end = bytes.length - 22;
  const lastStart = Math.max(0, end - 65535);
  while (end >= lastStart && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)) end--;
  check(end >= lastStart);
  const count = u16(end + 10);
  const directory = u32(end + 16);
  check(count <= 1024, COMPLEX);
  check(u16(end + 4) === 0 && u16(end + 6) === 0 && u16(end + 8) === count);
  check(directory + u32(end + 12) === end);
  const decoder = new TextDecoder('utf-8');
  const parts = new Map();
  let offset = directory;
  for (let i = 0; i < count; i++) {
    check(offset + 46 <= end && u32(offset) === 0x02014b50);
    const flags = u16(offset + 8);
    const method = u16(offset + 10);
    const crc = u32(offset + 16);
    const compressed = u32(offset + 20);
    const expanded = u32(offset + 24);
    const nameLength = u16(offset + 28);
    const local = u32(offset + 42);
    const nameStart = offset + 46;
    offset = nameStart + nameLength + u16(offset + 30) + u16(offset + 32);
    check(offset <= end && nameLength <= 4096);
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
    check(!(flags & 0x2041), PROTECTED);
    check(!/\/vbaproject\.bin$/i.test(name), '不支持含宏的 Word 文件，请另存为普通 DOCX 或粘贴文字。');
    const headerOrFooter = limits===PART_LIMITS && /^word\/(?:header|footer)\d{1,3}\.xml$/.test(name);
    if (!limits.has(name) && !headerOrFooter) continue;
    check(!parts.has(name));
    check(expanded <= (headerOrFooter ? MiB : limits.get(name)), COMPLEX);
    check(method === 0 || method === 8, '浏览器不支持这份文件的压缩方式。请重新另存为 DOCX 或粘贴文字。');
    check(local + 30 <= directory && u32(local) === 0x04034b50);
    check(u16(local + 6) === flags && u16(local + 8) === method && u16(local + 26) === nameLength);
    const start = local + 30 + nameLength + u16(local + 28);
    check(start + compressed <= directory);
    check(decoder.decode(bytes.subarray(local + 30, local + 30 + nameLength)) === name);
    if (!(flags & 8)) {
      check(u32(local + 14) === crc && u32(local + 18) === compressed && u32(local + 22) === expanded);
    }
    parts.set(name, {method, expanded, crc, payload: bytes.subarray(start, start + compressed)});
  }
  check(offset === end);
  if (limits === PART_LIMITS) check(parts.has('word/document.xml'), 'DOCX 中未找到 Word 正文，请重新另存为 DOCX 或粘贴文字。');
  return parts;
}

async function inflate({method, payload, expanded, crc}) {
  let result = payload;
  if (method === 8) {
    let decoder;
    try {
      decoder = new DecompressionStream('deflate-raw');
    } catch {
      throw new Error('此浏览器不支持 DOCX 解压，请更新浏览器或直接粘贴简历文字。');
    }
    // 小块输入，逐块校验真实输出长度。拒绝超出声明大小或部件上限的数据。
    let start = 0;
    const stream = new ReadableStream({
      pull(controller) {
        if (start >= payload.length) return controller.close();
        controller.enqueue(payload.subarray(start, start + 8192));
        start += 8192;
      },
    });
    const reader = stream.pipeThrough(decoder).getReader();
    result = new Uint8Array(expanded);
    let written = 0;
    try {
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        check(written + value.length <= expanded);
        result.set(value, written);
        written += value.length;
      }
      check(written === expanded);
    } catch {
      await reader.cancel().catch(() => {});
      throw new Error(INVALID);
    } finally {
      reader.releaseLock();
    }
  }
  check(result.length === expanded && checksum(result) === crc);
  return result;
}

async function xmlPart(part) {
  const data = await inflate(part);
  let xml;
  try {
    const encoding = (data[0] === 0xff && data[1] === 0xfe) || (data[0] === 60 && data[1] === 0)
      ? 'utf-16le' : (data[0] === 0xfe && data[1] === 0xff) || (data[0] === 0 && data[1] === 60)
        ? 'utf-16be' : 'utf-8';
    xml = new TextDecoder(encoding, {fatal: true}).decode(data);
  } catch {
    throw new Error(INVALID);
  }
  check(!/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(xml), '文档含不支持的 XML 声明，请另存为普通 DOCX 或粘贴文字。');
  check(!xml.includes('\0'));
  let elements = 0;
  for (let i = 0; i < xml.length; i++) if (xml[i] === '<') check(++elements < 100000, COMPLEX);
  check(typeof DOMParser !== 'undefined', '浏览器无法解析 DOCX，请更新浏览器或粘贴文字。');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  check(doc.documentElement && !doc.getElementsByTagNameNS('*', 'parsererror').length);
  return doc;
}

function word(element, tag) {
  return element && WORD_NAMESPACES.has(element.namespaceURI) && element.localName === tag;
}

function wordValue(element, attribute) {
  return element.getAttributeNS(element.namespaceURI, attribute) ?? element.getAttribute(attribute);
}

// In some Word templates a whole sidebar lives in a single table cell.
// Treat these as independent paragraphs, while keeping e.g. company, title
// and dates on a single line when the table is used for alignment.
const sectionTitle = /^(?:个人(?:简介|信息|优势)|联系方式|(?:工作|实习|项目|教育|培训)(?:经历|经验|背景)|专业技能|技能|语言(?:能力)?|证书|获奖经历|(?:work |professional |employment )?(?:experience|history)|(?:technical )?skills|(?:selected )?projects|education|profile|about me|summary|certifications?|contact(?: details)?|languages?|awards?)[：:]?$/i;
function tableText(rows, context, horizontal) {
  const hasTitle = side=>side.some(s=>s.split('\n').some(t=>sectionTitle.test(t.trim().replace(/(\p{Script=Han}) +(?=\p{Script=Han})/gu,'$1'))));
  function rowText(row) {
    const cells = row.filter(Boolean);
    if (horizontal) return cells.join('\t');
    if (cells.length>1 && cells.some(s=>s.includes('\n'))) {
      if (cells.filter(s=>s.includes('\n')).length>1 || hasTitle(cells)) {
        context.columns = true;
        return cells.join('\n');
      }
      if (cells.some(s=>!s.includes('\n') && /(?:19|20)\d\d/.test(s))) {
        const lines = cells.map(s=>s.split('\n'));
        return [lines.map(group=>group.shift()).join('\t'),...lines.flat()].join('\n');
      }
    }
    return cells.join('\t');
  }
  if (horizontal) return rows.map(rowText).join('\n');
  const output = [];
  // A full-width name at the top of a table is common. Detect independent
  // two-column regions below it instead of reordering that merged row.
  for (let i=0; i<rows.length;) {
    if (rows[i].length!==2) { output.push(rowText(rows[i++])); continue; }
    const left=[],right=[],start=i;
    while (i<rows.length && rows[i].length===2) {
      const [l,r] = rows[i++];
      if (l) left.push(l);
      if (r) right.push(r);
    }
    if (left.length>=2 && right.length>=2 && hasTitle(left) && hasTitle(right)) {
      context.columns = true;
      output.push(left.join('\n'),right.join('\n'));
    } else for (let j=start;j<i;j++) output.push(rowText(rows[j]));
  }
  return output.join('\n');
}

function readText(body, context, horizontal=false) {
  const {notes, references} = context;
  const parts = [];
  const layoutWarning = '检测到表格、分栏或文本框，请核对阅读顺序。';
  function visit(node, depth = 0) {
    check(depth < 128, COMPLEX);
    const tag = WORD_NAMESPACES.has(node.namespaceURI) ? node.localName : '';
    if (node.localName === 'AlternateContent') {
      // Word 有时同时写入新版和兼容版文本框，只取一个版本。
      const options = Array.from(node.children);
      const choice = options.find(option => option.localName === 'Choice' &&
        option.getElementsByTagNameNS('*', 't').length) ?? options.find(option => option.localName === 'Fallback') ?? options[0];
      if (choice) visit(choice, depth + 1);
      return;
    }
    if (['del', 'moveFrom', 'instrText', 'delText', 'object', 'altChunk', 'rPr', 'sectPrChange'].includes(tag)) return;
    if (tag==='headerReference' || tag==='footerReference') {
      if (word(body,'body')) {
        const id = Array.from(node.attributes).find(a=>a.localName==='id')?.value;
        if (id) references.set(id,tag==='headerReference'?'header':'footer');
      }
      return;
    }
    if (tag === 't') {
      parts.push(node.textContent);
      return;
    }
    if (tag==='sym' && /^(?:F0B7|F0A7|F0D8|2022|25CF|25AA)$/i.test(wordValue(node,'char'))) return parts.push('• ');
    if (tag === 'tab' || tag === 'ptab') return parts.push('\t');
    if (tag === 'br' || tag === 'cr') {
      if (wordValue(node, 'type') === 'column') notes.add(layoutWarning);
      return parts.push('\n');
    }
    if (tag === 'noBreakHyphen') return parts.push('\u2011');
    if ((tag === 'drawing' || tag === 'pict') && !node.getElementsByTagNameNS('*','txbxContent').length) notes.add('图片中的文字不会自动识别。');
    if (tag === 'tbl' || tag === 'txbxContent' || (tag === 'cols' && Number(wordValue(node, 'num')) > 1)) notes.add(layoutWarning);
    if (tag==='txbxContent' && parts.length && parts.at(-1)!=='\n') parts.push('\n');
    if (tag==='tbl') {
      const rows = Array.from(node.children).filter(n=>word(n,'tr'));
      // Wrapped rows (e.g. content controls) fall back to the normal traversal.
      if (rows.length && Array.from(node.children).every(n=>word(n,'tr')||word(n,'tblPr')||word(n,'tblGrid')) &&
          rows.every(row=>Array.from(row.children).every(n=>word(n,'tc')||word(n,'trPr')||word(n,'tblPrEx')))) {
        const values = rows.map(row=>Array.from(row.children).filter(n=>word(n,'tc')).map(cell=>{
          const start = parts.length;
          visit(cell,depth+2);
          return parts.splice(start).join('').trim();
        }));
        parts.push(tableText(values,context,horizontal),'\n');
        return;
      }
    }
    if (tag === 'r' && word(node.firstElementChild, 'rPr')) {
      const hidden = Array.from(node.firstElementChild.children).some(prop =>
        word(prop, 'vanish') && !['0', 'false', 'off'].includes(wordValue(prop, 'val')));
      if (hidden) return;
    }
    if (tag === 'pPr') {
      const style = Array.from(node.children).find(prop => word(prop, 'pStyle'));
      const list = Array.from(node.children).find(prop => word(prop, 'numPr'));
      const numId = list && Array.from(list.children).find(prop => word(prop, 'numId'));
      if (numId ? wordValue(numId, 'val') !== '0' : style && /^List(Bullet|Number)/i.test(wordValue(style, 'val'))) parts.push('• ');
      const section = Array.from(node.children).find(prop => word(prop, 'sectPr'));
      if (section) visit(section, depth + 1);
      return;
    }
    const start = parts.length;
    for (let child = node.firstElementChild; child; child = child.nextElementSibling) visit(child, depth + 1);
    if (tag === 'p' || tag === 'tr') parts.push('\n');
    if (tag === 'tc') {
      while (parts.length > start && parts.at(-1) === '\n') parts.pop();
      parts.push('\t');
    }
  }
  visit(body);
  return parts.join('').replace(/\r\n?/g, '\n').replace(/[\u200B\uFEFF]/g,'')
    .replace(/\uF0B7/g,'•').replace(/^[ \t]*•[ \t]*(?:•[ \t]*)?/gm,'• ')
    .replace(/[ \t]+/g, (space, pos, source) =>
    source[pos + space.length] === '\n' ? '' : space).replace(/\n{3,}/g, '\n\n').trim();
}

// Follow only referenced header/footer XML in the archive. Ignore orphaned
// sections and remote links. A repeated header is emitted only once.
async function readBody(parts) {
  const main = (await xmlPart(parts.get('word/document.xml'))).documentElement;
  check(word(main,'document'));
  const body = Array.from(main.children).find(node=>word(node,'body'));
  check(body);
  const context = {notes:new Set(),references:new Map(),columns:false};
  const original = readText(body,context);
  check(/[^\s•]/.test(original), '没有可提取的正文文字。若为扫描件或图片，请先识别文字，再粘贴到简历框。');
  const headers=[],contacts=[],footers=[],seen=new Set(original.split('\n').map(s=>s.trim()));
  const pageNumber = /^(?:(?:page|第)\s*)?\d{1,3}\s*页?(?:\s*(?:of|\/|共)\s*\d{1,3}\s*页?)?$/i;
  const rels = parts.get('word/_rels/document.xml.rels');
  if (rels && context.references.size) {
    const relDoc = await xmlPart(rels);
    const loaded = new Set();
    let budget = MiB;
    for (const rel of relDoc.getElementsByTagNameNS('*','Relationship')) {
      const kind = context.references.get(rel.getAttribute('Id'));
      if (!kind || !rel.getAttribute('Type')?.endsWith('/'+kind) ||
          (rel.hasAttribute('TargetMode') && rel.getAttribute('TargetMode')!=='Internal')) continue;
      const name = (rel.getAttribute('Target')||'').replace(/^\/word\/|^\.\//,'');
      if (!/^(?:header|footer)\d{1,3}\.xml$/.test(name) || !name.startsWith(kind) || loaded.has(name)) continue;
      const part = parts.get('word/'+name);
      if (!part) continue;
      loaded.add(name);
      budget -= part.expanded;
      check(budget>=0 && loaded.size<=24,COMPLEX);
      const block = (await xmlPart(part)).documentElement;
      check(word(block,kind==='header'?'hdr':'ftr'));
      for (const line of readText(block,context).split('\n')) {
        const value = line.trim();
        if (!value || seen.has(value) || pageNumber.test(value)) continue;
        const contact = /@|https?:\/\/|www\.|\d[\d() -]{5,23}\d/i.test(value);
        (kind==='header'?headers:contact?contacts:footers).push(value);
        seen.add(value);
      }
    }
  }
  if (headers.length || contacts.length || footers.length) context.notes.add('已合并页眉或页脚文字，请核对联系方式。');
  const combine = mainText=>[...headers,...contacts,mainText,...footers].join('\n');
  const text = combine(original);
  const rowText = context.columns ? combine(readText(body,context,true)) : text;
  return {text,warning:[...context.notes].join(''),...(rowText!==text?{rowText}:{})};
}

export async function parseDocx(buffer) {
  check(buffer && typeof buffer.byteLength === 'number');
  check(buffer.byteLength <= 10 * MiB, 'DOCX 文件超过 10 MB，请减小文件或直接粘贴文字。');
  const parts = findParts(new Uint8Array(buffer));
  if (parts.has('[Content_Types].xml')) {
    const types = await xmlPart(parts.get('[Content_Types].xml'));
    const docType = Array.from(types.getElementsByTagNameNS('*', 'Override'))
      .find(node => node.getAttribute('PartName') === '/word/document.xml')?.getAttribute('ContentType');
    check(!docType || docType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml',
      '文件类型不是普通 DOCX。请另存为 DOCX 或粘贴文字。');
  }
  if (parts.has('word/settings.xml')) {
    const settings = await xmlPart(parts.get('word/settings.xml'));
    for (const node of settings.getElementsByTagNameNS('*', 'documentProtection')) {
      if (word(node, 'documentProtection')) check(!['1', 'true', 'on'].includes(wordValue(node, 'enforcement')), PROTECTED);
    }
  }
  return readBody(parts);
}

// 复用有大小限制和 CRC 校验的 ZIP 读取器，只读 JobWin 导出的回执工作簿。
// 不计算公式、不执行外部操作，不解析工作簿中的其他附件或链接。
const receiptParts = new Map([
  ['xl/sharedStrings.xml', 2 * MiB],
  ['xl/worksheets/sheet1.xml', 3 * MiB],
  ['xl/worksheets/sheet2.xml', 3 * MiB],
  ['xl/worksheets/_rels/sheet1.xml.rels', 2 * MiB],
  ['xl/worksheets/_rels/sheet2.xml.rels', 2 * MiB],
]);
function receiptDate(raw) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const day = Number(raw);
  check(Number.isInteger(day) && day >= 1 && day <= 2958465);
  return new Date((day-25569)*86400000).toISOString().slice(0,10);
}
function gmailMessage(raw) {
  if (!raw || !/^https:\/\/mail\.google\.com\/mail\//.test(raw)) return '';
  try {
    const url = new URL(raw);
    if (url.origin !== 'https://mail.google.com' || !/^\/mail\/(?:u\/(?:\d+)?\/?)?$/.test(url.pathname) ||
        !/^#(?:all|inbox)\/[a-zA-Z0-9_-]+$/.test(url.hash) ||
        [...url.searchParams.keys()].some(k => k !== 'authuser')) return '';
    return url.href;
  } catch { return ''; }
}

async function receiptPage(parts, number, shared) {
  const sheet = await xmlPart(parts.get('xl/worksheets/sheet' + number + '.xml'));
  const relPart = parts.get('xl/worksheets/_rels/sheet' + number + '.xml.rels');
  const targets = new Map(), links = new Map();
  if (relPart) {
    const rels = await xmlPart(relPart);
    for (const rel of rels.getElementsByTagNameNS('*', 'Relationship')) {
      if (rel.getAttribute('Type')?.endsWith('/hyperlink') && rel.getAttribute('TargetMode') === 'External') {
        targets.set(rel.getAttribute('Id'), gmailMessage(rel.getAttribute('Target')));
      }
    }
    for (const link of sheet.getElementsByTagNameNS('*', 'hyperlink')) {
      const ref = link.getAttribute('ref');
      const id = link.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      if (/^[HI][0-9]+$/.test(ref) && targets.get(id)) links.set(ref, targets.get(id));
    }
  }
  const records = [];
  let header = false;
  for (const row of sheet.getElementsByTagNameNS('*', 'row')) {
    const n = Number(row.getAttribute('r'));
    if (!Number.isInteger(n) || n < 6) continue;
    const cells = {};
    for (let c = row.firstElementChild; c; c = c.nextElementSibling) {
      const ref = c.getAttribute('r');
      if (!ref || !/^[B-J]\d+$/.test(ref) || Number(ref.slice(1)) !== n) continue;
      const t = c.getAttribute('t');
      const v = c.getElementsByTagNameNS('*', t === 'inlineStr' ? 'is' : 'v')[0]?.textContent ?? '';
      const value = t === 's' ? shared[Number(v)] : v;
      check(typeof value === 'string' && value.length < 4096);
      cells[ref[0]] = value.trim();
    }
    if (n === 6) {
      header = [cells.B,cells.C,cells.D,cells.E,cells.F,cells.G,cells.H,cells.I].join('|') ===
        '首封日期|企业或机构|职位名称|来源|最近进展|进展日期|首封原信|进展原信' &&
        cells.J === (number === 1 ? '备注' : '待核对原因');
      check(header);
      continue;
    }
    if (!cells.B && !cells.C && !cells.D && !cells.F) continue;
    check(header && cells.B && cells.F && records.length < 5000);
    records.push({date:receiptDate(cells.B), company:cells.C || '', title:cells.D || '', channel:cells.E || '',
      status:cells.F, updated:receiptDate(cells.G || cells.B), url:links.get('H'+n) || '',
      latestUrl:links.get('I'+n) || '', note:cells.J || ''});
  }
  check(header);
  return records;
}
export async function parseReceipts(file) {
  check(file && /\.xlsx$/i.test(file.name), '请选择本次提供的「我的投递记录.xlsx」。');
  check(file.size <= 6 * MiB, '文件超过 6 MB，请选择原始投递记录表。');
  check(typeof DecompressionStream !== 'undefined', '浏览器不支持本地解压，可直接用 Excel 查看。');
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    check(data.byteLength <= 6 * MiB);
    const parts = findParts(data, receiptParts);
    let shared = [];
    const strings = parts.get('xl/sharedStrings.xml');
    if (strings) shared = [...(await xmlPart(strings)).getElementsByTagNameNS('*', 'si')].map(s => s.textContent);
    const confirmed = await receiptPage(parts, 1, shared);
    const uncertain = await receiptPage(parts, 2, shared);
    return {confirmed, uncertain};
  } catch {
    throw new Error('无法识别投递记录。请选择原始的「我的投递记录.xlsx」，或直接用 Excel 查看。');
  }
}

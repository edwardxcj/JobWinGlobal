// 只读 DOCX 文本。只解压指定的 XML 部件，不展开附件，不解析链接目标。
// ZIP 字段参见 https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT §4.3
// 正文结构参见 https://learn.microsoft.com/en-us/office/open-xml/word/structure-of-a-wordprocessingml-document
const MiB = 1024 * 1024;
const PART_LIMITS = new Map([
  ['word/document.xml', 4 * MiB],
  ['word/settings.xml', MiB],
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
    if (!limits.has(name)) continue;
    check(!parts.has(name));
    check(expanded <= limits.get(name), COMPLEX);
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

function readBody(doc) {
  const main = doc.documentElement;
  check(word(main, 'document'));
  const body = Array.from(main.children).find(node => word(node, 'body'));
  check(body);
  const notes = new Set();
  const parts = [];
  const layoutWarning = '表格、分栏或文本框已按文档顺序转成文字，请核对阅读顺序。';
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
    if (['del', 'moveFrom', 'instrText', 'delText', 'object', 'altChunk', 'rPr'].includes(tag)) return;
    if (tag === 't') {
      parts.push(node.textContent);
      return;
    }
    if (tag === 'tab' || tag === 'ptab') return parts.push('\t');
    if (tag === 'br' || tag === 'cr') {
      if (wordValue(node, 'type') === 'column') notes.add(layoutWarning);
      return parts.push('\n');
    }
    if (tag === 'noBreakHyphen') return parts.push('\u2011');
    if (tag === 'drawing' || tag === 'pict') notes.add('图片中的文字不会自动识别。');
    if (tag === 'tbl' || tag === 'txbxContent' || (tag === 'cols' && Number(wordValue(node, 'num')) > 1)) notes.add(layoutWarning);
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
    for (let child = node.firstElementChild; child; child = child.nextElementSibling) visit(child, depth + 1);
    if (tag === 'p' || tag === 'tr') parts.push('\n');
    if (tag === 'tc') {
      while (parts.at(-1) === '\n') parts.pop();
      parts.push('\t');
    }
  }
  visit(body);
  const text = parts.join('').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, (space, pos, source) =>
    source[pos + space.length] === '\n' ? '' : space).replace(/\n{3,}/g, '\n\n').trim();
  check(/[^\s•\u200b\ufeff]/.test(text), '没有可提取的正文文字。若为扫描件或图片，请先识别文字，再粘贴到简历框。');
  return {text, warning: [...notes].join('')};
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
  return readBody(await xmlPart(parts.get('word/document.xml')));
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

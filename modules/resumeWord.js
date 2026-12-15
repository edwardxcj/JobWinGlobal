import { resumeData } from './resumeData.js';
// Self-contained WordprocessingML export. Only the visible résumé model is
// serialized. No file metadata, external relationships, images or macros.
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
// Stored (uncompressed) ZIP entries keep the writer small and work offline
// even when CompressionStream is unavailable. Part names are fixed ASCII.
function packageParts(parts) {
  const encoder = new TextEncoder();
  const entries = Object.entries(parts).map(([path, source]) => {
    const name = encoder.encode(path), data = encoder.encode(xml + source);
    let crc = 0xffffffff;
    for (const byte of data) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return {name, data, crc: (crc ^ 0xffffffff) >>> 0};
  });
  const size = entries.reduce((n, p) => n + 30 + 46 + 2 * p.name.length + p.data.length, 22);
  const out = new Uint8Array(size), view = new DataView(out.buffer);
  let cursor = 0;
  const u16 = value => { view.setUint16(cursor, value, true); cursor += 2; };
  const u32 = value => { view.setUint32(cursor, value, true); cursor += 4; };
  const bytes = data => { out.set(data, cursor); cursor += data.length; };
  const header = ({name, data, crc}) => {
    u16(20); u16(0); u16(0); u16(0); u16(33); // ZIP 2.0, stored, 1980-01-01
    u32(crc); u32(data.length); u32(data.length); u16(name.length); u16(0);
  };
  for (const entry of entries) {
    entry.offset = cursor;
    u32(0x04034b50); header(entry); bytes(entry.name); bytes(entry.data);
  }
  const start = cursor;
  for (const entry of entries) {
    u32(0x02014b50); u16(20); header(entry);
    u16(0); u16(0); u16(0); u32(0); u32(entry.offset); bytes(entry.name);
  }
  const length = cursor - start;
  u32(0x06054b50); u16(0); u16(0); u16(entries.length); u16(entries.length);
  u32(length); u32(start); u16(0);
  return out;
}

function clean(value) {
  return String(value ?? '').replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, '');
}

function run(value, props = '') {
  const text = clean(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\n|\t/g, c => '</w:t>' + (c === '\t' ? '<w:tab/>' : '<w:br/>') + '<w:t xml:space="preserve">');
  return `<w:r>${props ? '<w:rPr>' + props + '</w:rPr>' : ''}<w:t xml:space="preserve">${text}</w:t></w:r>`;
}

function border(edge, color, thickness, space) {
  return `<w:${edge} w:val="single" w:sz="${thickness}" w:space="${space}" w:color="${color}"/>`;
}
const shade = fill => `<w:shd w:val="clear" w:fill="${fill}"/>`;
const spacing = (before, after, line = 284) =>
  `<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>`;
const font = (latin, east) => `<w:rFonts w:ascii="${latin}" w:hAnsi="${latin}" w:eastAsia="${east}"/>`;
function format(size, color, bold = false) {
  return (bold ? '<w:b/>' : '') + `<w:color w:val="${color}"/><w:sz w:val="${size}"/>`;
}
function paragraph(style, content, props = '') {
  return `<w:p><w:pPr><w:pStyle w:val="${style}"/>${props}</w:pPr>${content}</w:p>`;
}

function relationships(type, target) {
  return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    `<Relationship Id="rId1" Type="${rel}${type}" Target="${target}"/></Relationships>`;
}

export function resumeWord(model) {
  const theme = resumeData.templates.some(t=>t[0]===model.template) ? model.template : 'classic';
  const options = resumeData.resolveStyle(theme,{accent:model.accent,...model.style});
  const accent = options.accent.slice(1).toUpperCase();
  const classic = theme === 'classic', corporate = theme === 'corporate', formal = theme === 'formal';
  const campus = theme === 'campus', executive = theme === 'executive', centered = classic || formal;
  const minimal = theme === 'minimalInk', timeline = theme === 'timeline', editorial = theme === 'editorial';
  const navy = '152D48', ink = '1E293B', muted = '475569';
  const serif = options.font === 'serif' || (options.font === 'auto' && (formal || editorial));
  const bodyFont = serif ? font(formal ? 'Times New Roman' : 'Georgia', 'SimSun') : font('Arial', 'Microsoft YaHei');
  const titleFont = options.font === 'auto' && (classic || executive) ? font('Georgia', 'SimSun') : bodyFont;
  const bodySize = Math.round(2 * options.size);
  // Word line spacing is a multiple of a font-dependent line box.
  const line = Math.round(options.spacing * 188);
  const density = Math.min(1.15, options.size*options.spacing/16);
  const gap = points => Math.round(points*density);
  const rule = (edges, fill = '') => '<w:pBdr>' + edges + '</w:pBdr>' + (fill ? shade(fill) : '');
  const header = executive
    ? rule(border('top', navy, 64, 3) + border('left', navy, 64, 2) +
           border('bottom', accent, 16, 7) + border('right', navy, 64, 2), navy)
    : editorial ? rule(border('top', accent, 32, 6))
    : timeline ? rule(border('left', accent, 40, 10))
    : corporate ? rule(border('left', accent, 32, 8))
    : centered ? rule(border('bottom', accent, formal ? 10 : 6, 7)) : '';
  const section = corporate ? rule(border('left', accent, 24, 6), 'EBF2FC')
    : campus ? rule(border('left', accent, 36, 6), 'E6F5F1')
    : executive ? rule(border('bottom', accent, 8, 3))
    : minimal ? ''
    : timeline ? rule(border('left', accent, 24, 10))
    : editorial ? rule(border('top', accent, 5, 3))
    : rule(border('bottom', formal ? accent : 'C3CDD8', formal ? 6 : 4, 3));

  // A4. Sizes use half-points and margins use twips.
  const width = 11906, margin = options.margin * 20, left = margin + (timeline ? 340 : 0);
  const style = (id, label, props, text) =>
    `<w:style w:type="paragraph"${id === 'Normal' ? ' w:default="1"' : ''} w:styleId="${id}">` +
    `<w:name w:val="${label}"/>` + (id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>') +
    `<w:next w:val="Normal"/><w:qFormat/><w:pPr>${props}</w:pPr><w:rPr>${text}</w:rPr></w:style>`;
  const styles = `<w:styles xmlns:w="${word}">` +
    style('Normal', 'Normal', '<w:widowControl/>' + spacing(0, gap(65), line),
      bodyFont + format(bodySize, ink) + `<w:lang w:val="${model.language === 'en' ? 'en-US' : 'zh-CN'}" w:eastAsia="zh-CN"/>`) +
    style('Profile', 'Profile', '<w:keepLines/>' + header + spacing(0, gap(115), 274) +
      (executive ? '<w:ind w:left="160" w:right="160"/>' : '') +
      (centered ? '<w:jc w:val="center"/>' : ''), format(22, executive ? 'FFFFFF' : ink)) +
    style('Heading1', 'heading 1', '<w:keepNext/><w:keepLines/>' + section +
      spacing(gap(205), gap(100), campus || corporate ? 323 : 268) + '<w:outlineLvl w:val="0"/>',
      titleFont + format(Math.max(bodySize+3, editorial ? 28 : formal ? 27 : 25), executive ? navy : accent, true)) +
    style('Position', 'Position', '<w:keepLines/>' +
      `<w:tabs><w:tab w:val="right" w:pos="${width - margin - left}"/></w:tabs>` +
      spacing(gap(92), gap(40), line), bodyFont + format(bodySize+1, ink, true)) +
    style('Point', 'Point', '<w:ind w:left="260" w:hanging="260"/>', '') +
    '</w:styles>';

  const blocks = [], profile = [];
  if (clean(model.name).trim()) profile.push(run(model.name, titleFont + format(editorial ? 58 : minimal ? 56 : 50, executive ? 'FFFFFF' : accent, true)));
  if (clean(model.target).trim()) profile.push(run(model.target, format(25, executive ? 'ECD8AE' : ink, true)));
  const contacts = (model.contacts || []).map(clean).filter(s => s.trim());
  if (contacts.length) profile.push(run(contacts.join('   ·   '), format(20, executive ? 'EBF2FC' : muted)));
  if (profile.length) blocks.push(paragraph('Profile', profile.join('<w:r><w:br/></w:r>')));

  for (const group of model.sections || []) {
    const items = (group.items || []).filter(item => [item.heading, item.meta, item.details].some(s => clean(s).trim()));
    if (!items.length) continue;
    if (clean(group.title).trim()) blocks.push(paragraph('Heading1', run(group.title)));
    for (const item of items) {
      const heading = clean(item.heading).trim(), meta = clean(item.meta).trim();
      const details = clean(item.details).trim();
      if (heading || meta) {
        // Dates align with the right margin unless the title needs room to wrap.
        const units = (heading + meta).replace(/[^\x00-\x7F]/gu, 'xx').length;
        const separator = heading && meta ? (units > 72 ? '\n' : '\t') : '';
        const right = meta ? run(separator + meta, '<w:b w:val="0"/>' + format(20, muted)) : '';
        blocks.push(paragraph('Position', (heading ? run(heading) : '') + right, details ? '<w:keepNext/>' : ''));
      }
      if (details) {
        for (const line of details.split('\n')) {
          blocks.push(paragraph(/^\s*(?:[•▪◦●‣–*-]|\d+[.、)])\s*/u.test(line) ? 'Point' : 'Normal', run(line)));
        }
      }
    }
  }
  const document = `<w:document xmlns:w="${word}"><w:body>${blocks.join('')}` +
    `<w:sectPr><w:pgSz w:w="${width}" w:h="16838"/><w:pgMar w:top="700" w:right="${margin}" w:bottom="760" w:left="${left}" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr>` +
    '</w:body></w:document>';
  const types = '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
  return packageParts({
    '[Content_Types].xml': types,
    '_rels/.rels': relationships('officeDocument', 'word/document.xml'),
    'word/document.xml': document,
    'word/_rels/document.xml.rels': relationships('styles', 'styles.xml'),
    'word/styles.xml': styles,
  });
}

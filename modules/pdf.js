// PDF.js 提取文字，用户选择 OCR 后才渲染扫描页。单文件版从内嵌数据加载，开发版读取项目同源资源。
const PDF_MAX_PAGES = 30;
let pdfRuntime;
function decodeBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function loadPdf() {
  const embedded = document.getElementById('pdf-library');
  const localPath = name => new URL('vendor/pdfjs/' + name, document.baseURI).href;
  const blobModule = id => URL.createObjectURL(new Blob(
    [decodeBytes(document.getElementById(id).textContent)], {type: 'text/javascript'}));
  const main = embedded ? blobModule('pdf-library') : localPath('pdf.min.mjs');
  const pdf = await import(main);
  pdf.GlobalWorkerOptions.workerSrc = embedded ? blobModule('pdf-worker') : localPath('pdf.worker.min.mjs');
  if (embedded) URL.revokeObjectURL(main);
  const tableNode = document.getElementById('pdf-tables');
  const tables = tableNode ? JSON.parse(tableNode.textContent)
    : await fetch(localPath('tables.json'), {mode:'same-origin'}).then(r => r.json());
  class LocalTables {
    async fetch({kind, filename}) {
      if (!Object.hasOwn(tables,kind) || !Object.hasOwn(tables[kind],filename)) {
        throw new Error('缺少本地字体映射。');
      }
      return decodeBytes(tables[kind][filename]);
    }
  }
  return {pdf, LocalTables};
}

// PDF producers often paint right-aligned dates, headings or entire columns
// separately from the body. Recover the visual rows before inferring order.
const heading = /^(?:个人(?:简介|信息|优势)|基本信息|联系方式|(?:工作|实习|项目|教育|培训)(?:经历|经验|背景)|(?:专业|核心)?技能|语言(?:能力)?|证书|获奖经历|(?:work |professional |employment )?(?:experience|history)|(?:technical |key |core )?skills|(?:selected )?projects|education|profile|about me|(?:professional )?summary|certifications?|contact(?: details| information)?|languages?|awards?)\s*[：:]?$/i;
const pageNumber = /^(?:(?:page|第)\s*\d{1,3}\s*页?(?:\s*[,，]?\s*(?:of|\/|共)\s*\d{1,3}\s*页?)?|\d{1,3}\s*\/\s*\d{1,3})$/i;
const dateLike = /(?:19|20)\d{2}(?:年|[./-]\d{1,2}|\b)|\b(?:present|current|ongoing)\b|至今/i;
const marker = /^(?:[•●▪◦·∙‣◆✓]|[-*–—]\s|\d{1,2}[.、)]\s)/;
const bullet = /^[•●▪◦·∙‣◆✓*-]$/;
function cleanLine(s) {
  const text = s.replace(/[\u200B\uFEFF]/g,'').replace(/\uF0B7/g,'•').replace(/\s+/g,' ').trim();
  // Compact tracked-out headings without fusing a company and title separated
  // by an intentional space, e.g. “北海科技 数据分析师”.
  const compact = text.replace(/(\p{Script=Han}) (?=\p{Script=Han})/gu,'$1');
  if (heading.test(compact)) return compact;
  return text.replace(/(?<!\p{Script=Han})(?:\p{Script=Han} ){2,}\p{Script=Han}(?!\p{Script=Han})/gu,t=>t.replaceAll(' ',''));
}

function visualRows(items) {
  // Use the dominant text axis so a rotated scan's text layer can still be sorted.
  const weights = [0,0,0,0];
  const spans = [];
  let endsWithSpace = false, count = 0;
  for (const item of items) {
    if (!item.str) continue;
    count += item.str.length;
    if (count>500000 || spans.length>=75000) throw new PdfHint('PDF 页面内容过于复杂，请精简文件或粘贴简历文字。');
    const text = cleanLine(item.str);
    if (!text) { endsWithSpace = true; continue; }
    const [a,b,,,x,y] = item.transform;
    weights[(Math.round(Math.atan2(b,a) * 2 / Math.PI) + 4) % 4] += text.length;
    const size = Math.abs(item.height) || Math.hypot(a,b) || 10;
    spans.push({x,y,size,text,width:Math.abs(item.width),space:endsWithSpace || /^\s/.test(item.str)});
    endsWithSpace = /\s$/.test(item.str);
  }
  const [u,v] = [[1,0],[0,1],[-1,0],[0,-1]][weights.indexOf(Math.max(...weights))];
  for (const s of spans) {
    const {x,y} = s;
    s.x = x*u + y*v;
    s.y = x*v - y*u;
    s.right = s.x + s.width;
  }
  const rows = [];
  for (const s of spans.sort((a,b)=>a.y-b.y || a.x-b.x)) {
    const last = rows.at(-1);
    if (!last || s.y-last.y > Math.min(last.size,s.size)*.48) {
      rows.push({y:s.y,size:s.size,spans:[s]});
    } else last.spans.push(s);
  }
  for (const row of rows) {
    const cells = [];
    let prev;
    for (const span of row.spans.sort((a,b)=>a.x-b.x)) {
      // Ignore overprinted duplicate glyphs (simulated bold).
      if (prev && span.text===prev.text && Math.abs(span.x-prev.x)<.65 && Math.abs(span.y-prev.y)<.65) continue;
      const last = cells.at(-1);
      const unit = last && Math.min(last.size,span.size);
      const gap = last && span.x-last.right;
      if (!last || (gap > 1.55*unit && !(bullet.test(last.text) && gap < 3.3*unit))) {
        cells.push({...span});
      } else {
        const space = span.space || gap > .16*unit || (last.text.length===1 && bullet.test(last.text));
        last.text += (space ? ' ' : '') + span.text;
        last.right = Math.max(last.right,span.right);
      }
      prev = span;
    }
    row.cells = cells;
    for (const cell of cells) {
      cell.text = cleanLine(cell.text);
      cell.width = cell.right-cell.x;
    }
    delete row.spans;
  }
  return rows;
}

function renderRows(rows) {
  const lines = [];
  let prev, inBullet = false;
  for (const row of rows) {
    const cell = row.cells[0], text = row.cells.map(c=>c.text).join('\t');
    const unit = prev && Math.min(cell.size,prev.size);
    // Join soft wraps of a bullet or sentence, keeping new facts, labels,
    // headings and dated rows on their own lines.
    const wrap = prev && row.cells.length===1 && cell.y-prev.y <= unit*1.65 &&
      Math.abs(cell.x-prev.x) <= unit*2.2 && Math.abs(cell.size-prev.size) < unit*.18 &&
      !marker.test(text) && !heading.test(text) && !heading.test(prev.text) && !dateLike.test(text) &&
      !/@|https?:\/\/|www\./i.test(text+prev.text) &&
      !/[。！？.!?:：]$/.test(prev.text) && !/^[^：:\s]{1,12}[：:]/.test(text) &&
      ((prev.width > unit*9 && (inBullet || /^[a-z]/.test(text) || /[，,]$/.test(prev.text))) || bullet.test(prev.text));
    if (wrap) {
      const space = bullet.test(prev.text) || !/[\p{Script=Han}，、\u00ad-]$/u.test(prev.text);
      lines[lines.length-1] = lines.at(-1).replace(/\u00ad$/,'') + (space?' ':'') + text;
    } else {
      lines.push(text);
      inBullet = marker.test(text);
    }
    prev = row.cells.length===1 ? cell : null;
  }
  return lines.join('\n');
}

// Score repeated left margins. A full-width line separates column blocks.
// A set of dates, a short label/value table or a lone indented item does not
// constitute a second text column. Limit candidates on very fragmented pages.
function columnOrder(rows) {
  if (rows.length < 2) return null;
  const sizes = rows.map(r=>r.size).sort((a,b)=>a-b);
  const unit = sizes[Math.floor(sizes.length/2)];
  const margins = new Map();
  let min = Infinity, max = -Infinity;
  for (const row of rows) for (const cell of row.cells) {
    min = Math.min(min,cell.x);
    max = Math.max(max,cell.right);
    const x = Math.round(cell.x/unit)*unit;
    margins.set(x,(margins.get(x)||0)+1);
  }
  const candidates = [...margins].filter(([x,n])=>n>=2 && x>min+(max-min)*.16 && x<max-(max-min)*.12)
    .sort((a,b)=>b[1]-a[1]).slice(0,10);
  let best = null, score = 0;
  for (const [x] of candidates) {
    const cut = x - unit;
    const result = [];
    let left=[], right=[], block=[], rank=0;
    function flush() {
      const hasTitle = side=>side.some(r=>heading.test(r.cells[0].text));
      // A centered section heading and a right-aligned date can look
      // like a sidebar. Require real content underneath the heading.
      const hasBody = side=>{
        const start = side.findIndex(r=>heading.test(r.cells[0].text));
        return side.some((r,i)=>i>start && !heading.test(r.cells[0].text) &&
          (r.cells.length>1 || !dateLike.test(r.cells[0].text)));
      };
      const leftTitle=hasTitle(left), rightTitle=hasTitle(right), both=leftTitle && rightTitle;
      const enough = Math.min(left.length,right.length) >= (both ? 2 : 3);
      if (enough && left[0].y < right.at(-1).y && right[0].y < left.at(-1).y &&
          hasBody(left) && hasBody(right) && (both || ((leftTitle||rightTitle) &&
            block.length>Math.min(left.length,right.length)))) {
        // A centered name or contact line above a left sidebar may lie
        // entirely to the right of the gutter. Keep it in the document header.
        let lead=0;
        while (right[lead]?.y < left[0].y && !heading.test(right[lead].cells[0].text)) lead++;
        if (lead) result.push(right.splice(0,lead));
        result.push(left,right);
        rank += (left.length+right.length+lead) * (both?2:1);
      } else if (block.length) result.push(block);
      left=[];right=[];block=[];
    }
    for (const row of rows) {
      if (row.cells.some(c=>c.x<cut && c.right>cut)) {
        flush(); result.push([row]); continue;
      }
      block.push(row);
      const l=row.cells.filter(c=>c.x<cut), r=row.cells.slice(l.length);
      if(l.length) left.push({...row,cells:l});
      if(r.length) right.push({...row,cells:r});
    }
    flush();
    if (rank>score) { score=rank;best=result; }
  }
  return best;
}

function pageText(items) {
  const rows = visualRows(items);
  for (const row of [rows[0],rows.at(-1)]) {
    if (row) row.cells = row.cells.filter(c=>!pageNumber.test(c.text));
  }
  if (rows.length && !rows[0].cells.length) rows.shift();
  if (rows.length && !rows.at(-1).cells.length) rows.pop();
  const rowText = renderRows(rows);
  const groups = columnOrder(rows);
  return {text:groups ? groups.map(renderRows).join('\n') : rowText, rowText};
}

class PdfHint extends Error {}

function brokenEncoding(symbols) {
  return (symbols.match(/[\uFFFD\uE000-\uF8FF]/g)||[]).length > symbols.length*.15;
}

// Some scanners leave a page label or watermark in a thin text layer. Keep
// genuine short native pages intact unless there is also a substantial image.
async function needsRecognition(page, text, ops) {
  const symbols = text.replace(/\s/g,'');
  if (!/[\p{L}\p{N}]/u.test(symbols) || brokenEncoding(symbols)) return true;
  if (symbols.length >= 45) return false;
  const {fnArray, argsArray} = await page.getOperatorList();
  return fnArray.some((op,i) => {
    const args = argsArray[i];
    if (op === ops.paintImageXObject) return args[1] * args[2] >= 180000;
    if (op === ops.paintInlineImageXObject) return args[0].width * args[0].height >= 180000;
    return false;
  });
}

export async function parsePdf(buffer, onProgress = () => {}, signal, recognizePage) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length > 10 * 1024 * 1024) throw new Error('PDF 超过 10 MB，请精简文件或粘贴文字。');
  if (!new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-')) {
    throw new Error('无法识别 PDF，请检查文件格式或直接粘贴简历文字。');
  }
  let runtime;
  try {
    runtime = await (pdfRuntime ||= loadPdf());
  } catch {
    pdfRuntime = null;
    throw new Error('无法启动本地 PDF 阅读器。请用新版浏览器打开完整体验版，或粘贴文字。');
  }
  const {pdf,LocalTables} = runtime;
  let task, timer;
  const timeout = new Promise((_,reject)=>{
    timer = setTimeout(()=>reject(new PdfHint('PDF 解析超时。请精简文件，或改用 DOCX、粘贴文字。')), recognizePage ? 180000 : 30000);
  });
  const abort = () => { if (task) task.destroy().catch(()=>{}); };
  async function extract() {
    signal?.throwIfAborted();
    task = pdf.getDocument({
      data:bytes, useWorkerFetch:false, BinaryDataFactory:LocalTables, cMapPacked:true,
      disableFontFace:true, useSystemFonts:false, isEvalSupported:false, useWasm:false,
      enableXfa:false, isOffscreenCanvasSupported:false, verbosity:0,
      ...(recognizePage ? {maxImageSize:20000000, canvasMaxAreaInBytes:24000000} : {}),
    });
    const doc = await task.promise;
    if (doc.numPages > PDF_MAX_PAGES) throw new PdfHint('PDF 超过 30 页，请仅保留简历相关页面，或粘贴文字。');
    const pages = [], horizontal = [], empty = [], scanned = [];
    let length = 0;
    for (let i=1; i<=doc.numPages; i++) {
      signal?.throwIfAborted();
      onProgress(i,doc.numPages);
      const page = await doc.getPage(i);
      let part;
      try {
        const content = await page.getTextContent();
        part = pageText(content.items);
        if (recognizePage && await needsRecognition(page, part.text, pdf.OPS)) {
          if (scanned.length >= 5) throw new PdfHint('一次最多识别 5 张扫描页，请拆分 PDF 后重试。');
          scanned.push(i);
          let text;
          try {
            text = await recognizePage(page, i, doc.numPages);
          } catch (e) {
            signal?.throwIfAborted();
            throw new PdfHint(e.message || '扫描页识别失败，请改用清晰的图片。');
          }
          // A short but valid text layer can belong to a fully searchable
          // canvas PDF. Prefer it when recognition adds no meaningful content.
          const native = part.text.replace(/\s/g,'');
          if (brokenEncoding(native) || !/[\p{L}\p{N}]/u.test(native) ||
              text.replace(/\s/g,'').length > native.length) part = {text, rowText:text};
        }
      } finally {
        page.cleanup();
      }
      if (part.text) { pages.push(part.text); horizontal.push(part.rowText); }
      else empty.push(i);
      length += part.text.length;
      if (length>30000) break;
    }
    const text = pages.join('\n\n').trim();
    const symbols = text.replace(/\s/g,'');
    if (!/[\p{L}\p{N}]/u.test(text)) throw new PdfHint(recognizePage
      ? '扫描页没有识别出文字，请使用清晰、正向的扫描件，或粘贴文字。'
      : '未找到可提取的文字，可能是扫描件。请开启文字识别（OCR）后重新导入，或粘贴文字。');
    if (brokenEncoding(symbols)) {
      throw new PdfHint('PDF 字体编码导致文字无法可靠识别。请改用 DOCX，或核对原文后粘贴。');
    }
    const notes = [];
    if (scanned.length) notes.push('第 '+scanned.join('、')+' 页使用了本机文字识别，请核对姓名、联系方式、日期和数字。');
    if (empty.length) notes.push('第 '+empty.join('、')+' 页没有提取到文字，'+
      (recognizePage ? '请检查扫描页是否清晰、完整。' : '可能包含扫描图片。'));
    const rowText = horizontal.join('\n\n').trim();
    if (rowText !== text) notes.push('检测到双栏，请核对阅读顺序。');
    if (symbols.length < 45) notes.push('提取的文字较少，请对照原件检查图片中的内容。');
    return {text,warning:notes.join(''),pages:doc.numPages,...(rowText!==text?{rowText}:{})};
  }
  signal?.addEventListener('abort',abort,{once:true});
  try {
    return await Promise.race([extract(), timeout]);
  } catch (e) {
    signal?.throwIfAborted();
    if (e instanceof PdfHint || e.name === 'AbortError') throw e;
    if (e.name === 'PasswordException') throw new Error('PDF 已加密，请在有权使用的前提下另存为无密码副本，或粘贴简历文字。');
    throw new Error('无法解析这份 PDF。请用原应用重新导出文字版 PDF，或直接粘贴简历。');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
    if (task && !signal?.aborted) task.destroy().catch(()=>{});
  }
}

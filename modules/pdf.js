// PDF.js 仅用于提取文字。单文件版从内嵌数据加载，开发版读取项目同源资源。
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

// 合并被字体、字距或样式切开的文字块，同时保留段落与跨栏边界。
function pageText(items) {
  const lines = [];
  let last = null, current = '', columns = false;
  function flush() {
    const line = current.replace(/\s+/g,' ').trim();
    if (line) lines.push(line);
    current = '';
    last = null;
  }
  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    if (item.str.trim()) {
      const x = item.transform[4], y = item.transform[5];
      const font = Math.abs(item.height) || Math.abs(item.transform[3]) || 10;
      if (last) {
        const gap = x - last.right;
        const unit = Math.min(font, last.font);
        if (Math.abs(y-last.y) > unit * .55 || gap < -unit * 1.75 || gap > unit * 3.25) {
          if (Math.abs(y-last.y) < unit * .55) columns = true;
          flush();
        } else if (gap > unit * .16 && !/\s$/.test(current)) {
          current += ' ';
        }
      }
      current += item.str;
      last = {right:x+item.width, y, font};
    } else if (current && item.str) current += ' ';
    if (item.hasEOL) flush();
  }
  flush();
  return {text:lines.join('\n'), columns};
}

class PdfHint extends Error {}

export async function parsePdf(buffer, onProgress = () => {}, signal) {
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
    timer = setTimeout(()=>reject(new PdfHint('PDF 解析超时。请精简文件，或改用 DOCX、粘贴文字。')), 30000);
  });
  const abort = () => { if (task) task.destroy().catch(()=>{}); };
  async function extract() {
    signal?.throwIfAborted();
    task = pdf.getDocument({
      data:bytes, useWorkerFetch:false, BinaryDataFactory:LocalTables, cMapPacked:true,
      disableFontFace:true, useSystemFonts:false, isEvalSupported:false, useWasm:false,
      enableXfa:false, isOffscreenCanvasSupported:false, verbosity:0,
    });
    const doc = await task.promise;
    if (doc.numPages > PDF_MAX_PAGES) throw new PdfHint('PDF 超过 30 页，请仅保留简历相关页面，或粘贴文字。');
    const pages = [], empty = [];
    let columns = false, length = 0;
    for (let i=1; i<=doc.numPages; i++) {
      signal?.throwIfAborted();
      onProgress(i,doc.numPages);
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const part = pageText(content.items);
      page.cleanup();
      if (part.text) pages.push(part.text);
      else empty.push(i);
      columns ||= part.columns;
      length += part.text.length;
      if (length>30000) break;
    }
    const text = pages.join('\n\n').trim();
    const symbols = text.replace(/\s/g,'');
    if (!/[\p{L}\p{N}]/u.test(text)) throw new PdfHint('未找到可提取的文字，可能是扫描件或图片。请先做文字识别，再粘贴或导入带文字层的 PDF。');
    if ((symbols.match(/[\uFFFD\uE000-\uF8FF]/g)||[]).length > symbols.length*.15) {
      throw new PdfHint('PDF 字体编码导致文字无法可靠识别。请改用 DOCX，或核对原文后粘贴。');
    }
    const notes = [];
    if (empty.length) notes.push('第 '+empty.join('、')+' 页没有提取到文字，可能包含扫描图片。');
    if (columns) notes.push('检测到分栏或表格，请核对文字顺序。');
    if (symbols.length < 45) notes.push('提取的文字较少，请对照原件检查图片中的内容。');
    return {text,warning:notes.join(''),pages:doc.numPages};
  }
  signal?.addEventListener('abort',abort,{once:true});
  try {
    return await Promise.race([extract(), timeout]);
  } catch (e) {
    if (e instanceof PdfHint || e.name === 'AbortError') throw e;
    if (e.name === 'PasswordException') throw new Error('PDF 已加密，请在有权使用的前提下另存为无密码副本，或粘贴简历文字。');
    throw new Error('无法解析这份 PDF。请用原应用重新导出文字版 PDF，或直接粘贴简历。');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
    if (task && !signal?.aborted) task.destroy().catch(()=>{});
  }
}

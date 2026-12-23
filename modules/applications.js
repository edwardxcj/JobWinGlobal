import { confirmUI } from './language.js';
import { titleZh } from './titles.js';
import { postingEnglish, postingChinese } from './contentLanguage.js';
// “我的申请”只保存本人确认的记录和招聘系统已接收的申请。招聘页的浏览、收藏和查询都不会创建记录。
const stages = ['准备投递', '已申请', '面试中', '已录用', '未通过', '已撤回'];
const key = 'applications';

function node(tag, attrs, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

function button(label, style = 'secondary') {
  return node('button', {type: 'button', class: 'jw-tool-button jw-tool-button--' + style}, label);
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalize(value) {
  return clean(value).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
}

function safeUrl(value) {
  if (!/^https:\/\//i.test(value) || /[\\\s\x00-\x1f]/.test(value)) return '';
  try {
    const url = new URL(value);
    if (url.username || url.password || !url.hostname) return '';
    return url.href;
  } catch {
    return '';
  }
}

// 手动补录时也认出同一招聘页面，避免与实时职位重复。
function boardId(url) {
  const tencent=/^https:\/\/careers\.tencent\.com\/jobdesc\.html\?postId=(\d+)$/.exec(url);
  if(tencent)return 'tencent-'+tencent[1];
  const match = /^https:\/\/job-boards\.greenhouse\.io\/([\w-]+)\/jobs\/(\d+)\/?(?:[?#]|$)/i.exec(url);
  return match ? match[1].toLowerCase() + '-' + match[2] : '';
}

// Keep posting IDs (including query and hash routes), ignore campaign tags.
function postingKey(raw) {
  const url=safeUrl(clean(raw));
  if(!url)return '';
  const page=new URL(url);
  for(const key of [...page.searchParams.keys()]){
    if(/^(utm_.*|gh_src|gclid|fbclid|trk)$/i.test(key))page.searchParams.delete(key);
  }
  page.searchParams.sort();
  page.pathname=page.pathname.replace(/\/+$/,'');
  if(/^#(?:apply|application)$/i.test(page.hash))page.hash='';
  return page.href;
}

function localDay(time=Date.now()) {
  const now = new Date(time);
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function readRecords(state) {
  const data = state.get(key, []);
  const records = new Map();
  for (const item of Array.isArray(data) ? data : []) {
    if (!item || !clean(item.id) || !stages.includes(item.status) ||
        !clean(item.company) || !clean(item.title) || !Number.isFinite(item.updatedAt)) continue;
    records.set(item.id, {
      id: item.id, manual: item.manual === true, company: clean(item.company), title: clean(item.title),
      location: clean(item.location), url: safeUrl(clean(item.url)),
      status: item.status, notes: clean(item.notes), resumeId: clean(item.resumeId), resumeTitle: clean(item.resumeTitle), updatedAt: item.updatedAt,
      appliedOn: /^\d{4}-\d{2}-\d{2}$/.test(item.appliedOn) ? item.appliedOn : '',
    });
  }
  return records;
}

function toCsv(records) {
  const rows = [['职位', '中文译名', '公司', '地点', '申请进度', '申请日期', '职位链接', '备注']];
  for (const item of records) {
    rows.push([item.title, titleZh(item.title), item.company, item.location, item.status, item.appliedOn, item.url, [item.notes,item.resumeTitle?'简历版本 · '+item.resumeTitle:''].filter(Boolean).join('\n')]);
  }
  function cell(value) {
    // 包住多行备注、转义引号，并避免电子表格将外部职位名或备注识别为公式。
    const unsafe = /^[\s\u0000-\u001f\u200b-\u200f]*[=+@-]/.test(value.normalize('NFKC'));
    return '"' + (unsafe ? "'" : '') + value.replace(/"/g, '""') + '"';
  }
  return '\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

export function createApplications(state, onChange, tailor) {
  const records = readRecords(state);
  let posted;
  let filter = '', dialog = null;
  const add = button('补录申请', 'primary');
  const download = button('导出全部 CSV');
  const head = node('div', {class: 'jw-tool-search-head'},
    node('header', {class: 'jw-tool-card-heading'},
      node('h2', {id: 'jw-app-heading'}, '申请清单'),
      node('p', {}, '只显示你在当前浏览器保存的记录。申请进度需手动更新。')),
    node('div', {class: 'jw-tool-actions'}, add, download));
  const summary = node('div', {class: 'jw-app-filters', role: 'group', 'aria-label': '按申请进度筛选'});
  const search = node('input', {id: 'jw-app-search', type: 'search', maxlength: 120,
    placeholder: '搜索职位、公司、地点或备注', 'aria-label': '搜索申请记录'});
  const sort = node('select', {id: 'jw-app-sort', 'aria-label': '申请排序'},
    node('option', {value: 'updated'}, '最近修改优先'),
    node('option', {value: 'applied'}, '最近申请优先'));
  const results = node('span', {class: 'jw-tool-status', role: 'status'});
  const controls = node('div', {class: 'jw-app-controls'},
    node('div', {class: 'jw-tool-field'}, search),
    node('div', {class: 'jw-tool-field'}, sort), results);
  const alert = node('p', {class: 'jw-tool-status', role: 'status'});
  const tableBody = node('tbody', {});
  const table = node('table', {class: 'jw-app-table', 'aria-labelledby': 'jw-app-heading'},
    node('thead', {}, node('tr', {}, ...['职位与公司', '申请进度', '申请日期', '备注', '操作']
      .map(label => node('th', {scope: 'col'}, label)))), tableBody);
  const empty = node('div', {class: 'jw-app-empty'});
  const panel = node('section', {class: 'jw-tool-card jw-applications', 'aria-labelledby': 'jw-app-heading'},
    head, alert, summary, controls, table, empty);
  const pills = ['', ...stages].map(stage => {
    const count = node('span', {});
    const pill = button((stage || '全部') + ' ');
    pill.append(count);
    pill.addEventListener('click', () => {
      filter = stage;
      render();
    });
    summary.append(pill);
    return {stage, count, pill};
  });

  function ordered() {
    return [...records.values()].sort((a, b) =>
      (sort.value === 'applied' && b.appliedOn.localeCompare(a.appliedOn)) || b.updatedAt - a.updatedAt);
  }

  // Only public listings opt into translation. Keep manually entered records verbatim.
  function jobInfo(item,linked) {
    const manual=item.manual||item.id?.startsWith('manual-');
    const field=kind=>manual?{translate:'no'}:{'data-jw-job':kind};
    const label=linked&&item.url?node('a',{href:item.url,target:'_blank',rel:'noopener noreferrer',
      'aria-label':'打开职位原页 '+item.title+'（新标签页）',...field('title')},item.title):
      node('strong',field('title'),item.title);
    const zh=!manual&&titleZh(item.title);
    if(zh)label.dataset.jwZh=zh;
    const company=node(linked?'div':'p',{class:'jw-app-company'},node('span',field('company'),item.company));
    if(item.location)company.append(' · ',node('span',field('location'),item.location));
    return [label,company];
  }

  function row(item) {
    const [label,company]=jobInfo(item,true);
    const stage = node('span', {class: 'jw-app-stage', 'data-stage': item.status}, item.status);
    const edit = button('编辑');
    edit.setAttribute('aria-label', '编辑申请 ' + item.company + ' ' + item.title);
    edit.addEventListener('click', () => open(item));
    if(tailor){
      const customize=button(item.resumeId?'打开岗位简历':'为此岗位优化简历');
      customize.classList.add('jw-tailor');
      customize.onclick=()=>tailor(item);
      company.append(node('div', {class:'jw-resume-ref'},customize,item.resumeTitle||''));
    }
    const date = item.appliedOn ? node('time', {datetime: item.appliedOn}, item.appliedOn) : '—';
    return node('tr', {},
      node('td', {class: 'jw-app-job'}, label, company),
      node('td', {class: 'jw-app-progress'}, stage),
      node('td', {class: 'jw-app-date'}, node('span', {}, '申请日期 '), date),
      node('td', {class: 'jw-app-notes'}, item.notes || node('span', {}, '—')),
      node('td', {class: 'jw-app-edit'}, edit));
  }

  function render() {
    const terms = normalize(search.value).split(' ');
    const all = ordered();
    const matching = all.filter(item => {
      if (filter && item.status !== filter) return false;
      const fields=[item.title,titleZh(item.title),item.company,item.location,item.notes,item.resumeTitle];
      if(!item.manual&&!item.id?.startsWith('manual-')&&typeof postingEnglish==='function'){
        fields.push(postingEnglish(item.title),postingEnglish(item.company,'company'),
          postingEnglish(item.location,'location'),item.location&&postingChinese(item.location,'location'));
      }
      const text=normalize(fields.join(' '));
      return terms.every(term => text.includes(term));
    });
    for (const {stage, count, pill} of pills) {
      count.textContent = String(stage ? all.filter(item => item.status === stage).length : all.length);
      pill.setAttribute('aria-pressed', String(stage === filter));
    }
    summary.hidden = controls.hidden = download.disabled = !all.length;
    results.textContent = '显示 ' + matching.length + ' / ' + all.length + ' 条';
    tableBody.replaceChildren(...matching.map(row));
    table.hidden = !matching.length;
    empty.hidden = !!matching.length;
    if (!all.length) {
      empty.replaceChildren(node('h3', {}, '还没有申请记录'),
        node('p', {}, '在职位旁点击「记录申请」，或用「补录申请」添加其他渠道的职位。'),
        node('p', {}, '打开职位链接不会自动提交申请或更改进度。'));
    } else if (!matching.length) {
      const reset = button('清除筛选');
      reset.addEventListener('click', () => {
        filter = search.value = '';
        render();
        search.focus();
      });
      empty.replaceChildren(node('p', {}, '未找到符合条件的申请记录。'), reset);
    }
  }

  function commit(item, remove = false, previousId) {
    if (remove) records.delete(item.id);
    else records.set(item.id, item);
    posted=null;
    const stored = state.set(key, [...records.values()]);
    const message = stored === false
      ? '浏览器未能保存本次更改，关闭页面后可能丢失。请先导出申请清单。'
      : remove ? '已删除这条申请记录。' : '已保存到「我的申请」，当前进度为「' + item.status + '」。';
    alert.textContent = message;
    alert.classList.toggle('jw-tool-warning', stored === false);
    if (!records.size) filter = search.value = '';
    render();
    onChange?.({message, id: item.id, previousId});
    return stored!==false;
  }

  function cleanup() {
    if (!dialog) return;
    const active = dialog;
    dialog = null;
    active.close?.();
    active.remove();
  }

  function findFor(job) {
    if(records.has(job.id))return records.get(job.id);
    if(!records.size||!job.url)return;
    if(!posted)posted=new Map([...records.values()].filter(item=>item.url).map(item=>[postingKey(item.url),item]));
    return posted.get(postingKey(job.url));
  }

  function open(job = {}, resume = null, applied = false) {
    cleanup();
    const original = findFor(job);
    const source = original || job;
    const manual = original ? original.manual || original.id.startsWith('manual-') : !job.id;
    const form = node('form', {autocomplete: 'off'});
    const modal = node('dialog', {class: 'chooser jw-app-dialog', 'aria-labelledby': 'jw-app-dialog-title'}, form);
    dialog = modal;
    modal.addEventListener('close', () => {
      modal.remove();
      if (dialog === modal) dialog = null;
    }, {once: true});
    const title = original ? '编辑申请' : manual ? '补录申请' : '记录申请';
    const close = node('button', {type: 'button', class: 'icon-button', 'aria-label': '关闭'}, '×');
    close.addEventListener('click', cleanup);
    form.append(node('div', {class: 'dialog-title'}, node('h2', {id: 'jw-app-dialog-title'}, title), close));

    function field(name, label, control) {
      control.name = name;
      control.id = 'jw-app-' + name;
      return node('div', {class: 'jw-tool-field'}, node('label', {for: control.id}, label), control);
    }
    const inputs = {};
    function input(name, label, limit, required = false) {
      const control = node('input', {type: 'text', maxlength: limit});
      control.required = required;
      control.value = clean(source[name]);
      inputs[name] = control;
      return field(name, label, control);
    }
    if (manual) {
      const url = input('url', '职位链接（选填）', 2048);
      inputs.url.inputMode = 'url';
      inputs.url.placeholder = 'https://';
      form.append(input('title', '职位名称', 250, true),
        node('div', {class: 'jw-app-pair'}, input('company', '公司名称', 200, true),
          input('location', '地点（选填）', 180)), url);
    } else {
      form.append(node('div', {class: 'jw-app-brief'}, ...jobInfo(source,false)));
    }
    const resumeId=resume?.id||original?.resumeId||'';
    const resumeTitle=resume?.title||original?.resumeTitle||'';
    if(resumeTitle)form.append(node('p',{class:'jw-resume-ref'},'关联简历 · '+resumeTitle));
    const status = node('select', {}, ...stages.map(stage => node('option', {value: stage}, stage)));
    const confirmNew=applied&&(!original||original.status===stages[0]);
    status.value = confirmNew ? stages[1] : original?.status || stages[0];
    const date = node('input', {type: 'date', max: localDay()});
    date.value = original?.appliedOn || (confirmNew ? localDay() : '');
    const updateDate = () => { date.disabled = status.value === stages[0]; };
    status.addEventListener('change', updateDate);
    updateDate();
    const notes = node('textarea', {rows: 3, maxlength: 2000, placeholder: '例如，下次面试时间、需要准备的材料'});
    notes.value = original?.notes || '';
    const error = node('p', {class: 'jw-tool-status jw-tool-warning', role: 'alert'});
    const save = button('保存记录', 'primary');
    save.type = 'submit';
    const cancel = button('取消');
    cancel.addEventListener('click', cleanup);
    const actions = node('div', {class: 'jw-tool-actions jw-app-actions'});
    if (original) {
      const remove = node('button', {type: 'button', class: 'text-button jw-app-remove'}, '删除记录');
      remove.addEventListener('click', () => {
        if (!confirmUI('确定删除「' + source.company + ' · ' + source.title + '」的本机记录？此操作不会撤回官网申请。')) return;
        cleanup();
        commit(original, true);
      });
      actions.append(remove);
    }
    actions.append(cancel, save);
    form.append(node('div', {class: 'jw-app-pair'}, field('status', '申请进度', status),
      field('appliedOn', '申请日期（选填）', date)),
      field('notes', '备注（选填）', notes),
      node('p', {class: 'muted'}, '只记录进度。实际投递请在招聘方官网完成。'), error, actions);

    form.addEventListener('submit', event => {
      event.preventDefault();
      const value = name => clean(manual ? inputs[name].value : source[name]);
      const url = safeUrl(value('url'));
      if (!value('title') || !value('company')) {
        error.textContent = '请填写职位和公司名称。';
        return;
      }
      if (value('url') && !url) {
        error.textContent = '请填写有效的 HTTPS 职位链接，或留空。';
        inputs.url?.focus();
        return;
      }
      const id = manual ? boardId(url) || (original?.id.startsWith('manual-') && original.id) ||
        'manual-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) : source.id;
      const item = {
        id, manual, company: value('company'), title: value('title'), location: value('location'), url,
        status: status.value, notes: clean(notes.value), resumeId, resumeTitle, appliedOn: date.disabled ? '' : date.value, updatedAt: Date.now(),
      };
      const duplicate = [...records.values()].some(other => other.id !== original?.id &&
        (item.id === other.id || (url && postingKey(url) === postingKey(other.url)) ||
          (!url && !other.url && item.appliedOn === other.appliedOn && ['company','title','location']
            .every(name => normalize(item[name]) === normalize(other[name])))));
      if (duplicate) {
        error.textContent = '已经记录过这个职位，请在「我的申请」中编辑原记录。';
        return;
      }
      if (original && id !== original.id) records.delete(original.id);
      cleanup();
      commit(item, false, original?.id !== item.id ? original?.id : undefined);
    });
    document.body.append(modal);
    if (modal.showModal) modal.showModal();
    else modal.setAttribute('open', '');
    (manual ? inputs.title : status).focus();
  }

  add.addEventListener('click', () => open());
  search.addEventListener('input', render);
  sort.addEventListener('change', render);
  download.addEventListener('click', () => {
    if (!records.size) return;
    const blob = new Blob([toCsv(ordered())], {type: 'text/csv;charset=utf-8'});
    const href = URL.createObjectURL(blob);
    const link = node('a', {href, download: 'JobWin-申请清单-' + localDay() + '.csv'});
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 30000);
    alert.textContent = '已请求下载全部 ' + records.size + ' 条记录，文件包含备注，请妥善保管。';
  });
  render();
  // Only the confirmed, non-replayed ATS receipt can advance the record.
  function accepted(job,doc,receipt){
    if(receipt?.status!=='accepted'||receipt.prior||!Number.isFinite(receipt.time))return false;
    const previous=findFor(job);
    if(previous&&previous.status!=='准备投递')return true;
    return commit({id:previous?.id||job.id,manual:!!previous?.manual,company:job.company,
      title:job.title,location:job.location||'',url:safeUrl(job.url),notes:previous?.notes||'',
      status:stages[1],appliedOn:localDay(receipt.time),updatedAt:receipt.time,resumeId:doc.id,resumeTitle:doc.title});
  }
  return {panel, open, findFor, accepted, cleanup, count: () => records.size, get: id => records.get(id)};
}

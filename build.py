"""校验两套题库，生成含本地文档解析库的单文件体验版。"""
import base64
from voice_build import voice_index, bank_clips
import gzip
import hashlib
import json
import re
import unicodedata
from collections import Counter
from datetime import date, datetime
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def unique(items, key):
    norm = lambda s: re.sub(r'[^一-鿿a-z0-9]', '', unicodedata.normalize('NFKC', s).lower())
    seen = Counter(norm(item[key]) for item in items)
    repeats = [k[:50] for k, n in seen.items() if n > 1]
    require(not repeats, f'{key} 重复 {repeats}')


def check_url(url):
    parsed = urlparse(url)
    require(parsed.scheme in ('http', 'https') and parsed.hostname, '无效的网址 ' + url)


def validate_workbook(lessons, bank):
    expected = [f'{i:02}' for i in range(1, 31)] + [f'L{i:02}' for i in range(1, 16)]
    require(sorted(item['number'] for item in lessons) == expected, '精练题号缺失或重复')
    nonempty = lambda v: isinstance(v, str) and v.strip()
    prompts = []
    for item in lessons:
        number = item['number']
        for key in 'zh en point focus avoid formula sampleEn sampleZh'.split():
            require(nonempty(item.get(key)), f'{number} 缺少 {key}')
        for key, low, high in [('steps', 3, 4), ('intent', 3, 5), ('follow', 4, 4)]:
            values = item[key]
            require(isinstance(values, list) and low <= len(values) <= high and all(map(nonempty, values)),
                    f'{number} 检查 {key}')
        for key, size in [('variants', 2), ('cues', 2), ('slots', 4)]:
            rows = item[key]
            require(3 <= len(rows) <= (4 if key == 'cues' else 3)
                    and all(isinstance(row, list) and len(row) == size and all(map(nonempty, row)) for row in rows),
                    f'{number} 检查 {key} 中英对照')
        prompts.extend([[item['en'], item['zh']], *item['variants'], item['follow'][:2]])
    unique([{'text': row[0]} for row in prompts], 'text')
    for i, lang in enumerate(('En', 'Zh')):
        original = [text for q in bank['questions'] for text in [q['question'+lang], *q.get('followUps'+lang, [])]]
        added = [text for w in lessons for text in (w[lang.lower()], w['follow'][i])]
        unique([{'text': text} for text in original + added], 'text')
    unique(lessons, 'sampleEn')
    unique(lessons, 'sampleZh')
    require(not any(q['id'].startswith('foreign-wb-') for q in bank['questions']), '精练题号冲突')
    print('双语精练 30 道核心题、15 道快答题、45 道追问，共 180 种主问题问法')


def validate_guides(data):
    """Reject partial releases, reordered follow-ups or missing translations."""
    packs = data['guides']
    def check(name, ids, width):
        entries = packs[name]
        missing = ids - entries.keys()
        extra = entries.keys() - ids
        require(not missing and not extra, f'{name} 缺题 {sorted(missing)[:3]} 多出 {sorted(extra)[:3]}')
        for key, row in entries.items():
            require(isinstance(row, list) and len(row) == width and
                    all(isinstance(s, str) and s.strip() and '\ufffd' not in s for s in row),
                    f'{name} {key} 字段不完整')
    originals = {}
    all_ids = {q['id'] for m in ('foreign','chinese') for q in data[m]['questions']}
    require(packs['frames'].keys() == all_ids, '每道原题都需要指定回答结构')
    check('methods', set(packs['frames'].values()), 4)
    for market, prefix in [('foreign', 'en'), ('chinese', 'cn')]:
        en = market == 'foreign'
        primary = data[market]['questions']
        ids = {q['id'] for q in primary}
        quick = {q['id'] for q in primary if q.get('kind') == 'quick'}
        check(market, ids, 4 if en else 3)
        check(prefix+'-more', ids, 4 if en else 3)
        check(prefix+'-next', quick, 4 if en else 2)
        check(prefix+'-coach', quick, 5 if en else 4)
        follow_rows = packs[prefix+'-next'].values()
        for index in range(4 if en else 2):
            require(len({row[index] for row in follow_rows}) == len(quick), f'{prefix} 快练追问或示范答案重复')
        for q in primary:
            key = q['id']
            v = packs[market][key]
            more = packs[prefix+'-more'][key]
            variants = [v[1], *more[1::2]] if en else [v[0], *more[:2]]
            unique([{'zh': text} for text in (q['questionZh'], *variants)], 'zh')
            if en:
                unique([{'en': text} for text in (q['questionEn'], v[0], *more[::2])], 'en')
                require(v[2].lower() in q['questionEn'].lower(), f'{key} 听题词语与原题不符')
            if key in quick:
                follow = packs[prefix+'-next'][key]
                require(not q.get('followUpsZh') and key+'-follow-1' not in ids, f'{key} 已有追问')
                require(follow[-1] != q['sampleAnswerZh'], f'{key} 追问回答与原题相同')
                require(len(set(packs[prefix+'-coach'][key][1:4])) == 3, f'{key} 回答步骤重复')
                if en:
                    require(all(re.search('[a-zA-Z]', s) for s in (v[0], *more[::2], *follow[::2])),
                            f'{key} 英文表达不完整')
            for i in range(len(q.get('followUpsZh', []))):
                originals[key+'-follow-'+str(i+1)] = 2 if en else 1
        print(market, '岗位精讲', len(ids), '题，', len(quick), '道短答升级，',
              len({q['roleFamily'] for q in primary}), '个方向，', len({q['position'] for q in primary}), '个岗位名称')
    require(originals.keys() == packs['follows'].keys(), '原有追问未完全匹配')
    for code, length in originals.items():
        fields = packs['follows'][code]
        require(len(fields) == length and all(isinstance(s, str) and s.strip() for s in fields), f'{code} 追问答复不全')


def validate(data):
    validate_workbook(data['workbook'], data['foreign'])
    validate_guides(data)
    all_items = []
    for market in ('foreign', 'chinese'):
        bank = data[market]
        require(bank['market'] == market and bank['questions'], '题库标识错误或内容为空')
        date.fromisoformat(bank['latestBatch'])
        require(bank['latestBatch'] == max(q['addedOn'] for q in bank['questions']), '最新批次时间不一致')
        if bank.get('latestSet'):
            latest = [q for q in bank['questions'] if q.get('batch')==bank['latestSet']]
            require(latest and all(q['addedOn']==bank['latestBatch'] for q in latest), '本次新增题目标识不符')
        unique(bank['sources'], 'id')
        ids = {s['id'] for s in bank['sources']}
        for s in bank['sources']:
            check_url(s['url'])
            date.fromisoformat(s['accessedOn'])
            require(s['title'].strip() and s['usage'].strip(), '参考资料说明缺失')
        keys = 'id title companyType roleFamily position format module tier questionZh assessesZh sampleAnswerZh industry round access addedOn'.split()
        arrays = 'structureZh commonMistakesZh followUpsZh sourceIds'.split()
        base_keys = 'id title companyType roleFamily position format module tier questionZh sampleAnswerZh access addedOn'.split()
        if market == 'foreign':
            base_keys += ['questionEn','sampleAnswerEn']
            keys += 'questionEn sampleAnswerEn shortAnswerEn advancedAnswerEn'.split()
            arrays += ['followUpsEn']
            detailed = [q for q in bank['questions'] if q.get('kind')!='quick']
            unique(bank['questions'], 'sampleAnswerEn')
            for key in ('advancedAnswerEn', 'shortAnswerEn'):
                unique(detailed, key)
        for q in bank['questions']:
            quick=q.get('kind')=='quick'
            require(q.get('kind','full') in ('full','quick'), '未知练习类型')
            for key in (base_keys if quick else keys):
                require(isinstance(q.get(key), str) and q[key].strip(), f"{q.get('id')} 缺失 {key}")
            for key in ([] if quick else arrays):
                v = q.get(key)
                require(isinstance(v, list) and v and all(isinstance(i, str) and i.strip() for i in v), f"{q['id']} 缺失 {key}")
            require(re.fullmatch(r'[a-z0-9-]+', q['id']), '题号不能用于链接')
            date.fromisoformat(q['addedOn'])
            require(q['access'] == 'free', '离线版只允许打包公开题目')
            if quick:
                continue
            require(set(q['sourceIds']) <= ids, '找不到资料 ' + q['id'])
            if market == 'foreign':
                require(len(q['followUpsEn']) == len(q['followUpsZh']), '追问中英文不匹配')
        for lang in (['Zh','En'] if market=='foreign' else ['Zh']):
            prompts=[{'text':v} for q in bank['questions'] for v in [q['question'+lang],*q.get('followUps'+lang,[])]]
            unique(prompts, 'text')
        all_items += bank['questions']
        print(market, len(bank['questions']), '道题', len(ids), '条背景资料')
    all_ids = [q['id'] for q in all_items]
    all_ids += [q['id']+'-follow-'+str(i+1) for q in all_items for i in range(len(q.get('followUpsZh',[])))]
    require(len(set(all_ids))==len(all_ids), '题号与追问链接冲突')
    for key in ('id', 'title', 'questionZh', 'sampleAnswerZh'):
        unique(all_items, key)
    english = data['english']
    unique(english, 'id')
    for item in english:
        require(item['questionId'] in {q['id'] for q in data['foreign']['questions']}, '英语词条题号无效')
        for key in ('kind', 'expression', 'example', 'meaning', 'translation'):
            require(item[key].strip(), '英语词条不完整')
    unique(english,'expression')
    print(len(english), '条面试英语练习')
    channels = data['recruiting']['channels']
    unique(channels, 'id')
    for c in channels:
        check_url(c['url'])
        check_url(c['referenceUrl'])
    print('共', len(all_items) + len(data['workbook']), '道主问题，', len(channels), '个招聘入口')


def employer_logos(tokens):
    # Retain provenance in the source catalog only. The page never hotlinks logos.
    result, seen, names = [], set(), set()
    for mark in json.loads(read('data/employerLogos.json')):
        check_url(mark['source'])
        keys = mark['tokens']
        aliases = mark.get('aliases', [])
        require((keys or aliases) and set(keys) <= tokens and not seen.intersection(keys)
                and len(keys) == len(set(keys)), 'Invalid employer feeds: ' + mark['name'])
        seen.update(keys)
        require(not names.intersection(aliases) and len(set(aliases)) == len(aliases)
                and all(isinstance(s, str) and s.strip() for s in aliases),
                'Invalid employer aliases: ' + mark['name'])
        names.update(aliases)
        prefix, payload = mark['icon'].split(',', 1)
        image = base64.b64decode(payload, validate=True)
        require(len(image) <= 16384 and (
            (prefix == 'data:image/png;base64' and image.startswith(b'\x89PNG\r\n\x1a\n')) or
            (prefix == 'data:image/webp;base64' and image.startswith(b'RIFF') and image[8:12] == b'WEBP')
        ), 'Invalid employer artwork: ' + mark['name'])
        if 'match' in mark:
            require(mark['match'] and all(isinstance(s, str) and s.strip() for s in mark['match']),
                    'Invalid employer names: ' + mark['name'])
        result.append({k: mark[k] for k in ('tokens', 'icon', 'match', 'aliases', 'wide') if k in mark})
    return result


def standalone(data):
    html = read('index.html')
    html = re.sub(r'<link rel="stylesheet" href="(assets/[\w-]+.css)">',
                  lambda match: '<style>\n' + read(match[1]) + '</style>', html)
    # Keep the offline bundle self-contained. The Netlify build extracts
    # these same illustrations to independent cacheable files.
    for image in sorted((ROOT/'assets/night').glob('*.webp')):
        encoded = base64.b64encode(image.read_bytes()).decode('ascii')
        ref = f'url(night/{image.name})'
        require(html.count(ref) == 1, 'Missing night illustration ' + image.name)
        html = html.replace(ref, f'url(data:image/webp;base64,{encoded})')
    blocks = []
    for name, obj in {**data, 'voices':voice_index(data['english'],data['workbook']),
                      'bank-voices':''.join(bank_clips().values())}.items():
        js = json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
        blocks.append(f'<script type="application/json" id="data-{name}">{js}</script>')
    # Public translations are indexed on first use, separately from account data.
    index = json.loads(read('data/translations/index.json'))
    require(set(index) == {'study', 'jobs', 'civil'}, '译文目录有误')
    for subject, parts in index.items():
        pairs = {}
        for part_name in parts:
            part = json.loads(read(f'data/translations/{part_name}.json'))
            require(not pairs.keys() & part.keys(), '重复译文 ' + part_name)
            require(all(isinstance(t,str) and t.strip() for t in part.values()), '缺少译文 ' + part_name)
            pairs.update(part)
        js = json.dumps(pairs, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
        blocks.append(f'<script type="application/json" id="content-{subject}">{js}</script>')
    for batch in data['civil']:
        key = batch['key']
        require(re.fullmatch('[a-z]+[0-9]{4}',key), '无效批次')
        check_url(batch['source'])
        if 'listings' in batch:
            positions=batch['listings']
            require(len(positions)==batch['count']==len({r['code'] for r in positions}), '职位编号无效')
            for r in positions:
                check_url(r['announcement'])
                require(r['name'] and r['department'] and r['location']
                        and datetime.fromisoformat(r['end']).tzinfo, '缺少招录信息')
            continue
        check_url(batch['notice'])
        raw=read('data/civil/'+key+'.b64').strip()
        payload=gzip.decompress(base64.b64decode(raw,validate=True))
        require(hashlib.sha256(payload).hexdigest()[:16]==batch['digest'],'招录表校验失败')
        record=json.loads(payload)
        i=record['fields'].index('headcount')
        require(len(record['rows'])==batch['count'] and sum(r[i] for r in record['rows'])==batch['seats'],'招录统计不符')
        blocks.append(f'<script type="text/plain" id="civil-{key}">{raw}</script>')
    for path in sorted((ROOT / 'assets').glob('*.svg')):
        src = 'data:image/svg+xml;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
        if path.stem == 'brand':
            html = html.replace('assets/brand.svg', src)
        else:
            blocks.append(f'<script type="text/plain" data-art="{path.stem}">{src}</script>')
    # 只有用户打开 PDF 时才会解码程序及字符映射，离线版不使用 CDN。
    folder = ROOT / 'vendor' / 'pdfjs'
    for kind, filename in [('library','pdf.min.mjs'), ('worker','pdf.worker.min.mjs')]:
        raw = base64.b64encode((folder / filename).read_bytes()).decode('ascii')
        blocks.append(f'<script type="text/plain" id="pdf-{kind}">{raw}</script>')
    tables = (folder / 'tables.json').read_text(encoding='utf-8')
    require('<' not in tables, '无效的字符映射表')
    blocks.append(f'<script type="application/json" id="pdf-tables">{tables}</script>')
    license_text = '\n\n'.join(f.name + '\n' + f.read_text(encoding='utf-8') for f in sorted(folder.iterdir())
                                 if f.name.startswith('LICENSE') or f.name == 'README.md')
    license_text += '\n\n' + '\n\n'.join(read('vendor/world/' + f) for f in ('README.md','LICENSE','AreaCity-LICENSE'))
    license_text += '\n\n' + '\n\n'.join(read('vendor/bergamot/' + f) for f in ('README.md','LICENSE'))
    worker = read('vendor/bergamot/bergamot-translator.js') + '\n' + read('modules/resumeWorker.js')
    packs = read('vendor/bergamot/models.json')
    require('</script' not in worker.lower() and '<' not in packs, '翻译资源有误')
    blocks.append(f'<script type="text/plain" id="resume-worker">{worker}</script>')
    blocks.append(f'<script type="application/json" id="resume-packs">{packs}</script>')
    require('</script' not in license_text.lower(), '许可文件有误')
    blocks.append(f'<script type="text/plain" id="third-party-notices">{license_text}</script>')
    code = []
    for name, exports in [('pdf', 'parsePdf'), ('docx', 'parseDocx, parseReceipts'),
                          ('mainland','mainlandCities'), ('intlCities','intlCities'),
                          ('localeJobs','localeJobs, jobsPatterns, postingLabel, civilEnglish'), ('localeResume','localeResume, resumePatterns'),
                          ('guideCopy','guideCopy'), ('localeGuides','localeGuides'), ('localePractice','localePractice, practicePatterns'),
                          ('jobEnglish','jobEnglish'), ('contentLanguage','loadContent, studyEnglish, postingEnglish, postingChinese, contentQueue, postingParagraphs'),
                          ('language','installLanguage, englishLabel, confirmUI'),
                          ('cityNames','cityNames, indexedCityMatch, indexedCities, placeArea'), ('countries', 'jobCountries'),
                          ('titles','titleZh, setTitles'), ('live', 'jobBoards, fetchBoard, matchesJob, jobCities'),
                          ('applications', 'createApplications'), ('geolocate', 'locateRegion, mainlandCity, projectAtlas'),
                          ('nearby', 'nearbyCity, nearbyCenters'), ('globeCities', 'globeCities, countGlobeJobs'), ('atlas', 'createJobAtlas'),
                          ('civil', 'createCivilPanel'), ('resumeData','resumeData'),
                          ('resumeLayout','resumeLayout'), ('resumePdf','resumePdf'), ('resumeWord','resumeWord'),
                          ('resumeChecks','resumeChecks, resumeKeywords'), ('resumeSignals','resumeSignals'),
                          ('resumePolish','resumePolish, reviewRewrite'), ('resumeTranslate','resumeTranslate'),
                          ('resumeEngine','resumeEngine'), ('resumeBrain','resumeBrain'), ('resumeTarget','resumeTarget'), ('resumeAssistant','resumeAssistant'),
                          ('resumeImport','parseResume'), ('resumeReview','resumeReview'), ('resumeOCR','recognizeResume'), ('jobDescription','jobDescription,descriptionSource'),
                          ('resumePhrasing','resumePhrasing'), ('resumeRelevance','resumeRelevance'), ('resumeTailor','resumeTailor'),
                          ('resumePlan','resumePlan'), ('resumeStyle','resumeStyle'), ('resumeVersions','resumeVersions'), ('resumeMock','resumeMock'),
                          ('resumeCenter','mountResumeCenter, downloadResume, applicationPDF'),
                          ('greenhouseForm','greenhouseAnswers'), ('officialApply','officialApply'),
                          ('quickMatch','makeQuickMatcher'), ('quickApply','createQuickApply'),
                          ('globeSurface','globeSurface, globeProjection, atlasCenter'), ('nightMap','nightMap'), ('nightJobs','nightJobs'),
                          ('tools', 'renderRecruitment, renderResume'), ('access', 'publicQuestions'),
                          ('roleExamples','roleExamples'), ('tutorials','attachTutorials'), ('foreignSpeech','foreignSpeech'),
                          ('workbook', 'createWorkbook, workbookQuestions')]:
        module = re.sub(r'^export\s+', '', read(f'modules/{name}.js'), flags=re.M)
        module = re.sub(r'^import .*?;\s*', '', module, flags=re.M)
        code += ['const {' + exports + '} = (() => {', module, 'return {' + exports + '};})();']
    code.append(re.sub(r'^import .*?;\s*', '', read('modules/app.js'), flags=re.M))
    source = '\n'.join(code)
    require(not re.search(r'</script', source, re.I), '脚本包含提前闭合标签')
    tag = '<script type="module" src="modules/app.js"></script>'
    require(tag in html, '找不到入口脚本')
    html = html.replace(tag, '\n'.join(blocks))
    return html.replace('</body>', '<script>\n(() => {\n' + source + '\n})();\n</script>\n</body>')


if __name__ == '__main__':
    data = {n: json.loads(read('data/' + n + '.json')) for n in ('foreign', 'chinese', 'recruiting', 'english', 'world', 'positions', 'titles', 'tencent', 'companies', 'regional')}
    data['civil']=json.loads(read('data/civil/index.json'))
    data['workbook'] = [item for n in ('01', '11', '21') for item in json.loads(read(f'data/workbook/{n}.json'))]
    data['guides'] = {key: json.loads(read(f'data/guides/{key}.json'))
                      for key in json.loads(read('data/guides/index.json'))}
    validate(data)
    geo=data['world']
    require(len({g['id'] for g in geo})==len(geo) and len(geo)>200, '底图缺失或重复')
    for g in geo:
        require(re.fullmatch('[A-Z]{2}',g['id']) and g['d'].startswith('M') and 0<=g['x']<=1000 and 0<=g['y']<=490, '地图形状错误')
    groups=data['positions']['groups']
    for key, rows in groups.items():
        require(len(rows)==len({r[0] for r in rows}), '重复职位')
        require(all(len(r)==6 and isinstance(r[0],int) and r[0]>0 and r[1] and r[2] for r in rows), '缺失职位信息')
    regional=data['regional']['boards']
    require(regional and all(b.get('regional') and b.get('snapshotOnly') and not b.get('sector')
            and all(r[5] and r[2].endswith('，中国大陆') for r in b['rows']) for b in regional), '各地招聘缺少雇主或地点')
    companies=data['companies']['boards']+regional
    tokens=set(groups)|{'tencent'}
    total=sum(map(len,groups.values()))+len(data['tencent'])
    for board in companies:
        token, rows = board['token'], board['rows']
        require(token not in tokens and re.fullmatch('[a-z0-9]+',token), '无效的招聘站点')
        tokens.add(token)
        url, template = urlparse(board['url']), urlparse(board['template'])
        sector=board.get('sector')
        require(sector in (None,'central','local'), '未知企业类型')
        if sector=='central':
            require(re.fullmatch(r'[a-z0-9]+\.zhaopin\.com',url.netloc)
                    and board['template'] in ('https://xiaoyuan.zhaopin.com/job/{id}',
                                              'https://xiaoyuan.zhaopin.com/job/{id}?srccode=448002')
                    and all(re.fullmatch(r'CC[A-Z0-9]+J[0-9]+',r[0]) for r in rows), '无效的校招链接')
        require(url.scheme==template.scheme=='https' and url.hostname and (url.netloc==template.netloc or sector=='central')
                and board['template'].count('{id}')==1, '无效的职位链接')
        require(rows and len(rows)==len({r[0] for r in rows}), '职位重复或为空')
        require(all((len(r)==6 or ((sector or board.get('regional')) and len(r)==7 and datetime.fromisoformat(r[6]).tzinfo))
                    and isinstance(r[5],str) and re.fullmatch('[A-Za-z0-9_-]{1,180}',r[0]) and r[1] and r[2] for r in rows), '职位字段无效')
        total+=len(rows)
    data['employerLogos'] = employer_logos(tokens)
    print(len(tokens), '个招聘站点，',total,'条职位信息')
    (ROOT / 'preview.html').write_text(standalone(data), encoding='utf-8')

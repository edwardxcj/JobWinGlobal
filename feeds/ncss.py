"""Read public city-specific job listings from 国家大学生就业服务平台."""
import argparse
import html
import json
import re
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import urlopen

BASE = 'https://www.ncss.cn/student/jobs/'
CITY_INDEX = Path(__file__).with_name('ncss-cities.json')
EMPLOYER = re.compile(r'公司|集团|工厂|研究院|设计院|银行|合作社|事务所|企业|酒店|厂$|合伙|商行|研究所|医院|药房|商场|科技中心|商贸中心')
AGENCY = re.compile(r'劳务|人力资源|教育培训|就业服务|猎头|培训学校|职业介绍|人才服务|人才咨询|人才集团|校招|招聘|集团20\d\d$')
AD = re.compile(
    r'简章|公告|招聘(?!专员|主管|经理|助理|顾问|运营)|宣讲|报名|储备人才|简历|人才库|人才储备|'
    r'类职位|公司$|测试职位|等岗位|若干岗位|多个岗位|培训招生|数据采集|赴日|海外派驻|境外|出国|'
    r'加微信|热线|联系方式|https?://|1[3-9]\d{9}|双选|聘会|就业服务|招才|招募|招录|引才|人才引进|引进人才|'
    r'各类岗位|通用岗|岗位汇总|专业不限|专业方向|等职|活动|入职培训|类$|校招$|诚邀|实习证明|'
    r'储备型人才|学历员工|急需紧缺|类毕业生$|类岗位$|[、；;].*[、；;]|(?:[/／].*){3}|'
    r'^(岗位|员工|实习|应届生|其他|其它|不限|全职|兼职|综合类|工作人员|实习生|应届毕业生|储备干部|'
    r'综合岗|教师|技术储备|市场营销|管理岗|大学毕业生|一线岗位|企业员工|技术岗位|生产岗位|生产储备岗位)$'
)


def read_list(cache, code, source, page, refresh):
    path = cache / f'{code}_{source}{page}.json'
    if refresh:
        url = BASE + f'jobslist/ajax/?offset={page}&limit=20&areaCode=' + code
        if source == 'corp':
            url += '&sourcesName=0'
        time.sleep(.65)
        with urlopen(url, timeout=20) as response:
            raw = response.read()
    else:
        raw = path.read_bytes()
    data = json.loads(raw)
    if (not data.get('flag') or not isinstance(data['data']['list'], list)
            or int(data['data']['pagenation']['offset']) != page):
        raise ValueError('Invalid list for ' + code)
    if refresh:
        path.write_bytes(raw)
    return data['data']


def clean(text):
    return ' '.join(html.unescape(text or '').split())


def city_jobs(cache, code, include_corp, pages, refresh):
    for page in range(1, pages + 1):
        data = read_list(cache, code, 'all', page, refresh)
        yield from data['list']
        if page >= int(data['pagenation']['total']):
            break
    if include_corp:
        yield from read_list(cache, code, 'corp', 1, refresh)['list']


def collect(cache, refresh):
    # areaCodeName is generally a province. Use the exact city query, never
    # infer a work city from the company name or a school sharing the vacancy.
    cities = json.loads(CITY_INDEX.read_text(encoding='utf-8'))
    now = datetime.now(timezone.utc)
    by_id, places, repeats = {}, defaultdict(set), defaultdict(set)
    for code, (city, province, include_corp, pages) in cities.items():
        for item in city_jobs(cache, code, include_corp, pages, refresh):
            if str(item.get('recruitType')) != '0' or item.get('areaCodeName') != province:
                continue
            title, employer = clean(item['jobName']), clean(item['recName'])
            if not EMPLOYER.search(employer) or AGENCY.search(employer) or AD.search(title):
                continue
            if not re.search('[一-龥]', title) and title not in ('HRBP', 'QA', 'IE'):
                continue
            # The same five roles appeared under many branches across unrelated cities.
            if '软通' in employer and title in ('软件开发', '前端开发人员', 'Java开发', '项目助理', '初级算法工程师'):
                continue
            if not (2 <= len(title) <= 70 and 4 <= len(employer) <= 90) or title == employer:
                continue
            stamp = datetime.fromtimestamp(item['updateDate'] / 1000, timezone.utc)
            if not now - timedelta(days=90) < stamp < now + timedelta(minutes=10):
                continue
            key = item['jobId']
            if not re.fullmatch(r'[a-zA-Z0-9_-]{6,70}', key):
                raise ValueError('Invalid posting ID')
            by_id[key] = (title, employer, stamp)
            places[key].add(city)
            repeats[(title, employer)].add(city)
    rows = []
    for key, (title, employer, stamp) in by_id.items():
        # Avoid broad campaigns repeated across many cities.
        if len(repeats[(title, employer)]) > 3:
            continue
        city = '、'.join(sorted(places[key]))
        rows.append([key, title, city + '，中国大陆', stamp.isoformat(timespec='seconds'), '', employer])
    if not rows:
        raise ValueError('No published vacancies')
    return [dict(token='rncss', name='国家大学生就业服务平台', company='国家大学生就业服务平台',
                 url=BASE+'index.html', template=BASE+'{id}/detail.html', rows=rows)]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--refresh', action='store_true', help='Fetch public lists into the cache')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    boards = collect(args.cache, args.refresh)
    args.output.write_text(json.dumps(boards, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
    print('NCSS', len(boards[0]['rows']))

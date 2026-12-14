"""Refresh public regional job boards. Python 3.9+, curl. No user credentials.
Usage: python3 regionalLocal.py out.json (or out.json --read-cache DIRECTORY)
Collect from public city directories. Exclude non-posting ads and mismatched
locations. Category rows include their source timestamp, city home cards often
do not, so their dates stay blank. Review changes before replacing a snapshot.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import html, json, re, subprocess, sys, time

BASE='https://www.job5156.com/'
LY='https://www.lyrc.cc/'
CITIES=dict(zip(
    'dongguan jiangmen foshan zhongshan huizhou zhuhai ningbo nanchang changsha chenzhou wuhan jingzhou nanjing hengyang xiangtan xianning quanzhou'.split(),
    '东莞 江门 佛山 中山 惠州 珠海 宁波 南昌 长沙 郴州 武汉 荆州 南京 衡阳 湘潭 咸宁 泉州'.split()))
CATEGORIES=['jixiegognchegnshi','dianzigognchegnshi','dianqi','zpkuiji','zwyewuyuan','zwxiaoshouzhuanyuan']
CHINA=timezone(timedelta(hours=8))
NOW=datetime.now(CHINA)
EXCLUDE=re.compile('^储备干部$|^生产储备$|泰国|印尼|越南|墨西哥|外派|外驻|海外派遣|境外|驻外|派驻|勿投|禁止投递|已关闭|岗位关闭|内推专用|人才储备|储备人才|仅供测试|简历池|人才库|职位测试|测试职位|虚拟职位|不对外招聘|广告位|报名培训|培训招生|[免收]费培训|培训取证|加盟商|创业合伙人|兼职刷|在家刷|手工活外发|[加添]微信|[0-9]{10,}')
def clean(text):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', text))).strip()

def capture(pattern, text):
    match=re.search(pattern,text,re.S)
    return clean(match[1]) if match else ''

def refresh(folder):
    def get(item):
        name,url=item
        temp=folder/(name+'.html')
        result=subprocess.run(['curl','--compressed','-fsSL','--proto','=https','--max-time','16','-o',str(temp),url],capture_output=True)
        time.sleep(.65)
        if result.returncode:
            temp.unlink(missing_ok=True)
            print('Unavailable:',url,file=sys.stderr)
    urls=[('ly'+str(i), LY+'SearchJob.aspx'+('?pageIdx='+str(i) if i>1 else '')) for i in range(1,13)]
    urls.extend(('hrtz' if code=='dongguan' else 'r_'+code, BASE if code=='dongguan' else BASE+code+'/') for code in CITIES)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(get,urls))
        extras=[]
        for src in [*folder.glob('r_*.html'),*folder.glob('hrtz.html')]:
            code=src.stem[2:] if src.stem.startswith('r_') else 'dongguan'
            text=src.read_text(encoding='utf-8')
            detail=capture('href="/('+code+'/job_[-a-zA-Z0-9_]+)"',text)
            if detail:extras.append(('v_'+code,BASE+detail))
            if code in ('jiangmen','huizhou','foshan','dongguan'):continue
            for cat in CATEGORIES:
                path=code+'/zhaopin_'+cat+'/'
                if 'href="/'+path+'"' in text: extras.append(('c_'+code+'_'+cat,BASE+path))
        list(pool.map(get,extras))

def collect(folder):
    output={}
    seen=set()
    def add(token,url,template,source,region,ident,title,place,company,date=None):
        if not re.fullmatch('[-a-zA-Z0-9_]{1,180}',ident):return
        if not company or len(company)>120 or len(title)<2 or len(title)>100 or EXCLUDE.search(title):return
        if re.search('人力资源|劳务派遣|劳务服务|人才派遣|猎头|招聘服务|职业介绍|人才市场|人才中介|人力外包|人才顾问|智通人才|人才网|职业培训学校|人力服务|劳务外包',company):return
        if not re.search('[一-龥]',title) or '招聘中'==title or '有限公司'==company:return
        if date and (date>NOW+timedelta(minutes=10) or date<NOW-timedelta(days=45)):return
        key=(region,company,re.sub(r'\s+','',title).lower(),place)
        if key in seen:return
        seen.add(key)
        data=output.setdefault(token,dict(token=token,name=source+' · '+region,company=source,url=url,template=template,rows={}))
        data['rows'].setdefault(ident,[ident,title,place+'，中国大陆',date.isoformat() if date else '','',company])
    def card(url,title,area,employer,date=None):
        match=re.fullmatch(r'/([a-z]+)/job_([-\w]+)',url,re.ASCII)
        if not match:return
        slug,ident=match.groups()
        city=CITIES.get(slug)
        if not city or city not in re.split(r'[-·]',area):return
        add('rl'+slug,BASE+slug+'/',BASE+slug+'/job_{id}','智通直聘',city,ident,title,city+'市',employer,date)
    for src in sorted(folder.glob('c_*.html')):
        text=src.read_text(encoding='utf-8')
        for attr,body in re.findall(r'<li\b([^<>]*data-positionkey="[^"]+"[^<>]*)>(.*?)</li>',text,re.S):
            fields=dict(re.findall('data-([a-z]+)="([^"]*)"',attr))
            if 'apply-pos-btn' not in body:continue
            link=capture(r'class="pos-name PosName"\s+href="([^"]+)"',body)
            stamp=capture(r'data-freDate="(\d{13})"',body)
            if stamp and link.endswith('/job_'+fields['positionkey']):
                card(link,clean(fields['posname']),fields['cityname'],clean(fields['comname']),datetime.fromtimestamp(int(stamp)/1000,CHINA))
    for src in sorted([*folder.glob('r_*.html'),*folder.glob('hrtz.html')]):
        text=src.read_text(encoding='utf-8')
        code=src.stem[2:] if src.stem.startswith('r_') else 'dongguan'
        # Some smaller directories have historical cards. Require an open application on
        # the locally listed sample before accepting undated home cards from that city.
        probe=folder/('v_'+code+'.html')
        if not probe.exists() or code not in CITIES:continue
        check=probe.read_text(encoding='utf-8')
        expiry=capture('"validThrough":"([0-9-]+)"',check)
        if '立即投递' not in check or '已过期' in check or expiry<NOW.date().isoformat():continue
        if capture('"addressLocality":"([^"]+)"',check)!=CITIES[code]+'市':continue
        for block in text.split('class="job_only_box home-hot-job-item"')[1:]:
            item=block.split('class="com_name"')[0]
            link=capture('href="(/[^"]+/job_[^"]+)"',item)
            title=capture('data-pos-name="([^"]+)"',item)
            place=capture('class="message_site">([^<]+)',item)
            name=capture('class="com_name" title="([^"]+)招聘"',block[:13000])
            if name and place and link.startswith('/'+code+'/'):card(link,title,place,name)
        for company,items in re.findall(r'title="([^"]+)招聘"\s*>\s*<p class="fame-com_name">.{0,950}?<ul class="fame-com_post">(.*?)</ul>',text,re.S):
            for item in items.split('class="p_r home-famous-job-item"')[1:]:
                link=capture('href="(/[^"]+/job_[^"]+)"',item)
                if not link.startswith('/'+code+'/'):continue
                card(link,capture('data-pos-name="([^"]+)"',item),
                    capture(r'class="job-hot_message">\s*<span>([^<]+)',item),clean(company))
    for src in sorted(folder.glob('ly[0-9]*.html')):
        text=src.read_text(encoding='gb18030',errors='replace')
        for item in text.split('class="job-chk"')[1:]:
            ident=capture(r'href="/zp_postlist_(\d+_\d+).htm"',item)
            if not ident or 'checkApplyJob('+ident.replace('_',',')+')' not in item:continue
            title=capture('class="job-name">(.*?)</div>',item)
            area=capture(r'class="s2">\s*<p>[^<]*?</p>\s*<i>\s*([^<]+)',item)
            company=capture('class="com-name"[^>]+>(.*?)</a>',item)
            updated=capture('class="li22">([^<]+)',item)
            if not (area.startswith('龙岩') and updated):continue
            date=datetime.strptime(updated,'%Y/%m/%d %H:%M:%S').replace(tzinfo=CHINA)
            add('rllongyan',LY+'SearchJob.aspx',LY+'zp_postlist_{id}.htm','龙岩人才网','龙岩',ident,title,re.sub('^龙岩(?!市)','龙岩市',area),company,date)
    for entry in output.values():entry['rows']=list(entry['rows'].values())
    return sorted(output.values(),key=lambda board:board['token'])

if __name__=='__main__':
    with TemporaryDirectory() as tmp:
        if len(sys.argv)==4 and sys.argv[2]=='--read-cache':folder=Path(sys.argv[3])
        else:
            folder=Path(tmp)
            refresh(folder)
        jobs=collect(folder)
        if not jobs:raise SystemExit('No jobs retrieved')
        for b in jobs:print(b['token'],len(b['rows']),len(set(r[5] for r in b['rows'])),sum(bool(r[3]) for r in b['rows']))
        print('Total',sum(len(b['rows']) for b in jobs),'Employers',len(set(r[5] for b in jobs for r in b['rows'])))
        Path(sys.argv[1]).write_text(json.dumps(jobs,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')

"""Pack public civil-service position tables. Requires xlrd only for XLS input."""
import base64
import gzip
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'data' / 'civil'
FIELDS = ['code','name','department','unit','location','region','headcount','kind','education','major',
          'degree','party','years','service','exam','description','remarks','departmentCode','residence']
REGIONS = '北京 天津 河北 山西 内蒙古 辽宁 吉林 黑龙江 上海 江苏 浙江 安徽 福建 江西 山东 河南 湖北 湖南 广东 广西 海南 重庆 四川 贵州 云南 西藏 陕西 甘肃 青海 宁夏 新疆'.split()

def clean(x):
    if isinstance(x,float) and x.is_integer():
        return str(int(x))
    return str(x or '').strip().replace('\r','')

def national(xls):
    import xlrd
    book=xlrd.open_workbook(file_contents=xls)
    for sheet in book.sheets():
        if sheet.nrows<3:
            continue
        fields=sheet.row_values(1)
        if [fields[i] for i in [0,4,8,11,12,20]]!=['部门代码','招考职位','职位代码','招考人数','专业','工作地点']:
            raise ValueError('Check the new national table columns')
        for i in range(2,sheet.nrows):
            line=[clean(x) for x in sheet.row_values(i)]
            if not line[8]:
                continue
            row=dict(zip(FIELDS,[line[k] for k in (8,4,1,2,20,20,11,3,13,12,14,15,16,17,10,7,22,0,21)]))
            row['region']=next(r for r in REGIONS if row['location'].startswith(r))
            yield row

def pack(meta,records):
    rows=[]
    seen=set()
    for obj in records:
        row={k:clean(obj.get(k)) for k in FIELDS}
        row['headcount']=int(row['headcount'])
        identifier=(row['departmentCode'],row['code'])
        if not row['code'] or not row['name'] or not row['department'] or not row['location'] or row['headcount']<1 or identifier in seen:
            raise ValueError('Check missing or duplicate position: '+str(identifier))
        seen.add(identifier)
        rows.append([row[k] for k in FIELDS])
    key=meta['key']
    if not re.fullmatch('[a-z]+[0-9]{4}',key):
        raise ValueError(key)
    payload=json.dumps({'fields':FIELDS,'rows':rows},ensure_ascii=False,separators=(',',':')).encode()
    data=base64.b64encode(gzip.compress(payload,mtime=0)).decode()
    count=len(rows)
    seats=sum(r[6] for r in rows)
    if not count or (count,seats)!=(meta['count'],meta['seats']):
        raise ValueError((count,seats))
    (ROOT / (key+'.b64')).write_text(data+'\n')
    info=ROOT/'index.json'
    groups=json.loads(info.read_text()) if info.exists() else []
    groups=[g for g in groups if g['key']!=key]
    groups.append({**meta,'digest':hashlib.sha256(payload).hexdigest()[:16]})
    groups.sort(key=lambda g:(g['key'][:8]!='national',g['key']))
    info.write_text(json.dumps(groups,ensure_ascii=False,indent=2)+'\n')
    print(key,count,seats,len(data))

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('metadata',type=Path)
    parser.add_argument('table',type=Path)
    args=parser.parse_args()
    meta=json.loads(args.metadata.read_text())
    pack(meta,national(args.table.read_bytes()) if args.table.suffix=='.xls' else json.loads(args.table.read_text()))

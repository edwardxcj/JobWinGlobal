import os, sys, sqlite3, json, hashlib, secrets, hmac, re, time, webbrowser, threading
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
os.umask(0o077)
base=Path(__file__).resolve().parent
port=int(os.getenv('JOBWIN_PORT','8765'))
origin=os.getenv('JOBWIN_ORIGIN','http://127.0.0.1:'+str(port)).rstrip('/')
if 'JOBWIN_ORIGIN' in os.environ and not re.fullmatch(r'https://[a-zA-Z0-9.-]+(:[0-9]+)?',origin):raise ValueError('需要 HTTPS 来源')
host=urlsplit(origin).netloc
folder=Path(os.getenv('JOBWIN_DATA',str(base.parent.parent/'.jobwin-private')))
folder.mkdir(exist_ok=True,parents=True,mode=0o700)
db=sqlite3.connect(folder/'accounts.sqlite',check_same_thread=False)
db.executescript('''
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt BLOB,digest BLOB,rev INTEGER DEFAULT 0,records TEXT DEFAULT '{}');
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,name TEXT,expiry INTEGER);
''')
lock=threading.Lock()
attempts=[]
html=(base/'account.html').read_bytes()
keys=set('savedJobs recruitingBookmarks applications notes favorite learned lastQuestion vocabulary speechRate speechVoice resumeDraft applyProfile receipts'.split())
profile_limits=dict(resumeId=160, role=100, city=100, mode=6, name=120, email=180,
                    phone=60, web=300, availability=120, salary=120, authorization=180, intro=1200)
def valid_apply_profile(value):
    return (isinstance(value,dict) and value.get('mode','') in ('','remote','hybrid','onsite')
            and all(k in profile_limits and isinstance(v,str) and len(v.encode('utf-16-le','surrogatepass'))<=2*profile_limits[k]
                    for k,v in value.items()))
def issue(name):
    token=secrets.token_urlsafe(32)
    db.execute('INSERT INTO sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),name,time.time()+43200))
    return token
def process(route,x,token):
    with lock,db:
        now=time.time()
        db.execute('DELETE FROM sessions WHERE expiry<=?',(now,))
        sid=hashlib.sha256(token.encode()).hexdigest()
        if route in ('register','login'):
            attempts[:]=[a for a in attempts if a>now-60]
            if len(attempts)>=24:return 429,{'error':'尝试次数过多，请稍后再试'}
            attempts.append(now)
            name=x.get('name','')
            password=x.get('password','')
            if not isinstance(name,str) or not re.fullmatch(r'[\w.-]{3,36}',name) or not isinstance(password,str) or not 10<=len(password)<=128:
                return 400,{'error':'用户名需 3 至 36 个字，密码需 10 至 128 个字符'}
            name=name.casefold()
            row=db.execute('SELECT salt,digest FROM users WHERE name=?',(name,)).fetchone()
            salt=row[0] if row else secrets.token_bytes(16)
            digest=hashlib.pbkdf2_hmac('sha256',password.encode(),salt,650000)
            if route=='register':
                if row:return 409,{'error':'用户名已被使用'}
                db.execute('INSERT INTO users(name,salt,digest) VALUES(?,?,?)',(name,salt,digest))
            elif not row or not hmac.compare_digest(row[1],digest):
                return 401,{'error':'用户名或密码错误'}
            token=issue(name)
        else:
            row=db.execute('SELECT name FROM sessions WHERE hash=?',(sid,)).fetchone()
            if not row:return 401,{'error':'登录已过期，请重新登录'}
            name=row[0]
            if route=='logout':
                db.execute('DELETE FROM sessions WHERE hash=?',(sid,))
                return 200,{}
        rev,raw=db.execute('SELECT rev,records FROM users WHERE name=?',(name,)).fetchone()
        if route=='save':
            if x.get('rev')!=rev:return 409,{'error':'其他窗口已修改记录，请刷新后重试'}
            key=x.get('key')
            if not isinstance(key,str) or key not in keys:return 400,{'error':'记录类型无效'}
            if key=='applyProfile' and 'value' in x and not valid_apply_profile(x['value']):
                return 400,{'error':'投递资料格式无效'}
            data=json.loads(raw)
            if 'value' in x:data[key]=x['value']
            else:data.pop(key,None)
            raw=json.dumps(data,ensure_ascii=False)
            if len(raw.encode())>16000000:return 413,{'error':'账号存储空间不足'}
            db.execute('UPDATE users SET records=?,rev=rev+1 WHERE name=?',(raw,name))
            return 200,{'rev':rev+1}
        if route=='check':return 200,{'rev':rev}
        if route in ('register','login','me'):return 200,dict(name=name,token=token,rev=rev,data=json.loads(raw))
        return 404,{}
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,code,data):
        page=isinstance(data,bytes)
        body=data if page else json.dumps(data).encode()
        self.send_response(code)
        self.send_header('Content-Type',('text/html' if page else 'application/json')+'; charset=utf-8')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if self.headers.get('Host')!=host or self.path!='/':return self.reply(404,{})
        self.reply(200,html)
    def do_POST(self):
        if self.headers.get('Host')!=host or self.headers.get('Origin')!=origin or self.headers.get_content_type()!='application/json':return self.reply(403,{})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=12000000:return self.reply(413,{})
            data=json.loads(self.rfile.read(n))
            if not isinstance(data,dict):raise ValueError
            code,out=process(self.path[5:] if self.path.startswith('/api/') else '',data,self.headers.get('Authorization','')[7:])
        except (ValueError,RecursionError):return self.reply(400,{})
        self.reply(code,out)
if __name__=='__main__':
    try: server=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    except OSError:
        import urllib.request
        with urllib.request.urlopen(origin,timeout=3) as r:
            if r.read(512)!=html[:512]:raise
        webbrowser.open(origin)
        sys.exit()
    if '--open' in sys.argv:webbrowser.open(origin)
    print('JobWin 账号版',origin,'关闭本窗口会停止服务。',flush=True)
    server.serve_forever()

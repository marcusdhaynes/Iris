"""Actual debug APK in a disposable emulator; no real provider credentials.
The app's real Android intent bridge starts each official provider in the OS
browser, then the Android custom-scheme return handles synthetic cancellation.
Only public provider settings/policy are mocked; no authentication token, call,
contact or personal data is accessed. Debug restart is not migration proof.
"""
import base64, json, os, pathlib, re, shlex, subprocess, time, urllib.parse, urllib.request
import websocket
PACKAGE = 'com.somniel.iris'
HOME = 'https://marcusdhaynes.github.io/Iris/'
PROJECT = 'https://tbrqqjrzknhdnwcpkqro.supabase.co'
POLICY = 'https://marcusdhaynes.github.io/Somniel/somniel-login/provider-availability.json'
PENDING = 'iris.oauth.native.pending.v1'
MARKER = 'iris.qualification.synthetic-state.v1'
OUT = pathlib.Path(os.environ['IRIS_QUAL_OUTPUT'])
OUT.mkdir(parents=True, exist_ok=True)

def adb(*args):
    return subprocess.check_output(['adb', *args], text=True).strip()

def until(fn, label, timeout=45):
    end = time.monotonic()+timeout
    while time.monotonic()<end:
        try:value=fn()
        except (AssertionError,websocket.WebSocketTimeoutException):value=None
        if value:return value
        time.sleep(.35)
    raise AssertionError('Timed out: '+label)

def screenshot(name):
    time.sleep(1.5) # wait for native compositor before recording visible panel
    with open(OUT/(name+'.png'),'wb') as f:
        subprocess.run(['adb','exec-out','screencap','-p'],stdout=f,check=True)

class Page:
    def __init__(self):
        self.port=None;self.ws=None;self.seq=0;self.token_requests=0;self.remote_modules=0
        def connect():
            try:
                pid=adb('shell','pidof',PACKAGE).split()[0]
                port=adb('forward','tcp:0','localabstract:webview_devtools_remote_'+pid)
                with urllib.request.urlopen('http://127.0.0.1:'+port+'/json',timeout=3) as r:rows=json.load(r)
                row=next(x for x in rows if x.get('url','').startswith(HOME))
                target=urllib.parse.urlsplit(row['webSocketDebuggerUrl'])
                self.ws=websocket.create_connection('ws://127.0.0.1:'+port+target.path,timeout=8,suppress_origin=True)
                self.port=port;return True
            except Exception:
                if 'port' in locals():adb('forward','--remove','tcp:'+port)
                return False
        until(connect,'debug APK WebView CDP')
        self.call('Fetch.enable',{'patterns':[{'urlPattern':PROJECT+'/*','requestStage':'Request'},{'urlPattern':POLICY+'*','requestStage':'Request'},{'urlPattern':'https://marcusdhaynes.github.io/Somniel/somniel-login/v1/*','requestStage':'Request'}]})
    def send(self,method,params):
        self.seq+=1;idx=self.seq;self.ws.send(json.dumps({'id':idx,'method':method,'params':params}));return idx
    def handle(self,event):
        if event.get('method')!='Fetch.requestPaused':return
        p=event['params'];req=p['request'];url=urllib.parse.urlsplit(req['url']);headers=[{'name':'Access-Control-Allow-Origin','value':'*'},{'name':'Access-Control-Allow-Headers','value':'apikey,authorization,content-type,prefer'},{'name':'Access-Control-Allow-Methods','value':'GET,POST,OPTIONS'},{'name':'Content-Type','value':'application/json'},{'name':'Cache-Control','value':'no-store'}]
        status=200
        if req['method']=='OPTIONS':status=204;body=b''
        elif req['url'].startswith(POLICY):body=json.dumps({'schemaVersion':1,'disabled':[],'enabledCustom':['custom:telegram']}).encode()
        elif url.path=='/auth/v1/settings':body=json.dumps({'external':{'google':True}}).encode()
        elif url.path.startswith('/auth/v1/token'):
            self.token_requests+=1;status=403;body=b'{}'
        elif '/Somniel/somniel-login/v1/' in url.path:
            self.remote_modules+=1;status=403;body=b'{}'
        else:status=403;body=b'{}'
        self.send('Fetch.fulfillRequest',{'requestId':p['requestId'],'responseCode':status,'responseHeaders':headers,'body':base64.b64encode(body).decode()})
    def call(self,method,params=None):
        idx=self.send(method,params or {})
        while True:
            result=json.loads(self.ws.recv());self.handle(result)
            if result.get('id')!=idx:continue
            if 'error' in result or result.get('result',{}).get('exceptionDetails'):raise AssertionError(method+' failed')
            return result.get('result',{})
    def eval(self,expr):
        return self.call('Runtime.evaluate',{'expression':expr,'returnByValue':True,'awaitPromise':True}).get('result',{}).get('value')
    def close(self):
        if self.ws:self.ws.close()
        if self.port:adb('forward','--remove','tcp:'+self.port)
    def reload(self):
        self.call('Page.reload',{'ignoreCache':True})
        until(lambda:self.eval("!!window.IrisNativeAuth && !!document.querySelector('#iris-somniel-mount') && document.querySelector('#profile')?.dataset.irisAccountReady==='true'"),'actual native account initialized')
    def tap(self,sel):
        pos=self.eval(f"(()=>{{const e=document.querySelector({json.dumps(sel)});if(!e||e.disabled)return null;e.scrollIntoView({{block:'center'}});const r=e.getBoundingClientRect();return r.width>0&&r.height>0?{{x:r.x+r.width/2,y:r.y+r.height/2}}:null}})()")
        assert pos, 'Missing actual visible action '+sel
        self.call('Input.dispatchMouseEvent',{'type':'mousePressed','x':pos['x'],'y':pos['y'],'button':'left','clickCount':1})
        self.call('Input.dispatchMouseEvent',{'type':'mouseReleased','x':pos['x'],'y':pos['y'],'button':'left','clickCount':1})
    def open_panel(self):
        if not self.eval("document.querySelector('#iris-account-overlay')?.open===true"):self.tap('#profile')
        until(lambda:self.eval("document.querySelector('#iris-account-overlay')?.open===true && !document.querySelector('#oauth-google')?.disabled && !document.querySelector('#oauth-telegram')?.disabled"),'actual enabled Google and Telegram controls')
        assert self.eval("document.querySelector('#iris-somniel-mount').dataset.somnielPanelVersion==='1.10.1'")
        assert self.eval("getComputedStyle(document.querySelector('.auth-tabs')).display==='none' && document.querySelector('#keepSignedIn').checked && document.querySelector('#keepSignedIn').disabled && !document.querySelector('#connectShellagram').checked && document.querySelector('#connectShellagram').disabled")
        assert self.remote_modules==0

def browser_foreground():
    dump=adb('shell','dumpsys','activity','activities')
    focused='\n'.join(line for line in dump.splitlines() if 'topResumedActivity' in line or 'mResumedActivity' in line)
    return bool(re.search(r'(?i)(chrome|chromium|browser)',focused)) and PACKAGE not in focused

def return_cancel(nonce):
    assert re.fullmatch(r'[A-Za-z0-9_-]{32}',nonce)
    uri='com.somniel.iris://auth/return?nonce='+nonce+'&error=cancelled'
    # A real Android ACTION_VIEW to the app's declared narrow callback route.
    adb('shell','am','start','-W','-a','android.intent.action.VIEW','-d',shlex.quote(uri),'-p',PACKAGE)

def native_start():
    adb('shell','am','start','-W','-n',PACKAGE+'/.MainActivity')
    return Page()

page=native_start()
try:
    page.reload();page.open_panel();screenshot('iris-current-somniel-login')
    assert page.eval(f"localStorage.setItem({json.dumps(MARKER)},'synthetic-guest-preference');true")
    for provider,selector in [('google','#oauth-google'),('custom:telegram','#oauth-telegram')]:
        page.tap(selector)
        pending=until(lambda:page.eval(f"JSON.parse(localStorage.getItem({json.dumps(PENDING)})||'null')"),'one-use native pending authorization')
        assert re.fullmatch(r'[A-Za-z0-9_-]{43}',pending['verifier'])
        assert re.fullmatch(r'[A-Za-z0-9_-]{32}',pending['nonce'])
        until(browser_foreground,'actual Android external system browser launched',25)
        # Wrong nonce cannot consume the legitimate pending login.
        wrong='x'*32 if pending['nonce']!='x'*32 else 'y'*32
        return_cancel(wrong)
        until(lambda:page.eval(f"JSON.parse(localStorage.getItem({json.dumps(PENDING)})||'null')?.nonce==={json.dumps(pending['nonce'])}"),'wrong nonce rejected')
        return_cancel(pending['nonce'])
        until(lambda:page.eval(f"localStorage.getItem({json.dumps(PENDING)})===null && document.querySelector('.account-status')?.textContent?.includes('cancelled')"),'actual native cancellation consumed')
        return_cancel(pending['nonce'])
        until(lambda:page.eval(f"localStorage.getItem({json.dumps(PENDING)})===null"),'replay rejected')
        page.open_panel();assert page.token_requests==0 and page.remote_modules==0
        print('PASS actual debug APK native '+provider+' system-browser launch / wrong state / cancel / replay')
    screenshot('iris-current-provider-cancellation')
finally:page.close()
adb('shell','am','force-stop',PACKAGE)
page=native_start()
try:
    page.reload();page.open_panel()
    assert page.eval(f"localStorage.getItem({json.dumps(MARKER)})==='synthetic-guest-preference'")
    assert page.token_requests==0 and page.remote_modules==0
    screenshot('iris-current-after-debug-restart')
    print('PASS actual debug APK retained synthetic guest state on restart; NOT a same-signer upgrade proof')
finally:page.close()

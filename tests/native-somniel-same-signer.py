"""Actual release-signed APK upgrade, synthetic guest settings only.

No Iris private storage, account content, provider credentials, or WebView debug
access. Android UIAutomator and a disposable offline browser intent fixture
exercise the actual installed release application.
"""
import json, os, pathlib, re, shlex, subprocess, time, xml.etree.ElementTree as ET

PKG='com.somniel.iris'
FIXTURE='org.somniel.iris.qualification.browser'
OUT=pathlib.Path(os.environ['IRIS_QUAL_OUTPUT'])
OUT.mkdir(parents=True,exist_ok=True)

def adb(*args):
    return subprocess.check_output(['adb',*args],text=True).strip()

def until(fn,label,timeout=60):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        try:
            value=fn()
            if value is not None and value is not False:return value
        except (subprocess.CalledProcessError, ET.ParseError):
            pass
        time.sleep(.5)
    raise AssertionError('Timed out: '+label)

def nodes():
    # UIAutomation occasionally exits during process/package transitions.
    # Delete the old dump first: never accept stale UI as migration evidence.
    path='/sdcard/iris-signer-qual.xml'
    for _ in range(5):
        try:
            adb('shell','rm','-f',path)
            adb('shell','uiautomator','dump',path)
            return list(ET.fromstring(adb('exec-out','cat',path)).iter('node'))
        except (subprocess.CalledProcessError,ET.ParseError):
            time.sleep(.8)
    raise AssertionError('Actual Android accessibility dump unavailable after bounded retries')

def find(label,items=None,check=False):
    items=nodes() if items is None else items
    matches=[n for n in items if label.casefold() in (n.get('text','').strip().casefold(),n.get('content-desc','').strip().casefold()) and (not check or n.get('checkable')=='true')]
    return next(iter(sorted(matches,key=lambda n:n.get('clickable')!='true')),None)

def tap_node(n):
    x1,y1,x2,y2=map(int,re.findall(r'\d+',n.get('bounds','')))
    assert x2>x1 and y2>y1 and n.get('enabled')=='true'
    x,y=(x1+x2)//2,(y1+y2)//2
    dialog=next((d for d in nodes() if d.get('class')=='android.app.Dialog'),None)
    if dialog is not None:
        a,b,c,d=map(int,re.findall(r'\d+',dialog.get('bounds','')))
        assert a<=x<=c and b<=y<=d,'refusing tap outside actual dialog viewport'
    adb('shell','input','tap',str(x),str(y))

def tap(label,timeout=40):
    tap_node(until(lambda:(lambda n:n if n is not None and n.get('enabled')=='true' else None)(find(label)),label,timeout))
    time.sleep(.8)

def screenshot(name):
    time.sleep(1.5)
    with open(OUT/(name+'.png'),'wb') as f:
        subprocess.run(['adb','exec-out','screencap','-p'],stdout=f,check=True)

def foreground(package):
    return package in '\n'.join(line for line in adb('shell','dumpsys','activity','activities').splitlines() if 'topResumedActivity' in line or 'mResumedActivity' in line)

def launch():
    # Google APIs emulator occasionally displays a known Pixel Launcher ANR
    # during default-browser role changes. Dismiss only that disposable system
    # app's ANR, never an Iris ANR, and explicitly restart the tested activity.
    end=time.monotonic()+120
    while time.monotonic()<end:
        items=nodes()
        launcher_anr=find("Pixel Launcher isn't responding",items)
        if launcher_anr is not None:
            print('Observed disposable Pixel Launcher ANR; closing launcher only')
            close=find('Close app',items)
            if close is not None:tap_node(close)
            adb('shell','am','force-stop','com.google.android.apps.nexuslauncher')
        adb('shell','am','start','-W','-n',PKG+'/.MainActivity');time.sleep(2)
        items=nodes()
        if foreground(PKG) and (find('Your Profile',items) is not None or find('Settings',items) is not None):return
    raise AssertionError('Timed out: actual foreground Iris or restored Settings')

def stop():
    adb('shell','am','force-stop',PKG)

def profile():
    if find('Account') is None and find('Settings') is None:
        tap('Your Profile')
    until(lambda:find('Settings'),'actual account dialog Settings tab')

def scroll():
    size=adb('shell','wm','size').splitlines()[-1]
    w,h=map(int,re.findall(r'\d+',size)[-2:])
    adb('shell','input','swipe',str(w*7//10),str(h*56//100),str(w*7//10),str(h*29//100),'350')

def preference():
    profile()
    if find('Connect Consecutive Messages',check=True) is None:
        tap('Settings')
        until(lambda:find('Chat') if find('Chat') is not None else find('More Settings'),'actual Settings navigation')
        if find('Chat') is None:tap('More Settings')
        tap('Chat')
    for _ in range(7):
        n=find('Connect Consecutive Messages',check=True)
        if n is not None:return n
        scroll()
    raise AssertionError('Actual local Connect Consecutive Messages preference not found')

def current_panel(name='iris-signed-current-panel'):
    profile()
    if find('Continue with Google') is None:
        tap('Account')
    until(lambda:find('Continue with Google'),'visible current provider panel')
    screenshot(name)
    assert find('Continue with Telegram') is not None
    # Exact accessible persistence note and state must appear without private data.
    note='Iris keeps the app account signed in to support existing call and receiver behavior. Sign out to disconnect.'
    for _ in range(5):
        items=nodes()
        stay=find('Stay Logged In',items,check=True)
        if stay is not None and find(note,items) is not None:
            assert stay.get('checked')=='true' and stay.get('enabled')=='false'
            return
        scroll()
    raise AssertionError('Current unique recovery persistence note not visible')

def return_cancel(nonce):
    uri='com.somniel.iris://auth/return?nonce='+nonce+'&error=cancelled'
    adb('shell','am','start','-W','-a','android.intent.action.VIEW','-d',shlex.quote(uri),'-p',PKG)

def capture():
    try:return json.loads(adb('shell','run-as',FIXTURE,'cat','files/launch.json'))
    except (subprocess.CalledProcessError,json.JSONDecodeError):return None

def visible_node(label):
    items=nodes();n=find(label,items);dialog=next((d for d in items if d.get('class')=='android.app.Dialog'),None)
    if n is None or dialog is None:return None
    a,b,c,d=map(int,re.findall(r'\d+',dialog.get('bounds','')));x1,y1,x2,y2=map(int,re.findall(r'\d+',n.get('bounds','')))
    return n if a<=((x1+x2)//2)<=c and b<=((y1+y2)//2)<=d else None

def provider_test(provider,label):
    # Open account and scroll as necessary; button must be truly enabled.
    if not foreground(PKG):launch()
    profile()
    if find(label) is None:tap('Account')
    for _ in range(5):
        if visible_node(label) is not None:break
        scroll()
    target=until(lambda:(lambda n:n if n is not None and n.get('enabled')=='true' else None)(visible_node(label)),label+' visible and ready',90)
    screenshot('iris-signed-provider-visible-'+provider.replace(':','-'))
    adb('shell','run-as',FIXTURE,'rm','-f','files/launch.json')
    tap_node(target)
    result=until(capture,label+' actual external browser intent')
    assert result['provider']==provider and re.fullmatch('[A-Za-z0-9_-]{32}',result['nonce']) and re.fullmatch('[A-Za-z0-9_-]{43}',result['challenge'])
    assert set(result)=={'provider','nonce','challenge'}
    assert FIXTURE in '\n'.join(line for line in adb('shell','dumpsys','activity','activities').splitlines() if 'topResumedActivity' in line or 'mResumedActivity' in line)
    nonce=result['nonce']
    return_cancel('x'*32 if nonce!='x'*32 else 'y'*32)
    time.sleep(1)
    return_cancel(nonce)
    # Actual correct cancel returns to the sign-in view; wrong nonce didn't consume it.
    until(lambda:find('Sign-in cancelled. Try again.'),'correct one-use cancellation',45)
    return_cancel(nonce)
    time.sleep(1)
    assert capture()==result
    assert find(label) is not None
    print('PASS actual signed native '+provider+' external dispatch / cancellation / replay')

try:
    adb('install',os.environ['IRIS_FIXTURE_APK'])
    adb('shell','cmd','role','add-role-holder','--user','0','android.app.role.BROWSER',FIXTURE)
    assert FIXTURE in adb('shell','cmd','package','resolve-activity','--brief','-a','android.intent.action.VIEW','-d','https://marcusdhaynes.github.io/Iris/native-auth-launch.html')
    time.sleep(3) # complete all OS browser-role changes before starting Iris
    # Fresh synthetic guest, only public provider policy fetched. Avoid radio
    # transitions after native app starts; they disrupt the emulator launcher.
    adb('shell','svc','wifi','enable');adb('shell','svc','data','enable');time.sleep(5)
    adb('install',os.environ['IRIS_PREVIOUS_APK']);launch()
    pref=preference()
    initial=pref.get('checked')
    assert initial in ('true','false')
    screenshot('iris-predecessor-before-preference-toggle')
    wanted='false' if initial=='true' else 'true'
    for attempt in range(2):
        pref=preference();print('Synthetic checkbox bounds',pref.get('bounds'),pref.get('checked'))
        if pref.get('checked')==wanted:break
        tap_node(pref);time.sleep(1)
        screenshot('iris-predecessor-after-toggle-'+str(attempt))
        # Some native overlay interactions dismiss the dialog; reopen through
        # the actual profile/settings controls, not private localStorage.
        if preference().get('checked')==wanted:break
    assert preference().get('checked')==wanted,'synthetic local preference toggle did not persist'
    screenshot('iris-predecessor-synthetic-guest-setting')
    stop();launch();assert preference().get('checked')==wanted
    print('PASS predecessor selected synthetic guest preference retained after force-stop')
    stop();adb('install','-r',os.environ['IRIS_CANDIDATE_APK']);launch()
    expected_version=os.environ.get('IRIS_EXPECTED_VERSION','250');assert re.fullmatch(r'[0-9]+',expected_version)
    assert re.search(r'versionCode='+expected_version+r'\b',adb('shell','dumpsys','package',PKG))
    current_panel()
    assert preference().get('checked')==wanted
    print('PASS same-signer candidate installed in place and retained predecessor preference')
    stop();launch();assert preference().get('checked')==wanted
    screenshot('iris-signed-retained-guest-setting')
    current_panel('iris-signed-current-panel-after-restart')
    # Continue from the already verified candidate's open account panel.
    provider_test('google','Continue with Google')
    provider_test('custom:telegram','Continue with Telegram')
    print('PASS exact same-signer package upgrade, current UI and retained synthetic guest setting on restart')
except Exception:
    # Fresh disposable guest only. No provider secrets or personal data exist.
    try:
        print('Synthetic accessibility navigation:',[(n.get('class'),n.get('text'),n.get('content-desc'),n.get('checked'),n.get('bounds')) for n in nodes() if n.get('text') or n.get('content-desc')])
    except Exception:pass
    try:
        # Only actual app FATAL EXCEPTION lines, no identity request data.
        log=adb('logcat','-d','-s','AndroidRuntime:E')
        print('Synthetic Android crash diagnostics:',[line for line in log.splitlines() if 'FATAL EXCEPTION' in line or 'Process: com.somniel.iris' in line or 'Caused by:' in line][-15:])
    except Exception:pass
    screenshot('iris-signed-failure-diagnostic')
    raise

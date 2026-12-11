"""Verify the native dialer role declaration without pretending to test a live carrier."""
import xml.etree.ElementTree as ET
from pathlib import Path
root=ET.parse(Path('android/app/src/main/AndroidManifest.xml')).getroot()
ns='{http://schemas.android.com/apk/res/android}'
def named(tag,name,parent=root):
    return next(x for x in parent.findall(tag) if x.get(ns+'name')==name)
app=root.find('application')
dialer=named('activity','.CarrierDialerActivity',app)
assert dialer.get(ns+'exported')=='true'
filters=dialer.findall('intent-filter')
assert any(any(a.get(ns+'name')=='android.intent.action.DIAL' for a in x.findall('action')) and not x.findall('data') for x in filters)
assert any(any(a.get(ns+'name')=='android.intent.action.DIAL' for a in x.findall('action')) and any(d.get(ns+'scheme')=='tel' for d in x.findall('data')) for x in filters)
service=named('service','.CarrierCallService',app)
assert service.get(ns+'permission')=='android.permission.BIND_INCALL_SERVICE'
assert service.get(ns+'exported')=='true'
assert named('meta-data','android.telecom.IN_CALL_SERVICE_UI',service).get(ns+'value')=='true'
assert named('receiver','.CarrierCallAction',app).get(ns+'exported')=='false'
assert named('activity','.CarrierCallActivity',app).get(ns+'exported')=='false'
named('uses-permission','android.permission.CALL_PHONE')
named('uses-permission','android.permission.USE_FULL_SCREEN_INTENT')
print('Android default Phone manifest qualification passed; hardware role selection remains to be tested.')

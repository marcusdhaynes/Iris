import json
from pathlib import Path
import xml.etree.ElementTree as ET
base=Path('android/app/src/main')
ns='{http://schemas.android.com/apk/res/android}'
app=ET.parse(base/'AndroidManifest.xml').getroot().find('application')
expected={'call','video','message','photo','clip','voice','chats','missed','cellular','settings','panel','capture'}
providers={r.get(ns+'name').split('$')[-1].lower():r for r in app.findall('receiver') if 'IrisWidgets$' in r.get(ns+'name','')}
assert set(providers)==expected
for key,r in providers.items():
 assert r.get(ns+'exported')=='false'
 config=ET.parse(base/'res/xml'/('widget_'+key+'.xml')).getroot()
 assert config.get(ns+'widgetCategory')=='home_screen'
 assert config.get(ns+'updatePeriodMillis')=='0'
 for attr in ('initialLayout','previewLayout'):
  layout=config.get(ns+attr).split('/')[-1]
  path=base/'res/layout'/(layout+'.xml')
  assert path.exists()
  layout_xml=ET.parse(path).getroot()
  ids={n.get(ns+'id','').split('/')[-1] for n in layout_xml.iter()}
  assert {'widget_speed_strip','widget_speed_1','widget_speed_2','widget_speed_3'} <= ids
 if key not in {'panel','capture'}:
  preview=(base/'res/layout'/('widget_preview_'+key+'.xml')).read_text()
  assert '@string/widget_'+key in preview and '@drawable/widget_'+key in preview
shortcuts=ET.parse(base/'res/xml/iris_shortcuts.xml').getroot().findall('shortcut')
assert len(shortcuts)==4
assert len({x.get(ns+'shortcutId') for x in shortcuts})==4
for x in shortcuts:
 i=x.find('intent')
 assert i.get(ns+'action')=='com.somniel.iris.QUICK'
 assert i.get(ns+'data').startswith('com.somniel.iris://quick/')
assert len(json.loads(Path('web/manifest.webmanifest').read_text())['shortcuts'])==6
print('PASS 12 Android providers, per-action previews, four static shortcuts and six PWA shortcuts')

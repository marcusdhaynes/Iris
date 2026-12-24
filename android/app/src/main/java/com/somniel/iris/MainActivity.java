package com.somniel.iris;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.webkit.*;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import org.json.JSONObject;
import org.json.JSONArray;
import java.util.Collections;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

public final class MainActivity extends Activity {
 static volatile MainActivity current;
 static final String ORIGIN="https://marcusdhaynes.github.io", URL=ORIGIN+"/Iris/index.html";
 final Handler handler=new Handler(Looper.getMainLooper());
 IrisCosmeticRuntime cosmetics;
 WebView web; volatile boolean ready=false; volatile boolean foreground=false;
 PermissionRequest mic; boolean authReady=false, micPrompt=false, ringReady=false; volatile boolean callRequested=false; boolean bubblesRequested=false; String answerId=null; JSONObject noticeAction=null; String quickAction=null; volatile boolean videoLive=false;
 static final int MIC_REQUEST=7, FILE_REQUEST=19;
 ValueCallback<Uri[]> filePicker;
 void cancelFilePicker(){ValueCallback<Uri[]> callback=filePicker;filePicker=null;if(callback!=null)callback.onReceiveValue(null);}
 static boolean trustedOrigin(Uri u){return u!=null&&"https".equals(u.getScheme())&&"marcusdhaynes.github.io".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&u.getUserInfo()==null&&(u.getPath()==null||u.getPath().isEmpty()||"/".equals(u.getPath()));}
 boolean microphoneGranted(){return checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED;}
 String microphoneState(){if(microphoneGranted()){android.media.AudioManager am=getSystemService(android.media.AudioManager.class);if(am!=null&&am.isMicrophoneMute())return "muted";return "granted";}return getPreferences(0).getBoolean("micAsked",false)&&!shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)?"blocked":"prompt";}
 void publishMicrophone(){handler.post(()->{if(web!=null&&current==this&&trusted(Uri.parse(web.getUrl()==null?"":web.getUrl())))web.evaluateJavascript("window.dispatchEvent(new CustomEvent('iris-microphone-state',{detail:{state:"+JSONObject.quote(microphoneState())+"}}))",null);});}
 boolean captureAllowed(PermissionRequest r){for(String resource:r.getResources()){if(PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)){if(!microphoneGranted())return false;}else if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)){if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED)return false;}else return false;}return r.getResources().length>0;}
 void finishMicrophone(boolean allowed){PermissionRequest r=mic;mic=null;if(r!=null){try{if(allowed&&captureAllowed(r)&&trustedOrigin(r.getOrigin())&&trusted(Uri.parse(web.getUrl()==null?"":web.getUrl()))){if(callRequested&&java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE))ActiveCallService.start(this);r.grant(r.getResources());}else r.deny();}catch(Exception ignored){}}publishMicrophone();}
 void openMicrophoneSettings(){try{startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}catch(Exception ignored){publishMicrophone();}}
 final Runnable cosmeticCheck=()->{if(cosmetics!=null&&ready&&foreground){cosmetics.paint(web,web.getUrl());cosmetics.check();}};
 void queueCosmetic(){if(cosmetics==null||!foreground||!ready)return;handler.removeCallbacks(cosmeticCheck);handler.postDelayed(cosmeticCheck,1500);}
 void stopCosmetic(){handler.removeCallbacks(cosmeticCheck);if(cosmetics!=null)cosmetics.stop();}
 final Runnable timer=new Runnable(){public void run(){if(foreground){Updater.checkAsync(MainActivity.this,false);if(cosmetics!=null&&cosmetics.shouldQueue())queueCosmetic();handler.postDelayed(this,30000);}}};
 static boolean trusted(Uri u){return u!=null&&"https".equals(u.getScheme())&&"marcusdhaynes.github.io".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&u.getPath()!=null&&u.getPath().startsWith("/Iris/");}
 @Override public void onCreate(Bundle b){
  super.onCreate(b);current=this;storeAuthReturn(getIntent());storeCallAction(getIntent());storeQuickAction(getIntent());cosmetics=new IrisCosmeticRuntime(this);cosmetics.boot();
  web=new WebView(this);web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT,false);setContentView(web);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setMediaPlaybackRequiresUserGesture(false);s.setSupportMultipleWindows(false);
  WebViewAssetLoader loader=new WebViewAssetLoader.Builder().setDomain("marcusdhaynes.github.io").addPathHandler("/Iris/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
  web.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){if(trusted(r.getUrl())){WebResourceResponse result=loader.shouldInterceptRequest(r.getUrl());if(result!=null){if(r.getUrl().getPath().endsWith(".mjs"))result.setMimeType("text/javascript");return result;}return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));}return null;}
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if(trusted(r.getUrl()))return false;if(r.isForMainFrame()&&r.hasGesture()&&("https".equals(r.getUrl().getScheme())||"tel".equals(r.getUrl().getScheme())||"sms".equals(r.getUrl().getScheme())))try{startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));}catch(Exception ignored){}return true;}
   @Override public void onPageStarted(WebView v,String u,android.graphics.Bitmap icon){stopCosmetic();videoLive=false;updateVideoPip(false);ready=false;authReady=false;ringReady=false;callRequested=false;ActiveCallService.stop(MainActivity.this);if(mic!=null)finishMicrophone(false);cancelFilePicker();}
   @Override public void onPageFinished(WebView v,String u){super.onPageFinished(v,u);if(cosmetics!=null)cosmetics.paint(v,u);}
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
    if(!foreground||!trusted(Uri.parse(v.getUrl()==null?"":v.getUrl()))||params.getMode()==FileChooserParams.MODE_SAVE){callback.onReceiveValue(null);return true;}
    cancelFilePicker();java.util.ArrayList<String> types=new java.util.ArrayList<>();for(String value:params.getAcceptTypes())if(value!=null)for(String item:value.split(",")){String type=item.trim().toLowerCase(java.util.Locale.ROOT);if(type.matches("(image|video|audio)/[a-z0-9*.+-]+"))types.add(type);}
    if(types.isEmpty()){callback.onReceiveValue(null);return true;}
    Intent picker=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    picker.setType(types.size()==1?types.get(0):"*/*");if(types.size()>1)picker.putExtra(Intent.EXTRA_MIME_TYPES,types.toArray(new String[0]));picker.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
    filePicker=callback;try{startActivityForResult(picker,FILE_REQUEST);}catch(RuntimeException e){cancelFilePicker();}return true;
   }
   @Override public void onPermissionRequest(PermissionRequest r){runOnUiThread(()->{
    if(!foreground||!trusted(Uri.parse(web.getUrl()==null?"":web.getUrl()))||!trustedOrigin(r.getOrigin())||micPrompt||mic!=null){r.deny();return;}
    java.util.ArrayList<String> needed=new java.util.ArrayList<>();
    for(String resource:r.getResources()){
     if(PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)){if(!microphoneGranted()){if("blocked".equals(microphoneState())){r.deny();publishMicrophone();return;}needed.add(Manifest.permission.RECORD_AUDIO);}}
     else if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)){if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED)needed.add(Manifest.permission.CAMERA);}
     else {r.deny();return;}
    }
    if(r.getResources().length==0){r.deny();return;}
    if(needed.isEmpty()){mic=r;finishMicrophone(true);return;}
    mic=r;micPrompt=true;
    try{if(needed.contains(Manifest.permission.RECORD_AUDIO))getPreferences(0).edit().putBoolean("micAsked",true).apply();requestPermissions(needed.toArray(new String[0]),MIC_REQUEST);}catch(Exception ex){micPrompt=false;finishMicrophone(false);}
   });}
   @Override public void onPermissionRequestCanceled(PermissionRequest r){runOnUiThread(()->{if(mic==r)mic=null;});}
  });
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
   WebViewCompat.addWebMessageListener(web,"IrisNativeVideo",Collections.singleton(ORIGIN),(v,message,origin,isMainFrame,reply)->{
    Uri u=Uri.parse(v.getUrl()==null?"":v.getUrl());if(!isMainFrame||!trustedOrigin(origin)||!trusted(u)||!"/Iris/call.html".equals(u.getPath()))return;
    String cmd=message.getData();if("live".equals(cmd)&&foreground){videoLive=true;stopCosmetic();updateVideoPip(true);}else if("ended".equals(cmd)){videoLive=false;updateVideoPip(false);if(isInPictureInPictureMode())finish();}else if("float".equals(cmd)&&videoLive&&foreground){try{enterPictureInPictureMode(videoParams(true));}catch(RuntimeException ignored){}}
   });
   WebViewCompat.addWebMessageListener(web,"IrisNativeWidgets",Collections.singleton(ORIGIN),(v,message,origin,isMainFrame,reply)->{
    if(!isMainFrame||!foreground||!trustedOrigin(origin)||!trusted(Uri.parse(v.getUrl()==null?"":v.getUrl())))return;
    if("gallery".equals(message.getData()))startActivity(new Intent(this,WidgetGalleryActivity.class));
   });
   WebViewCompat.addWebMessageListener(web,"IrisNativeDefaults",Collections.singleton(ORIGIN),(v,message,origin,isMainFrame,reply)->{
    if(!isMainFrame||!foreground||!trustedOrigin(origin)||!trusted(Uri.parse(v.getUrl()==null?"":v.getUrl())))return;
    if("settings".equals(message.getData()))startActivity(new Intent(this,DefaultAppsActivity.class));
   });
   WebViewCompat.addWebMessageListener(web,"IrisNativeUpdate",Collections.singleton(ORIGIN),(v,message,origin,isMainFrame,reply)->{
    if(!isMainFrame||!trusted(Uri.parse(v.getUrl()==null?"":v.getUrl())))return;
    String cmd=message.getData();
    if("ready".equals(cmd)){ready=true;publish();deliverBubbles();deliverQuickAction();Updater.checkAsync(this,false);queueCosmetic();}
    else if("check".equals(cmd)){
     if(!getPackageManager().canRequestPackageInstalls()){openInstallPermission();return;}
     Updater.checkAsync(this,true);
    }else if("idle".equals(cmd))Updater.checkIdle(this);else if("status".equals(cmd))publish();
   });
   WebViewCompat.addWebMessageListener(web,"IrisNativeMicrophone",Collections.singleton(ORIGIN),(v,message,origin,isMainFrame,reply)->{
    if(!isMainFrame||!trustedOrigin(origin)||!trusted(Uri.parse(v.getUrl()==null?"":v.getUrl())))return;
    String cmd=message.getData();if("status".equals(cmd))publishMicrophone();
     else if("settings".equals(cmd))openMicrophoneSettings();else if("call-start".equals(cmd)){if(foreground){callRequested=true;stopCosmetic();ActiveCallService.start(this);}}else if("call-stop".equals(cmd)){callRequested=false;ActiveCallService.stop(this);}
   });
   WebViewCompat.addWebMessageListener(web,"IrisNativeRing",Collections.singleton(ORIGIN),(v,message,origin,isMainFrame,reply)->{
    if(!isMainFrame||!trustedOrigin(origin)||!trusted(Uri.parse(v.getUrl()==null?"":v.getUrl())))return;
    try{JSONObject p=new JSONObject(message.getData());String cmd=p.optString("action");
     if("configure".equals(cmd)){String token=p.optString("token");if(!token.matches("[0-9a-f]{64}"))return;if(!token.equals(RingService.token(this))){IrisNotice.clear(this);getSharedPreferences(RingService.PREF,0).edit().remove("speed1").remove("speed2").remove("speed3").apply();}getSharedPreferences(RingService.PREF,0).edit().putString(RingService.TOKEN,token).commit();RingService.start(this);if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED&&!getPreferences(0).getBoolean("notificationsAsked",false)){getPreferences(0).edit().putBoolean("notificationsAsked",true).apply();requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},8);}}
     else if("stop".equals(cmd)){RingService.stop(this);answerId=null;ringReady=false;}
     else if("ready".equals(cmd)){ringReady=true;deliverCallAction();}
     else if("speed_dials".equals(cmd)){JSONArray slots=p.optJSONArray("slots");if(slots==null||slots.length()!=3||RingService.token(this).isEmpty())return;android.content.SharedPreferences.Editor edit=getSharedPreferences(RingService.PREF,0).edit();for(int x=0;x<3;x++){String peer=slots.optString(x);edit.putString("speed"+(x+1),RingService.validId(peer)?peer:"");}edit.apply();}
     else if("settings".equals(cmd)){startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));}
     else if("ack".equals(cmd)&&p.optString("id").equals(answerId))answerId=null;
    }catch(Exception ignored){}
   });
   WebViewCompat.addWebMessageListener(web,"IrisNativeAuth",Collections.singleton(ORIGIN),(v,message,origin,isMainFrame,reply)->{
    if(!isMainFrame||!trusted(Uri.parse(v.getUrl()==null?"":v.getUrl())))return;
    try{
     JSONObject m=new JSONObject(message.getData());String action=m.optString("action");
     if("launch".equals(action)){Uri u=Uri.parse(m.optString("url"));if(!trusted(u)||!"/Iris/native-auth-launch.html".equals(u.getPath())||u.getQuery()!=null||u.getFragment()==null||u.getFragment().length()>1000)return;startActivity(new Intent(Intent.ACTION_VIEW,u));}
     else if("ready".equals(action)){authReady=true;deliverAuthReturn();}
     else if("ack".equals(action)){String stored=getPreferences(0).getString("authReturn","");if(!stored.isEmpty()&&new JSONObject(stored).optString("nonce").equals(m.optString("nonce")))getPreferences(0).edit().remove("authReturn").apply();}
    }catch(Exception ignored){}
   });
  }
  web.loadUrl(URL);UpdateJob.schedule(this);RingService.start(this);
 }
 @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);storeAuthReturn(intent);storeCallAction(intent);storeQuickAction(intent);deliverAuthReturn();deliverCallAction();deliverQuickAction();}
 void storeQuickAction(Intent i){String a=IrisWidgets.parse(i);if(a!=null){quickAction=a;i.setAction(Intent.ACTION_MAIN);i.setData(null);}}
 void deliverQuickAction(){handler.post(()->{
  if(!foreground||quickAction==null||web==null||current!=this)return;
  String a=quickAction;
  if("cellular".equals(a)){quickAction=null;startActivity(new Intent(this,CarrierDialerActivity.class));return;}
  Uri url=Uri.parse(web.getUrl()==null?"":web.getUrl());if(!trusted(url))return;
  if("/Iris/call.html".equals(url.getPath())){web.evaluateJavascript("window.__irisDirectBusy===true",value->{if(!a.equals(quickAction))return;if("true".equals(value)){quickAction=null;android.widget.Toast.makeText(this,"Finish Your Current Call First",android.widget.Toast.LENGTH_SHORT).show();}else web.loadUrl(URL);});return;}
  if(!ready||(!"/Iris/index.html".equals(url.getPath())&&!"/Iris/".equals(url.getPath())))return;
  web.evaluateJavascript("typeof window.__irisQuickAction==='function' && window.__irisQuickAction("+JSONObject.quote(a)+")",value->{if("true".equals(value)&&a.equals(quickAction))quickAction=null;});
 });}
 void storeCallAction(Intent i){if(i!=null&&IrisNotice.UI.equals(i.getAction())){if(!IrisNotice.sessionTag(this).equals(i.getStringExtra("notice_session"))||RingService.token(this).isEmpty()){i.setAction(Intent.ACTION_MAIN);return;}try{noticeAction=new JSONObject().put("kind",i.getStringExtra(IrisNotice.KIND)).put("peer",i.getStringExtra(IrisNotice.PEER));}catch(Exception ignored){}i.setAction(Intent.ACTION_MAIN);}if(i!=null&&"com.somniel.iris.SHOW_BUBBLES".equals(i.getAction())){bubblesRequested=true;i.setAction(Intent.ACTION_MAIN);deliverBubbles();}if(i!=null&&RingService.ANSWER.equals(i.getAction())){String id=i.getStringExtra(RingService.CALL_ID);if(RingService.validId(id))answerId=id;}if(i!=null&&(RingService.ANSWER.equals(i.getAction())||RingService.OPEN.equals(i.getAction()))){getSystemService(NotificationManager.class).cancel(RingService.CALL_NOTIFICATION_ID);i.removeExtra(RingService.CALL_ID);i.setAction(Intent.ACTION_MAIN);}}
 void deliverCallAction(){handler.post(()->{if(ringReady&&foreground&&noticeAction!=null&&web!=null&&current==this){JSONObject n=noticeAction;noticeAction=null;web.evaluateJavascript("window.dispatchEvent(new CustomEvent('iris-native-notice',{detail:"+n.toString()+"}))",null);}if(ringReady&&foreground&&answerId!=null&&web!=null&&current==this)web.evaluateJavascript("window.dispatchEvent(new CustomEvent('iris-native-answer',{detail:{id:"+JSONObject.quote(answerId)+"}}))",null);});}
 void storeAuthReturn(Intent intent){if(intent==null)return;Uri u=intent.getData();if(u==null||!"com.somniel.iris".equals(u.getScheme())||!"auth".equals(u.getHost())||!"/return".equals(u.getPath()))return;String nonce=u.getQueryParameter("nonce"),code=u.getQueryParameter("code"),error=u.getQueryParameter("error");if(nonce==null||!nonce.matches("[A-Za-z0-9_-]{32}")||(error==null&&(code==null||code.isEmpty()||code.length()>2048)))return;try{JSONObject p=new JSONObject();p.put("nonce",nonce);p.put("code",error==null?code:JSONObject.NULL);p.put("error",error!=null);p.put("received",System.currentTimeMillis());getPreferences(0).edit().putString("authReturn",p.toString()).apply();}catch(Exception ignored){}intent.setData(null);}
 void deliverAuthReturn(){handler.post(()->{if(!authReady||web==null||current!=this)return;try{String stored=getPreferences(0).getString("authReturn","");if(stored.isEmpty())return;JSONObject p=new JSONObject(stored);long elapsed=System.currentTimeMillis()-p.optLong("received");if(elapsed<0||elapsed>300000){getPreferences(0).edit().remove("authReturn").apply();return;}web.evaluateJavascript("window.dispatchEvent(new CustomEvent('iris-native-auth-result',{detail:"+p.toString()+"}))",null);}catch(Exception ignored){}});}
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request!=FILE_REQUEST)return;ValueCallback<Uri[]> callback=filePicker;filePicker=null;if(callback==null)return;java.util.ArrayList<Uri> chosen=new java.util.ArrayList<>();if(result==RESULT_OK&&data!=null){Uri[] selected=WebChromeClient.FileChooserParams.parseResult(result,data);if(selected!=null)for(Uri u:selected){if(chosen.size()>=8)break;if(u==null||!"content".equals(u.getScheme())||u.getAuthority()==null||u.getAuthority().startsWith(getPackageName()))continue;try{String mime=getContentResolver().getType(u);if(mime!=null&&(mime.startsWith("image/")||mime.startsWith("video/")||mime.startsWith("audio/")))chosen.add(u);}catch(RuntimeException ignored){}}}callback.onReceiveValue(chosen.isEmpty()?null:chosen.toArray(new Uri[0]));}
 @Override public void onRequestPermissionsResult(int r,String[] p,int[] g){super.onRequestPermissionsResult(r,p,g);if(r==MIC_REQUEST){micPrompt=false;finishMicrophone(true);}}
 @Override protected void onResume(){super.onResume();foreground=true;queueCosmetic();handler.removeCallbacks(timer);handler.post(timer);publish();deliverAuthReturn();publishMicrophone();deliverCallAction();deliverQuickAction();RingService.start(this);if(callRequested)ActiveCallService.start(this);if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('iris-native-resume-call'))",null);}
 android.app.PictureInPictureParams videoParams(boolean enabled){return new android.app.PictureInPictureParams.Builder().setAspectRatio(new android.util.Rational(16,9)).setAutoEnterEnabled(enabled).setSeamlessResizeEnabled(false).build();}
 void updateVideoPip(boolean enabled){if(getPackageManager().hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE))try{setPictureInPictureParams(videoParams(enabled));}catch(RuntimeException ignored){}}
 @Override public void onPictureInPictureModeChanged(boolean inPip,android.content.res.Configuration config){super.onPictureInPictureModeChanged(inPip,config);if(web!=null)web.evaluateJavascript("window.dispatchEvent(new CustomEvent('iris-video-pip',{detail:"+inPip+"}))",null);}
 @Override protected void onPause(){foreground=false;stopCosmetic();handler.removeCallbacks(timer);super.onPause();}
 void deliverBubbles(){handler.post(()->{if(bubblesRequested&&ready&&web!=null&&current==this){bubblesRequested=false;web.evaluateJavascript("window.dispatchEvent(new Event('iris-native-show-bubbles'))",null);}});}
 void networkChanged(){handler.post(()->{if(callRequested&&web!=null&&current==this)web.evaluateJavascript("window.dispatchEvent(new Event('iris-native-network-changed'))",null);});}
 void endFromNotification(){handler.post(()->{callRequested=false;if(web!=null&&current==this)web.evaluateJavascript("window.dispatchEvent(new Event('iris-native-end-call'))",null);});}
 @Override protected void onDestroy(){stopCosmetic();ready=false;cancelFilePicker();callRequested=false;ActiveCallService.stop(this);foreground=false;handler.removeCallbacks(timer);finishMicrophone(false);if(current==this)current=null;web.destroy();super.onDestroy();}
 void openInstallPermission(){try{startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+getPackageName())));}catch(Exception e){Updater.status="Android requires install permission";publish();}}
 void launchConfirmation(){handler.post(()->{Intent i=Updater.confirmation;if(i==null||!foreground||current!=this||Updater.callBusy()){releaseInstall();return;}if(!Updater.sessionAlive(this,Updater.prefs(this).getInt("session",-1))){Updater.confirmation=null;Updater.clearSession(this);Updater.prefs(this).edit().remove("approvalVersion").apply();releaseInstall();Updater.report("Update session expired · checking again");Updater.checkAsync(this,false);return;}try{startActivity(i);Updater.confirmation=null;}catch(Exception e){releaseInstall();Updater.report("Android confirmation unavailable · Update Now");}});}
 void publish(){handler.post(()->{if(!ready||web==null||current!=this)return;try{JSONObject data=new JSONObject();data.put("version",BuildConfig.VERSION_NAME);data.put("status",Updater.status);data.put("permission",getPackageManager().canRequestPackageInstalls());data.put("confirmation",Updater.confirmation!=null||Updater.prefs(this).getInt("approvalVersion",0)>BuildConfig.VERSION_CODE);web.evaluateJavascript("window.dispatchEvent(new CustomEvent('iris-native-update-status',{detail:"+data.toString()+"}))",null);}catch(Exception ignored){}});}
 // Installation is fail-closed: when the UI is alive it must positively confirm a safe boundary.
 boolean reserveInstall(){if(!ready||callRequested||videoLive||filePicker!=null)return false;CountDownLatch latch=new CountDownLatch(1);java.util.concurrent.atomic.AtomicBoolean cancelled=new java.util.concurrent.atomic.AtomicBoolean();boolean[] ok={false};handler.post(()->{if(cancelled.get()||!ready||current!=this||callRequested||filePicker!=null){latch.countDown();return;}web.evaluateJavascript("typeof window.__irisReserveUpdate==='function' && window.__irisReserveUpdate()",value->{ok[0]="true".equals(value);if(ok[0]&&cancelled.get())releaseInstall();latch.countDown();});});try{if(latch.await(3,TimeUnit.SECONDS))return ok[0];}catch(InterruptedException e){Thread.currentThread().interrupt();}cancelled.set(true);if(ok[0])releaseInstall();return false;}
 void releaseInstall(){handler.post(()->{if(ready&&web!=null&&current==this)web.evaluateJavascript("window.__irisReleaseUpdate?.()",null);});}
}

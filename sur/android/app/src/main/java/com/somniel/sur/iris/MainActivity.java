package com.somniel.sur.iris;
// Thin SUR container (CI-green Pheme/Seneternal pattern) + Iris calling bridges.
// WebRTC: Android WebView is Chromium - RTCPeerConnection + getUserMedia work
// in a secure context; https://iris.sur (intercepted, never network) is one.
// getUserMedia reaches onPermissionRequest below, which maps to real runtime
// RECORD_AUDIO/CAMERA grants and DENIES when the user has not granted them
// (Seneternal granted blindly; Iris must not). Device-verify echo-cancel /
// background behaviour before ship - see README gates.
import android.Manifest; import android.app.*; import android.content.*;
import android.content.pm.PackageManager; import android.net.Uri; import android.os.*;
import android.webkit.*; import java.io.*; import java.util.*;
public class MainActivity extends Activity {
  static final String HOST="iris.sur";
  private WebView web; private SurUpdater sur; private IrisBridge bridge;
  private final Handler h=new Handler(Looper.getMainLooper());
  private ValueCallback<Uri[]> picker; private PermissionRequest pendingMedia;
  @Override protected void onCreate(Bundle b){ super.onCreate(b);
    sur=new SurUpdater(this); sur.onBoot(); bridge=new IrisBridge(this);
    web=new WebView(this); setContentView(web);
    WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.addJavascriptInterface(bridge,"IrisNative");
    web.setWebChromeClient(new WebChromeClient(){
      @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
        if(picker!=null)picker.onReceiveValue(null); picker=cb;
        try{ startActivityForResult(p.createIntent(),42); return true; }
        catch(Exception e){ picker=null; return false; } }
      @Override public void onPermissionRequest(final PermissionRequest r){
        // Only our own origin may capture; map each resource to a runtime perm.
        if(!HOST.equals(r.getOrigin().getHost())){ r.deny(); return; }
        List<String> need=new ArrayList<>();
        for(String res:r.getResources()){
          if(PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)
             &&checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED)
            need.add(Manifest.permission.RECORD_AUDIO);
          if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)
             &&checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED)
            need.add(Manifest.permission.CAMERA); }
        if(need.isEmpty()){ r.grant(r.getResources()); return; }
        pendingMedia=r; requestPermissions(need.toArray(new String[0]),43); }
      @Override public void onPermissionRequestCanceled(PermissionRequest r){
        if(pendingMedia==r) pendingMedia=null; } });
    web.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
        String u=r.getUrl().toString(), scheme=r.getUrl().getScheme();
        if("tel".equals(scheme)||"sms".equals(scheme)||"smsto".equals(scheme)||"mailto".equals(scheme))
          return bridge.handoff(u); // system dialer/messages; never auto-dial
        if(HOST.equals(r.getUrl().getHost())) return false;
        if("https".equals(scheme)||"http".equals(scheme)){
          // Off-origin (OAuth etc.): bridge must not be visible there.
          v.removeJavascriptInterface("IrisNative"); return false; }
        return true; }
      @Override public void onPageStarted(WebView v,String u,android.graphics.Bitmap f){
        if(u!=null&&u.startsWith("https://"+HOST+"/"))
          v.addJavascriptInterface(bridge,"IrisNative"); }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        if(!HOST.equals(r.getUrl().getHost())) return null; // APIs = real network
        String path=r.getUrl().getPath(); if(path==null||path.equals("/")) path="/index.html";
        if(path.endsWith("/sw.js")||path.endsWith("/native-update.mjs"))
          return resp("text/javascript",new ByteArrayInputStream(new byte[0]));
        File slot=sur.activeSlot();
        try{ if(slot!=null){ File f=new File(slot,path.substring(1));
            if(f.getCanonicalPath().startsWith(slot.getCanonicalPath()+File.separator)&&f.isFile())
              return resp(mime(path),new FileInputStream(f)); }
          return resp(mime(path),getAssets().open("www"+path));
        }catch(Exception e){ return new WebResourceResponse("text/plain",null,404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0])); } }
      @Override public void onPageFinished(WebView v,String u){ if(sur.provisional()) scheduleHealth(); }
    });
    web.loadUrl("https://"+HOST+"/index.html"+deepLinkQuery(getIntent()));
    sur.checkAsync(); }
  String deepLinkQuery(Intent i){
    Uri d=i!=null?i.getData():null;
    if(d==null||!("iris".equals(d.getScheme())||"com.somniel.iris".equals(d.getScheme()))) return "";
    return "?deeplink="+Uri.encode(d.toString()); }
  @Override protected void onNewIntent(Intent i){ super.onNewIntent(i); setIntent(i);
    String q=deepLinkQuery(i);
    if(!q.isEmpty()) web.evaluateJavascript(
      "window.dispatchEvent(new CustomEvent('iris-deeplink',{detail:"+org.json.JSONObject.quote(
        i.getData().toString())+"}))",null); }
  void requestCallPermissions(){
    List<String> need=new ArrayList<>();
    for(String p:new String[]{Manifest.permission.RECORD_AUDIO,Manifest.permission.CAMERA,
        Manifest.permission.POST_NOTIFICATIONS,Manifest.permission.BLUETOOTH_CONNECT})
      if(checkSelfPermission(p)!=PackageManager.PERMISSION_GRANTED) need.add(p);
    if(!need.isEmpty()) requestPermissions(need.toArray(new String[0]),44); }
  @Override public void onRequestPermissionsResult(int q,String[] p,int[] g){
    super.onRequestPermissionsResult(q,p,g);
    if(q==43&&pendingMedia!=null){ PermissionRequest r=pendingMedia; pendingMedia=null;
      boolean ok=true; for(int x:g) if(x!=PackageManager.PERMISSION_GRANTED) ok=false;
      if(ok) r.grant(r.getResources()); else r.deny(); } }
  void showNotification(String title,String body,int id,boolean fullScreen){
    NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
    if(Build.VERSION.SDK_INT>=26) nm.createNotificationChannel(new NotificationChannel(
      "iris", "Iris", fullScreen?NotificationManager.IMPORTANCE_HIGH:NotificationManager.IMPORTANCE_DEFAULT));
    Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent pi=PendingIntent.getActivity(this,id,open,
      PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    Notification.Builder nb=new Notification.Builder(this,"iris")
      .setContentTitle(title).setContentText(body)
      .setSmallIcon(android.R.drawable.sym_call_incoming)
      .setContentIntent(pi).setAutoCancel(!fullScreen);
    if(fullScreen) nb.setFullScreenIntent(pi,true).setCategory(Notification.CATEGORY_CALL);
    nm.notify(id,nb.build()); }
  @Override protected void onActivityResult(int q,int c,Intent d){ super.onActivityResult(q,c,d);
    if(q==42&&picker!=null){ picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(c,d)); picker=null; } }
  void scheduleHealth(){ h.postDelayed(()->web.evaluateJavascript(
      "(document.readyState!=='loading'&&!!document.body&&document.body.children.length>0)",ok->{
        if("true".equals(ok)) sur.healthOk(); else { sur.rollback(); web.reload(); } }),Math.min(sur.healthTimeoutMs(),8000)); }
  @Override protected void onResume(){ super.onResume(); if(sur!=null) sur.checkAsync(); }
  static WebResourceResponse resp(String m,InputStream in){ return new WebResourceResponse(m,"utf-8",in); }
  static String mime(String p){ String x=p.toLowerCase();
    if(x.endsWith(".html"))return"text/html"; if(x.endsWith(".js")||x.endsWith(".mjs"))return"text/javascript";
    if(x.endsWith(".css"))return"text/css"; if(x.endsWith(".json")||x.endsWith(".webmanifest"))return"application/json";
    if(x.endsWith(".wasm"))return"application/wasm"; if(x.endsWith(".svg"))return"image/svg+xml";
    if(x.endsWith(".png"))return"image/png"; if(x.endsWith(".jpg")||x.endsWith(".jpeg"))return"image/jpeg";
    if(x.endsWith(".webp"))return"image/webp"; if(x.endsWith(".ico"))return"image/x-icon";
    if(x.endsWith(".woff2"))return"font/woff2"; if(x.endsWith(".txt"))return"text/plain";
    if(x.endsWith(".mp3"))return"audio/mpeg"; if(x.endsWith(".ogg"))return"audio/ogg";
    if(x.endsWith(".wav"))return"audio/wav"; if(x.endsWith(".mp4"))return"video/mp4";
    return"application/octet-stream"; }
}

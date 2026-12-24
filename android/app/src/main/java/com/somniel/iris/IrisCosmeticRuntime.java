package com.somniel.iris;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.webkit.WebView;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.concurrent.atomic.AtomicBoolean;

/** Additive cosmetic-only lane. Never changes the APK installer, native bridge, calls or WebView URL. */
final class IrisCosmeticRuntime {
 private static final String PREF="iris-sur-v2-cosmetic";
 private static final Object STATE=new Object();
 private static final AtomicBoolean RUNNING=new AtomicBoolean(false);
 private static IrisCosmeticV2.Tokens bootSnapshot;
 private static boolean bootTaken=false;
 private final MainActivity a;
 private final SharedPreferences p;
 private final String pin=BuildConfig.IRIS_SUR_V2_PUBLIC_KEY_B64;
 private final boolean enabled=IrisCosmeticV2.enabledPin(pin);
 private volatile boolean cancelled;
 private volatile HttpURLConnection conn;
 IrisCosmeticRuntime(MainActivity activity){a=activity;p=a.getSharedPreferences(PREF,Context.MODE_PRIVATE);}
 private static boolean mainIndex(String url){
  if(url==null)return false;Uri u=Uri.parse(url);return MainActivity.trusted(u)&&u.getUserInfo()==null&&"/Iris/index.html".equals(u.getPath())&&u.getQuery()==null;
 }
 private boolean idle(){
  return a.foreground&&MainActivity.current==a&&!a.videoLive&&!Updater.callBusy()&&!Updater.busy.get()&&!a.callRequested;
 }
 private boolean canRead(){return !cancelled&&idle();}
 void stop(){cancelled=true;}
 private byte[] get(String key){try{String enc=p.getString(key,"");return enc.length()>6000?new byte[0]:Base64.getDecoder().decode(enc);}catch(Exception e){return new byte[0];}}
 private String b64(byte[] b){return Base64.getEncoder().encodeToString(b);}
 private IrisCosmeticV2.Tokens readSlot(String name,long now)throws Exception{
  byte[] m=get(name+"M"),o=get(name+"O");IrisCosmeticV2.Descriptor d=IrisCosmeticV2.descriptor(m,pin,BuildConfig.VERSION_CODE,0,now,true);return IrisCosmeticV2.tokens(d,o);
 }
 // Cold process only, no reloads or writes to user settings. Copy previous
 // verified slot atomically; invalid/missing pending or active falls back.
 void boot(){
  if(!enabled)return;
  synchronized(STATE){
   if(bootTaken)return;bootTaken=true;
   long now=System.currentTimeMillis(),floor=p.getLong("floor",0);
   try{
    if(!Updater.callBusy()&&a.answerId==null&&a.noticeAction==null&&a.quickAction==null){
     byte[] m=get("pendingM"),o=get("pendingO");
     IrisCosmeticV2.Descriptor d=IrisCosmeticV2.descriptor(m,pin,BuildConfig.VERSION_CODE,floor,now,false);
     IrisCosmeticV2.Tokens t=IrisCosmeticV2.tokens(d,o);
     SharedPreferences.Editor edit=p.edit();
     try{readSlot("active",now);edit.putString("previousM",p.getString("activeM","")).putString("previousO",p.getString("activeO",""));}catch(Exception ignored){}
     if(edit.putString("activeM",b64(m)).putString("activeO",b64(o)).putLong("floor",d.build).remove("pendingM").remove("pendingO").commit()){bootSnapshot=t;return;}
    }
   }catch(Exception ignored){}
   try{bootSnapshot=readSlot("active",now);}catch(Exception invalid){try{bootSnapshot=readSlot("previous",now);}catch(Exception ignored){bootSnapshot=null;}}
  }
 }
 void paint(WebView w,String url){
  if(!mainIndex(url)||!idle()||!enabled)return;
  final IrisCosmeticV2.Tokens t; synchronized(STATE){t=bootSnapshot;}
  if(t==null)return;
  // Fixed selector, fixed property, only regex-constrained opaque RGB and 0..16px.
  // Do not change CSS globally, user theme, focus, route, DOM contents or bridge.
  w.evaluateJavascript("(function(){if(location.origin==='https://marcusdhaynes.github.io'&&location.pathname==='/Iris/index.html'){var n=document.querySelector('header.mast > .brand > img');if(n)n.style.filter='"+t.css()+"';}})()",null);
 }
 boolean shouldQueue(){
  if(!enabled||RUNNING.get()||!a.foreground||!a.ready||a.videoLive||a.callRequested||Updater.callBusy())return false;
  long last=p.getLong("lastCheck",0),now=System.currentTimeMillis();return now<last||IrisCosmeticV2.due(last,now,true,false);
 }
 void check(){
  if(!enabled||!a.ready||!mainIndex(a.web==null?null:a.web.getUrl())||!idle()||a.filePicker!=null||a.micPrompt||a.answerId!=null||a.quickAction!=null)return;
  long now=System.currentTimeMillis();
  synchronized(STATE){
   long last=p.getLong("lastCheck",0);if(now<last){p.edit().putLong("lastCheck",Math.max(1,now)).commit();return;}
   if(!IrisCosmeticV2.due(last,now,true,false)||!RUNNING.compareAndSet(false,true))return;
   if(!p.edit().putLong("lastCheck",Math.max(1,now)).commit()){RUNNING.set(false);return;}
  }
  cancelled=false;
  Thread t=new Thread(()->{try{android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND);fetch(now);}catch(Exception ignored){}finally{stop();RUNNING.set(false);}},"iris-cosmetic-update");
  t.start();
 }
 private HttpURLConnection connect(String url,String etag)throws Exception{
  IrisCosmeticV2.require(canRead(),"foreground idle only");
  // Only fixed host and exact manifest/object path; never accept external or
  // redirected URLs. No account credentials, cookies, referrer or request body.
  HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();conn=c;
  c.setInstanceFollowRedirects(false);c.setConnectTimeout(2000);c.setReadTimeout(2000);
  c.setUseCaches(false);c.setRequestMethod("GET");c.setRequestProperty("Accept-Encoding","identity");
  c.setRequestProperty("Cookie","");c.setRequestProperty("User-Agent","IrisCosmetic/1");
  if(etag!=null&&etag.length()<=128&&etag.matches("W/\"[A-Za-z0-9._:-]+\"|\"[A-Za-z0-9._:-]+\""))c.setRequestProperty("If-None-Match",etag);
  IrisCosmeticV2.require(canRead(),"cancelled");return c;
 }
 private byte[] read(HttpURLConnection c,int cap)throws Exception{
  int len=c.getContentLength();IrisCosmeticV2.require(len<0||len<=cap,"response cap");
  try(InputStream input=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] b=new byte[512];while(canRead()){int n=input.read(b);if(n<0){IrisCosmeticV2.require(canRead(),"cancelled");return out.toByteArray();}IrisCosmeticV2.require(out.size()+n<=cap,"response cap");out.write(b,0,n);}
  }throw new IOException("cancelled");
 }
 private void fetch(long now)throws Exception{
  String old=p.getString("etag",""),tag;
  try{readSlot("pending",now);}catch(Exception pInvalid){try{readSlot("active",now);}catch(Exception aInvalid){old="";}}
  HttpURLConnection meta=connect(IrisCosmeticV2.ROOT+"stable.json",old);byte[] raw;
  try{
   int status=meta.getResponseCode();IrisCosmeticV2.require(canRead(),"cancelled");
   if(status==304)return;
   IrisCosmeticV2.require(status==200,"status/redirect");
   raw=read(meta,IrisCosmeticV2.MANIFEST_CAP);tag=meta.getHeaderField("ETag");
  }finally{meta.disconnect();}
  long floor=p.getLong("floor",0);
  try{IrisCosmeticV2.Descriptor pending=IrisCosmeticV2.descriptor(get("pendingM"),pin,BuildConfig.VERSION_CODE,floor,now,false);IrisCosmeticV2.tokens(pending,get("pendingO"));floor=Math.max(floor,pending.build);}catch(Exception ignored){}
  IrisCosmeticV2.Descriptor d=IrisCosmeticV2.descriptor(raw,pin,BuildConfig.VERSION_CODE,floor,now,false);
  // Delta: identical already-verified blob may be reused only after the exact
  // descriptor hash check. Otherwise one bounded raw object is downloaded.
  byte[] object=get("activeO");
  try{IrisCosmeticV2.tokens(d,object);}catch(Exception unused){
   HttpURLConnection data=connect(IrisCosmeticV2.ROOT+"objects/"+d.hash,null);
   try{IrisCosmeticV2.require(data.getResponseCode()==200&&canRead(),"object/redirect/cancelled");object=read(data,IrisCosmeticV2.OBJECT_CAP);}finally{data.disconnect();}
  }
  IrisCosmeticV2.tokens(d,object);
  synchronized(STATE){
   if(!canRead())return;
   SharedPreferences.Editor e=p.edit().putString("pendingM",b64(raw)).putString("pendingO",b64(object));
   if(tag!=null&&tag.length()<=128&&tag.matches("W/\"[A-Za-z0-9._:-]+\"|\"[A-Za-z0-9._:-]+\""))e.putString("etag",tag);else e.remove("etag");
   e.commit(); // Never paint or trigger reload here. Activation is next cold launch only.
  }
 }
}

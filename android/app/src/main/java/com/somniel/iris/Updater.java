package com.somniel.iris;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Locale;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicBoolean;

final class Updater {
 static final String BASE="https://github.com/marcusdhaynes/Iris/releases/";
 static final String LOG="IrisUpdater";
 static final long MAX=100L*1024*1024;
 static final AtomicBoolean busy=new AtomicBoolean(),automaticQueued=new AtomicBoolean();
 static final ExecutorService executor=Executors.newSingleThreadExecutor();
 static volatile String status="Checking for updates…";
 static volatile Intent confirmation;
 static volatile boolean manualRequested;
 static volatile long manualRetryUntil;
 static final long MANUAL_RETRY_WINDOW=10*60*1000L;
 static boolean consumeManual(){if(System.currentTimeMillis()>=manualRetryUntil)manualRetryUntil=0;boolean requested=manualRequested||manualRetryUntil>0;manualRequested=false;return requested;}
 static void deferManual(boolean manual){if(manual&&manualRetryUntil==0)manualRetryUntil=System.currentTimeMillis()+MANUAL_RETRY_WINDOW;}
 static void finishManual(){manualRetryUntil=0;}
 static volatile long lastAutomatic;
 static void checkIdle(Context c){lastAutomatic=0;checkAsync(c,false);}
 static boolean callBusy(){MainActivity a=MainActivity.current;return CarrierCallService.busy()||ActiveCallService.running||RingService.ringing||(a!=null&&a.callRequested);}
 static android.content.SharedPreferences prefs(Context c){return c.getSharedPreferences("iris_updater",0);}
 static void clearSession(Context c){prefs(c).edit().remove("session").remove("sessionTime").remove("sessionVersion").apply();}
 static void abandon(Context c,int id){if(id>=0)try{c.getPackageManager().getPackageInstaller().abandonSession(id);}catch(Exception ignored){}}
 static boolean sessionAlive(Context c,int id){if(id<0)return false;try{return c.getPackageManager().getPackageInstaller().getSessionInfo(id)!=null;}catch(Exception ignored){return false;}}
 static void abandonMySessions(Context c){try{PackageInstaller pi=c.getPackageManager().getPackageInstaller();for(PackageInstaller.SessionInfo info:pi.getMySessions())try{pi.abandonSession(info.getSessionId());}catch(Exception ignored){}}catch(Exception ignored){}}
 static void checkJob(Context c,Runnable done){Context app=c.getApplicationContext();executor.execute(()->{if(!automaticQueued.compareAndSet(false,true)){done.run();return;}try{boolean requested=consumeManual();check(app,requested);}finally{automaticQueued.set(false);done.run();if(manualRequested)checkAsync(app,true);}});}
 static void report(String s){status=s;MainActivity a=MainActivity.current;if(a!=null)a.publish();}
 static void checkAsync(Context c,boolean manual){Context app=c.getApplicationContext();if(manual){manualRequested=true;manualRetryUntil=System.currentTimeMillis()+MANUAL_RETRY_WINDOW;}if(!automaticQueued.compareAndSet(false,true))return;executor.execute(()->{try{boolean requested=consumeManual();check(app,requested);}finally{automaticQueued.set(false);if(manualRequested)checkAsync(app,true);}});}
 static void check(Context c,boolean manual){
  if(!busy.compareAndSet(false,true))return;
  try{
   android.content.SharedPreferences prefs=prefs(c);
   if(callBusy()){deferManual(manual);report("Updates paused during your call");return;}
   int previous=prefs.getInt("session",-1),sessionVersion=prefs.getInt("sessionVersion",0);
   // A stored confirmation is only valid while its installer session is alive.
   // If the session died (for example it failed verification), the confirmation
   // must never be presented: Android's installer crashes on a dead session.
   if(confirmation!=null&&!sessionAlive(c,previous)){confirmation=null;clearSession(c);prefs.edit().remove("approvalVersion").apply();previous=-1;sessionVersion=0;}
   if(confirmation!=null&&manual){
    MainActivity a=MainActivity.current;
    if(a==null||!a.foreground||!a.reserveInstall()){report("Update ready · waiting for idle");return;}
    if(callBusy()){a.releaseInstall();return;}
    a.launchConfirmation();finishManual();return;
   }
   if(previous>=0){
    PackageInstaller.SessionInfo info=c.getPackageManager().getPackageInstaller().getSessionInfo(previous);
    boolean needsAction=prefs.getInt("approvalVersion",0)==sessionVersion&&sessionVersion>BuildConfig.VERSION_CODE;
    if(info!=null&&!needsAction&&System.currentTimeMillis()-prefs.getLong("sessionTime",0)<600000){report("Installing verified update…");return;}
    if(info==null||!needsAction||manual){confirmation=null;clearSession(c);abandon(c,previous);previous=-1;}
    // If approval is pending, keep its session intact while checking for a newer release.
   }
   if(!manual&&System.currentTimeMillis()-lastAutomatic<10000)return;
   lastAutomatic=System.currentTimeMillis();
   report("Checking for updates…");
   JSONObject m=new JSONObject(new String(readSmall(BASE+"latest/download/iris-update.json"),java.nio.charset.StandardCharsets.UTF_8));
   int version=m.getInt("versionCode");String tag=m.getString("tag"),hash=m.getString("sha256").toLowerCase(Locale.ROOT);long size=m.getLong("size");
   if(!c.getPackageName().equals(m.getString("packageName"))||version<=0||version>2100000000||!tag.equals("iris-android-"+version)||!hash.matches("[0-9a-f]{64}")||size<=0||size>MAX)throw new IOException("Invalid release manifest");
   if(version<=BuildConfig.VERSION_CODE){finishManual();report("You're up to date");return;}
   if(!c.getPackageManager().canRequestPackageInstalls()){finishManual();report("One-time Android install permission required");return;}
   if(!manual&&prefs.getInt("blockedVersion",0)==version){report("Android blocked the update · review system security");return;}
   if(!manual&&prefs.getInt("approvalVersion",0)==version){report("Android requires confirmation · Update Now");return;}
   if(previous>=0){confirmation=null;clearSession(c);abandon(c,previous);}
   if(!manual&&prefs.getInt("retryVersion",0)==version&&System.currentTimeMillis()<prefs.getLong("retryAfter",0)){report("Update retry scheduled");return;}
   File apk=new File(c.getCacheDir(),"iris-update-"+version+".apk");
   if(!apk.exists()||apk.length()!=size||!hash.equals(digest(apk))){report("Downloading update…");download(BASE+"download/"+tag+"/Iris.apk",apk,size,hash);}
   verify(c,apk,version);
   if(callBusy()){report("Update ready · waiting for call to end");return;}
   MainActivity a=MainActivity.current;
   if(a!=null&&!a.reserveInstall()){report("Update ready · waiting for idle");return;}
   try{install(c,apk,version,manual,a);}catch(Exception e){if(a!=null)a.releaseInstall();throw e;}
  }catch(Exception e){deferManual(manual);android.util.Log.w(LOG,"Update preparation failed: "+e.getClass().getSimpleName());report(e instanceof FileNotFoundException?"No signed APK release published yet":manual?"Update unavailable · retrying your request":"Update unavailable · will retry automatically");}
  finally{busy.set(false);}
 }
 static HttpURLConnection connection(String text)throws Exception{
  URL u=new URL(text);
  for(int i=0;i<6;i++){
   String host=u.getHost();if(!"https".equals(u.getProtocol())||u.getUserInfo()!=null||!(host.equals("github.com")||host.equals("release-assets.githubusercontent.com")||host.equals("objects.githubusercontent.com")))throw new IOException("Untrusted release URL");
   HttpURLConnection h=(HttpURLConnection)u.openConnection();h.setInstanceFollowRedirects(false);h.setConnectTimeout(10000);h.setReadTimeout(20000);h.setRequestProperty("Accept","application/octet-stream");h.setRequestProperty("User-Agent","Iris-Android-Updater");h.setRequestProperty("Cache-Control","no-cache");
   int code=h.getResponseCode();if(code>=300&&code<400){String loc=h.getHeaderField("Location");h.disconnect();if(loc==null)throw new IOException("No redirect");u=new URL(u,loc);continue;}
   if(code==404){h.disconnect();throw new FileNotFoundException();}if(code!=200){h.disconnect();throw new IOException("Release HTTP "+code);}return h;
  }throw new IOException("Too many redirects");
 }
 static byte[] readSmall(String url)throws Exception{HttpURLConnection h=connection(url);try(InputStream in=h.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1){if(out.size()+n>16384)throw new IOException("Manifest too large");out.write(b,0,n);}return out.toByteArray();}finally{h.disconnect();}}
 static String hex(byte[] b){StringBuilder s=new StringBuilder();for(byte x:b)s.append(String.format(Locale.ROOT,"%02x",x&255));return s.toString();}
 static String digest(File f)throws Exception{MessageDigest d=MessageDigest.getInstance("SHA-256");try(InputStream in=new FileInputStream(f)){byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)d.update(b,0,n);}return hex(d.digest());}
 static void download(String url,File target,long size,String hash)throws Exception{File tmp=new File(target.getPath()+".partial");HttpURLConnection h=connection(url);try(InputStream in=h.getInputStream();FileOutputStream out=new FileOutputStream(tmp)){byte[] b=new byte[65536];long total=0;int n;while((n=in.read(b))!=-1){total+=n;if(total>size||total>MAX)throw new IOException("APK exceeds declared size");out.write(b,0,n);}out.getFD().sync();if(total!=size)throw new IOException("Incomplete APK");}finally{h.disconnect();}if(!hash.equals(digest(tmp))||!tmp.renameTo(target)){tmp.delete();throw new IOException("APK integrity failure");}File[] old=target.getParentFile().listFiles();if(old!=null)for(File f:old)if(!f.equals(target)&&f.getName().matches("iris-update-[0-9]+\\.apk(?:\\.partial)?"))f.delete();}
 static void verify(Context c,File f,int version)throws Exception{
  PackageManager pm=c.getPackageManager();PackageInfo candidate=pm.getPackageArchiveInfo(f.getAbsolutePath(),PackageManager.GET_SIGNING_CERTIFICATES),installed=pm.getPackageInfo(c.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
  if(candidate==null||!c.getPackageName().equals(candidate.packageName)||candidate.getLongVersionCode()!=version||version<=installed.getLongVersionCode()||candidate.signingInfo==null||installed.signingInfo==null||candidate.applicationInfo.targetSdkVersion<35)throw new IOException("Invalid APK identity or version");
  Signature[] a=candidate.signingInfo.getApkContentsSigners(),b=installed.signingInfo.getApkContentsSigners();if(a.length!=1||b.length!=1||!Arrays.equals(a[0].toByteArray(),b[0].toByteArray()))throw new IOException("APK signer mismatch");
 }
 static void install(Context c,File f,int version,boolean manual,MainActivity reserved)throws Exception{
  PackageInstaller pi=c.getPackageManager().getPackageInstaller();
  // Only one installer session may exist at a time: abandon every stale
  // session this app still owns before creating the new one, so an old
  // session can never race or be verified against the new install.
  abandonMySessions(c);confirmation=null;clearSession(c);
  PackageInstaller.SessionParams p=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
  p.setAppPackageName(c.getPackageName());p.setSize(f.length());p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
  if(Build.VERSION.SDK_INT>=33)p.setPackageSource(PackageInstaller.PACKAGE_SOURCE_DOWNLOADED_FILE);
  int id=pi.createSession(p);
  boolean submitted=false;
  String stage="open";
  try(PackageInstaller.Session session=pi.openSession(id)){
   stage="stage APK";
   // FileBridgeOutputStream is not safe to close twice. Close all file
   // resources exactly once, before sealing the session with commit().
   try(InputStream in=new FileInputStream(f);OutputStream out=session.openWrite("base.apk",0,f.length())){
    byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)out.write(b,0,n);session.fsync(out);
   }
   stage="check idle";
   MainActivity now=MainActivity.current;if(callBusy()||(now!=null&&now!=reserved&&!now.reserveInstall())){pi.abandonSession(id);if(reserved!=null)reserved.releaseInstall();report("Update ready · waiting for idle");return;}
   Intent result=new Intent(c,InstallReceiver.class).putExtra("manual",manual).putExtra("sessionId",id).putExtra("version",version);
   PendingIntent pending=PendingIntent.getBroadcast(c,id,result,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_MUTABLE);
   stage="persist installer session";
   if(!prefs(c).edit().putInt("session",id).putInt("sessionVersion",version).putLong("sessionTime",System.currentTimeMillis()).commit())throw new IOException("Could not persist installer session");
   android.util.Log.i(LOG,"Committing signed self-update "+BuildConfig.VERSION_CODE+" -> "+version+"; session="+id+"; manual="+manual);
   stage="commit installer session";
   report("Installing verified update…");
   session.commit(pending.getIntentSender());
   submitted=true;finishManual();
  }catch(Exception e){
   android.util.Log.w(LOG,"Installer "+stage+" failed: "+e.getClass().getSimpleName());
   // Once Android owns the sealed session, only its callback may resolve it.
   if(submitted)return;
   abandon(c,id);confirmation=null;clearSession(c);throw e;
  }
 }
}

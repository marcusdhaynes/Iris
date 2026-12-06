package com.somniel.iris;
import android.content.*;
import android.content.pm.PackageInstaller;
public final class InstallReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context c,Intent i){
  int result=i.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
  int id=i.getIntExtra("sessionId",-1),version=i.getIntExtra("version",0);
  android.content.SharedPreferences prefs=Updater.prefs(c);
  if(id<0||id!=prefs.getInt("session",-1))return;
  android.util.Log.i(Updater.LOG,"Install result: version="+version+" session="+id+" status="+result);
  String message=i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
  if(result!=PackageInstaller.STATUS_SUCCESS&&result!=PackageInstaller.STATUS_PENDING_USER_ACTION&&message!=null){
   // Log the failure Android actually returned, not data from the release or the user's account.
   String clean=message.replace('\n',' ').replace('\r',' ');
   android.util.Log.w(Updater.LOG,"Platform install failure: "+clean.substring(0,Math.min(clean.length(),300)));
  }
  MainActivity a=MainActivity.current;
  if(result==PackageInstaller.STATUS_PENDING_USER_ACTION){
   Updater.confirmation=i.getParcelableExtra(Intent.EXTRA_INTENT);
   prefs.edit().putInt("approvalVersion",version).commit();
   if(a!=null)a.releaseInstall();
   Updater.report("Android requires confirmation · Update Now");
   // Only an explicit manual request may show the Android-owned consent UI.
   if(i.getBooleanExtra("manual",false)&&a!=null&&a.foreground&&Updater.confirmation!=null)Updater.checkAsync(c,true);
   return;
  }
  Updater.clearSession(c);Updater.confirmation=null;
  if(a!=null)a.releaseInstall();
  if(result==PackageInstaller.STATUS_SUCCESS){
   prefs.edit().remove("approvalVersion").remove("blockedVersion").remove("retryAfter").remove("retryVersion").apply();
   Updater.report("Update installed");
   java.io.File[] files=c.getCacheDir().listFiles();if(files!=null)for(java.io.File f:files)if(f.getName().startsWith("iris-update-"))f.delete();
  }else{
   // A cancelled or blocked installation is not permission to bypass the OS.
   android.content.SharedPreferences.Editor state=prefs.edit().remove("approvalVersion");
   if(result==PackageInstaller.STATUS_FAILURE_BLOCKED)state.putInt("blockedVersion",version);
   else if(result==PackageInstaller.STATUS_FAILURE_ABORTED)state.putInt("approvalVersion",version);
   else state.putInt("retryVersion",version).putLong("retryAfter",System.currentTimeMillis()+120000);
   state.apply();
   String detail=" (code "+result+(message!=null&&!message.isEmpty()?": "+message:"")+")";
   Updater.report(result==PackageInstaller.STATUS_FAILURE_ABORTED?"Update cancelled · Update Now":result==PackageInstaller.STATUS_FAILURE_BLOCKED?"Android blocked the update · review system security":"Update was not installed"+detail+" · retry scheduled");
  }
 }
}

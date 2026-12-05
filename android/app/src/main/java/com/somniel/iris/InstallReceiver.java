package com.somniel.iris;
import android.content.*;
import android.content.pm.PackageInstaller;
public final class InstallReceiver extends BroadcastReceiver {
 @Override public void onReceive(Context c,Intent i){
  int result=i.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
  MainActivity a=MainActivity.current;
  if(result==PackageInstaller.STATUS_PENDING_USER_ACTION){
   Updater.confirmation=i.getParcelableExtra(Intent.EXTRA_INTENT);
   if(a!=null){a.releaseInstall();if(i.getBooleanExtra("manual",false)&&a.foreground)a.launchConfirmation();}
   Updater.report("Android requires confirmation to finish this update");return;
  }
  c.getSharedPreferences("iris_updater",0).edit().remove("session").apply();
  Updater.confirmation=null;
  if(result==PackageInstaller.STATUS_SUCCESS){Updater.sessionFailed=false;Updater.fallbackApk=null;Updater.report("Update installed");for(java.io.File f:c.getCacheDir().listFiles()==null?new java.io.File[0]:c.getCacheDir().listFiles())if(f.getName().startsWith("iris-update-"))f.delete();}
  else{if(a!=null)a.releaseInstall();java.io.File best=null;for(java.io.File f:c.getCacheDir().listFiles()==null?new java.io.File[0]:c.getCacheDir().listFiles())if(f.getName().matches("iris-update-[0-9]+\\.apk"))best=f;if(best!=null){Updater.fallbackApk=best;Updater.sessionFailed=true;}String why=i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);Updater.report("Update was not installed (code "+result+(why!=null&&!why.isEmpty()?": "+why:"")+") · will retry");}
 }
}

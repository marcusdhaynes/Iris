package com.somniel.iris;
import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.os.*;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;

// Only a user-initiated/answered call can activate microphone foreground privileges.
public final class ActiveCallService extends Service {
 static final String CHANNEL="iris_active_call", END="com.somniel.iris.END_ACTIVE_CALL";
 static final int ID=8303;
 static volatile boolean running=false;
 PowerManager.WakeLock lock;
 ConnectivityManager connectivity; ConnectivityManager.NetworkCallback networkCallback;
 void watchNetwork(){if(networkCallback!=null)return;connectivity=getSystemService(ConnectivityManager.class);if(connectivity==null)return;networkCallback=new ConnectivityManager.NetworkCallback(){@Override public void onAvailable(Network n){MainActivity a=MainActivity.current;if(a!=null)a.networkChanged();}@Override public void onLost(Network n){MainActivity a=MainActivity.current;if(a!=null)a.networkChanged();}};try{connectivity.registerDefaultNetworkCallback(networkCallback);}catch(RuntimeException e){networkCallback=null;}}
 static void start(MainActivity activity){
  if(activity==null||!activity.foreground||!activity.microphoneGranted())return;
  try{activity.startForegroundService(new Intent(activity,ActiveCallService.class));}catch(RuntimeException ignored){}
 }
 static void stop(Context c){running=false;c.stopService(new Intent(c,ActiveCallService.class));}
 @Override public void onCreate(){super.onCreate();
  NotificationChannel channel=new NotificationChannel(CHANNEL,"Active Iris calls",NotificationManager.IMPORTANCE_LOW);channel.setDescription("Keeps microphone and call audio running while Iris is in the background");getSystemService(NotificationManager.class).createNotificationChannel(channel);
 }
 @Override public int onStartCommand(Intent i,int flags,int startId){
  if(i!=null&&END.equals(i.getAction())){MainActivity a=MainActivity.current;if(a!=null)a.endFromNotification();stopSelf();return START_NOT_STICKY;}
  MainActivity a=MainActivity.current;
  if(a==null||!a.callRequested||!a.microphoneGranted()){stopSelf();return START_NOT_STICKY;}
  PendingIntent open=PendingIntent.getActivity(this,8310,new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  PendingIntent end=PendingIntent.getService(this,8311,new Intent(this,ActiveCallService.class).setAction(END),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  PendingIntent bubbles=PendingIntent.getActivity(this,8312,new Intent(this,MainActivity.class).setAction("com.somniel.iris.SHOW_BUBBLES").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification n=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.iris_icon).setContentTitle("Iris call in progress").setContentText("Tap to return to your call").setCategory(Notification.CATEGORY_CALL).setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true).addAction(new Notification.Action.Builder(null,"Bubble",bubbles).build()).addAction(IrisNotice.action("Record",IrisNotice.ui(this,"record",8398,null))).addAction(new Notification.Action.Builder(null,"End Call",end).build()).build();
  try{startForeground(ID,n,ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE|ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
   if(lock==null){lock=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Iris:ActiveCall");lock.setReferenceCounted(false);}
   if(!lock.isHeld())lock.acquire(6*60*60*1000L);running=true;watchNetwork();
  }catch(RuntimeException e){stopSelf();}
  return START_NOT_STICKY;
 }
 @Override public void onDestroy(){running=false;if(connectivity!=null&&networkCallback!=null)try{connectivity.unregisterNetworkCallback(networkCallback);}catch(RuntimeException ignored){}networkCallback=null;if(lock!=null&&lock.isHeld())lock.release();super.onDestroy();}
 @Override public IBinder onBind(Intent i){return null;}
}

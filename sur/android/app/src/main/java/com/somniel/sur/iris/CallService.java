package com.somniel.sur.iris;
// Foreground service keeping mic/camera + process alive during a WebRTC call
// when the UI backgrounds. Started/stopped ONLY via IrisNative bridge from the
// sur origin. Notification tap reopens the call UI. No carrier telephony.
import android.app.*; import android.content.*; import android.os.*;
public class CallService extends Service {
  static final String CH="iris-call";
  @Override public IBinder onBind(Intent i){ return null; }
  @Override public int onStartCommand(Intent i,int f,int id){
    NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
    if(Build.VERSION.SDK_INT>=26) nm.createNotificationChannel(
      new NotificationChannel(CH,"Iris calls",NotificationManager.IMPORTANCE_LOW));
    Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent pi=PendingIntent.getActivity(this,0,open,
      PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    String who=i!=null?i.getStringExtra("who"):null;
    Notification n=new Notification.Builder(this,CH)
      .setContentTitle("Iris call in progress")
      .setContentText(who!=null?who:"Tap to return to the call")
      .setSmallIcon(android.R.drawable.sym_call_outgoing)
      .setContentIntent(pi).setOngoing(true).build();
    int type=0;
    if(Build.VERSION.SDK_INT>=30) type=android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
      |android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA;
    if(Build.VERSION.SDK_INT>=29) startForeground(7,n,type); else startForeground(7,n);
    return START_STICKY; }
}

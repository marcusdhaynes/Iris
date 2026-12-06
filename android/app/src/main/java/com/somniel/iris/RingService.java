package com.somniel.iris;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

public final class RingService extends Service {
 static final String PREF="iris_background_receiver", TOKEN="token", CHANNEL="iris_availability", CALL_CHANNEL="iris_incoming_calls";
 static final String DECLINE="com.somniel.iris.DECLINE", ANSWER="com.somniel.iris.ANSWER", OPEN="com.somniel.iris.OPEN", CALL_ID="iris_call_id";
 static final int ONGOING_ID=8301,CALL_NOTIFICATION_ID=8302;
 static final String ENDPOINT="https://tbrqqjrzknhdnwcpkqro.supabase.co/rest/v1/rpc/iris_background_ring";
 static final String KEY="sb_publishable_BlALANbrrBPf_0IHiuL7HQ_55P6XiTS";
 final ScheduledExecutorService worker=Executors.newSingleThreadScheduledExecutor();
 static volatile boolean ringing=false;
 volatile boolean active; volatile String shown="";
 static String token(Context c){return c.getSharedPreferences(PREF,0).getString(TOKEN,"");}
 static void start(Context c){if(token(c).isEmpty())return;try{c.startForegroundService(new Intent(c,RingService.class));}catch(Exception ignored){}}
 static void stop(Context c){c.getSharedPreferences(PREF,0).edit().remove(TOKEN).commit();c.stopService(new Intent(c,RingService.class));c.getSystemService(NotificationManager.class).cancel(CALL_NOTIFICATION_ID);}
 static boolean validId(String v){try{return v!=null&&java.util.UUID.fromString(v).toString().equals(v);}catch(Exception e){return false;}}
 @Override public void onCreate(){super.onCreate();NotificationManager nm=getSystemService(NotificationManager.class);
  NotificationChannel idle=new NotificationChannel(CHANNEL,"Iris call availability",NotificationManager.IMPORTANCE_LOW);idle.setDescription("Keeps Iris available for incoming calls");nm.createNotificationChannel(idle);
  NotificationChannel ring=new NotificationChannel(CALL_CHANNEL,"Incoming Iris calls",NotificationManager.IMPORTANCE_HIGH);ring.setDescription("Incoming calls even when Iris is not open");ring.enableVibration(true);ring.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);ring.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).build());nm.createNotificationChannel(ring);
 }
 @Override public int onStartCommand(Intent i,int flags,int startId){
  if(token(this).isEmpty()){stopSelf();return START_NOT_STICKY;}
  PendingIntent bubbles=PendingIntent.getActivity(this,8313,new Intent(this,MainActivity.class).setAction("com.somniel.iris.SHOW_BUBBLES").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification n=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.iris_icon).setContentTitle("Iris is available").setContentText("Receiving calls in the background").addAction(new Notification.Action.Builder(null,"Bubbles",bubbles).build()).setContentIntent(openIntent(OPEN,null,11)).setOngoing(true).setShowWhen(false).build();
  try{if(Build.VERSION.SDK_INT>=34)startForeground(ONGOING_ID,n,ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else startForeground(ONGOING_ID,n);}catch(RuntimeException e){stopSelf();return START_NOT_STICKY;}
  if(i!=null&&DECLINE.equals(i.getAction())){String id=i.getStringExtra(CALL_ID);if(validId(id)){hide();worker.execute(()->poll(id));}}
  if(!active){active=true;worker.scheduleWithFixedDelay(()->poll(null),0,5,TimeUnit.SECONDS);}
  return START_STICKY;
 }
 PendingIntent openIntent(String action,String id,int code){Intent i=new Intent(this,MainActivity.class).setAction(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP);if(id!=null)i.putExtra(CALL_ID,id);return PendingIntent.getActivity(this,code,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 PendingIntent declineIntent(String id){Intent i=new Intent(this,RingService.class).setAction(DECLINE).putExtra(CALL_ID,id);return PendingIntent.getService(this,12,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 void hide(){ringing=false;shown="";getSystemService(NotificationManager.class).cancel(CALL_NOTIFICATION_ID);}
 void poll(String decline){
  if(!active)return;String secret=token(this);if(secret.isEmpty()){stopSelf();return;}
  MainActivity ui=MainActivity.current;
  if(decline==null&&ui!=null&&ui.foreground&&ui.authReady){hide();return;}
  HttpURLConnection conn=null;
  try{
   JSONObject body=new JSONObject().put("p_token",secret).put("p_decline",decline==null?JSONObject.NULL:decline);
   conn=(HttpURLConnection)new URL(ENDPOINT).openConnection();conn.setRequestMethod("POST");conn.setConnectTimeout(4000);conn.setReadTimeout(5000);conn.setDoOutput(true);conn.setRequestProperty("apikey",KEY);conn.setRequestProperty("Content-Type","application/json");conn.setRequestProperty("Accept","application/json");conn.setInstanceFollowRedirects(false);
   try(OutputStream out=conn.getOutputStream()){out.write(body.toString().getBytes(StandardCharsets.UTF_8));}
   if(conn.getResponseCode()!=200)return;
   ByteArrayOutputStream data=new ByteArrayOutputStream();try(InputStream in=conn.getInputStream()){byte[] b=new byte[4096];int k;while((k=in.read(b))!=-1){if(data.size()+k>16384)return;data.write(b,0,k);}}
   if(!active||!secret.equals(token(this)))return;
   JSONObject reply=new JSONObject(data.toString("UTF-8"));
   if(!reply.optBoolean("authorized")){stop(this);return;}
   JSONObject call=reply.optJSONObject("call");if(call==null){hide();return;}
   String id=call.optString("id");if(!validId(id)){hide();return;}
   long remaining;try{remaining=Instant.parse(call.getString("expires_at")).toEpochMilli()-System.currentTimeMillis();}catch(Exception ex){remaining=30000;}
   if(remaining<=0){hide();return;}
   ui=MainActivity.current;if(ui!=null&&ui.foreground){hide();return;}
   if(id.equals(shown))return;
   if(decline!=null&&decline.equals(id))return;
   String peer=call.optString("peer","Iris caller");if(peer.length()>80)peer=peer.substring(0,80);
   Person person=new Person.Builder().setName(peer.isEmpty()?"Iris caller":peer).setImportant(true).build();
   Notification.Builder nb=new Notification.Builder(this,CALL_CHANNEL).setSmallIcon(R.drawable.iris_icon).setContentTitle("Incoming Iris call").setContentText(peer).setCategory(Notification.CATEGORY_CALL).setVisibility(Notification.VISIBILITY_PRIVATE).setOngoing(true).setTimeoutAfter(Math.min(remaining,75000)).setContentIntent(openIntent(OPEN,id,13)).setStyle(Notification.CallStyle.forIncomingCall(person,declineIntent(id),openIntent(ANSWER,id,14)));
   Notification notice=nb.build();notice.flags|=Notification.FLAG_INSISTENT;
   getSystemService(NotificationManager.class).notify(CALL_NOTIFICATION_ID,notice);shown=id;ringing=true;
  }catch(Exception ignored){}finally{if(conn!=null)conn.disconnect();}
 }
 @Override public void onDestroy(){active=false;worker.shutdownNow();hide();super.onDestroy();}
 @Override public IBinder onBind(Intent i){return null;}
}

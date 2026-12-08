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
 volatile boolean active; volatile String shown="",shownMessage="";
 static String token(Context c){return c.getSharedPreferences(PREF,0).getString(TOKEN,"");}
 static void start(Context c){if(token(c).isEmpty())return;try{c.startForegroundService(new Intent(c,RingService.class));}catch(Exception ignored){}}
 static void stop(Context c){c.getSharedPreferences(PREF,0).edit().remove(TOKEN).commit();c.stopService(new Intent(c,RingService.class));c.getSystemService(NotificationManager.class).cancel(CALL_NOTIFICATION_ID);IrisNotice.clear(c);c.getSharedPreferences(PREF,0).edit().remove("speed1").remove("speed2").remove("speed3").remove("speedLabel1").remove("speedLabel2").remove("speedLabel3").apply();}
 static boolean validId(String v){try{return v!=null&&java.util.UUID.fromString(v).toString().equals(v);}catch(Exception e){return false;}}
 @Override public void onCreate(){super.onCreate();NotificationManager nm=getSystemService(NotificationManager.class);
  NotificationChannel idle=new NotificationChannel(CHANNEL,"Iris call availability",NotificationManager.IMPORTANCE_LOW);idle.setDescription("Keeps Iris available for incoming calls");nm.createNotificationChannel(idle);NotificationChannel messages=new NotificationChannel(IrisNotice.MESSAGE_CHANNEL,"Iris messages",NotificationManager.IMPORTANCE_DEFAULT);messages.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);nm.createNotificationChannel(messages);
  NotificationChannel ring=new NotificationChannel(CALL_CHANNEL,"Incoming Iris calls",NotificationManager.IMPORTANCE_HIGH);ring.setDescription("Incoming calls even when Iris is not open");ring.enableVibration(true);ring.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);ring.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).build());nm.createNotificationChannel(ring);
 }
 @Override public int onStartCommand(Intent i,int flags,int startId){
  if(token(this).isEmpty()){stopSelf();return START_NOT_STICKY;}
  Notification n=IrisNotice.main(this);
  try{if(Build.VERSION.SDK_INT>=34)startForeground(ONGOING_ID,n,ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else startForeground(ONGOING_ID,n);}catch(RuntimeException e){stopSelf();return START_NOT_STICKY;}
  if(i!=null&&IrisNotice.ACTION.equals(i.getAction())){noticeAction(i);}
  if(i!=null&&DECLINE.equals(i.getAction())){String id=i.getStringExtra(CALL_ID);if(validId(id)){hide();worker.execute(()->poll(id));}}
  if(!active){active=true;worker.scheduleWithFixedDelay(()->poll(null),0,5,TimeUnit.SECONDS);}
  return START_STICKY;
 }
 PendingIntent openIntent(String action,String id,int code){Intent i=new Intent(this,MainActivity.class).setAction(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP);if(id!=null)i.putExtra(CALL_ID,id);return PendingIntent.getActivity(this,code,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 PendingIntent declineIntent(String id){Intent i=new Intent(this,RingService.class).setAction(DECLINE).putExtra(CALL_ID,id);return PendingIntent.getService(this,12,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 void noticeAction(Intent i){if(!IrisNotice.sessionTag(this).equals(i.getStringExtra("notice_session"))||token(this).isEmpty())return;String kind=i.getStringExtra(IrisNotice.KIND),peer=i.getStringExtra(IrisNotice.PEER),id=i.getStringExtra(IrisNotice.MESSAGE);if(kind==null)return;if("call".equals(kind)||"text".equals(kind)||"bubbles".equals(kind)){IrisNotice.panel(this,kind);return;}if("text_slot".equals(kind)){if(validId(peer)){IrisNotice.compose(this,peer,"Selected contact");}else{getSystemService(NotificationManager.class).notify(IrisNotice.COMPOSE,IrisNotice.base(this,"Text","Configure Speed Dial in Iris Settings",CHANNEL).setContentIntent(IrisNotice.ui(this,"speed_settings",8392,null)).build());}return;}if(!validId(peer))return;if("send".equals(kind)){Bundle b=RemoteInput.getResultsFromIntent(i);CharSequence text=b==null?null:b.getCharSequence(IrisNotice.INPUT);if(text==null||text.toString().trim().isEmpty()||text.length()>4000)return;String body=text.toString(),requestId=java.util.UUID.randomUUID().toString(),secret=token(this);worker.execute(()->{try{if(!secret.equals(token(this)))return;JSONObject r=IrisNotice.request(this,secret,"send",peer,requestId,body);if(!r.optBoolean("sent"))throw new IOException("Send failed");getSystemService(NotificationManager.class).cancel(IrisNotice.COMPOSE);if(validId(id)&&secret.equals(token(this)))IrisNotice.request(this,secret,"read",peer,id,null);pollMessages();}catch(Exception e){getSystemService(NotificationManager.class).notify(IrisNotice.COMPOSE,IrisNotice.base(this,"Message not sent","Open Iris to retry",CHANNEL).setContentIntent(IrisNotice.ui(this,"text_peer",8392,peer)).build());}});}else if("read".equals(kind)&&validId(id)){String secret=token(this);worker.execute(()->{try{if(!secret.equals(token(this)))return;IrisNotice.request(this,secret,"read",peer,id,null);pollMessages();}catch(Exception ignored){}});}}
 void pollMessages(){try{String secret=token(this);if(secret.isEmpty())return;JSONObject response=IrisNotice.request(this,secret,"poll",null,null,null);if(!active||!secret.equals(token(this)))return;JSONObject m=response.optJSONObject("message");if(m==null){shownMessage="";getSystemService(NotificationManager.class).cancel(IrisNotice.MSG);return;}String id=m.optString("id");if(!id.equals(shownMessage)){shownMessage=id;IrisNotice.message(this,m);}}catch(Exception ignored){}}
 void hide(){ringing=false;shown="";getSystemService(NotificationManager.class).cancel(CALL_NOTIFICATION_ID);}
 void poll(String decline){
  if(!active)return;String secret=token(this);if(secret.isEmpty()){stopSelf();return;}
  MainActivity ui=MainActivity.current;
  if(decline==null&&ui!=null&&ui.foreground&&ui.authReady){hide();return;}
  if(decline==null)pollMessages();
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
   Notification.Builder nb=new Notification.Builder(this,CALL_CHANNEL).setSmallIcon(R.drawable.iris_icon).setContentTitle("Incoming Iris call").setContentText(peer).setCategory(Notification.CATEGORY_CALL).setVisibility(Notification.VISIBILITY_PRIVATE).setOngoing(true).setTimeoutAfter(Math.min(remaining,75000)).setContentIntent(openIntent(OPEN,id,13)).setStyle(Notification.CallStyle.forIncomingCall(person,declineIntent(id),openIntent(ANSWER,id,14))).addAction(IrisNotice.action("Message",IrisNotice.ui(this,"incoming_message",8397,call.optString("caller_id"))));
   Notification notice=nb.build();notice.flags|=Notification.FLAG_INSISTENT;
   getSystemService(NotificationManager.class).notify(CALL_NOTIFICATION_ID,notice);shown=id;ringing=true;
  }catch(Exception ignored){}finally{if(conn!=null)conn.disconnect();}
 }
 @Override public void onDestroy(){active=false;worker.shutdownNow();hide();super.onDestroy();}
 @Override public IBinder onBind(Intent i){return null;}
}

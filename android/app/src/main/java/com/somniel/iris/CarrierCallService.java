package com.somniel.iris;

import android.app.*;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.telecom.*;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class CarrierCallService extends InCallService {
 static final String CHANNEL="iris-carrier-calls";static final int NOTICE=7341;
 static volatile CarrierCallService instance;static volatile boolean active;
 final Map<Call,Call.Callback> tracked=new LinkedHashMap<>();
 static boolean busy(){return active;}
 static List<Call> calls(){CarrierCallService s=instance;return s==null?new ArrayList<>():new ArrayList<>(s.tracked.keySet());}
 static Call focus(){List<Call> calls=calls();for(Call c:calls)if(c.getDetails().getState()==Call.STATE_RINGING)return c;for(Call c:calls)if(c.getDetails().getState()==Call.STATE_ACTIVE)return c;return calls.isEmpty()?null:calls.get(0);}
 static String number(Call c){if(c.getDetails().getHandlePresentation()!=TelecomManager.PRESENTATION_ALLOWED||c.getDetails().getHandle()==null)return "Unknown caller";String n=c.getDetails().getHandle().getSchemeSpecificPart();return n==null||n.isEmpty()?"Unknown caller":n;}
 @Override public void onCreate(){super.onCreate();instance=this;NotificationChannel channel=new NotificationChannel(CHANNEL,"Cellular calls",NotificationManager.IMPORTANCE_HIGH);channel.setDescription("Incoming and active phone calls");channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);getSystemService(NotificationManager.class).createNotificationChannel(channel);}
 @Override public void onCallAdded(Call c){super.onCallAdded(c);Call.Callback cb=new Call.Callback(){@Override public void onStateChanged(Call x,int state){refresh();}@Override public void onDetailsChanged(Call x,Call.Details d){refresh();}};tracked.put(c,cb);active=true;c.registerCallback(cb,new Handler(Looper.getMainLooper()));refresh();if(c.getDetails().getState()!=Call.STATE_RINGING){try{startActivity(new Intent(this,CarrierCallActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP));}catch(RuntimeException ignored){}}}
 @Override public void onCallRemoved(Call c){Call.Callback cb=tracked.remove(c);if(cb!=null)c.unregisterCallback(cb);active=!tracked.isEmpty();refresh();super.onCallRemoved(c);}
 @Override public void onCallAudioStateChanged(CallAudioState state){super.onCallAudioStateChanged(state);CarrierCallActivity.refreshCurrent();}
 @Override public void onDestroy(){for(Map.Entry<Call,Call.Callback> e:tracked.entrySet())e.getKey().unregisterCallback(e.getValue());tracked.clear();if(instance==this){active=false;instance=null;}getSystemService(NotificationManager.class).cancel(NOTICE);CarrierCallActivity.refreshCurrent();super.onDestroy();}
 PendingIntent action(String action,int request,Call c){return PendingIntent.getBroadcast(this,request,new Intent(this,CarrierCallAction.class).setAction(action).putExtra("call",System.identityHashCode(c)),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 void refresh(){CarrierCallActivity.refreshCurrent();Call c=focus();NotificationManager nm=getSystemService(NotificationManager.class);if(c==null){nm.cancel(NOTICE);return;}boolean ringing=c.getDetails().getState()==Call.STATE_RINGING;PendingIntent screen=PendingIntent.getActivity(this,7341,new Intent(this,CarrierCallActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);Person who=new Person.Builder().setName(number(c)).setImportant(true).build();Notification.Builder b=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.iris_icon).setContentIntent(screen).setCategory(Notification.CATEGORY_CALL).setOngoing(true).setVisibility(Notification.VISIBILITY_PRIVATE).setOnlyAlertOnce(!ringing);if(ringing){b.setStyle(Notification.CallStyle.forIncomingCall(who,action("decline",1,c),action("answer",2,c)));if(Build.VERSION.SDK_INT<34||nm.canUseFullScreenIntent())b.setFullScreenIntent(screen,true);}else b.setStyle(Notification.CallStyle.forOngoingCall(who,action("end",3,c)));try{nm.notify(NOTICE,b.build());}catch(SecurityException ignored){}}
}

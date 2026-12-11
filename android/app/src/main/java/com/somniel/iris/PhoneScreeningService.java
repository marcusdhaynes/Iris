package com.somniel.iris;
import android.telecom.Call;
import android.telecom.CallScreeningService;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import java.util.concurrent.atomic.AtomicBoolean;

public final class PhoneScreeningService extends CallScreeningService {
 @Override public void onScreenCall(Call.Details details){
  if(details.getCallDirection()!=Call.Details.DIRECTION_INCOMING)return;
  AtomicBoolean answered=new AtomicBoolean();Handler h=new Handler(Looper.getMainLooper());
  Runnable allow=()->{if(answered.compareAndSet(false,true))respondToCall(details,new CallResponse.Builder().build());};h.postDelayed(allow,3000);
  new Thread(()->{boolean block=false;try{if(details.getHandle()!=null&&"tel".equals(details.getHandle().getScheme())){String n=PhoneReputation.number(details.getHandle().getSchemeSpecificPart());SharedPreferences p=PhoneReputation.prefs(this);if(!n.isEmpty()){try(PhoneReputation db=new PhoneReputation(this)){block=db.shouldBlock(n,p);}p.edit().putString("last",n).putBoolean("lastBlocked",block).apply();}}}catch(Exception ignored){}final boolean decision=block;h.post(()->{if(answered.compareAndSet(false,true)){h.removeCallbacks(allow);respondToCall(details,new CallResponse.Builder().setDisallowCall(decision).setRejectCall(decision).setSkipCallLog(false).setSkipNotification(false).build());}});},"iris-phone-screen").start();
 }
}

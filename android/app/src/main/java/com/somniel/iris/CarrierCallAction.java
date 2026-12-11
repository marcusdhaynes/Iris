package com.somniel.iris;
import android.content.*;
import android.telecom.*;
public final class CarrierCallAction extends BroadcastReceiver {
 @Override public void onReceive(Context context,Intent intent){int id=intent.getIntExtra("call",0);for(Call c:CarrierCallService.calls())if(System.identityHashCode(c)==id){int state=c.getDetails().getState();String a=intent.getAction();if("answer".equals(a)&&state==Call.STATE_RINGING)c.answer(VideoProfile.STATE_AUDIO_ONLY);else if("decline".equals(a)&&state==Call.STATE_RINGING)c.reject(false,null);else if("end".equals(a)&&state!=Call.STATE_RINGING)c.disconnect();break;}}
}

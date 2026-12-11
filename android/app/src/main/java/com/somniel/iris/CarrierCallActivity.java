package com.somniel.iris;
import android.app.Activity;
import android.os.Bundle;
import android.telecom.*;
import android.widget.*;
import java.util.List;
public final class CarrierCallActivity extends Activity {
 static CarrierCallActivity current;
 @Override public void onCreate(Bundle b){super.onCreate(b);setShowWhenLocked(true);setTurnScreenOn(true);current=this;render();}
 @Override protected void onResume(){super.onResume();current=this;render();}
 @Override protected void onDestroy(){if(current==this)current=null;super.onDestroy();}
 static void refreshCurrent(){CarrierCallActivity a=current;if(a!=null)a.runOnUiThread(a::render);}
 void render(){if(isFinishing())return;List<Call> calls=CarrierCallService.calls();if(calls.isEmpty()){finish();return;}LinearLayout l=DefaultAppsActivity.panel(this);l.addView(DefaultAppsActivity.text(this,"Iris · Cellular call",24));for(Call c:calls){int state=c.getDetails().getState();l.addView(DefaultAppsActivity.text(this,CarrierCallService.number(c),26));l.addView(DefaultAppsActivity.text(this,state==Call.STATE_RINGING?"Incoming call":state==Call.STATE_ACTIVE?"Connected":state==Call.STATE_HOLDING?"On hold":"Connecting…",15));if(state==Call.STATE_RINGING){l.addView(DefaultAppsActivity.button(this,"Answer",()->c.answer(VideoProfile.STATE_AUDIO_ONLY)));l.addView(DefaultAppsActivity.button(this,"Decline",()->c.reject(false,null)));}else{l.addView(DefaultAppsActivity.button(this,"End call",c::disconnect));if(c.getDetails().can(Call.Details.CAPABILITY_HOLD))l.addView(DefaultAppsActivity.button(this,state==Call.STATE_HOLDING?"Resume":"Hold",()->{if(c.getDetails().getState()==Call.STATE_HOLDING)c.unhold();else c.hold();}));if(state==Call.STATE_ACTIVE){CarrierCallService s=CarrierCallService.instance;if(s!=null){CallAudioState audio=s.getCallAudioState();l.addView(DefaultAppsActivity.button(this,audio!=null&&audio.isMuted()?"Unmute":"Mute",()->{CallAudioState v=s.getCallAudioState();if(v!=null)s.setMuted(!v.isMuted());}));l.addView(DefaultAppsActivity.button(this,"Speaker / earpiece",()->{CallAudioState v=s.getCallAudioState();if(v!=null)s.setAudioRoute(v.getRoute()==CallAudioState.ROUTE_SPEAKER?CallAudioState.ROUTE_WIRED_OR_EARPIECE:CallAudioState.ROUTE_SPEAKER);}));}String[] digits={"1","2","3","4","5","6","7","8","9","*","0","#"};for(int r=0;r<4;r++){LinearLayout row=new LinearLayout(this);for(int k=0;k<3;k++){String digit=digits[r*3+k];Button b=DefaultAppsActivity.button(this,digit,()->{c.playDtmfTone(digit.charAt(0));new android.os.Handler(getMainLooper()).postDelayed(c::stopDtmfTone,150);});row.addView(b,new LinearLayout.LayoutParams(0,-2,1));}l.addView(row);}}}}DefaultAppsActivity.show(this,l);}
}

package com.somniel.sur.iris;
// window.IrisNative bridge. Exposed ONLY while the sur origin is loaded
// (MainActivity removes it on any off-origin navigation, e.g. OAuth), so
// remote pages never see it. All methods are handoff/native-UI only:
// no carrier dialing, no recording, no message sending.
import android.app.*; import android.content.*; import android.media.*;
import android.net.Uri; import android.os.*; import android.webkit.JavascriptInterface;
import org.json.*;
public class IrisBridge {
  private final MainActivity a; private android.media.Ringtone ring;
  IrisBridge(MainActivity a){ this.a=a; }
  @JavascriptInterface public String platform(){ return "android-sur"; }
  /** tel:/sms: HANDOFF to the system dialer/messaging app (user confirms there). */
  @JavascriptInterface public boolean handoff(String uri){
    if(uri==null||!(uri.startsWith("tel:")||uri.startsWith("sms:")||uri.startsWith("smsto:")||uri.startsWith("mailto:"))) return false;
    try{ Intent i=new Intent(uri.startsWith("tel:")?Intent.ACTION_DIAL:Intent.ACTION_SENDTO,Uri.parse(uri));
      a.startActivity(i); return true; }catch(Exception e){ return false; } }
  @JavascriptInterface public void notify(String title,String body,int id){
    a.runOnUiThread(()->a.showNotification(title,body,id,false)); }
  @JavascriptInterface public void incomingCall(String who){
    a.runOnUiThread(()->{ a.showNotification("Incoming Iris call",who!=null?who:"",99,true);
      Vibrator v=(Vibrator)a.getSystemService(Context.VIBRATOR_SERVICE);
      if(v!=null) v.vibrate(VibrationEffect.createWaveform(new long[]{0,600,400,600},-1));
      try{ ring=android.media.RingtoneManager.getRingtone(a,
        android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_RINGTONE));
        if(ring!=null) ring.play(); }catch(Exception ignored){} }); }
  @JavascriptInterface public void stopRinging(){
    a.runOnUiThread(()->{ if(ring!=null) ring.stop();
      Vibrator v=(Vibrator)a.getSystemService(Context.VIBRATOR_SERVICE); if(v!=null) v.cancel();
      ((NotificationManager)a.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(99); }); }
  /** Call lifecycle: foreground service + communication audio mode + wakelock-ish keep-screen-on. */
  @JavascriptInterface public void callStarted(String who){
    a.runOnUiThread(()->{ Intent i=new Intent(a,CallService.class).putExtra("who",who);
      if(Build.VERSION.SDK_INT>=26) a.startForegroundService(i); else a.startService(i);
      AudioManager am=(AudioManager)a.getSystemService(Context.AUDIO_SERVICE);
      am.setMode(AudioManager.MODE_IN_COMMUNICATION);
      a.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }); }
  @JavascriptInterface public void callEnded(){
    a.runOnUiThread(()->{ a.stopService(new Intent(a,CallService.class));
      AudioManager am=(AudioManager)a.getSystemService(Context.AUDIO_SERVICE);
      am.setMode(AudioManager.MODE_NORMAL);
      if(Build.VERSION.SDK_INT>=31) am.clearCommunicationDevice();
      else { am.stopBluetoothSco(); am.setBluetoothScoOn(false); am.setSpeakerphoneOn(false); }
      a.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }); }
  /** Audio routing: speaker|earpiece|bluetooth|wired. API31+ communication
      device API; older = speakerphone/SCO toggles. Returns route applied. */
  @JavascriptInterface public String setAudioRoute(String route){
    AudioManager am=(AudioManager)a.getSystemService(Context.AUDIO_SERVICE);
    try{
      if(Build.VERSION.SDK_INT>=31){
        int want=route.equals("speaker")?AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
          :route.equals("bluetooth")?AudioDeviceInfo.TYPE_BLUETOOTH_SCO
          :route.equals("wired")?AudioDeviceInfo.TYPE_WIRED_HEADSET
          :AudioDeviceInfo.TYPE_BUILTIN_EARPIECE;
        for(AudioDeviceInfo d:am.getAvailableCommunicationDevices())
          if(d.getType()==want&&am.setCommunicationDevice(d)) return route;
        return "unavailable:"+route;
      }
      if(route.equals("speaker")){ am.stopBluetoothSco(); am.setSpeakerphoneOn(true); }
      else if(route.equals("bluetooth")){ am.setSpeakerphoneOn(false);
        am.startBluetoothSco(); am.setBluetoothScoOn(true); }
      else { am.stopBluetoothSco(); am.setBluetoothScoOn(false); am.setSpeakerphoneOn(false); }
      return route;
    }catch(Exception e){ return "error"; } }
  @JavascriptInterface public String audioRoutes(){
    AudioManager am=(AudioManager)a.getSystemService(Context.AUDIO_SERVICE);
    JSONArray out=new JSONArray();
    try{ if(Build.VERSION.SDK_INT>=31)
        for(AudioDeviceInfo d:am.getAvailableCommunicationDevices()) out.put(d.getType());
      else { out.put("speaker"); out.put("earpiece"); if(am.isBluetoothScoAvailableOffCall()) out.put("bluetooth"); }
    }catch(Exception ignored){}
    return out.toString(); }
  @JavascriptInterface public void requestPermissions(){ a.runOnUiThread(a::requestCallPermissions); }
}

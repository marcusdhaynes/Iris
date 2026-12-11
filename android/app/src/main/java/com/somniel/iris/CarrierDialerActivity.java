package com.somniel.iris;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.telecom.TelecomManager;
import android.text.InputType;
import android.widget.*;

public final class CarrierDialerActivity extends Activity {
 EditText number; TextView status;
 @Override public void onCreate(Bundle savedState){super.onCreate(savedState);LinearLayout l=DefaultAppsActivity.panel(this);l.addView(DefaultAppsActivity.text(this,"Iris · Phone",26));number=new EditText(this);number.setSingleLine(true);number.setInputType(InputType.TYPE_CLASS_PHONE);number.setHint("Phone number");number.setContentDescription("Phone number");l.addView(number);String[] keys={"1","2","3","4","5","6","7","8","9","*","0","#"};for(int r=0;r<4;r++){LinearLayout row=new LinearLayout(this);for(int c=0;c<3;c++){String key=keys[r*3+c];Button b=DefaultAppsActivity.button(this,key,()->number.append(key));row.addView(b,new LinearLayout.LayoutParams(0,-2,1));}l.addView(row);}l.addView(DefaultAppsActivity.button(this,"Call with SIM",this::place));l.addView(DefaultAppsActivity.button(this,"Text with existing messaging app",this::text));l.addView(DefaultAppsActivity.button(this,"Open Iris internet calling and messages",()->{startActivity(new Intent(this,MainActivity.class));finish();}));l.addView(DefaultAppsActivity.button(this,"Default apps",()->startActivity(new Intent(this,DefaultAppsActivity.class))));status=DefaultAppsActivity.text(this,"Cellular calls use your mobile plan.",14);l.addView(status);DefaultAppsActivity.show(this,l);read(getIntent());}
 @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);read(i);}
 void read(Intent i){if(i==null||number==null)return;Uri u=i.getData();if(u!=null&&"tel".equals(u.getScheme())){String n=u.getSchemeSpecificPart();if(n!=null&&n.length()<=80)number.setText(n);}}
 static String clean(String n){return n.replaceAll("[\\s().-]","");}
 String validated(){String n=clean(number.getText().toString());if(!n.matches("\\+?[0-9*#]{1,40}")){status.setText("Enter a valid phone number.");return null;}return n;}
 void place(){String n=validated();if(n==null)return;if(!DefaultAppsActivity.dialer(this)){status.setText("Choose Iris as default Phone app first.");DefaultAppsActivity.requestDialer(this);return;}if(checkSelfPermission(Manifest.permission.CALL_PHONE)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.CALL_PHONE},422);status.setText("Allow phone calls, then tap Call again.");return;}try{TelecomManager t=getSystemService(TelecomManager.class);if(t==null)throw new IllegalStateException();t.placeCall(Uri.fromParts("tel",n,null),new Bundle());status.setText("Calling through Android Telecom…");}catch(RuntimeException e){status.setText("Android could not place the call. Check SIM and phone permissions.");}}
 void text(){String n=validated();if(n==null)return;try{startActivity(new Intent(Intent.ACTION_SENDTO,Uri.fromParts("smsto",n,null)));}catch(RuntimeException e){status.setText("No SMS application is available.");}}
}

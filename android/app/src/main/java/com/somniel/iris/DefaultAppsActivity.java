package com.somniel.iris;

import android.Manifest;
import android.app.Activity;
import android.app.role.RoleManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.widget.*;

public final class DefaultAppsActivity extends Activity {
 static final int DIALER_REQUEST=420, NOTIFICATIONS_REQUEST=421;
 static boolean dialer(Activity a){RoleManager r=a.getSystemService(RoleManager.class);return r!=null&&r.isRoleAvailable(RoleManager.ROLE_DIALER)&&r.isRoleHeld(RoleManager.ROLE_DIALER);}
 static void requestDialer(Activity a){RoleManager r=a.getSystemService(RoleManager.class);if(r!=null&&r.isRoleAvailable(RoleManager.ROLE_DIALER)&&!r.isRoleHeld(RoleManager.ROLE_DIALER))a.startActivityForResult(r.createRequestRoleIntent(RoleManager.ROLE_DIALER),DIALER_REQUEST);}
 static LinearLayout panel(Activity a){LinearLayout l=new LinearLayout(a);l.setOrientation(LinearLayout.VERTICAL);l.setPadding(24,30,24,24);l.setBackgroundColor(0xff171522);return l;}
 static TextView text(Activity a,String s,int size){TextView t=new TextView(a);t.setText(s);t.setTextSize(size);t.setTextColor(0xfff7f3ff);t.setPadding(6,10,6,10);return t;}
 static Button button(Activity a,String s,Runnable action){Button b=new Button(a);b.setText(s);b.setAllCaps(false);b.setOnClickListener(v->action.run());return b;}
 static void show(Activity a,LinearLayout l){ScrollView v=new ScrollView(a);v.setVerticalScrollBarEnabled(false);v.addView(l);a.setContentView(v);}
 @Override public void onCreate(Bundle b){super.onCreate(b);}
 @Override protected void onResume(){super.onResume();render();}
 void render(){LinearLayout l=panel(this);l.addView(text(this,"Default apps",26));l.addView(text(this,dialer(this)?"Iris is your default Phone app.":"Set Iris as your default Phone app for cellular calls.",16));l.addView(button(this,dialer(this)?"Open cellular dialer":"Set as default Phone app",()->{if(dialer(this))startActivity(new Intent(this,CarrierDialerActivity.class));else requestDialer(this);}));
 if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)l.addView(button(this,"Allow incoming call notifications",()->requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFICATIONS_REQUEST)));
 if(Build.VERSION.SDK_INT>=34&&!getSystemService(android.app.NotificationManager.class).canUseFullScreenIntent())l.addView(button(this,"Allow full-screen incoming calls",()->startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,android.net.Uri.parse("package:"+getPackageName())))));
 l.addView(text(this,"SMS and MMS: keep your existing default messaging app for now. Iris internet messaging is unchanged.",15));l.addView(button(this,"Android default app settings",()->startActivity(new Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS))));l.addView(button(this,"Back to Iris",this::finish));show(this,l);}
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==DIALER_REQUEST&&result==RESULT_OK&&Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTIFICATIONS_REQUEST);}
}

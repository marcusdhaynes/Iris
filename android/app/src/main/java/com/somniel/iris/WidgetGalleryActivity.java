package com.somniel.iris;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.os.Bundle;
import android.widget.*;

public final class WidgetGalleryActivity extends Activity {
 @Override public void onCreate(Bundle b){super.onCreate(b);LinearLayout l=DefaultAppsActivity.panel(this);l.addView(DefaultAppsActivity.text(this,"Home Screen Widgets",26));l.addView(DefaultAppsActivity.text(this,"Choose a widget or shortcut. Your launcher will ask you to confirm placement. You can also add Iris widgets from its widget picker.",15));l.addView(DefaultAppsActivity.button(this,"Add Quick Actions Panel",()->pinWidget("panel")));l.addView(DefaultAppsActivity.button(this,"Add Capture Panel",()->pinWidget("capture")));
 for(String a:IrisWidgets.ACTIONS){l.addView(DefaultAppsActivity.text(this,getString(IrisWidgets.label(a)),16));LinearLayout row=new LinearLayout(this);row.addView(DefaultAppsActivity.button(this,"Add Widget",()->pinWidget(a)),new LinearLayout.LayoutParams(0,-2,1));row.addView(DefaultAppsActivity.button(this,"Add Shortcut",()->pinShortcut(a)),new LinearLayout.LayoutParams(0,-2,1));l.addView(row);}l.addView(DefaultAppsActivity.button(this,"Back To Iris",this::finish));DefaultAppsActivity.show(this,l);}
 void hint(){Toast.makeText(this,"Use your launcher's home screen widget or shortcut picker.",Toast.LENGTH_LONG).show();}
 void pinWidget(String a){try{AppWidgetManager m=AppWidgetManager.getInstance(this);if(!m.isRequestPinAppWidgetSupported()){hint();return;}Bundle opts=new Bundle();opts.putParcelable(AppWidgetManager.EXTRA_APPWIDGET_PREVIEW,IrisWidgets.views(this,a));if(!m.requestPinAppWidget(new ComponentName(this,IrisWidgets.provider(a)),opts,null))hint();}catch(RuntimeException e){hint();}}
 void pinShortcut(String a){try{ShortcutManager m=getSystemService(ShortcutManager.class);if(m==null||!m.isRequestPinShortcutSupported()){hint();return;}ShortcutInfo i=new ShortcutInfo.Builder(this,"iris-pin-"+a).setShortLabel(getString(IrisWidgets.label(a))).setIcon(Icon.createWithResource(this,IrisWidgets.icon(a))).setIntent(IrisWidgets.intent(this,a)).build();if(!m.requestPinShortcut(i,null))hint();}catch(RuntimeException e){hint();}}
}

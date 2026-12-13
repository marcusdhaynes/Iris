package com.somniel.iris;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import java.util.Arrays;

public class IrisWidgets extends AppWidgetProvider {
 static final String ACTION="com.somniel.iris.QUICK";
 static final String[] ACTIONS={"call","video","message","photo","clip","voice","chats","missed","cellular","settings"};
 static boolean valid(String action){return Arrays.asList(ACTIONS).contains(action);}
 static String parse(Intent i){if(i==null||!ACTION.equals(i.getAction()))return null;Uri u=i.getData();if(u==null||!"com.somniel.iris".equals(u.getScheme())||!"quick".equals(u.getHost())||u.getQuery()!=null||u.getFragment()!=null||u.getPathSegments().size()!=1)return null;String a=u.getLastPathSegment();return valid(a)||a.matches("(?:call|video|message|photo|clip|voice|chats|missed|cellular|settings)-slot[1-3]")?a:null;}
 static Intent intent(Context c,String a){return new Intent(c,MainActivity.class).setAction(ACTION).setData(Uri.parse("com.somniel.iris://quick/"+a)).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);}
 static PendingIntent click(Context c,String a){return PendingIntent.getActivity(c,a.hashCode(),intent(c,a),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 static int label(String a){switch(a){case "call":return R.string.widget_call;case "video":return R.string.widget_video;case "message":return R.string.widget_message;case "photo":return R.string.widget_photo;case "clip":return R.string.widget_clip;case "voice":return R.string.widget_voice;case "chats":return R.string.widget_chats;case "missed":return R.string.widget_missed;case "cellular":return R.string.widget_cellular;case "settings":return R.string.widget_settings;case "capture":return R.string.widget_capture;default:return R.string.widget_panel;}}
 static int icon(String a){switch(a){case "call":return R.drawable.widget_call;case "video":return R.drawable.widget_video;case "message":return R.drawable.widget_message;case "photo":return R.drawable.widget_photo;case "clip":return R.drawable.widget_clip;case "voice":return R.drawable.widget_voice;case "chats":return R.drawable.widget_chats;case "missed":return R.drawable.widget_missed;case "cellular":return R.drawable.widget_cellular;case "settings":return R.drawable.widget_settings;default:return R.drawable.iris_icon;}}
 static Class<? extends IrisWidgets> provider(String a){switch(a){case "call":return Call.class;case "video":return Video.class;case "message":return Message.class;case "photo":return Photo.class;case "clip":return Clip.class;case "voice":return Voice.class;case "chats":return Chats.class;case "missed":return Missed.class;case "cellular":return Cellular.class;case "settings":return Settings.class;case "panel":return Panel.class;case "capture":return Capture.class;default:return Panel.class;}}
 String kind(){return "panel";}
 @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){for(int id:ids)m.updateAppWidget(id,views(c,kind()));}
 static RemoteViews views(Context c,String a){
  if("panel".equals(a)||"capture".equals(a)){
   RemoteViews v=new RemoteViews(c.getPackageName(),"panel".equals(a)?R.layout.widget_panel:R.layout.widget_capture);
   if("panel".equals(a)){v.setOnClickPendingIntent(R.id.tile_call,click(c,"call"));v.setOnClickPendingIntent(R.id.tile_video,click(c,"video"));v.setOnClickPendingIntent(R.id.tile_message,click(c,"message"));v.setOnClickPendingIntent(R.id.tile_chats,click(c,"chats"));v.setOnClickPendingIntent(R.id.tile_photo,click(c,"photo"));v.setOnClickPendingIntent(R.id.tile_clip,click(c,"clip"));v.setOnClickPendingIntent(R.id.tile_voice,click(c,"voice"));v.setOnClickPendingIntent(R.id.tile_missed,click(c,"missed"));}
   else{v.setOnClickPendingIntent(R.id.tile_photo,click(c,"photo"));v.setOnClickPendingIntent(R.id.tile_clip,click(c,"clip"));v.setOnClickPendingIntent(R.id.tile_voice,click(c,"voice"));v.setOnClickPendingIntent(R.id.tile_message,click(c,"message"));}
   bindSpeed(c,v,"call");return v;
  }
  RemoteViews v=new RemoteViews(c.getPackageName(),c.getResources().getIdentifier("widget_preview_"+a,"layout",c.getPackageName()));v.setTextViewText(R.id.widget_label,c.getString(label(a)));v.setImageViewResource(R.id.widget_icon,icon(a));v.setContentDescription(R.id.widget_main,c.getString(label(a)));v.setOnClickPendingIntent(R.id.widget_main,click(c,a));bindSpeed(c,v,a);return v;
 }
 static void bindSpeed(Context c,RemoteViews v,String a){String kind=Arrays.asList("call","video","message","photo","clip","voice","chats").contains(a)?a:"call";int[] ids={R.id.widget_speed_1,R.id.widget_speed_2,R.id.widget_speed_3};for(int n=0;n<3;n++)v.setOnClickPendingIntent(ids[n],click(c,kind+"-slot"+(n+1)));}
 public static final class Call extends IrisWidgets {@Override String kind(){return "call";}}
 public static final class Video extends IrisWidgets {@Override String kind(){return "video";}}
 public static final class Message extends IrisWidgets {@Override String kind(){return "message";}}
 public static final class Photo extends IrisWidgets {@Override String kind(){return "photo";}}
 public static final class Clip extends IrisWidgets {@Override String kind(){return "clip";}}
 public static final class Voice extends IrisWidgets {@Override String kind(){return "voice";}}
 public static final class Chats extends IrisWidgets {@Override String kind(){return "chats";}}
 public static final class Missed extends IrisWidgets {@Override String kind(){return "missed";}}
 public static final class Cellular extends IrisWidgets {@Override String kind(){return "cellular";}}
 public static final class Settings extends IrisWidgets {@Override String kind(){return "settings";}}
 public static final class Panel extends IrisWidgets {@Override String kind(){return "panel";}}
 public static final class Capture extends IrisWidgets {@Override String kind(){return "capture";}}
}

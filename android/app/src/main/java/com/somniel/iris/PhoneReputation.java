package com.somniel.iris;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import java.util.Locale;

final class PhoneReputation extends SQLiteOpenHelper {
 static final String PREF="iris.phone.screening";
 static final int SCAM=1,DEBT=2,ROBO=4,SALES=8,OTHER=16;
 static final long MAX_AGE=7L*24*60*60*1000;
 PhoneReputation(Context c){super(c,"iris-phone-reputation.db",null,1);setWriteAheadLoggingEnabled(true);}
 public void onCreate(SQLiteDatabase d){d.execSQL("CREATE TABLE reports(source TEXT NOT NULL, number TEXT NOT NULL, category INTEGER NOT NULL, hits INTEGER NOT NULL, PRIMARY KEY(source,number,category))");d.execSQL("CREATE INDEX report_number ON reports(number)");d.execSQL("CREATE TABLE refreshed(source TEXT PRIMARY KEY, time INTEGER NOT NULL)");}
 public void onUpgrade(SQLiteDatabase d,int from,int to){}
 static String number(String raw){if(raw==null)return "";String s=raw.trim();if(!s.matches("[+0-9 ().-]{10,24}"))return "";String d=s.replaceAll("[^0-9]","");if(d.length()==11&&d.startsWith("1"))d=d.substring(1);if(s.startsWith("+")&&!s.startsWith("+1"))return "";return d.matches("[2-9][0-9]{2}[2-9][0-9]{6}")?"+1"+d:"";}
 static int category(String subject, String robo){String s=subject==null?"":subject.toLowerCase(Locale.ROOT);if(s.contains("debt collection")||s.contains("bill collection")||s.contains("debt collector"))return DEBT;if(s.contains("imposter")||s.contains("impostor")||s.contains("scam")||s.contains("fraud")||s.contains("lotteries")||s.contains("technical support")||s.contains("prizes & sweepstakes"))return SCAM;if(s.contains("telemarket")||s.contains("sales")||s.contains("advertis")||s.contains("debt reduction")||s.contains("debt relief")||s.contains("warranty"))return SALES;if("Y".equalsIgnoreCase(robo)||"true".equalsIgnoreCase(robo)||s.contains("robocall"))return ROBO;return OTHER;}
 static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREF,0);}
 static boolean enabled(SharedPreferences p,int category){return p.getBoolean("cat"+category,false);}
 int hits(String n,int cat){try(Cursor c=getReadableDatabase().rawQuery("SELECT COALESCE(SUM(hits),0) FROM reports JOIN refreshed USING(source) WHERE number=? AND category=? AND time>=?",new String[]{n,String.valueOf(cat),String.valueOf(System.currentTimeMillis()-MAX_AGE)})){return c.moveToFirst()?c.getInt(0):0;}}
 boolean shouldBlock(String n,SharedPreferences p){if(n.isEmpty()||p.getBoolean("allow:"+n,false))return false;if(p.getBoolean("block:"+n,false))return true;for(int cat:new int[]{SCAM,DEBT,ROBO,SALES,OTHER})if(enabled(p,cat)&&hits(n,cat)>=3)return true;return false;}
 static String label(int cat){switch(cat){case SCAM:return "Suspected scams / impersonators";case DEBT:return "Reported debt / bill collection";case ROBO:return "Reported robocalls";case SALES:return "Reported telemarketing / sales";default:return "Other unwanted-call reports";}}
 long refreshed(String source){try(Cursor c=getReadableDatabase().rawQuery("SELECT time FROM refreshed WHERE source=?",new String[]{source})){return c.moveToFirst()?c.getLong(0):0;}}
}

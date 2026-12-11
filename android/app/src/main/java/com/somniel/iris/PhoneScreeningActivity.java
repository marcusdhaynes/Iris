package com.somniel.iris;
import android.app.Activity;
import android.app.role.RoleManager;
import android.os.Bundle;
import android.content.SharedPreferences;
import android.widget.*;
import android.view.ViewGroup;
import java.text.DateFormat;
import java.util.Date;
import java.util.TreeSet;

public final class PhoneScreeningActivity extends Activity {
 LinearLayout list;TextView status;SharedPreferences p;
 @Override public void onCreate(Bundle b){super.onCreate(b);p=PhoneReputation.prefs(this);render();}
 @Override public void onResume(){super.onResume();if(p!=null)render();}
 void text(String s){TextView t=new TextView(this);t.setText(s);t.setTextSize(16);t.setPadding(0,10,0,10);list.addView(t);}
 void button(String label,Runnable run){Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setOnClickListener(v->run.run());list.addView(b);}
 void render(){ScrollView scroll=new ScrollView(this);list=new LinearLayout(this);list.setOrientation(LinearLayout.VERTICAL);int pad=(int)(18*getResources().getDisplayMetrics().density);list.setPadding(pad,pad,pad,pad);scroll.addView(list);setContentView(scroll);text("Iris · Phone Screening");RoleManager role=getSystemService(RoleManager.class);boolean available=role!=null&&role.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING);boolean active=available&&role.isRoleHeld(RoleManager.ROLE_CALL_SCREENING);text(active?"Android call screening is enabled.":"Enable Android call screening to screen incoming carrier calls.");if(available&&!active)button("Enable Call Screening",()->{try{startActivityForResult(role.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING),83);}catch(Exception e){Toast.makeText(this,"Screening role unavailable",Toast.LENGTH_LONG).show();}});
 text("Public complaint reports are unverified and caller ID can be spoofed. Categories are off by default; each requires at least three matching recent reports. Saved contacts are handled by Android and not screened by Iris.");for(int cat:new int[]{1,2,4,8,16}){Switch s=new Switch(this);s.setText(PhoneReputation.label(cat));s.setChecked(PhoneReputation.enabled(p,cat));s.setOnCheckedChangeListener((v,on)->p.edit().putBoolean("cat"+cat,on).apply());list.addView(s);}
 text("Databases · FTC and FCC");status=new TextView(this);list.addView(status);new Thread(()->{String msg;try(PhoneReputation db=new PhoneReputation(this)){msg="FTC: "+date(db.refreshed("FTC"))+"\nFCC: "+date(db.refreshed("FCC"));}catch(Exception e){msg="Database unavailable";}String value=msg;runOnUiThread(()->{if(!isFinishing())status.setText(value);});}).start();button("Refresh Databases",()->{ReputationRefreshJob.schedule(this,true);Toast.makeText(this,"Database refresh requested. Reopen this screen to check timestamps.",Toast.LENGTH_LONG).show();});if(active){boolean first=!p.getBoolean("initialRefreshRequested",false);ReputationRefreshJob.schedule(this,first);if(first)p.edit().putBoolean("initialRefreshRequested",true).apply();}
 text("Whitelist · always allow");EditText number=new EditText(this);number.setHint("+1 phone number");number.setInputType(android.text.InputType.TYPE_CLASS_PHONE);list.addView(number);button("Whitelist Number",()->change(number.getText().toString(),true));button("Block Number",()->change(number.getText().toString(),false));String last=p.getString("last","");if(!last.isEmpty()){text("Last screened: "+last+(p.getBoolean("lastBlocked",false)?" · Blocked":" · Allowed"));button("Whitelist Last Caller",()->change(last,true));button("Block Last Caller",()->change(last,false));}for(String k:new TreeSet<>(p.getAll().keySet()))if(k.startsWith("allow:")&&p.getBoolean(k,false))button("Remove from whitelist: "+k.substring(6),()->{p.edit().remove(k).apply();render();});text("Manual blocklist");for(String k:new TreeSet<>(p.getAll().keySet()))if(k.startsWith("block:")&&p.getBoolean(k,false))button("Unblock: "+k.substring(6),()->{p.edit().remove(k).apply();render();});button("Back to Iris",this::finish);}
 String date(long t){return t==0?"Not downloaded":DateFormat.getDateTimeInstance().format(new Date(t))+(System.currentTimeMillis()-t>PhoneReputation.MAX_AGE?" (stale — ignored)":"");}
 void change(String raw,boolean allow){String n=PhoneReputation.number(raw);if(n.isEmpty()){Toast.makeText(this,"Enter a valid U.S./Canada-format phone number",Toast.LENGTH_LONG).show();return;}p.edit().putBoolean((allow?"allow:":"block:")+n,true).remove((allow?"block:":"allow:")+n).apply();render();}
}

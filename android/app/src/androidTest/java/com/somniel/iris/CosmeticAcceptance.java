package com.somniel.iris;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.SystemClock;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/** Disposable Android instrumentation only. No providers, contacts, SMS, real calls or permission grants. */
public final class CosmeticAcceptance extends Instrumentation {
 private Bundle args;
 private static final String MARK="iris-sur-v2-emulator-only",VALUE="synthetic-preserve-123";
 @Override public void onCreate(Bundle b){args=b;super.onCreate(b);start();}
 @Override public void onStart(){
  Bundle result=new Bundle();
  try{accept();result.putString("stream","\nPASS iris cosmetic emulator: "+args.getString("phase")+"\n");finish(Activity.RESULT_OK,result);}
  catch(Throwable t){result.putString("stream","\nFAIL iris cosmetic emulator: "+android.util.Log.getStackTraceString(t)+"\n");finish(Activity.RESULT_CANCELED,result);}
 }
 private static void ok(boolean b,String msg){if(!b)throw new AssertionError(msg);}
 private SharedPreferences state(){return getTargetContext().getSharedPreferences("iris-sur-v2-cosmetic",Context.MODE_PRIVATE);}
 private String eval(MainActivity a,String js)throws Exception{
  CountDownLatch done=new CountDownLatch(1);AtomicReference<String> value=new AtomicReference<>();
  runOnMainSync(()->a.web.evaluateJavascript(js,v->{value.set(v);done.countDown();}));
  ok(done.await(8,TimeUnit.SECONDS),"WebView callback timeout");return value.get();
 }
 private void waitDom(MainActivity a)throws Exception{
  for(int n=0;n<30;n++){if("true".equals(eval(a,"location.pathname==='/Iris/index.html'&&!!document.querySelector('header.mast > .brand > img')")))return;SystemClock.sleep(500);}
  throw new AssertionError("real factory WebView did not load");
 }
 private MainActivity launch()throws Exception{
  Intent i=new Intent(getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  MainActivity a=(MainActivity)startActivitySync(i);waitDom(a);return a;
 }
 private void waitIdle(MainActivity a)throws Exception{
  for(int n=0;n<90;n++){if(a.ready&&a.foreground&&!Updater.busy.get()&&!Updater.callBusy())return;SystemClock.sleep(500);}
  throw new AssertionError("factory did not become ready or existing updater not idle");
 }
 private void stage(SharedPreferences p,int slot){
  String m=args.getString("manifest"+slot),o=args.getString("object"+slot);
  ok(m!=null&&o!=null,"disposable fixture required");
  ok(p.edit().putString("pendingM",m).putString("pendingO",o).putLong("lastCheck",System.currentTimeMillis()).commit(),"stage");
 }
 private boolean filter(MainActivity a,int radius)throws Exception{
  return "true".equals(eval(a,"(()=>{const n=document.querySelector('header.mast > .brand > img');return !!n&&n.style.filter!==''&&getComputedStyle(n).filter.includes('"+radius+"px')&&getComputedStyle(n).filter.includes('189, 147, 249');})()"));
 }
 private void verifyPaint(MainActivity a,int radius)throws Exception{
  waitIdle(a);
  for(int n=0;n<40;n++){if(filter(a,radius))return;SystemClock.sleep(300);}
  throw new AssertionError("verified cosmetic not painted in actual WebView radius "+radius);
 }
 private void verifyUser(MainActivity a)throws Exception{
  ok(VALUE.equals(a.getPreferences(Context.MODE_PRIVATE).getString(MARK,"")),"native synthetic preference lost");
  ok(("\""+VALUE+"\"").equals(eval(a,"localStorage.getItem('"+MARK+"')")),"WebView synthetic localStorage lost");
 }
 private void gated(MainActivity a,SharedPreferences p,String label,Runnable enable,Runnable disable){
  runOnMainSync(()->{enable.run();try{ok(p.edit().putLong("lastCheck",0).commit(),"clear synthetic eligibility clock");ok(!a.cosmetics.shouldQueue(),label+" queued");a.cosmetics.check();ok(p.getLong("lastCheck",0)==0,label+" attempted transfer");}finally{ok(p.edit().putLong("lastCheck",System.currentTimeMillis()).commit(),"restore synthetic throttle");disable.run();}});
 }
 private void accept()throws Exception{
  String phase=args.getString("phase");SharedPreferences p=state();
  if("seed".equals(phase))p.edit().putLong("lastCheck",System.currentTimeMillis()).commit();
  MainActivity a=launch();
  long installed=getTargetContext().getPackageManager().getPackageInfo("com.somniel.iris",0).getLongVersionCode();
  switch(phase){
   case "seed":
    ok(installed==998,"baseline disposable code");waitIdle(a);
    ok(a.getPreferences(Context.MODE_PRIVATE).edit().putString(MARK,VALUE).commit(),"synthetic native preference");
    ok(("\""+VALUE+"\"").equals(eval(a,"localStorage.setItem('"+MARK+"','"+VALUE+"');localStorage.getItem('"+MARK+"')")),"synthetic localStorage");
    SystemClock.sleep(6000);verifyUser(a);stage(p,1);ok(p.getLong("floor",0)==0L,"not activated on hot launch");
    runOnMainSync(a::finish);for(int n=0;n<30&&!a.isDestroyed();n++)SystemClock.sleep(200);ok(a.isDestroyed(),"baseline did not close cleanly");SystemClock.sleep(1500);break;
   case "seed-confirm":
    ok(installed==998,"still original debug package");waitIdle(a);verifyUser(a);ok(p.getLong("floor",0)==0L,"incompatible build must not activate");ok(!p.getString("pendingM","").isEmpty(),"pending fixture missing before upgrade");runOnMainSync(a::finish);SystemClock.sleep(1500);break;
   case "activate1":
    ok(installed==999,"successor disposable code");
    ok(p.getLong("floor",0)==1000001L,"cold activation floor");ok(p.getString("pendingM","").isEmpty(),"pending not promoted");
    verifyPaint(a,5);verifyUser(a);
    gated(a,p,"simulated outgoing",()->a.callRequested=true,()->a.callRequested=false);
    gated(a,p,"simulated video",()->a.videoLive=true,()->a.videoLive=false);
    gated(a,p,"simulated incoming ringing",()->RingService.ringing=true,()->RingService.ringing=false);
    stage(p,2);runOnMainSync(()->a.cosmetics.paint(a.web,a.web.getUrl()));ok(filter(a,5),"hot activation is forbidden");ok(p.getLong("floor",0)==1000001L,"hot floor changed");
    runOnMainSync(()->a.moveTaskToBack(true));for(int n=0;n<30&&a.foreground;n++)SystemClock.sleep(200);
    ok(!a.foreground,"actual onPause not observed");
    gated(a,p,"actual background",()->{},()->{});
    break;
   case "activate2":
    ok(p.getLong("floor",0)==1000002L,"second cold activation");ok(!p.getString("previousM","").isEmpty(),"prior verified record missing");verifyPaint(a,8);verifyUser(a);
    ok(p.edit().putString("activeO","corrupt-fixture").commit(),"synthetic corruption");break;
   case "rollback":
    ok(p.getLong("floor",0)==1000002L,"rollback lowered monotonic floor");verifyPaint(a,5);verifyUser(a);break;
   default:throw new AssertionError("unknown phase");
  }
 }
}

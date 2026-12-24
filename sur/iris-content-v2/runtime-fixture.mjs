import {mkdirSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
// Host harness uses real native runtime with minimal Android API stand-ins.
// No network stub, real URL fetched, device, signal, credentials or signing key.
const stubs={
 'android/content/Context.java':`package android.content; public class Context { public static final int MODE_PRIVATE=0; }`,
 'android/content/SharedPreferences.java':`package android.content;public interface SharedPreferences {String getString(String k,String d);long getLong(String k,long d);Editor edit();interface Editor{Editor putLong(String k,long v);Editor putString(String k,String v);Editor remove(String k);boolean commit();}}`,
 'android/net/Uri.java':`package android.net;import java.net.URI;public class Uri{final URI u;Uri(String s){u=URI.create(s);}public static Uri parse(String s){return new Uri(s);}public String getPath(){return u.getPath();}public String getUserInfo(){return u.getUserInfo();}public String getQuery(){return u.getQuery();}public String getScheme(){return u.getScheme();}public String getHost(){return u.getHost();}public int getPort(){return u.getPort();}}`,
 'android/webkit/WebView.java':`package android.webkit;public class WebView{public String url="https://marcusdhaynes.github.io/Iris/index.html",script=null;public String getUrl(){return url;}public void evaluateJavascript(String s,Object cb){script=s;}}`,
 'android/os/Process.java':`package android.os;public class Process{public static final int THREAD_PRIORITY_BACKGROUND=10;public static void setThreadPriority(int p){}}`,
 'com/somniel/iris/BuildConfig.java':`package com.somniel.iris;final class BuildConfig{static String IRIS_SUR_V2_PUBLIC_KEY_B64;static int VERSION_CODE=999;}`,
 'com/somniel/iris/Updater.java':`package com.somniel.iris;import java.util.concurrent.atomic.AtomicBoolean;final class Updater{static final AtomicBoolean busy=new AtomicBoolean();static boolean call=false;static boolean callBusy(){return call;}}`,
 'com/somniel/iris/MainActivity.java':`package com.somniel.iris;import android.content.*;import android.webkit.*;import android.net.*;import java.util.*;
 class MainActivity{static MainActivity current;boolean ready=true,foreground=true,callRequested,videoLive,micPrompt;Object filePicker,answerId,noticeAction,quickAction;WebView web=new WebView();final Prefs cosmetic=new Prefs(),user=new Prefs();SharedPreferences getSharedPreferences(String n,int mode){if(!"iris-sur-v2-cosmetic".equals(n))throw new AssertionError("wrong store");return cosmetic;}
 static boolean trusted(Uri u){return "https".equals(u.getScheme())&&"marcusdhaynes.github.io".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&u.getPath().startsWith("/Iris/");}
 static class Prefs implements SharedPreferences{
 final Map<String,Object> m=new HashMap<>();public String getString(String k,String d){return (String)m.getOrDefault(k,d);}public long getLong(String k,long d){return (long)m.getOrDefault(k,d);}public Editor edit(){return new Editor(){Map<String,Object> x=new HashMap<>(m);public Editor putLong(String k,long v){x.put(k,v);return this;}public Editor putString(String k,String v){x.put(k,v);return this;}public Editor remove(String k){x.remove(k);return this;}public boolean commit(){m.clear();m.putAll(x);return true;}};}}
 }`,
 'com/somniel/iris/IrisRuntimeTest.java':`package com.somniel.iris;import java.io.*;import java.nio.file.*;import java.util.*;import java.lang.reflect.*;
 final class IrisRuntimeTest{
 static void ok(boolean b){if(!b)throw new AssertionError("host runtime fixture");}
 static void cold()throws Exception{Field f=IrisCosmeticRuntime.class.getDeclaredField("bootTaken");f.setAccessible(true);f.setBoolean(null,false);f=IrisCosmeticRuntime.class.getDeclaredField("bootSnapshot");f.setAccessible(true);f.set(null,null);}
 public static void main(String[] args)throws Exception{Path p=Path.of(args[0]);BuildConfig.IRIS_SUR_V2_PUBLIC_KEY_B64=Files.readString(p.resolve("pin.txt"));MainActivity a=new MainActivity();MainActivity.current=a;String raw=Base64.getEncoder().encodeToString(Files.readAllBytes(p.resolve("manifest.json"))),object=Base64.getEncoder().encodeToString(Files.readAllBytes(p.resolve("object.json")));
 a.cosmetic.edit().putString("pendingM",raw).putString("pendingO",object).commit();a.user.edit().putString("auth","preserve").commit();
 Updater.call=true;new IrisCosmeticRuntime(a).boot();ok(a.cosmetic.getLong("floor",0)==0);cold();Updater.call=false;
 IrisCosmeticRuntime r=new IrisCosmeticRuntime(a);r.boot();ok(a.cosmetic.getLong("floor",0)==1000001);ok(a.cosmetic.getString("pendingM","").isEmpty());ok(a.user.getString("auth","").equals("preserve"));
 r.paint(a.web,a.web.getUrl());ok(a.web.script!=null&&a.web.script.contains("drop-shadow(0 0 5px #bd93f9)"));String good=a.web.script;a.web.script=null;
 for(String path:List.of("https://attacker.invalid/Iris/index.html","https://marcusdhaynes.github.io/Iris/call.html","https://marcusdhaynes.github.io/Other/index.html","https://marcusdhaynes.github.io/Iris/index.html?a=1")){r.paint(a.web,path);ok(a.web.script==null);}
 Updater.call=true;r.paint(a.web,a.web.getUrl());r.check();ok(a.web.script==null&&a.cosmetic.getLong("lastCheck",0)==0);Updater.call=false;
 Updater.busy.set(true);r.check();ok(a.cosmetic.getLong("lastCheck",0)==0);Updater.busy.set(false);
 a.videoLive=true;r.check();r.paint(a.web,a.web.getUrl());ok(a.web.script==null&&a.cosmetic.getLong("lastCheck",0)==0);a.videoLive=false;
 a.foreground=false;r.check();r.paint(a.web,a.web.getUrl());ok(a.web.script==null&&a.cosmetic.getLong("lastCheck",0)==0);a.foreground=true;
 a.cosmetic.edit().putString("previousM",raw).putString("previousO",object).putString("activeO","corrupt").commit();cold();r=new IrisCosmeticRuntime(a);r.boot();r.paint(a.web,a.web.getUrl());ok(good.equals(a.web.script));ok(a.user.getString("auth","").equals("preserve"));
 System.out.println("PASS exact runtime cold activation / corrupt-slot fallback / idle, call and video guards / origin guard / storage isolation (host stand-ins, no HTTP)");
 }
 }`
};
export function hostRuntime(temp){
 const files=[];
 for(const [path,s]of Object.entries(stubs)){const file=join(temp,path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,s);files.push(file);}
 const actual='android/app/src/main/java/com/somniel/iris/';
 for(const [cmd,args]of [['javac',['-cp',temp,'-d',temp,...files,actual+'IrisCosmeticV2.java',actual+'IrisCosmeticRuntime.java']],['java',['-cp',temp,'com.somniel.iris.IrisRuntimeTest',temp]]]){
 const p=spawnSync(cmd,args,{stdio:'inherit'});assert.equal(p.status,0,cmd+' exact native runtime host fixture');
 }
}

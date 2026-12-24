package com.somniel.iris;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
final class IrisCosmeticV2Test {
 interface Reject {void run()throws Exception;}
 static void mustReject(Reject f)throws Exception{try{f.run();throw new AssertionError("accepted invalid input");}catch(Exception expected){}}
 static void ok(boolean b){if(!b)throw new AssertionError("fixture failed");}
 public static void main(String[] args)throws Exception{
  Path p=Path.of(args[0]); byte[] raw=Files.readAllBytes(p.resolve("manifest.json")),obj=Files.readAllBytes(p.resolve("object.json"));
  String pin=Files.readString(p.resolve("pin.txt")),str=new String(raw,StandardCharsets.UTF_8);long now=Instant.parse("2026-12-24T01:00:00Z").toEpochMilli();
  var d=IrisCosmeticV2.descriptor(raw,pin,999,0,now,false);ok(d.build==1000001);ok("drop-shadow(0 0 5px #bd93f9)".equals(IrisCosmeticV2.tokens(d,obj).css()));
  mustReject(()->IrisCosmeticV2.descriptor(raw,"",999,0,now,false));
  mustReject(()->IrisCosmeticV2.descriptor(raw,pin,998,0,now,false));
  mustReject(()->IrisCosmeticV2.descriptor(raw,pin,999,d.build,now,false));
  mustReject(()->IrisCosmeticV2.descriptor(raw,pin,999,0,now-7200000,false));
  mustReject(()->IrisCosmeticV2.descriptor(new byte[4097],pin,999,0,now,false));
  for(String t:List.of(str.replace("\"appId\":\"iris\"","\"appId\":\"other\""),str.replace("sur-v2/objects/","sur/objects/"),str.replace("\"percent\":100","\"percent\":0"),str.replace("\"schemaVersion\":2","\"schemaVersion\":2,\"schemaVersion\":2"),str.replace("1000001","1000002"),str.replace("\"algorithm\":\"ecdsa-p256-sha256\"","\"algorithm\":\"none\""))){
   mustReject(()->IrisCosmeticV2.descriptor(t.getBytes(StandardCharsets.UTF_8),pin,999,0,now,false));
  }
  mustReject(()->IrisCosmeticV2.tokens(d,"<script>attack</script>".getBytes(StandardCharsets.UTF_8)));
  byte[] tamper=obj.clone();tamper[20]^=1;mustReject(()->IrisCosmeticV2.tokens(d,tamper));
  ok(!IrisCosmeticV2.due(0,now,false,false));ok(!IrisCosmeticV2.due(0,now,true,true));ok(!IrisCosmeticV2.due(now,now+1,true,false));ok(!IrisCosmeticV2.due(now,now-1,true,false));ok(IrisCosmeticV2.due(now,now+IrisCosmeticV2.INTERVAL,true,false));
  System.out.println("PASS native canonical ECDSA interoperability, object validation, isolation and foreground cadence");
 }
}

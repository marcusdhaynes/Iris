package com.somniel.iris;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.charset.CodingErrorAction;
import java.security.*;
import java.security.interfaces.ECPublicKey;
import java.security.spec.X509EncodedKeySpec;
import java.time.Instant;
import java.util.*;
import java.util.regex.*;

/** Strict, one-object, non-executable Iris cosmetic protocol. No Android or user-data APIs. */
final class IrisCosmeticV2 {
 static final String ROOT="https://marcusdhaynes.github.io/Iris/sur-v2/";
 static final String ENTRY="iris-content-v2.json", KEY_ID="iris-sur-2026-1";
 static final int MANIFEST_CAP=4096, OBJECT_CAP=1024;
 static final long INTERVAL=6*60*60*1000L, MIN_BUILD=1000000L;
 private static final String LEGACY="MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEA0fCB3qZud+CflzAu+VH17+TOp1UrrFOyNGmkoZ/ItM9VtG+VlQ0r2mcIgtsjUJslwfSAM+UXjkCVZmDCjR/wA==";
 private static final String G="MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEaxfR8uEsQkf4vOblY6RA8ncDfYEt6zOg9KE5RdiYwpZP40Li/hp/m47n60p8D54WK84zV2sxXs7LtkBoN79R9Q==";
 private static final String TS="[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z";
 private static final String NUM="(?:0|[1-9][0-9]{0,15})", NATIVE="1\\.0\\.(?:0|[1-9][0-9]{0,8})";
 // Sorted canonical UTF-8 only. Exact expected properties, one content object,
 // no unknown/duplicate fields, escapes, URLs, executable content or fragments.
 private static final Pattern MANIFEST=Pattern.compile(
 "\\{\"appId\":\"iris\",\"blobBaseUrl\":\""+Pattern.quote(ROOT+"objects/")+"\",\"bridge\":\\{\"max\":1,\"min\":1\\},\"buildNumber\":("+NUM+"),\"channel\":\"stable\",\"createdAt\":\"("+TS+")\",\"entrypoint\":\""+ENTRY.replace(".","\\.")+"\",\"expiresAt\":(null|\""+TS+"\"),\"files\":\\[\\{\"kind\":\"content\",\"path\":\""+ENTRY.replace(".","\\.")+"\",\"sha256\":\"([0-9a-f]{64})\",\"sizeBytes\":("+NUM+")\\}\\],\"health\":\\{\"requiredChecks\":\\[\"cosmetic-schema\",\"factory-boot\"\\],\"timeoutMs\":8000\\},\"minNativeVersion\":\"("+NATIVE+")\",\"minSurVersion\":\"0\\.1\\.0\",\"releaseId\":\"(iris-[0-9a-f]{16}-"+NUM+")\",\"rollout\":\\{\"percent\":100\\},\"schemaVersion\":2(,\"signature\":\\{\"algorithm\":\"ecdsa-p256-sha256\",\"keyId\":\""+KEY_ID+"\",\"value\":\"([A-Za-z0-9+/]{8,100}={0,2})\"\\}),\"totalSizeBytes\":("+NUM+"),\"version\":\"1\\.0\\.0\"\\}");
 private static final Pattern TOKENS=Pattern.compile("\\{\"brandGlowColor\":\"(#[0-9a-f]{6})\",\"brandGlowRadiusPx\":(0|[1-9]|1[0-6]),\"schemaVersion\":1\\}\\n");
 static class Descriptor {
  final long build; final String hash,release; final int size;
  Descriptor(long b,String h,String r,int n){build=b;hash=h;release=r;size=n;}
 }
 static class Tokens {
  final String color;final int radius;
  Tokens(String c,int r){color=c;radius=r;}
  // Values are constrained by the exact regex; never use remote text as script.
  String css(){return "drop-shadow(0 0 "+radius+"px "+color+")";}
 }
 static boolean enabledPin(String pin){try{key(pin);return true;}catch(Exception e){return false;}}
 private static PublicKey key(String pin)throws Exception{
  require(pin!=null&&!pin.equals(LEGACY)&&!pin.equals(G),"legacy/test/missing pin");
  byte[] der=Base64.getDecoder().decode(pin); require(der.length==91&&Base64.getEncoder().encodeToString(der).equals(pin),"pin representation");
  byte[] prefix=hex("3059301306072a8648ce3d020106082a8648ce3d03010703420004");
  require(Arrays.equals(Arrays.copyOf(der,prefix.length),prefix),"P256 SPKI");
  ECPublicKey key=(ECPublicKey)KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(der));
  require(!Arrays.equals(Arrays.copyOfRange(der,prefix.length,91),hex("6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c2964fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5")),"generator pin");
  require(key.getParams().getOrder().bitLength()==256,"P256 curve");return key;
 }
 static Descriptor descriptor(byte[] raw,String pin,int nativeCode,long floor,long now,boolean allowSame)throws Exception{
  require(raw!=null&&raw.length<=MANIFEST_CAP,"manifest size");
  String s=utf(raw);if(s.endsWith("\n"))s=s.substring(0,s.length()-1);
  Matcher m=MANIFEST.matcher(s);require(m.matches(),"exact manifest schema");
  long build=Long.parseLong(m.group(1));int size=Integer.parseInt(m.group(5));
  require(build>=MIN_BUILD&&build<=9007199254740991L&&(allowSame?build>=floor:build>floor),"build floor");
  require(size>0&&size<=OBJECT_CAP&&Integer.parseInt(m.group(10))==size,"object size");
  require(Integer.parseInt(m.group(6).substring(4))<=nativeCode,"native version");
  long created=Instant.parse(m.group(2)).toEpochMilli();
  require(created<=now+300000L,"future release");
  String exp=m.group(3);if(!exp.equals("null"))require(Instant.parse(exp.substring(1,exp.length()-1)).toEpochMilli()>now,"expired");
  String hash=m.group(4),release=m.group(7);
  require(release.equals("iris-"+sha((ENTRY+":"+hash).getBytes(StandardCharsets.UTF_8)).substring(0,16)+"-"+build),"release ID");
  String encoded=m.group(9);byte[] sig=Base64.getDecoder().decode(encoded);
  require(Base64.getEncoder().encodeToString(sig).equals(encoded)&&der(sig),"DER signature");
  // Signature group is m.group(8); remaining string is the signed canonical payload.
  String payload=s.substring(0,m.start(8))+s.substring(m.end(8));
  Signature verifier=Signature.getInstance("SHA256withECDSA");verifier.initVerify(key(pin));verifier.update(payload.getBytes(StandardCharsets.UTF_8));
  require(verifier.verify(sig),"signature");
  return new Descriptor(build,hash,release,size);
 }
 static Tokens tokens(Descriptor d,byte[] object)throws Exception{
  require(object!=null&&object.length==d.size&&object.length<=OBJECT_CAP&&sha(object).equals(d.hash),"object digest");
  Matcher m=TOKENS.matcher(utf(object));require(m.matches(),"cosmetic tokens");
  return new Tokens(m.group(1),Integer.parseInt(m.group(2)));
 }
 static boolean due(long last,long now,boolean foreground,boolean busy){
  // Clock rollback must not suppress checks forever, nor trigger request bursts.
  return foreground&&!busy&&now>=0&&(last==0 || (now>=last&&now-last>=INTERVAL));
 }
 private static String utf(byte[] b)throws Exception{
  return StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(b)).toString();
 }
 static String sha(byte[] b)throws Exception{byte[] h=MessageDigest.getInstance("SHA-256").digest(b);StringBuilder v=new StringBuilder(64);for(byte c:h)v.append(String.format(Locale.ROOT,"%02x",c&255));return v.toString();}
 private static byte[] hex(String s){byte[] out=new byte[s.length()/2];for(int i=0;i<out.length;i++)out[i]=(byte)Integer.parseInt(s.substring(i*2,i*2+2),16);return out;}
 private static boolean der(byte[] b){
  if(b.length<8||b.length>72||b[0]!=48||(b[1]&255)!=b.length-2)return false;
  int p=2;for(int n=0;n<2;n++){if(p+2>b.length||b[p]!=2)return false;int l=b[p+1]&255;if(l==0||l>33||p+2+l>b.length||(b[p+2]&128)!=0)return false;if(l>1&&b[p+2]==0&&(b[p+3]&128)==0)return false;p+=2+l;}return p==b.length;
 }
 static void require(boolean value,String message){if(!value)throw new IllegalArgumentException(message);}
}

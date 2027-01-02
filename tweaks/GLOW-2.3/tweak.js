// GLOW-2.3 — detached setter invocation and readback probe.
// Uses fresh detached objects only. No layer attachment, animation start, or UI mutation.
log("[GLOW-2.3] START", "model=", device.model, "iOS=", device.system);
function cn(v){try{return v.class().description();}catch(e){return "<unknown>";}}
function run(label, obj, setter, value, getter, expected, compare){
  try{
    if(!obj.respondsToSelector_(setter)) throw new Error("setter unavailable: "+setter);
    if(!obj.respondsToSelector_(getter)) throw new Error("getter unavailable: "+getter);
    obj[setter.replace(/:/g,"_")](value);
    const actual=obj[getter.replace(/:/g,"_")]();
    const ok=compare(actual,expected);
    log("[GLOW-2.3] CHECK",label,"actual=",String(actual),"expected=",String(expected),"match=",String(ok));
    if(!ok) log("[GLOW-2.3] MISMATCH",label);
  }catch(e){log("[GLOW-2.3] ERROR",label,String(e));}
}
try{
  const G=cls("CAGradientLayer"), A=cls("CABasicAnimation");
  if(!G||!A) throw new Error("required class missing");
  const gradient=G.layer(), anim=A.animationWithKeyPath_("opacity");
  if(!gradient||!anim) throw new Error("detached factory returned nil");
  log("[GLOW-2.3] FACTORY","gradient="+cn(gradient),"animation="+cn(anim));

  run("gradient.type",gradient,"setType:","conic","type","conic",
      (a,b)=>String(a)===String(b));
  run("animation.duration",anim,"setDuration:",4.25,"duration",4.25,
      (a,b)=>Math.abs(Number(a)-b)<0.001);
  run("animation.repeatCount",anim,"setRepeatCount:",2.0,"repeatCount",2.0,
      (a,b)=>Math.abs(Number(a)-b)<0.001);
  run("animation.autoreverses",anim,"setAutoreverses:",true,"autoreverses",true,
      (a,b)=>String(a)===String(b));

  log("[GLOW-2.3] END detached setter/readback checks only; nothing attached or animated");
}catch(e){log("[GLOW-2.3] FATAL",String(e));}

// GLOW-2.4.1 — detached array and object-argument setter readback.
// Fresh detached objects only. No attachment, animation start, or system UI mutation.
log("[GLOW-2.4.1] START", "model=", device.model, "iOS=", device.system);
function cn(v){try{return v.class().description();}catch(e){return "<unknown>";}}
function checkNumber(label, obj, setter, value, getter, expected){
  try{
    if(!obj.respondsToSelector_(setter)||!obj.respondsToSelector_(getter)) throw new Error("selector unavailable");
    obj[setter.replace(/:/g,"_")](value);
    const actual=Number(obj[getter.replace(/:/g,"_")]());
    const ok=Math.abs(actual-expected)<0.001;
    log("[GLOW-2.4.1] CHECK",label,"actual=",actual,"expected=",expected,"match=",String(ok));
  }catch(e){log("[GLOW-2.4.1] ERROR",label,String(e));}
}
function checkBool(label,obj,setter,value,getter,expected){
  try{
    if(!obj.respondsToSelector_(setter)||!obj.respondsToSelector_(getter)) throw new Error("selector unavailable");
    obj[setter.replace(/:/g,"_")](value);
    const actual=String(obj[getter.replace(/:/g,"_")]());
    const ok=actual===String(expected);
    log("[GLOW-2.4.1] CHECK",label,"actual=",actual,"expected=",String(expected),"match=",String(ok));
  }catch(e){log("[GLOW-2.4.1] ERROR",label,String(e));}
}
try{
  const G=cls("CAGradientLayer"), A=cls("CABasicAnimation"), T=cls("CAMediaTimingFunction");
  if(!G||!A||!T) throw new Error("required class missing");
  const gradient=G.layer(), anim=A.animationWithKeyPath_("opacity");
  const timing=T.functionWithName_("easeInEaseOut");
  if(!gradient||!anim||!timing) throw new Error("detached factory returned nil");
  log("[GLOW-2.4.1] FACTORY","gradient="+cn(gradient),"animation="+cn(anim),"timing="+cn(timing));
  try{
    if(!gradient.respondsToSelector_("setLocations:")||!gradient.respondsToSelector_("locations")) throw new Error("locations selector unavailable");
    gradient.setLocations_([0,0.25,0.75,1]);
    const values=gradient.locations();
    const isArray=Array.isArray(values);
    const length=(values&&typeof values.length==="number")?Number(values.length):-1;
    log("[GLOW-2.4.1] ARRAY-INFO isArray="+String(isArray)+" typeof="+typeof values+" length="+String(length));
    if(!isArray || length<0) throw new Error("locations return is not a JavaScript array; readback stopped safely");
    const actual=[];
    for(let i=0;i<length&&i<8;i++) actual.push(Number(values[i]));
    const expected=[0,0.25,0.75,1];
    const ok=actual.length===expected.length&&actual.every((v,i)=>Math.abs(v-expected[i])<0.001);
    log("[GLOW-2.4.1] CHECK gradient.locations actual="+actual.join(",")+" expected=0,0.25,0.75,1 match="+String(ok));
  }catch(e){log("[GLOW-2.4.1] ERROR gradient.locations",String(e));}
  checkNumber("animation.fromValue",anim,"setFromValue:",0.25,"fromValue",0.25);
  checkNumber("animation.toValue",anim,"setToValue:",0.85,"toValue",0.85);
  checkBool("animation.removedOnCompletion",anim,"setRemovedOnCompletion:",true,"removedOnCompletion",true);
  try{
    if(!anim.respondsToSelector_("setTimingFunction:")||!anim.respondsToSelector_("timingFunction")) throw new Error("timingFunction selector unavailable");
    anim.setTimingFunction_(timing);
    const actual=anim.timingFunction(), ok=!!actual&&!!actual.isEqual_(timing);
    log("[GLOW-2.4.1] CHECK animation.timingFunction actualClass="+cn(actual)+" expectedClass="+cn(timing)+" equal="+String(ok));
  }catch(e){log("[GLOW-2.4.1] ERROR animation.timingFunction",String(e));}
  log("[GLOW-2.4.1] END detached setter/readback checks only; nothing attached or animated");
}catch(e){log("[GLOW-2.4.1] FATAL",String(e));}

// GLOW-2.2 — instance-side Objective-C bridge verification.
// Read-only after factory construction: no setters, no layer attachment, no animation.
log("[GLOW-2.2] START", "model=", device.model, "iOS=", device.system);
function cn(v){try{return v.class().description();}catch(e){return "<unknown>";}}
function check(label, obj, clsObj, selector){
  let responds="ERR", classResponds="ERR", signature="nil";
  try{responds=String(obj.respondsToSelector_(selector));}catch(e){responds="ERROR:"+String(e);}
  try{classResponds=String(clsObj.instancesRespondToSelector_(selector));}catch(e){classResponds="ERROR:"+String(e);}
  try{
    const s=obj.methodSignatureForSelector_(selector);
    if(s){
      const n=Number(s.numberOfArguments()), a=[];
      for(let i=0;i<n&&i<8;i++) a.push(String(s.getArgumentTypeAtIndex_(i)));
      signature="argc="+n+" types="+a.join(",")+" ret="+String(s.methodReturnType());
    }
  }catch(e){signature="ERROR:"+String(e);}
  log("[GLOW-2.2] METHOD",label,selector,"instanceResponds=",responds,
      "classInstancesRespond=",classResponds,"signature=",signature);
}
try{
  const G=cls("CAGradientLayer"), S=cls("CAShapeLayer"), A=cls("CABasicAnimation");
  if(!G||!S||!A) throw new Error("required class missing");
  const gradient=G.layer(), shape=S.layer(), anim=A.animationWithKeyPath_("opacity");
  if(!gradient||!shape||!anim) throw new Error("factory returned nil");
  log("[GLOW-2.2] FACTORY",
      "gradient="+cn(gradient),"shape="+cn(shape),"animation="+cn(anim));
  [
    ["gradient",gradient,G,"setType:"],
    ["gradient",gradient,G,"setColors:"],
    ["gradient",gradient,G,"setLocations:"],
    ["shape",shape,S,"setPath:"],
    ["animation",anim,A,"setFromValue:"],
    ["animation",anim,A,"setToValue:"],
    ["animation",anim,A,"setDuration:"],
    ["animation",anim,A,"setRepeatCount:"],
    ["animation",anim,A,"setAutoreverses:"],
    ["animation",anim,A,"setTimingFunction:"],
    ["animation",anim,A,"setRemovedOnCompletion:"]
  ].forEach(x=>check(x[0],x[1],x[2],x[3]));
  log("[GLOW-2.2] END read-only instance checks; no setters invoked");
}catch(e){log("[GLOW-2.2] FATAL",String(e));}

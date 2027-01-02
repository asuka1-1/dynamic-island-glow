// GLOW-2.1 — detached Core Animation construction probe.
// Creates/configures detached layer objects only. Never attaches to a view/layer,
// never passes CGPathRef across the bridge, never starts an animation.
log("[GLOW-2.1] START", "model=", device.model, "iOS=", device.system);
function cn(v){try{return v.class().description();}catch(e){return "<unknown>";}}
function sig(target, sel, label){
  try{
    const s=target.methodSignatureForSelector_(sel);
    if(!s){log("[GLOW-2.1] SIG",label,sel,"<nil>");return;}
    const n=Number(s.numberOfArguments()), a=[];
    for(let i=0;i<n&&i<8;i++)a.push(String(s.getArgumentTypeAtIndex_(i)));
    log("[GLOW-2.1] SIG",label,sel,"argc=",n,"types=",a.join(","),"ret=",String(s.methodReturnType()));
  }catch(e){log("[GLOW-2.1] SIG-ERROR",label,sel,String(e));}
}
try{
  const G=cls("CAGradientLayer"), S=cls("CAShapeLayer"), A=cls("CABasicAnimation");
  const U=cls("UIColor"), P=cls("UIBezierPath"), T=cls("CAMediaTimingFunction");
  if(!G||!S||!A||!U||!P||!T) throw new Error("required class missing");

  sig(G,"layer","CAGradientLayer");
  sig(G,"setColors:","CAGradientLayer");
  sig(G,"setLocations:","CAGradientLayer");
  sig(G,"setType:","CAGradientLayer");
  sig(S,"setPath:","CAShapeLayer");
  sig(A,"animationWithKeyPath:","CABasicAnimation");
  sig(A,"setFromValue:","CABasicAnimation");
  sig(P,"bezierPathWithRoundedRect:cornerRadius:","UIBezierPath");

  const gradient=G.layer();
  const shape=S.layer();
  const anim=A.animationWithKeyPath_("opacity");
  const timing=T.functionWithName_("easeInEaseOut");
  const path=P.bezierPathWithRoundedRect_cornerRadius_([0,0,120,40],20);
  if(!gradient||!shape||!anim||!timing||!path) throw new Error("detached factory returned nil");
  log("[GLOW-2.1] FACTORY gradient=",cn(gradient),"shape=",cn(shape),
      "animation=",cn(anim),"timing=",cn(timing),"path=",cn(path));

  const c1=U.colorWithRed_green_blue_alpha_(1,0,0,1).CGColor();
  const c2=U.colorWithRed_green_blue_alpha_(0,1,0,1).CGColor();
  const c3=U.colorWithRed_green_blue_alpha_(0,0,1,1).CGColor();
  const c4=U.colorWithRed_green_blue_alpha_(1,0,1,1).CGColor();
  if(!c1||!c2||!c3||!c4) throw new Error("CGColor getter returned nil");
  log("[GLOW-2.1] COLORS acquired=4");

  gradient.setType_("conic");
  gradient.setColors_([c1,c2,c3,c4]);
  gradient.setLocations_([0,0.33,0.66,1]);
  log("[GLOW-2.1] GRADIENT configured detached=true");

  anim.setFromValue_(0.35);
  anim.setToValue_(1.0);
  anim.setDuration_(4.0);
  anim.setRepeatCount_(1.0);
  anim.setAutoreverses_(true);
  anim.setTimingFunction_(timing);
  anim.setRemovedOnCompletion_(true);
  log("[GLOW-2.1] ANIMATION configured detached=true duration=4 autoreverses=true");

  // A rounded-rect path object was created, but its CGPathRef is deliberately
  // not passed to CAShapeLayer.setPath: until pointer marshalling is proven safe.
  log("[GLOW-2.1] PATH created detached=true CGPath transfer=SKIPPED");
  log("[GLOW-2.1] END detached objects only; nothing attached or animated");
}catch(e){log("[GLOW-2.1] FATAL",String(e));}

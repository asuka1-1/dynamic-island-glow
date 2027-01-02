// GLOW-2.5 — detached CGColor array setter/readback probe.
// Creates colors and a gradient layer only. No attachment, animation, or system UI mutation.
log("[GLOW-2.5] START", "model=", device.model, "iOS=", device.system);
function cn(v){try{return v.class().description();}catch(e){return "<unknown>";}}
try{
  const G=cls("CAGradientLayer"), U=cls("UIColor");
  if(!G||!U) throw new Error("required class missing");
  const gradient=G.layer();
  if(!gradient) throw new Error("gradient factory returned nil");
  log("[GLOW-2.5] FACTORY gradient="+cn(gradient));
  const colors=[
    U.colorWithRed_green_blue_alpha_(1,0,0,1).CGColor(),
    U.colorWithRed_green_blue_alpha_(0,1,0,1).CGColor(),
    U.colorWithRed_green_blue_alpha_(0,0,1,1).CGColor(),
    U.colorWithRed_green_blue_alpha_(1,0,1,1).CGColor()
  ];
  if(colors.some(c=>!c)) throw new Error("one or more CGColor getters returned nil");
  log("[GLOW-2.5] COLORS created=4 classes="+colors.map(cn).join("|"));
  if(!gradient.respondsToSelector_("setColors:")||!gradient.respondsToSelector_("colors"))
    throw new Error("colors selector unavailable");
  gradient.setColors_(colors);
  log("[GLOW-2.5] SETTER invoked=true");
  const actual=gradient.colors();
  const isArray=Array.isArray(actual);
  const length=(actual&&typeof actual.length==="number")?Number(actual.length):-1;
  log("[GLOW-2.5] ARRAY-INFO isArray="+String(isArray)+" typeof="+typeof actual+" length="+String(length));
  if(!isArray||length<0) throw new Error("colors readback is not a JavaScript array");
  if(length!==4) throw new Error("colors readback length mismatch: "+length);
  let valid=0, equal=0;
  for(let i=0;i<4;i++){
    const item=actual[i];
    const hasEqual=!!item&&!!item.respondsToSelector_&&item.respondsToSelector_("isEqual:");
    let same=false;
    if(hasEqual){try{same=!!item.isEqual_(colors[i]);}catch(e){}}
    if(item) valid++;
    if(same) equal++;
    log("[GLOW-2.5] COLOR-ITEM index="+i+" class="+cn(item)+" nonNil="+String(!!item)+" equalityCheck="+String(hasEqual)+" equal="+String(same));
  }
  log("[GLOW-2.5] CHECK colors.length actual="+length+" expected=4 match="+String(length===4));
  log("[GLOW-2.5] CHECK colors.nonNil actual="+valid+" expected=4 match="+String(valid===4));
  log("[GLOW-2.5] CHECK colors.identityEquality actual="+equal+" expected=4 match="+String(equal===4));
  log("[GLOW-2.5] END detached color-array check only; nothing attached or animated");
}catch(e){log("[GLOW-2.5] ERROR",String(e));}

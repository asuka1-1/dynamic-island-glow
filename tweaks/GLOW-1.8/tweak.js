// GLOW-1.8 — read-only Objective-C method-signature probe.
// Reads NSMethodSignature metadata only. It NEVER invokes insertion or mutates UI.
log("[GLOW-1.8] START", "model=", device.model, "iOS=", device.system);
function clsName(v){try{return v.class().description();}catch(e){return "<class-unavailable>";}}
function signatureReport(target, selector, label){
  try{
    const sig=target.methodSignatureForSelector_(selector);
    if(!sig){log("[GLOW-1.8] SIGNATURE",label,"selector=",selector,"result=<nil>");return;}
    const count=Number(sig.numberOfArguments());
    let types=[];
    for(let i=0;i<count && i<8;i++){
      try{types.push(String(sig.getArgumentTypeAtIndex_(i)));}catch(e){types.push("<type-unavailable>");}
    }
    let ret="<unavailable>";
    try{ret=String(sig.methodReturnType());}catch(e){}
    log("[GLOW-1.8] SIGNATURE",label,"selector=",selector,"argumentCount=",count,"types=",types.join(","),"returnType=",ret);
  }catch(e){log("[GLOW-1.8] SIGNATURE-ERROR",label,String(e));}
}
function inspect(v,label){
  log("[GLOW-1.8] TARGET",label,"class=",clsName(v));
  signatureReport(v,"insertSubview:belowSubview:",label);
  signatureReport(v,"insertSubview:atIndex:",label);
}
try{
 const windows=views("SBSystemApertureWindow");let matches=0;
 for(let wi=0;wi<windows.length&&wi<4;wi++){
  const a=windows[wi].subviews();if(!Array.isArray(a))continue;
  for(let i=0;i<a.length;i++){const b=a[i].subviews();if(!Array.isArray(b))continue;
   for(let j=0;j<b.length;j++){const c=b[j].subviews();if(!Array.isArray(c))continue;
    for(let k=0;k<c.length;k++){const d=c[k].subviews();if(!Array.isArray(d))continue;
     for(let n=0;n<d.length;n++){const v=d[n];if(clsName(v)!=="SBSystemApertureContainerView")continue;matches++;
      let p=null;try{p=v.superview();}catch(e){}
      log("[GLOW-1.8] CONTAINER","window=",wi,"path=","W"+wi+"."+i+"."+j+"."+k+"."+n,"parent=",p?clsName(p):"<none>");
      if(p)inspect(p,"parent");inspect(v,"container");
     }
    }
   }
  }
 }
 log("[GLOW-1.8] END","container matches=",matches);
}catch(e){log("[GLOW-1.8] FATAL",String(e));}

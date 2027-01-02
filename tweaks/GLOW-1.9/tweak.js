// GLOW-1.9 — authorized minimal transparent-view insertion/removal test.
// This is NOT the glow implementation. No layers, colors, effects, hooks, or animation are added.
log("[GLOW-1.9] START", "model=", device.model, "iOS=", device.system);
function cn(v){try{return v.class().description();}catch(e){return "<unavailable>";}}
try{
  const wins=views("SBSystemApertureWindow");
  let parent=null, container=null, matches=0;
  for(let wi=0;wi<wins.length&&wi<4;wi++){
    const a=wins[wi].subviews(); if(!Array.isArray(a))continue;
    for(let i=0;i<a.length;i++){const b=a[i].subviews();if(!Array.isArray(b))continue;
      for(let j=0;j<b.length;j++){const c=b[j].subviews();if(!Array.isArray(c))continue;
        for(let k=0;k<c.length;k++){const d=c[k].subviews();if(!Array.isArray(d))continue;
          for(let n=0;n<d.length;n++){const v=d[n];if(cn(v)!=="SBSystemApertureContainerView")continue;
            matches++; container=v; parent=v.superview();
          }
        }
      }
    }
  }
  log("[GLOW-1.9] MATCHES",matches);
  if(matches!==1||!parent||cn(parent)!=="SBFTouchPassThroughView"){
    log("[GLOW-1.9] STOP unsafe or ambiguous target");
  }else{
    const f=container.frame(), x=Number(f[0]), y=Number(f[1]);
    if(!Number.isFinite(x)||!Number.isFinite(y)) log("[GLOW-1.9] STOP invalid frame");
    else{
      const probe=cls("UIView").alloc().initWithFrame_([x,y,1,1]);
      if(!probe) log("[GLOW-1.9] STOP allocation/init returned nil");
      else{
        probe.setOpaque_(false);
        probe.setUserInteractionEnabled_(false);
        probe.layer().setAllowsHitTesting_(false);
        whenGone(probe,"removeFromSuperview",0);
        log("[GLOW-1.9] CLEANUP-REGISTERED class=",cn(probe));
        parent.insertSubview_belowSubview_(probe,container);
        const actual=probe.superview();
        const attached=!!actual && cn(actual)===cn(parent);
        log("[GLOW-1.9] INSERT-RESULT attached=",attached,"parentClass=",actual?cn(actual):"nil");
        if(attached){
          probe.removeFromSuperview();
          const detached=!probe.superview();
          log("[GLOW-1.9] REMOVED immediately detached=",detached);
        }else log("[GLOW-1.9] WARNING insertion did not report expected parent; no retry");
      }
    }
  }
  log("[GLOW-1.9] END");
}catch(e){log("[GLOW-1.9] FATAL",String(e));}

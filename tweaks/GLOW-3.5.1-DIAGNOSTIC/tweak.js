// GLOW-3.5 — mount the glow outside clipping ancestors so the halo can expand outward.
const TAG=0x474c4f57,MARGIN=9,STROKE=2.0,TICK=0.033,TARGET="_SBSystemApertureContentBorderView";
let lastDiag="",enabled=true,overlay=null,hostView=null,branchView=null,targetView=null,glowLayer=null,gradientLayer=null,ringMask=null,timer=null,lastW=0,lastH=0,lastVisible=false,started=false,cachedTarget=null,nextSearch=0;
function diag(reason){if(reason!==lastDiag){lastDiag=reason;log("[GLOW-3.5.1] DIAG "+reason);}}
function cn(v){try{return String(v.class().description());}catch(e){return "?";}}
function safe(o,m,args){try{if(!o||!o.respondsToSelector_(m))return null;return o[m.replace(/:/g,"_")](...(args||[]));}catch(e){return null;}}
function arr(v,n){if(!Array.isArray(v)||v.length!==n)return null;const a=v.map(Number);return a.every(Number.isFinite)?a:null;}
function validRect(r){return !!r&&r.length===4&&r.every(Number.isFinite)&&r[2]>24&&r[3]>12&&r[2]<700&&r[3]<700;}
function findTarget(){const wins=views("SBSystemApertureWindow"),hits=[];let visited=0;function walk(v,d){if(!v||d>8||visited++>360||hits.length>1)return;if(cn(v)===TARGET){const p=safe(v,"superview");if(p)hits.push({view:v,parent:p});return;}const kids=safe(v,"subviews");if(!Array.isArray(kids))return;for(let i=0;i<kids.length&&i<80;i++)walk(kids[i],d+1);}for(let i=0;i<wins.length&&i<4;i++)walk(wins[i],0);diag("SEARCH windows="+(wins&&wins.length||0)+" visited="+visited+" hits="+hits.length);return hits.length===1?hits[0]:null;}
function pathFor(w,h){const P=cls("UIBezierPath"),p=P.bezierPathWithRoundedRect_cornerRadius_([MARGIN+STROKE/2,MARGIN+STROKE/2,w-STROKE,h-STROKE],(h-STROKE)/2);if(!p||!p.CGPath())throw new Error("CGPath unavailable");return p.CGPath();}
function makeColors(){const U=cls("UIColor");return [U.colorWithRed_green_blue_alpha_(1,0.08,0.18,1).CGColor(),U.colorWithRed_green_blue_alpha_(1,0.78,0.05,1).CGColor(),U.colorWithRed_green_blue_alpha_(0.12,1,0.32,1).CGColor(),U.colorWithRed_green_blue_alpha_(0.08,0.55,1,1).CGColor(),U.colorWithRed_green_blue_alpha_(0.72,0.18,1,1).CGColor(),U.colorWithRed_green_blue_alpha_(1,0.08,0.18,1).CGColor()];}
function animation(layer,key,from,to,duration){const A=cls("CABasicAnimation"),T=cls("CAMediaTimingFunction"),a=A.animationWithKeyPath_(key);a.setFromValue_(from);a.setToValue_(to);a.setDuration_(duration);a.setAutoreverses_(true);a.setRepeatCount_(1000000);a.setRemovedOnCompletion_(false);a.setFillMode_("both");a.setTimingFunction_(T.functionWithName_("easeInEaseOut"));layer.addAnimation_forKey_(a,"GLOW-3.5-"+key);}
function build(w,h){const V=cls("UIView"),G=cls("CAGradientLayer"),S=cls("CAShapeLayer"),U=cls("UIColor");if(!V||!G||!S||!U)throw new Error("UIKit/CoreAnimation classes unavailable");const view=V.alloc().initWithFrame_([0,0,w+2*MARGIN,h+2*MARGIN]),gradient=G.layer(),mask=S.layer(),halo=S.layer();if(!view||!gradient||!mask||!halo)throw new Error("layer allocation failed");const rect=[0,0,w+2*MARGIN,h+2*MARGIN],path=pathFor(w,h);gradient.setFrame_(rect);gradient.setType_("conic");gradient.setStartPoint_([0.5,0.5]);gradient.setEndPoint_([1,0.5]);gradient.setColors_(makeColors());gradient.setLocations_([0,0.2,0.4,0.6,0.8,1]);gradient.setOpacity_(0.86);mask.setFrame_(rect);mask.setPath_(path);mask.setFillColor_(U.clearColor().CGColor());mask.setStrokeColor_(U.whiteColor().CGColor());mask.setLineWidth_(STROKE);mask.setLineCap_("round");mask.setLineJoin_("round");gradient.setMask_(mask);halo.setFrame_(rect);halo.setPath_(path);halo.setFillColor_(U.clearColor().CGColor());halo.setStrokeColor_(U.whiteColor().CGColor());halo.setLineWidth_(4);halo.setLineCap_("round");halo.setLineJoin_("round");halo.setShadowColor_(U.whiteColor().CGColor());halo.setShadowOpacity_(0.78);halo.setShadowRadius_(8);halo.setShadowOffset_([0,0]);halo.setOpacity_(0.35);view.setTag_(TAG);view.setOpaque_(false);view.setBackgroundColor_(U.clearColor());view.setUserInteractionEnabled_(false);view.setClipsToBounds_(false);view.setAccessibilityElementsHidden_(true);const layer=view.layer();layer.setMasksToBounds_(false);layer.setAllowsHitTesting_(false);layer.addSublayer_(halo);layer.addSublayer_(gradient);animation(gradient,"opacity",0.38,0.98,2.0);animation(halo,"opacity",0.12,0.58,2.0);return {view,gradient,mask,halo};}
function hide(reason){diag("HIDE "+reason);if(overlay&&lastVisible){try{overlay.setHidden_(true);}catch(e){}lastVisible=false;}}
function cleanup(reason){if(timer){try{timer();}catch(e){}timer=null;}cachedTarget=null;nextSearch=0;if(overlay){try{overlay.removeFromSuperview();}catch(e){}}overlay=null;hostView=null;branchView=null;targetView=null;glowLayer=null;gradientLayer=null;ringMask=null;lastVisible=false;started=false;log("[GLOW-3.5] CLEANUP "+reason);}
function resolveGeometry(t){
 const v=t.view,model=safe(v,"layer");
 if(!model)return {error:"target-layer-unavailable"};
 const pres=safe(model,"presentationLayer"),bounds=arr(safe(pres,"bounds"),4);
 if(!pres)return {error:"presentation-layer-unavailable"};
 if(!bounds)return {error:"presentation-bounds-invalid"};
 let host=t.parent,branch=v,hostLayer=null,depth=0,chain=[];
 while(host&&depth++<8){
  const clips=safe(host,"clipsToBounds"),hl=safe(host,"layer"),masks=safe(hl,"masksToBounds");
  chain.push(cn(host)+":clips="+String(clips)+",masks="+String(masks));
  if(clips===false&&masks===false){hostLayer=hl;break;}
  branch=host;host=safe(host,"superview");
 }
 if(!host||!hostLayer)return {error:"no-unclipped-host depth="+depth+" chain="+chain.join("|")};
 while(branch&&safe(branch,"superview")!==host)branch=safe(branch,"superview");
 if(!branch)return {error:"branch-not-found"};
 const converted=arr(safe(pres,"convertRect:toLayer:",[bounds,hostLayer]),4),pb=arr(safe(host,"bounds"),4);
 if(!converted)return {error:"presentation-convertRect-failed"};
 if(!validRect(converted))return {error:"converted-rect-invalid="+JSON.stringify(converted)};
 if(!pb)return {error:"host-bounds-invalid"};
 const x=converted[0],y=converted[1],w=converted[2],h=converted[3];
 if(x<pb[0]-40||y<pb[1]-40||x+w>pb[0]+pb[2]+40||y+h>pb[1]+pb[3]+40)return {error:"rect-outside-host rect="+JSON.stringify(converted)+" hostBounds="+JSON.stringify(pb)};
 if(Math.abs(w-bounds[2])>3||Math.abs(h-bounds[3])>3)return {error:"size-conversion-mismatch bounds="+JSON.stringify(bounds)+" rect="+JSON.stringify(converted)};
 return {host,branch,rect:converted};
}
function mount(t,g){const host=g.host,below=g.branch,v=t.view;if(!host.respondsToSelector_("insertSubview:belowSubview:"))throw new Error("ancestor sibling insertion unavailable");const b=build(g.rect[2],g.rect[3]);b.view.setFrame_([g.rect[0]-MARGIN,g.rect[1]-MARGIN,g.rect[2]+2*MARGIN,g.rect[3]+2*MARGIN]);overlay=b.view;hostView=host;branchView=below;targetView=v;gradientLayer=b.gradient;ringMask=b.mask;glowLayer=b.halo;whenGone(b.view,"removeFromSuperview",0);host.insertSubview_belowSubview_(b.view,below);if(!b.view.superview()||!b.view.superview().isEqual_(host))throw new Error("overlay ancestor verification failed");lastW=g.rect[2];lastH=g.rect[3];lastVisible=true;log("[GLOW-3.5.1] MOUNT target="+TARGET+" host="+cn(host)+" below="+cn(below)+" interactive=false");}
function tick(){if(!enabled)return;try{let t=cachedTarget;if(!t||Date.now()>=nextSearch){t=findTarget();cachedTarget=t;nextSearch=Date.now()+500;}if(!t){hide("target-missing-or-ambiguous");return;}const g=resolveGeometry(t);if(g.error){hide(g.error);return;}diag("GEOMETRY_OK host="+cn(g.host)+" below="+cn(g.branch)+" rect="+JSON.stringify(g.rect));if(!overlay||!started||hostView!==g.host||branchView!==g.branch||targetView!==t.view){if(overlay){try{overlay.removeFromSuperview();}catch(e){}overlay=null;hostView=null;branchView=null;targetView=null;glowLayer=null;gradientLayer=null;ringMask=null;lastVisible=false;started=false;}mount(t,g);started=true;return;}const r=g.rect;overlay.setFrame_([r[0]-MARGIN,r[1]-MARGIN,r[2]+2*MARGIN,r[3]+2*MARGIN]);if(Math.abs(r[2]-lastW)>0.35||Math.abs(r[3]-lastH)>0.35){const p=pathFor(r[2],r[3]),lr=[0,0,r[2]+2*MARGIN,r[3]+2*MARGIN];ringMask.setFrame_(lr);ringMask.setPath_(p);glowLayer.setFrame_(lr);glowLayer.setPath_(p);gradientLayer.setFrame_(lr);lastW=r[2];lastH=r[3];}if(!lastVisible){overlay.setHidden_(false);lastVisible=true;}}catch(e){log("[GLOW-3.5.1] ERROR "+String(e));cleanup("runtime-error");}}
log("[GLOW-3.5.1] START model="+device.model+" iOS="+device.system+" interval="+TICK+"s");
onSwitch(on=>{enabled=!!on;if(enabled){if(!timer){timer=every(TICK,tick);tick();}}else cleanup("switch-off");});
timer=every(TICK,tick);tick();

// GLOW-3.3 — bounded, read-only coordinate-space comparison.
const TAG="[GLOW-3.3-COORD]", DURATION=12.0, INTERVAL=0.25, MAX_NODES=320, MAX_DEPTH=8;
const TARGET_CLASS="_SBSystemApertureContentBorderView";
let timer=null, startedAt=Date.now(), tick=0, stopped=false, errors=0, previous="";
function cn(o){try{return String(o.class().description());}catch(e){return "?";}}
function rect4(v){if(!Array.isArray(v)||v.length!==4)return null;const a=v.map(Number);return a.every(Number.isFinite)?a:null;}
function point2(v){if(!Array.isArray(v)||v.length!==2)return null;const a=v.map(Number);return a.every(Number.isFinite)?a:null;}
function safeCall(o,m,a){try{if(!o||!o.respondsToSelector_(m))return null;return o[m.replace(/:/g,"_")](...(a||[]));}catch(e){return null;}}
function stop(r){if(stopped)return;stopped=true;if(timer){try{timer();}catch(e){}timer=null;}log(TAG+" STOP reason="+r+" samples="+tick);}
function findTarget(){
 const wins=views("SBSystemApertureWindow");let visited=0;const matches=[];
 function walk(v,path,depth,win){
  if(!v||depth>MAX_DEPTH||visited>=MAX_NODES||matches.length>1)return;visited++;
  if(cn(v)===TARGET_CLASS){matches.push({view:v,parent:safeCall(v,"superview"),window:win,path});return;}
  const kids=safeCall(v,"subviews");if(!Array.isArray(kids))return;
  for(let i=0;i<kids.length&&i<80;i++)walk(kids[i],path+"."+i,depth+1,win);
 }
 for(let i=0;i<wins.length&&i<4;i++)walk(wins[i],"W"+i,0,wins[i]);
 return {matches,visited};
}
function sample(){
 if(stopped)return;tick++;if((Date.now()-startedAt)/1000>=DURATION){stop("time-limit");return;}
 try{
  const f=findTarget();
  if(f.matches.length!==1){const s={tick,state:f.matches.length===0?"target-not-found":"ambiguous-target",matches:f.matches.length,visited:f.visited};const l=JSON.stringify(s);if(l!==previous){log(TAG+" "+l);previous=l;}errors=0;return;}
  const it=f.matches[0],v=it.view,p=it.parent,w=it.window;
  const vb=rect4(safeCall(v,"bounds")),m=safeCall(v,"layer"),mb=rect4(safeCall(m,"bounds")),mp=point2(safeCall(m,"position"));
  const pr=safeCall(m,"presentationLayer"),pb=rect4(safeCall(pr,"bounds")),pp=point2(safeCall(pr,"position"));
  const pl=p?safeCall(p,"layer"):null,ppl=pl?safeCall(pl,"presentationLayer"):null,ps=safeCall(pr,"superlayer");
  const wl=w?safeCall(w,"layer"):null,wpl=wl?safeCall(wl,"presentationLayer"):null;
  const o={
   tick,path:it.path,visited:f.visited,viewBounds:vb,modelBounds:mb,modelPosition:mp,
   presentationAvailable:!!pr,presentationBounds:pb,presentationPosition:pp,
   parentLayerClass:pl?cn(pl):null,presentationSuperlayerClass:ps?cn(ps):null,windowLayerClass:wl?cn(wl):null,
   viewToParent:vb&&p?rect4(safeCall(v,"convertRect:toView:",[vb,p])):null,
   presentationRectViaUIViewToParent:pb&&p?rect4(safeCall(v,"convertRect:toView:",[pb,p])):null,
   presentationToActualSuperlayer:pb&&pr&&ps?rect4(safeCall(pr,"convertRect:toLayer:",[pb,ps])):null,
   presentationToParentPresentation:pb&&pr&&ppl?rect4(safeCall(pr,"convertRect:toLayer:",[pb,ppl])):null,
   presentationToParentModel:pb&&pr&&pl?rect4(safeCall(pr,"convertRect:toLayer:",[pb,pl])):null,
   presentationToWindowModel:pb&&pr&&wl?rect4(safeCall(pr,"convertRect:toLayer:",[pb,wl])):null,
   presentationToWindowPresentation:pb&&pr&&wpl?rect4(safeCall(pr,"convertRect:toLayer:",[pb,wpl])):null,
   modelToWindowModel:mb&&m&&wl?rect4(safeCall(m,"convertRect:toLayer:",[mb,wl])):null
  };
  const l=JSON.stringify(o);if(l!==previous){log(TAG+" "+l);previous=l;}errors=0;
  if(tick===1||tick%8===0)log(TAG+" HEARTBEAT tick="+tick+" visited="+f.visited+" presentation="+!!pr);
 }catch(e){errors++;log(TAG+" ERROR tick="+tick+" count="+errors+" "+String(e));if(errors>=3)stop("repeated-exception");}
}
log(TAG+" START model="+device.model+" iOS="+device.system+" duration="+DURATION+"s interval="+INTERVAL+"s target="+TARGET_CLASS);
sample();timer=every(INTERVAL,sample);

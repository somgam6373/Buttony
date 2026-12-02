// @ts-nocheck -- 원본의 픽셀 연산을 그대로 옮긴 파일. 내보내는 함수의 시그니처만 타입을 붙였다.
import type { Patchwork, ProductModel, StudioState } from '../core/types'
import { rrPath, camShape } from '../core/path'
import { hex2rgb } from '../core/color'
import { MATS } from '../domain/catalog'
import { pwDefaults } from '../domain/patchwork'
import { insetPoly, patchSpecs, polyArea, polysFor } from '../domain/patchworkGeometry'
import { NZ, fbm, gblur, vn } from './noise'
import { interacting, requestRedraw } from './redraw'
import { imageEpoch } from './images'
import { fillPatch, polyPath } from './patchFill'
import { drawPattern } from './pattern'

/** 재질별 조명 계수 */
const CM = {
 silicone:{amb:.38,kd:.68,ks:.10,sh:8,coat:0,band:.05,amp:1},
 gloss:{amb:.33,kd:.70,ks:.9,sh:120,coat:1,band:.34,amp:1},
 jelly:{amb:.42,kd:.58,ks:1,sh:140,coat:1,band:.32,amp:1,alpha:.4},
 leather:{amb:.36,kd:.72,ks:.24,sh:22,coat:0,band:.07,amp:1},
 linen:{amb:.40,kd:.70,ks:.04,sh:6,coat:0,band:0,amp:1},
 carbon:{amb:.28,kd:.72,ks:.9,sh:90,coat:1,band:.28,amp:1},
 wood:{amb:.36,kd:.72,ks:.28,sh:26,coat:.6,band:.09,amp:1}
}
const CCACHE = new Map()
/** 줌·팬 중에 늘려 쓸 마지막 고해상도 이미지 */
const LASTCASE = new Map()
let lastCaseT = 0, caseTimer = 0

function hashc(x,y){return NZ[((x&63)<<6)|(y&63)];}
function caseImage(geo,ppm,o){
 var bk=[geo.w,geo.h,geo.r,JSON.stringify(geo.cut||[]),o.mat,o.color,o.inten,o.pat,o.patColor,o.patScale,o.patGap,o.stitch?1:0,imageEpoch,o.pat==='patch'?JSON.stringify({a:(o.pw||{}).shape,b:(o.pw||{}).pal,c:(o.pw||{}).seed,d:(o.pw||{}).stitch,e:(o.pw||{}).ov,f:(o.pw||{}).shape==='custom'?[(o.pw||{}).base,(o.pw||{}).cuts]:0}):''].join('|'),key=bk+'|'+Math.round(ppm*100);
 var hit=CCACHE.get(key);if(hit)return hit;
 var lastC=LASTCASE.get(bk);if(interacting&&lastC)return {c:lastC.c,w:lastC.w,h:lastC.h,k:ppm/lastC.pp};
 var area=geo.w*geo.h*ppm*ppm,cap=1400000,big=area>200000;
 if(big){var now=performance.now(),fast=now-lastCaseT<400;lastCaseT=now;
  if(fast){cap=200000;var lo=CCACHE.get(key+'|lo');clearTimeout(caseTimer);caseTimer=setTimeout(function(){lastCaseT=0;requestRedraw();},350);if(lo)return lo;}}
 var k=1,pp=ppm;if(area>cap){k=Math.sqrt(area/cap);pp=ppm/k;}
 var out=renderCase(geo,pp,o);out.k=k;out.pp=pp;if(LASTCASE.size>40)LASTCASE.clear();if(cap>=1400000||!LASTCASE.get(bk))LASTCASE.set(bk,out);
 if(CCACHE.size>24)CCACHE.clear();CCACHE.set(cap<1400000?key+'|lo':key,out);return out;
}
function renderCase(geo,pp,o){
 var W=Math.ceil(geo.w*pp)+2,Hh=Math.ceil(geo.h*pp)+2,N=W*Hh,x,y,i,P=CM[o.mat]||CM.silicone,I=(o.inten==null?80:o.inten)/100;
 var path=new Path2D();rrPath(path,1,1,geo.w*pp,geo.h*pp,geo.r*pp);(geo.cut||[]).forEach(function(s){camShape(path,pp,1,1,s);});
 var cv=document.createElement('canvas');cv.width=W;cv.height=Hh;var g=cv.getContext('2d',{willReadFrequently:true});
 // albedo with print pattern
 g.fillStyle=o.color;g.fill(path,'evenodd');g.save();g.clip(path,'evenodd');
 var PWP=null,pw=o.pw||pwDefaults();
 if(o.pat==='patch'){var ps=Math.max(2,o.patScale)*pp;PWP=polysFor(geo.w,geo.h,o.patScale,pw,pp).map(function(poly){return poly.map(function(q){return [q[0]+1,q[1]+1];});});
  var pspecs=patchSpecs(PWP.length,pw);PWP.forEach(function(poly,pi){fillPatch(g,poly,pspecs[pi],ps);});}
 else drawPattern(g,{x:1,y:1,w:geo.w*pp,h:geo.h*pp},pp,o.pat,o.patColor,o.patScale,o.patGap);
 g.restore();
 var ad=g.getImageData(0,0,W,Hh).data,M=new Float32Array(N);for(i=0;i<N;i++)M[i]=ad[i*4+3]/255;
 // camera cut mask
 var C=null;if(geo.cut&&geo.cut.length){g.clearRect(0,0,W,Hh);var cp=new Path2D();geo.cut.forEach(function(s){camShape(cp,pp,1,1,s);});g.fillStyle='#fff';g.fill(cp);var cd=g.getImageData(0,0,W,Hh).data;C=new Float32Array(N);for(i=0;i<N;i++)C[i]=cd[i*4+3]/255;}
 // stitch mask
 var ST=null,stc=null;
 if(o.stitch){
  var kk=1,ins=3;g.clearRect(0,0,W,Hh);g.save();g.setLineDash([pp*1.6*kk,pp*1.1*kk]);g.lineWidth=Math.max(1.2,pp*.5*kk);g.lineCap='round';g.strokeStyle='#fff';
  var sp=new Path2D();rrPath(sp,1+pp*ins,1+pp*ins,(geo.w-ins*2)*pp,(geo.h-ins*2)*pp,Math.max(1,(geo.r-ins)*pp));g.stroke(sp);g.restore();
  var sd=g.getImageData(0,0,W,Hh).data;ST=new Float32Array(N);for(i=0;i<N;i++)ST[i]=sd[i*4+3]/255;
  var rgb=hex2rgb(o.color.length===7?o.color:'#888888'),lightC=(rgb[0]*.299+rgb[1]*.587+rgb[2]*.114)>150;stc=lightC?[.32,.27,.22]:[.95,.9,.8];
 }
 var SM=null;
 if(PWP){
  var rmask=function(){var d=g.getImageData(0,0,W,Hh).data,a=new Float32Array(N);for(var q=0;q<N;q++)a[q]=d[q*4+3]/255;return a;};
  g.clearRect(0,0,W,Hh);g.save();g.clip(path,'evenodd');g.strokeStyle='#fff';g.lineJoin='round';g.lineWidth=Math.max(1,.45*pp);PWP.forEach(function(poly){polyPath(g,poly);g.stroke();});g.restore();SM=rmask();
  if(pw.stitch){g.clearRect(0,0,W,Hh);g.save();g.clip(path,'evenodd');g.strokeStyle='#fff';g.setLineDash([1.5*pp,1.05*pp]);g.lineCap='round';g.lineWidth=Math.max(1,.34*pp);PWP.forEach(function(poly){var ip=insetPoly(poly,1.25*pp);if(polyArea(ip)>4){polyPath(g,ip);g.stroke();}});g.restore();
   var M2=rmask();if(!ST){ST=M2;stc=[.96,.92,.84];}else{for(var q2=0;q2<N;q2++)if(M2[q2]>ST[q2])ST[q2]=M2[q2];}}
 }
 var bev=gblur(M,W,Hh,Math.max(2,2.4*pp)),CB=C?gblur(C,W,Hh,Math.max(1.5,1.3*pp)):null;
 var HBs=new Float32Array(N),HD=new Float32Array(N),A=new Float32Array(N*3);
 var mat=o.mat,mn=2.6/pp;
 var sLe=Math.max(.8,3/pp),sLi=Math.max(.42,mn),sCa=Math.max(1.1,3.2/pp),sSi=Math.max(.3,2/pp);
 for(y=0;y<Hh;y++)for(x=0;x<W;x++){
  i=y*W+x;if(bev[i]<=.002&&M[i]<=.002)continue;
  var e=Math.min(1,Math.max(0,(bev[i]-.28)/.72));e=e*e*(3-2*e);
  var hb=e*1.5*pp;
  if(CB){var lx2=Math.min(1,CB[i]*2.1);hb+=Math.pow(lx2,.7)*.9*pp*(1-C[i]);}
  if(SM)hb-=SM[i]*.22*pp;
  var j=i*4,ar=ad[j]/255,ag=ad[j+1]/255,ab=ad[j+2]/255,hd=0,f=1,n,mx=(x-1)/pp,my=(y-1)/pp;
  if(mat==='silicone'){n=fbm(mx/sSi,my/sSi);hd=(n-.5)*.05*pp*I;f=1+(n-.5)*.07*I;}
  else if(mat==='gloss'||mat==='jelly'){n=fbm(mx/1.6,my/1.6);hd=(n-.5)*.012*pp;}
  else if(mat==='leather'){
   var u=mx/sLe,v=my/sLe,cu=Math.floor(u),cv2=Math.floor(v),F1=9,F2=9;
   for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){var qx=cu+dx,qy=cv2+dy,px=qx+.12+.76*hashc(qx,qy),py=qy+.12+.76*hashc(qy*7+3,qx*13+5),dd=(px-u)*(px-u)+(py-v)*(py-v);if(dd<F1){F2=F1;F1=dd;}else if(dd<F2)F2=dd;}
   F1=Math.sqrt(F1);F2=Math.sqrt(F2);var ridge=Math.min(1,(F2-F1)/.55);ridge=ridge*ridge*(3-2*ridge);var dome=Math.max(0,1-F1/.85);dome=Math.sqrt(dome);n=fbm(mx/sLe*1.3,my/sLe*1.3);
   var fine=fbm(mx/sLe*4,my/sLe*4);hd=(dome*.45+ridge*.4+(n-.5)*.3+(fine-.5)*.15)*.09*pp*I;f=1-(1-ridge)*.09*I+(n-.5)*.07*I;
  }
  else if(mat==='linen'){
   var u2=mx/sLi,v2=my/sLi,cu2=Math.floor(u2),cv3=Math.floor(v2),over=((cu2+cv3)&1)===0;
   var tw=over?Math.sin((u2-cu2)*Math.PI):Math.sin((v2-cv3)*Math.PI),slub=over?vn(cu2*.9+.5,v2*.08):vn(u2*.08,cv3*.9+.5);
   tw*=.75+.5*slub;hd=tw*.06*pp*I;f=1+(tw-.5)*.28*I+(slub-.5)*.12*I+(fbm(mx/sLi*3,my/sLi*3)-.5)*.06*I;
  }
  else if(mat==='carbon'){
   var tow=sCa,u3=mx/tow,v3=my/tow,cu3=Math.floor(u3),cv4=Math.floor(v3),vert=(((cu3-cv4)%4)+4)%4<2;
   var fr=vert?u3-cu3:v3-cv4,along=vert?v3:u3,prof=Math.sin(fr*Math.PI),fib=Math.sin(fr*Math.PI*16+vn(along*3,cu3+cv4)*3)*.5+.5;
   hd=(prof*.9+fib*.1)*.05*pp*I;f=.62+.5*prof*(.85+.15*fib);f=1+(f-1)*I;
  }
  else if(mat==='wood'){
   var wp=fbm(mx*.06+3,my*.012)*7+fbm(mx*.25,my*.05)*1.2,t=(mx*.9+wp)/Math.max(2.2,6/pp),fr2=t-Math.floor(t);
   var lw=Math.max(0,Math.min(1,(fr2-.62)/.18))*(1-Math.max(0,Math.min(1,(fr2-.9)/.1)));
   var pore=vn(mx/Math.max(.25,1.6/pp),my/Math.max(2.4,6/pp));pore=Math.max(0,pore-.55)*2.2;
   hd=(-lw*.03-pore*.04)*pp*I;f=1-(lw*.28+pore*.22)*I+(fbm(mx*.4,my*.08)-.5)*.1*I;
  }
  ar*=f;ag*=f;ab*=f;
  if(SM&&SM[i]>0){var sdk=1-.22*SM[i];ar*=sdk;ag*=sdk;ab*=sdk;}
  if(ST&&ST[i]>0){var sa=ST[i]*.92;ar=ar*(1-sa)+stc[0]*sa;ag=ag*(1-sa)+stc[1]*sa;ab=ab*(1-sa)+stc[2]*sa;hd+=ST[i]*.28*pp;}
  HBs[i]=hb;HD[i]=hd;A[i*3]=ar;A[i*3+1]=ag;A[i*3+2]=ab;
 }
 var HT=new Float32Array(N);for(i=0;i<N;i++)HT[i]=HBs[i]+HD[i];
 var HBl=gblur(HT,W,Hh,Math.max(2,1.1*pp));
 var Lx=-.42,Ly=-.6,Lz=.68,ll=Math.sqrt(Lx*Lx+Ly*Ly+Lz*Lz);Lx/=ll;Ly/=ll;Lz/=ll;
 var Hx=Lx,Hy=Ly,Hz=Lz+1,hl=Math.sqrt(Hx*Hx+Hy*Hy+Hz*Hz);Hx/=hl;Hy/=hl;Hz/=hl;
 var img=g.createImageData(W,Hh),od=img.data,jelly=mat==='jelly';
 for(y=1;y<Hh-1;y++)for(x=1;x<W-1;x++){
  i=y*W+x;var a=M[i];if(a<=.003)continue;
  var nx=-(HT[i+1]-HT[i-1])*.5,ny=-(HT[i+W]-HT[i-W])*.5,nl=1/Math.sqrt(nx*nx+ny*ny+1),nz=nl;nx*=nl;ny*=nl;
  var sx=nx,sy=ny,sz=nz;
  if(P.coat){var bx=-(HBs[i+1]-HBs[i-1])*.5-(HD[i+1]-HD[i-1])*.5*(1-P.coat),by=-(HBs[i+W]-HBs[i-W])*.5-(HD[i+W]-HD[i-W])*.5*(1-P.coat),bl=1/Math.sqrt(bx*bx+by*by+1);sx=bx*bl;sy=by*bl;sz=bl;}
  var ndl=Math.max(0,nx*Lx+ny*Ly+nz*Lz),ndh=Math.max(0,sx*Hx+sy*Hy+sz*Hz),spc=Math.pow(ndh,P.sh)*P.ks;
  var rx=2*sz*sx,ry=2*sz*sy,u4=x/W*.8+y/Hh*.35+rx*.9+ry*.3,band=0;
  if(P.band){var b1=(u4-.42)/.07,b2=(u4-.78)/.2;band=(Math.exp(-b1*b1)+.35*Math.exp(-b2*b2))*P.band;}
  var fres=Math.pow(1-sz,3)*(P.coat?.45:.12),ao=Math.min(1,Math.max(.35,1-Math.max(0,HBl[i]-HT[i])/(.35*pp)*.5));
  var dif=(P.amb+P.kd*ndl)*ao,add=(spc+band+fres)*(ao*.5+.5);
  var R1=A[i*3]*dif+add,G1=A[i*3+1]*dif+add,B1=A[i*3+2]*dif+add,al=a;
  if(jelly){var edge=1-Math.min(1,Math.max(0,(bev[i]-.3)/.7));var lip=CB?Math.min(1,CB[i]*2)*(1-C[i]):0;var base=P.alpha+(1-P.alpha)*Math.min(1,edge*.8+lip*.5);var lum=Math.min(1,add*1.4);al=a*Math.max(base,lum);
   var dk=.9;R1=A[i*3]*(.55+.45*ndl)*dk+add;G1=A[i*3+1]*(.55+.45*ndl)*dk+add;B1=A[i*3+2]*(.55+.45*ndl)*dk+add;}
  var j2=i*4;od[j2]=Math.min(255,R1*255);od[j2+1]=Math.min(255,G1*255);od[j2+2]=Math.min(255,B1*255);od[j2+3]=al*255;
 }
 g.clearRect(0,0,W,Hh);g.putImageData(img,0,0);
 return {c:cv,w:W,h:Hh};
}
export function drawCaseImage(c: CanvasRenderingContext2D, geo: Pick<ProductModel, "w" | "h" | "r" | "cut">, ppm: number, ox: number, oy: number, o: CaseOptions): void {
 var ci=caseImage(geo,ppm,o);c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(ci.c,ox-ci.k,oy-ci.k,ci.w*ci.k,ci.h*ci.k);c.restore();
}

export interface CaseOptions {
  mat: string
  color: string
  inten: number
  pat: string
  patColor: string
  patScale: number
  patGap: number
  pw: Patchwork
  stitch: boolean
}

/** 상태에서 케이스 그리기 옵션을 만든다. over로 썸네일용 값을 덮어쓴다. */
export function caseOptions(s: StudioState, over?: Partial<CaseOptions>): CaseOptions {
  return { mat: s.mat, color: s.color, inten: s.inten, pat: s.pat, patColor: s.patColor, patScale: s.patScale, patGap: s.patGap, pw: s.pw, stitch: !!(s.stitch || MATS[s.mat]?.stitch), ...over }
}

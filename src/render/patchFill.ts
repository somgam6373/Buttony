// @ts-nocheck -- 원본의 픽셀 연산을 그대로 옮긴 파일. 내보내는 함수의 시그니처만 타입을 붙였다.
import type { PatchSpec } from '../core/types'
import type { Poly } from '../domain/patchworkGeometry'
import { TAU } from '../core/path'
import { darken, lighten } from '../core/color'
import { imgFor } from './images'

export function polyPath(g: CanvasRenderingContext2D, p: Poly): void {g.beginPath();g.moveTo(p[0][0],p[0][1]);for(var i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();}
/** 조각 하나를 천 무늬로 채운다. s는 무늬 크기 기준(px). */
export function fillPatch(g: CanvasRenderingContext2D, poly: Poly, sp: Omit<PatchSpec, "img"> & { img?: string | null }, s: number): void {
 var bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;poly.forEach(function(q){bx0=Math.min(bx0,q[0]);by0=Math.min(by0,q[1]);bx1=Math.max(bx1,q[0]);by1=Math.max(by1,q[1]);});
 var u=Math.max(2.4,s/7),x,y,k,cx=(bx0+bx1)/2,cy=(by0+by1)/2,rad=Math.max(bx1-bx0,by1-by0),base=sp.base,acc=sp.acc,t=sp.type;
 g.save();polyPath(g,poly);g.fillStyle=base;g.fill();g.clip();
 var rotIt=function(){g.translate(cx,cy);g.rotate((sp.rot||0)*Math.PI/180);};
 if(t==='gingham'){g.globalAlpha=.42;g.fillStyle=acc;for(x=bx0;x<bx1;x+=u*2)g.fillRect(x,by0,u,by1-by0);for(y=by0;y<by1;y+=u*2)g.fillRect(bx0,y,bx1-bx0,u);}
 else if(t==='dot'){g.fillStyle=acc;var sp2=u*2.3;for(k=0,y=by0;y<by1+sp2;y+=sp2,k++)for(x=bx0+((k&1)?sp2/2:0);x<bx1+sp2;x+=sp2){g.beginPath();g.arc(x,y,u*.45,0,TAU);g.fill();}}
 else if(t==='stripe'){rotIt();g.fillStyle=acc;for(x=-rad;x<rad;x+=u*2)g.fillRect(x,-rad,u*.8,rad*2);}
 else if(t==='floral'){var sp3=u*3,ctr=lighten(base,.75);for(k=0,y=by0;y<by1+sp3;y+=sp3,k++)for(x=bx0+((k&1)?sp3/2:0);x<bx1+sp3;x+=sp3){g.fillStyle=acc;for(var pt=0;pt<5;pt++){var a=pt*TAU/5;g.beginPath();g.arc(x+Math.cos(a)*u*.45,y+Math.sin(a)*u*.45,u*.33,0,TAU);g.fill();}g.fillStyle=ctr;g.beginPath();g.arc(x,y,u*.22,0,TAU);g.fill();}}
 else if(t==='denim'){g.translate(cx,cy);g.rotate(-Math.PI/4);g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=Math.max(1,u*.18);g.beginPath();for(x=-rad;x<rad;x+=u*.7){g.moveTo(x,-rad);g.lineTo(x,rad);}g.stroke();g.strokeStyle='rgba(255,255,255,.12)';g.beginPath();for(x=-rad+u*.35;x<rad;x+=u*.7){g.moveTo(x,-rad);g.lineTo(x,rad);}g.stroke();}
 else if(t==='corduroy'){rotIt();var w=Math.max(2.4,u*.9);for(x=-rad;x<rad;x+=w){var gr=g.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,'rgba(0,0,0,.32)');gr.addColorStop(.35,'rgba(255,255,255,.16)');gr.addColorStop(.6,'rgba(255,255,255,.05)');gr.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=gr;g.fillRect(x,-rad,w,rad*2);}}
 else if(t==='knit'){var kw=Math.max(2.6,u*.9),kh=kw*1.1,dk=darken(base,.2),lt=lighten(base,.14),row=0;g.lineWidth=Math.max(1,kw*.28);g.lineCap='round';
  for(y=by0-kh;y<by1+kh;y+=kh,row++){var band=(((row%9)+9)%9)===4;var c1=band?acc:dk,c2=band?lighten(acc,.18):lt;
   for(x=bx0-kw;x<bx1+kw;x+=kw){g.strokeStyle=c1;g.beginPath();g.moveTo(x,y);g.lineTo(x+kw/2,y+kh*.85);g.lineTo(x+kw,y);g.stroke();g.strokeStyle=c2;g.beginPath();g.moveTo(x+kw*.2,y+kh*.05);g.lineTo(x+kw/2,y+kh*.6);g.stroke();}}}
 else if(t==='lace'){var ls=u*2.6,lc=lighten(base,.7),hole=darken(base,.28);for(k=0,y=by0;y<by1+ls;y+=ls,k++)for(x=bx0+((k&1)?ls/2:0);x<bx1+ls;x+=ls){
   g.strokeStyle=lc;g.lineWidth=Math.max(1,u*.22);g.beginPath();g.arc(x,y,u*.85,0,TAU);g.stroke();g.fillStyle=hole;g.beginPath();g.arc(x,y,u*.32,0,TAU);g.fill();
   g.fillStyle=lc;for(var pp=0;pp<6;pp++){var a2=pp*TAU/6;g.beginPath();g.arc(x+Math.cos(a2)*u*1.25,y+Math.sin(a2)*u*1.25,u*.16,0,TAU);g.fill();}}}
 else if(t==='stitch'){var ms=u*4.2,q=Math.max(1.6,u*.42),cc=lighten(base,.7);g.lineWidth=Math.max(1,q*.32);g.lineCap='round';
  var xs=function(px,py,col){g.strokeStyle=col;g.beginPath();g.moveTo(px-q/2,py-q/2);g.lineTo(px+q/2,py+q/2);g.moveTo(px+q/2,py-q/2);g.lineTo(px-q/2,py+q/2);g.stroke();};
  for(k=0,y=by0;y<by1+ms;y+=ms,k++)for(x=bx0+((k&1)?ms/2:0);x<bx1+ms;x+=ms){[[0,-1],[1,0],[0,1],[-1,0],[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(o,ii){xs(x+o[0]*q*1.05,y+o[1]*q*1.05,ii<4?acc:darken(acc,.25));});xs(x,y,cc);}}
 else if(t==='plaid'){var pv=u*4;g.fillStyle=acc;g.globalAlpha=.34;for(x=bx0;x<bx1;x+=pv)g.fillRect(x,by0,pv*.4,by1-by0);for(y=by0;y<by1;y+=pv)g.fillRect(bx0,y,bx1-bx0,pv*.4);
  g.globalAlpha=.55;g.fillStyle=darken(base,.4);for(x=bx0+pv*.62;x<bx1;x+=pv)g.fillRect(x,by0,Math.max(1,u*.2),by1-by0);for(y=by0+pv*.62;y<by1;y+=pv)g.fillRect(bx0,y,bx1-bx0,Math.max(1,u*.2));
  g.globalAlpha=.6;g.fillStyle=lighten(base,.8);for(x=bx0+pv*.2;x<bx1;x+=pv)g.fillRect(x,by0,Math.max(1,u*.12),by1-by0);for(y=by0+pv*.2;y<by1;y+=pv)g.fillRect(bx0,y,bx1-bx0,Math.max(1,u*.12));}
 else if(t==='houndstooth'){var hq=Math.max(2.4,u*1.05);g.fillStyle=acc;for(y=by0-hq*2;y<by1+hq*2;y+=hq*2)for(x=bx0-hq*2;x<bx1+hq*2;x+=hq*2){
   g.beginPath();g.moveTo(x,y);g.lineTo(x+hq,y);g.lineTo(x+hq*1.5,y-hq*.5);g.lineTo(x+hq*1.5,y);g.lineTo(x+hq*2,y);g.lineTo(x+hq,y+hq);g.lineTo(x+hq,y+hq*1.5);g.lineTo(x+hq*.5,y+hq*1.5);g.lineTo(x+hq,y+hq);g.lineTo(x,y+hq);g.closePath();g.fill();}}
 else if(t==='photo'){var im=imgFor(sp.img);if(im){var sc=Math.max((bx1-bx0)/im.naturalWidth,(by1-by0)/im.naturalHeight);var dw=im.naturalWidth*sc,dh=im.naturalHeight*sc;g.drawImage(im,cx-dw/2,cy-dh/2,dw,dh);}else{g.fillStyle=lighten(base,.4);g.fillRect(bx0,by0,bx1-bx0,by1-by0);}}
 g.restore();
}

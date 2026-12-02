// @ts-nocheck -- 원본의 픽셀 연산을 그대로 옮긴 파일. 내보내는 함수의 시그니처만 타입을 붙였다.
import { TAU } from '../core/path'
import { rgbaOf } from '../core/color'
import { mulberry } from '../core/random'

/** 케이스 인쇄 패턴(세로줄, 체크 등). 패치워크는 patchFill.ts가 그린다. */
export function drawPattern(c: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, ppm: number, pat: string, col: string, smm: number, gmm: number): void {
 if(!pat||pat==='none')return;
 // s: 무늬 하나의 크기, G: 무늬 사이 빈 간격. 둘은 서로 독립이다.
 var s=Math.max(2,smm)*ppm,G=Math.max(0,gmm)*ppm,x0=box.x,y0=box.y,w=box.w,h=box.h,i,j,k,x,y,rnd;
 c.save();c.fillStyle=col;c.strokeStyle=col;c.lineJoin='round';c.lineCap='round';
 if(pat==='stripe'){for(x=x0;x<x0+w;x+=s+G)c.fillRect(x,y0,s,h);}
 else if(pat==='diag'){c.lineWidth=s;c.lineCap='butt';c.beginPath();for(k=-h;k<w+h;k+=s+G){c.moveTo(x0+k,y0+h);c.lineTo(x0+k+h,y0);}c.stroke();}
 else if(pat==='check'){c.globalAlpha=.5;for(x=x0;x<x0+w;x+=s+G)c.fillRect(x,y0,s,h);for(y=y0;y<y0+h;y+=s+G)c.fillRect(x0,y,w,s);}
 else if(pat==='dot'){var pd=Math.max(2,s*.52+G);for(j=0;y0+j*pd*.9<y0+h+pd;j++){for(i=0;i<=w/pd+1;i++){x=x0+i*pd+(j%2?pd/2:0);y=y0+j*pd*.9;c.beginPath();c.arc(x,y,s*.26,0,TAU);c.fill();}}}
 else if(pat==='grid'){var lw=Math.max(1,s*.06),pg=Math.max(2,lw+G);c.lineWidth=lw;c.beginPath();for(x=x0;x<=x0+w;x+=pg){c.moveTo(x,y0);c.lineTo(x,y0+h);}for(y=y0;y<=y0+h;y+=pg){c.moveTo(x0,y);c.lineTo(x0+w,y);}c.stroke();}
 else if(pat==='zig'){c.lineWidth=Math.max(1.5,s*.16);for(y=y0;y<y0+h+s;y+=Math.max(2,s*.6+G)){c.beginPath();k=0;for(x=x0-s;x<=x0+w+s;x+=s/2,k++){var yy=y+(k%2?s*.3:-s*.3);if(k===0)c.moveTo(x,yy);else c.lineTo(x,yy);}c.stroke();}}
 else if(pat==='wave'){c.lineWidth=Math.max(1.5,s*.14);for(y=y0;y<y0+h+s;y+=Math.max(2,s*.6+G)){c.beginPath();for(x=x0;x<=x0+w+2;x+=3){var wy=y+Math.sin((x-x0)/s*Math.PI)*s*.3;if(x===x0)c.moveTo(x,wy);else c.lineTo(x,wy);}c.stroke();}}
 else if(pat==='star'){rnd=mulberry(11);var pt=Math.max(2,s*.48+G);for(j=0;y0+j*pt<y0+h+pt;j++){for(i=0;i<=w/pt+1;i++){x=x0+i*pt+(j%2?pt/2:0)+(rnd()-.5)*s*.3;y=y0+j*pt+(rnd()-.5)*s*.3;var o=s*(.16+rnd()*.08),n=o*.32;c.beginPath();for(k=0;k<8;k++){var a=-Math.PI/2+k*Math.PI/4,r=k%2?n:o;if(k===0)c.moveTo(x+r*Math.cos(a),y+r*Math.sin(a));else c.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));}c.closePath();c.fill();}}}
 else if(pat==='marble'){
  rnd=mulberry(7);
  for(i=0;i<5;i++){var bx=x0+rnd()*w,by=y0+rnd()*h,br=Math.max(w,h)*(.25+rnd()*.3),bg=c.createRadialGradient(bx,by,0,bx,by,br);bg.addColorStop(0,rgbaOf(col,.28));bg.addColorStop(1,rgbaOf(col,0));c.fillStyle=bg;c.fillRect(x0,y0,w,h);}
  for(i=0;i<16;i++){x=x0+rnd()*w;y=y0-10;c.beginPath();c.moveTo(x,y);for(k=0;k<26;k++){x+=(rnd()-.5)*w*.12+(i%2?1:-1)*w*.01;y+=h/24;c.lineTo(x,y);}c.lineWidth=ppm*(.12+rnd()*.6);c.globalAlpha=.18+rnd()*.5;c.stroke();}
 }
 else if(pat==='grad'){var gg=c.createLinearGradient(x0,y0,x0+w*.9,y0+h);gg.addColorStop(0,rgbaOf(col,.95));gg.addColorStop(1,rgbaOf(col,0));c.fillStyle=gg;c.fillRect(x0,y0,w,h);}
 c.restore();
}

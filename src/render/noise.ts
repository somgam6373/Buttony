// @ts-nocheck -- 원본의 픽셀 연산을 그대로 옮긴 파일. 내보내는 함수의 시그니처만 타입을 붙였다.
import { mulberry } from '../core/random'

/** 64×64 값 노이즈 테이블 */
export const NZ: Float32Array = (function(){var a=new Float32Array(4096),r=mulberry(4242);for(var i=0;i<4096;i++)a[i]=r();return a;})()

export function vn(x: number, y: number): number {var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,x0=xi&63,y0=yi&63,x1=(x0+1)&63,y1=(y0+1)&63,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),a=NZ[y0*64+x0],b=NZ[y0*64+x1],c=NZ[y1*64+x0],d=NZ[y1*64+x1];return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
export function fbm(x: number, y: number): number {return vn(x,y)*.5+vn(x*2.03+17.1,y*2.03+9.7)*.3+vn(x*4.07+31.3,y*4.07+5.2)*.2;}
function boxBlur(a,w,h,r){
 var t=new Float32Array(a.length),o=new Float32Array(a.length),d=2*r+1,x,y,k,acc,row;
 for(y=0;y<h;y++){row=y*w;acc=0;for(k=-r;k<=r;k++)acc+=a[row+Math.min(w-1,Math.max(0,k))];for(x=0;x<w;x++){t[row+x]=acc/d;acc+=a[row+Math.min(w-1,x+r+1)]-a[row+Math.max(0,x-r)];}}
 for(x=0;x<w;x++){acc=0;for(k=-r;k<=r;k++)acc+=t[Math.min(h-1,Math.max(0,k))*w+x];for(y=0;y<h;y++){o[y*w+x]=acc/d;acc+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x];}}
 return o;
}
/** 박스 블러 세 번으로 근사한 가우시안 블러 */
export function gblur(a: Float32Array, w: number, h: number, r: number): Float32Array {var k=Math.max(1,Math.round(r/1.7));return boxBlur(boxBlur(boxBlur(a,w,h,k),w,h,k),w,h,k);}

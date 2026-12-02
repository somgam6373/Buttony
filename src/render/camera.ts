// @ts-nocheck -- 원본의 픽셀 연산을 그대로 옮긴 파일. 내보내는 함수의 시그니처만 타입을 붙였다.
import type { ProductModel } from '../core/types'
import { camShape, TAU } from '../core/path'
import { darken, hex2rgb, mix } from '../core/color'
import { fbm, gblur, vn } from './noise'
import { interacting } from './redraw'

const CAMC = new Map()
const LASTCAM = new Map()

function cameraImage(geo,ppm,col){
 col=(col&&col.length===7)?col:'#3a3d44';
 var bk=[geo.id,geo.w,geo.h,col].join('|'),key=bk+'|'+Math.round(ppm*100),hit=CAMC.get(key);if(hit)return hit;
 var lc=LASTCAM.get(bk);if(interacting&&lc)return {c:lc.c,x0:lc.x0,y0:lc.y0,w:lc.c.width*ppm/lc.pp,h:lc.c.height*ppm/lc.pp};
 var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 geo.cut.forEach(function(s){var a,b,c2,d2;if(s.k==='rr'){a=s.x;b=s.y;c2=s.x+s.w;d2=s.y+s.h;}else{a=s.x-s.d/2;b=s.y-s.d/2;c2=s.x+s.d/2;d2=s.y+s.d/2;}x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,c2);y1=Math.max(y1,d2);});
 x0-=1;y0-=1;x1+=1;y1+=1;
 var k=.5,pp=ppm*2,area=(x1-x0)*(y1-y0)*pp*pp;if(area>900000){k=Math.sqrt(area/900000)*.5;pp=ppm/k;}
 var W=Math.ceil((x1-x0)*pp),H=Math.ceil((y1-y0)*pp),N=W*H,i,x,y;
 var cv=document.createElement('canvas');cv.width=W;cv.height=H;var g=cv.getContext('2d',{willReadFrequently:true});
 var ip=new Path2D();geo.cut.forEach(function(s){camShape(ip,pp,-x0*pp,-y0*pp,s);});g.fillStyle='#fff';g.fill(ip);
 var md=g.getImageData(0,0,W,H).data,IM=new Float32Array(N);for(i=0;i<N;i++)IM[i]=md[i*4+3]/255;
 var bev=gblur(IM,W,H,Math.max(1.5,.9*pp));
 var glassIsland=geo.cut.some(function(s){return s.k==='rr';});
 var HT=new Float32Array(N),A=new Float32Array(N*3),TY=new Uint8Array(N),TQ=new Float32Array(N);
 var lens=geo.lens||[],dots=geo.dots||[],icol=hex2rgb(mix(darken(col,.1),'#2a2c30',.22)),ir0=icol[0]/255,ig0=icol[1]/255,ib0=icol[2]/255;
 for(y=0;y<H;y++)for(x=0;x<W;x++){
  i=y*W+x;if(IM[i]<=.002)continue;
  var mx=x0+(x+.5)/pp,my=y0+(y+.5)/pp,e=Math.min(1,Math.max(0,(bev[i]-.3)/.7));e=e*e*(3-2*e);
  var h=e*.45*pp,ar,ag,ab,n=fbm(mx*6,my*6);
  var fz=.95+.1*n;ar=ir0*fz;ag=ig0*fz;ab=ib0*fz;
  var ty=0;
  for(var di=0;di<dots.length;di++){var D=dots[di],ddx=mx-D.x,ddy=my-D.y,dr=D.d/2,dq=Math.sqrt(ddx*ddx+ddy*ddy)/dr;if(dq>1.15)continue;
   if(dq>1){h+=(1-(dq-1)/.15)*.12*pp;break;}
   if(D.k==='mic'){h-=.3*pp*(1-dq*dq);ar*=.25;ag*=.25;ab*=.25;ty=2;break;}
   if(dq>.82){var t3=(dq-.82)/.18;h+=(.25+.2*Math.sin(t3*Math.PI))*pp;ar=ir0*1.15;ag=ig0*1.15;ab=ib0*1.15;ty=1;break;}
   h+=.2*pp;
   if(D.k==='flash'){var fx=ddx/dr*7,fy=ddy/dr*7,fd=Math.abs(fx-Math.round(fx))+Math.abs(fy-Math.round(fy));var fv=.04*(1-Math.min(1,fd*1.4));ar=.86+fv;ag=.83+fv;ab=.7+fv;h+=fv*pp*.5;ty=4;TQ[i]=dq;}
   else{ar=.02;ag=.022;ab=.03;ty=3;TQ[i]=dq*.6;}
   break;}
  if(ty===0)for(var li=0;li<lens.length;li++){
   var L=lens[li],dx=mx-L.x,dy=my-L.y,r=L.d/2,dist=Math.sqrt(dx*dx+dy*dy),q=dist/r;if(q>1.08)continue;
   var base=h;
   if(q>1){var t0=(q-1)/.08;h=base+(1-t0)*.1*pp;continue;}
   if(q>=.9){
    var t=(1-q)/.1,prof=Math.pow(Math.sin(Math.min(1,t)*Math.PI*.5+.0001),.6);h=base+(.3+.7*prof)*pp;
    var br=vn(dist*pp*.9,li*7.1)*.6+vn(dist*pp*.3,li+3.3)*.4;ar=ir0*(1.12+.1*br);ag=ig0*(1.12+.1*br);ab=ib0*(1.12+.1*br);ty=1;
   }else if(q>=.73){var t2=(q-.73)/.17;h=base+(.95+.12*Math.sin(t2*Math.PI))*pp;var hn=vn(dist*pp*.5,li*3.7);ar=.045+.01*hn;ag=.047+.01*hn;ab=.055+.01*hn;ty=2;}
   else{
    var qq=q/.73;h=base+(.75+.28*(1-qq*qq))*pp;ar=.008+.012*qq;ag=.01+.016*qq;ab=.016+.03*qq;
    [.64,.44,.26].forEach(function(rq){var dd=Math.abs(qq-rq)*r*.73*pp;if(dd<1.6){var v=.035*(1-dd/1.6);ar+=v;ag+=v;ab+=v*1.2;}});
    if(qq<.16){var cc=qq/.16;ar*=cc*cc;ag*=cc*cc;ab*=cc*cc;}
    var hx=dx/(r*.73)+.34,hy=dy/(r*.73)+.36,hk=hx*hx/.05+hy*hy/.02;if(hk<1){var hv=(1-hk)*(1-hk)*.55;ar+=hv;ag+=hv;ab+=hv;}
    var hx2=dx/(r*.73)-.3,hy2=dy/(r*.73)-.32,hk2=(hx2*hx2+hy2*hy2)/.006;if(hk2<1){var hv2=(1-hk2)*.35;ar+=hv2*.7;ag+=hv2*.8;ab+=hv2;}
    ty=3;TQ[i]=qq*.5+Math.atan2(dy,dx)/TAU*.35;
   }
   break;
  }
  HT[i]=h;A[i*3]=ar;A[i*3+1]=ag;A[i*3+2]=ab;TY[i]=ty;
 }
 var HBl=gblur(HT,W,H,Math.max(1.5,.8*pp)),IMb=gblur(IM,W,H,Math.max(1.5,.7*pp)),soff=1.1*pp;
 var Lx=-.42,Ly=-.6,Lz=.68,ll=Math.sqrt(Lx*Lx+Ly*Ly+Lz*Lz);Lx/=ll;Ly/=ll;Lz/=ll;
 var Hx=Lx,Hy=Ly,Hz=Lz+1,hl=Math.sqrt(Hx*Hx+Hy*Hy+Hz*Hz);Hx/=hl;Hy/=hl;Hz/=hl;
 var img=g.createImageData(W,H),od=img.data;
 for(y=1;y<H-1;y++)for(x=1;x<W-1;x++){
  i=y*W+x;var a=IM[i];if(a<=.002)continue;
  var nx=-(HT[i+1]-HT[i-1])*.5,ny=-(HT[i+W]-HT[i-W])*.5,nl=1/Math.sqrt(nx*nx+ny*ny+1),nz=nl;nx*=nl;ny*=nl;
  var ndl=Math.max(0,nx*Lx+ny*Ly+nz*Lz),ndh=Math.max(0,nx*Hx+ny*Hy+nz*Hz),rx=2*nz*nx,ry=2*nz*ny;
  var sky=Math.min(1,Math.max(0,.52-ry*.95)),env=.08+.92*sky*sky,wx=(rx+.36)/.2,wy=(ry+.44)/.17,q2=wx*wx+wy*wy,win=q2<1?(1-q2*q2):0;
  var ao=Math.min(1,Math.max(.25,1-Math.max(0,HBl[i]-HT[i])/(.25*pp)*.6)),ty=TY[i],ar=A[i*3],ag=A[i*3+1],ab=A[i*3+2],R1,G1,B1;
  var mxx=x0+(x+.5)/pp,myy=y0+(y+.5)/pp,u4=mxx/geo.w*.8+myy/geo.h*.35+rx*.9+ry*.3,b1=(u4-.42)/.07,b2=(u4-.78)/.2,band=Math.exp(-b1*b1)+.35*Math.exp(-b2*b2);
  var sxi=Math.round(x-.57*soff),syi=Math.round(y-.82*soff),inl=(sxi>=0&&syi>=0&&sxi<W&&syi<H)?IMb[syi*W+sxi]:0,lipSh=1-.5*Math.max(0,1-inl*1.6)-.25*Math.max(0,1-IMb[i]*1.4);ao*=Math.max(.3,lipSh);
  if(ty===1){var sp=Math.pow(ndh,30)*.5+band*.2,e2=env*.4+win*.3;R1=ar*(.35+.55*ndl+e2)+sp;G1=ag*(.35+.55*ndl+e2)+sp;B1=ab*(.35+.55*ndl+e2)+sp;}
  else if(ty===3){var t=.7+TQ[i]*.4,cr=.5+.5*Math.cos(TAU*t),cg=.5+.5*Math.cos(TAU*(t+.33)),cb=.5+.5*Math.cos(TAU*(t+.67)),coat=.03+.05*(1-nz)*4,sp3=Math.pow(ndh,160)*1.2+win*.6+band*.16;
   R1=ar+cr*coat+sp3;G1=ag+cg*coat+sp3;B1=ab+cb*coat+sp3;}
  else if(ty===2){var sp2=Math.pow(ndh,50)*.35+band*.1+env*.04;R1=ar*(.4+.6*ndl)+sp2;G1=ag*(.4+.6*ndl)+sp2;B1=ab*(.4+.6*ndl)+sp2;}
  else if(ty===4){var sp4=Math.pow(ndh,80)*.5+band*.15+win*.4,fd2=.55+.45*ndl;R1=ar*fd2+sp4;G1=ag*fd2+sp4;B1=ab*fd2+sp4;}
  else{var sp0=glassIsland?Math.pow(ndh,40)*.25+band*.13+env*.03:Math.pow(ndh,30)*.3+env*.1+band*.1;var dif=(.38+.62*ndl);R1=ar*dif+sp0;G1=ag*dif+sp0;B1=ab*dif+sp0;}
  var j=i*4;od[j]=Math.min(255,R1*ao*255);od[j+1]=Math.min(255,G1*ao*255);od[j+2]=Math.min(255,B1*ao*255);od[j+3]=a*255;
 }
 g.clearRect(0,0,W,H);g.putImageData(img,0,0);
 var out={c:cv,x0:x0,y0:y0,w:W*k,h:H*k,pp:pp};if(LASTCAM.size>40)LASTCAM.clear();LASTCAM.set(bk,out);
 if(CAMC.size>16)CAMC.clear();CAMC.set(key,out);return out;
}
export function drawCamera(c: CanvasRenderingContext2D, geo: ProductModel, ppm: number, ox: number, oy: number, color: string): void {
 if(!geo.cut||!geo.cut.length)return;
 var ci=cameraImage(geo,ppm,color);c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(ci.c,ox+ci.x0*ppm,oy+ci.y0*ppm,ci.w,ci.h);c.restore();
}

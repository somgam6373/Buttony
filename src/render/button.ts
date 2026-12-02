// @ts-nocheck -- 원본의 픽셀 연산을 그대로 옮긴 파일. 내보내는 함수의 시그니처만 타입을 붙였다.
import type { Btn } from '../core/types'
import { TAU, rrPath } from '../core/path'
import { hex2rgb } from '../core/color'
import { fbm, gblur, vn } from './noise'
import { interacting } from './redraw'

const MCV = document.createElement('canvas')
const MCX = MCV.getContext('2d', { willReadFrequently: true })
/** 재질별 조명 계수 */
const BM = {
 gloss:{amb:.30,kd:.74,ks:1.0,sh:110,env:.22,win:.95,fres:.45},
 matte:{amb:.36,kd:.74,ks:.08,sh:9,env:0,win:0,fres:.06},
 metal:{amb:.16,kd:.32,ks:1.15,sh:42,env:1,win:.75,fres:.15,metal:true},
 pearl:{amb:.40,kd:.62,ks:.6,sh:38,env:.22,win:.55,fres:.4,pearl:true},
 wood:{amb:.36,kd:.74,ks:.22,sh:18,env:.04,win:.15,fres:.08},
 fabric:{amb:.40,kd:.72,ks:.03,sh:5,env:0,win:0,fres:.02}
}
const SPR = new Map()
const LASTSPR = new Map()

function shapePath(c,shape,R){
 var i,a,r,x,y;c.beginPath();
 if(shape==='round'){c.arc(0,0,R,0,TAU);}
 else if(shape==='oval'){c.ellipse(0,0,R,R*.78,0,0,TAU);}
 else if(shape==='square'){rrPath(c,-R*.86,-R*.86,R*1.72,R*1.72,R*.34);}
 else if(shape==='flower'){for(i=0;i<=180;i++){a=i/180*TAU;r=R*(.84+.16*Math.cos(6*a));x=r*Math.cos(a);y=r*Math.sin(a);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}}
 else if(shape==='heart'){var s=R/16.5;for(i=0;i<=120;i++){a=i/120*TAU;x=16*Math.pow(Math.sin(a),3)*s;y=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*s+R*.06;if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}}
 else if(shape==='star'){for(i=0;i<10;i++){a=-Math.PI/2+i*Math.PI/5;r=i%2?R*.5:R;x=r*Math.cos(a);y=r*Math.sin(a);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}}
 else if(shape==='hex'){for(i=0;i<6;i++){a=-Math.PI/2+i*Math.PI/3;x=R*.96*Math.cos(a);y=R*.96*Math.sin(a);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}}
 c.closePath();
}
function maskOf(S,draw){MCV.width=MCV.height=S;MCX.setTransform(1,0,0,1,S/2,S/2);MCX.fillStyle='#fff';MCX.strokeStyle='#fff';MCX.lineJoin='round';draw(MCX);var d=MCX.getImageData(0,0,S,S).data,m=new Float32Array(S*S);for(var i=0;i<m.length;i++)m[i]=d[i*4+3]/255;return m;}
function sqw(u,pw){var f=u-Math.floor(u),d=Math.abs(f-.5)-.25;return Math.max(0,Math.min(1,.5-d/pw));}
function cl01(v){return v<0?0:v>1?1:v;}
function patMask(pat,lx,ly,n,px,rad){
 var h=n*.5,pw=Math.max(.02,h*px),a,b,fx,fy,row,u;
 if(pat==='stripe')return sqw(lx*h,pw);
 if(pat==='diag')return sqw((lx+ly)*.7071*h,pw);
 if(pat==='check'){a=sqw(lx*h,pw);b=sqw(ly*h,pw);return a+b-2*a*b;}
 if(pat==='dot'){row=Math.floor(ly*h);u=lx*h+((row&1)?.5:0);fx=u-Math.floor(u)-.5;fy=ly*h-row-.5;return cl01((.27-Math.sqrt(fx*fx+fy*fy))/pw+.5);}
 if(pat==='grid'){fx=Math.abs(lx*h-Math.round(lx*h));fy=Math.abs(ly*h-Math.round(ly*h));return Math.max(cl01((.09-fx)/pw+.5),cl01((.09-fy)/pw+.5));}
 if(pat==='zig'){u=lx*h;var tri=Math.abs((u-Math.floor(u))-.5)*2;return sqw(ly*h+tri*.5,pw*1.6);}
 if(pat==='wave')return sqw(ly*h+.3*Math.sin(lx*h*Math.PI),pw*1.6);
 if(pat==='ring')return sqw(rad*h,pw);
 if(pat==='burst'){var sec=Math.max(3,Math.round(n*1.5)),ang=Math.atan2(ly,lx)/TAU*sec;return sqw(ang,Math.max(.02,sec/TAU*px/Math.max(rad,.12)));}
 if(pat==='speckle'){return cl01((fbm(lx*n*.45+7,ly*n*.45+3)-.55)/.06);}
 if(pat==='ombre'){var t=cl01((ly+.9)/1.8);return t*t*(3-2*t)*.9;}
 return 0;
}
function buttonSprite(b,R){
 var Rq=Math.max(2,Math.round(R*2)/2),bk=[b.shape,b.holes,b.mat,b.color,b.rim?1:0,b.thread?1:0,b.tc,b.ts,b.rot,b.pat||'none',b.pc||'',b.ps||6].join('|'),key=bk+'|'+Rq,hit=SPR.get(key);
 if(hit)return hit;
 var last=LASTSPR.get(bk);if(interacting&&last)return {c:last.c,sh:last.sh,S:last.S,k:Rq/last.r};
 var k=Rq>220?Rq/220:1,r=Rq/k,out=paintButtonSprite(b,r,Math.ceil(r*3.4+8));out.k=k;out.r=r;
 if(SPR.size>320)SPR.clear();SPR.set(key,out);if(LASTSPR.size>400)LASTSPR.clear();LASTSPR.set(bk,out);return out;
}
function paintButtonSprite(b,R,S){
 var N=S*S,c0=S/2,rot=(b.rot||0)*Math.PI/180,cr=Math.cos(rot),sr=Math.sin(rot),mat=b.mat,P=BM[mat]||BM.gloss,i,x,y;
 var M=maskOf(S,function(q){q.rotate(rot);shapePath(q,b.shape,R);q.fill();});
 var d=R*.21,hr=R*.1,pts=b.holes==='4'?[[-d,-d],[d,-d],[-d,d],[d,d]]:b.holes==='2'?[[-d,0],[d,0]]:[];
 var dome=b.holes==='shank'||b.holes==='0'||mat==='fabric';
 var HM=pts.length?maskOf(S,function(q){q.rotate(rot);pts.forEach(function(p){q.beginPath();q.arc(p[0],p[1],hr,0,TAU);q.fill();});}):null;
 var RM=b.rim?maskOf(S,function(q){q.rotate(rot);q.scale(.72,.72);shapePath(q,b.shape,R);q.lineWidth=R*.07/.72;q.stroke();}):null;
 var IM=!dome?maskOf(S,function(q){q.rotate(rot);q.scale(.66,.66);shapePath(q,b.shape,R);q.fill();}):null;
 var bev=gblur(M,S,S,R*.22),IB=IM?gblur(IM,S,S,R*.09):null,RB=RM?gblur(RM,S,S,R*.03):null,HB=HM?gblur(HM,S,S,R*.03):null;
 var H=new Float32Array(N),A=new Float32Array(N*3),AL=new Float32Array(N),bc=hex2rgb(b.color),r0=bc[0]/255,g0=bc[1]/255,b0=bc[2]/255,inv=1/R;
 var TS=null,tw=R*.068,TH=new Uint8Array(N),PH=new Float32Array(N),tcol=hex2rgb(b.tc),tr0=tcol[0]/255,tg0=tcol[1]/255,tb0=tcol[2]/255;
 if(b.thread&&pts.length){
  var sl=pts.length===2?[[[-d,0],[d,0]]]:b.ts==='par'?[[[-d,-d],[d,-d]],[[-d,d],[d,d]]]:b.ts==='box'?[[[-d,-d],[d,-d]],[[d,-d],[d,d]],[[d,d],[-d,d]],[[-d,d],[-d,-d]]]:[[[-d,-d],[d,d]],[[d,-d],[-d,d]]];
  TS=sl.map(function(l){var vx=l[1][0]-l[0][0],vy=l[1][1]-l[0][1],L2=vx*vx+vy*vy;return [l[0][0],l[0][1],vx,vy,L2,Math.sqrt(L2)];});
 }
 var BPt=b.pat||'none',PM=BPt!=='none',pc3=hex2rgb(b.pc||'#F4F1EA'),pcr=pc3[0]/255,pcg=pc3[1]/255,pcb=pc3[2]/255,pN=b.ps||6,px1=1/R;
 var SLx=(-.57*cr+-.82*sr)*R*.06,SLy=(.57*sr+-.82*cr)*R*.06;
 var fM=Math.min(26,R*.35),fMe=Math.min(95,R*.9),fP=Math.min(95,R),fF=Math.max(5,Math.min(30,R/4.5));
 for(y=0;y<S;y++)for(x=0;x<S;x++){
  i=y*S+x;AL[i]=1;if(bev[i]<=.002)continue;
  var px=x+.5-c0,py=y+.5-c0,lx=(px*cr+py*sr)*inv,ly=(-px*sr+py*cr)*inv,rad=Math.sqrt(lx*lx+ly*ly);
  var e=Math.min(1,Math.max(0,(bev[i]-.3)/.7));e=e*e*(3-2*e);
  var h=e*R*.15;
  if(dome)h+=Math.max(0,1-rad*rad)*R*(mat==='fabric'?.3:.17)*Math.min(1,bev[i]*2);
  if(IB)h-=IB[i]*R*.045;
  if(RB)h-=RB[i]*R*.04;
  if(HB)h-=HB[i]*R*.32;
  var ar=r0,ag=g0,ab=b0,mh=0,n,f,t;
  if(mat==='matte'){n=fbm(lx*fM,ly*fM);f=.92+.16*n;ar*=f;ag*=f;ab*=f;mh=(n-.5)*R*.007;}
  else if(mat==='gloss'){n=fbm(lx*4+3,ly*4);f=.97+.06*n;ar*=f;ag*=f;ab*=f;}
  else if(mat==='metal'){n=vn(rad*fMe,7.3)*.55+vn(rad*fMe*.33,2.1)*.25+fbm(lx*3,ly*3)*.2;f=.8+.34*n;ar*=f;ag*=f;ab*=f;mh=(n-.5)*R*.005;}
  else if(mat==='pearl'){
   var w=fbm(lx*1.7+5,ly*1.7+1),cloud=fbm(lx*3.2+9,ly*3.2+2);
   var ph=(lx*.55+ly*.83)*Math.min(13,R*.16)+w*4,ln=Math.sin(ph*Math.PI);ln=ln*ln;
   var pr=r0*.88+.12,pg=g0*.88+.12,pb=b0*.88+.12;f=.95+.06*cloud-.03*ln;
   ar=pr*f;ag=pg*f;ab=pb*f;mh=(ln-.5)*R*.0012;PH[i]=w*1.3+cloud*.4+ln*.06;
  }
  else if(mat==='wood'){
   var wp=fbm(lx*1.5+2,ly*5)*1.7;t=ly*4.6+wp*1.3+lx*.35;var fr=t-Math.floor(t),ring=Math.pow(Math.abs(Math.sin(fr*Math.PI)),.6);
   var pore=vn(lx*6+11,ly*fP)*vn(lx*3+4,ly*fP*.42);f=.7+.34*ring-.25*Math.max(0,pore-.42);
   ar*=f;ag*=f*.96;ab*=f*.9;mh=(ring-.5)*R*.005-Math.max(0,pore-.5)*R*.014;
  }
  else if(mat==='fabric'){
   var u=(lx+ly)*fF,v=(lx-ly)*fF,cu=Math.floor(u),cv=Math.floor(v),fu=u-cu,fv=v-cv,top=(((cu-cv)%4)+4)%4<2;
   var th=top?Math.sin(fu*Math.PI):Math.sin(fv*Math.PI),fz=fbm(lx*fF*1.7,ly*fF*1.7);
   f=.74+.3*th+.08*(fz-.5);ar*=f;ag*=f;ab*=f;mh=th*R*.016+(fz-.5)*R*.004;
  }
  if(PM){var pm=patMask(BPt,lx,ly,pN,px1,rad);if(pm>0){ar=ar*(1-pm)+pcr*pm*(.9+.1*ar);ag=ag*(1-pm)+pcg*pm*(.9+.1*ag);ab=ab*(1-pm)+pcb*pm*(.9+.1*ab);}}
  if(HM){var hc=HM[i];AL[i]=1-hc*.8;var dk=1-HB[i]*.55;ar*=dk;ag*=dk;ab*=dk;}
  h+=mh;
  if(TS){
   var qx=lx*R,qy=ly*R,best=-1e9,bcov=0,ba=0,bc=0,shd=0;
   for(var si=0;si<TS.length;si++){
    var sg=TS[si],tt=Math.max(0,Math.min(1,((qx-sg[0])*sg[2]+(qy-sg[1])*sg[3])/sg[4])),ex=qx-sg[0]-sg[2]*tt,ey=qy-sg[1]-sg[3]*tt,dd=Math.sqrt(ex*ex+ey*ey);
    if(dd<tw+.75){var pf=Math.max(0,1-(dd/tw)*(dd/tw)),prof=Math.sqrt(pf),th=prof*tw*.95+R*.006+si*R*.012;if(th>best){best=th;bcov=Math.min(1,tw+.75-dd);ba=tt*sg[5];bc=(ex*sg[3]-ey*sg[2])/sg[5];}}
    var sx=qx+SLx,sy=qy+SLy,t2=Math.max(0,Math.min(1,((sx-sg[0])*sg[2]+(sy-sg[1])*sg[3])/sg[4])),fx=sx-sg[0]-sg[2]*t2,fy=sy-sg[1]-sg[3]*t2,d2=Math.sqrt(fx*fx+fy*fy);
    if(d2<tw*1.7)shd=Math.max(shd,1-d2/(tw*1.7));
   }
   if(bcov>0){
    var ply=Math.sin((ba+bc*1.4)/(tw*.62)*Math.PI),pl2=.5+.5*ply,fz=fbm(qx/(tw*.35)+3,qy/(tw*.35)+7);
    var tf=(.72+.28*pl2)*(.92+.16*fz);
    ar=ar*(1-bcov)+tr0*tf*bcov;ag=ag*(1-bcov)+tg0*tf*bcov;ab=ab*(1-bcov)+tb0*tf*bcov;
    h+=(best+pl2*R*.006+(HB?HB[i]*R*.27:0))*bcov;AL[i]=AL[i]+(1-AL[i])*bcov;if(bcov>.5)TH[i]=1;
   }else if(shd>0){var sd=1-.5*shd*shd;ar*=sd;ag*=sd;ab*=sd;}
  }
  H[i]=h;A[i*3]=ar;A[i*3+1]=ag;A[i*3+2]=ab;
 }
 var HBl=gblur(H,S,S,R*.1);
 var Lx=-.42,Ly=-.6,Lz=.68,ll=Math.sqrt(Lx*Lx+Ly*Ly+Lz*Lz);Lx/=ll;Ly/=ll;Lz/=ll;
 var Hx=Lx,Hy=Ly,Hz=Lz+1,hl=Math.sqrt(Hx*Hx+Hy*Hy+Hz*Hz);Hx/=hl;Hy/=hl;Hz/=hl;
 var cv2=document.createElement('canvas');cv2.width=cv2.height=S;var g=cv2.getContext('2d'),img=g.createImageData(S,S),o=img.data;
 for(y=1;y<S-1;y++)for(x=1;x<S-1;x++){
  i=y*S+x;var a=M[i];if(a<=.003)continue;
  var nx=-(H[i+1]-H[i-1])*.5,ny=-(H[i+S]-H[i-S])*.5,nl=1/Math.sqrt(nx*nx+ny*ny+1),nz=nl;nx*=nl;ny*=nl;
  var ndl=Math.max(0,nx*Lx+ny*Ly+nz*Lz),ndh=Math.max(0,nx*Hx+ny*Hy+nz*Hz),sp=Math.pow(ndh,P.sh)*P.ks;
  var rx=2*nz*nx,ry=2*nz*ny,sky=Math.min(1,Math.max(0,.52-ry*.95)),env=.1+.9*sky*sky;
  var win=0;if(P.win){var wx=(rx+.36)/.2,wy=(ry+.44)/.17,q2=wx*wx+wy*wy;win=q2<1?(1-q2*q2)*P.win:0;}
  var fres=Math.pow(1-nz,3)*P.fres,ao=Math.min(1,Math.max(.28,1-Math.max(0,HBl[i]-H[i])/(R*.05)*.55));
  var ar2=A[i*3],ag2=A[i*3+1],ab2=A[i*3+2],dif=P.amb+P.kd*ndl,R1,G1,B1;
  if(TH[i]){var td=.34+.8*ndl,tsp=Math.pow(ndh,14)*.14;R1=ar2*td+tsp;G1=ag2*td+tsp;B1=ab2*td+tsp;}
  else if(P.metal){var e2=env*P.env*.9+win;R1=ar2*(dif*.55+e2)+sp*(ar2*.8+.35);G1=ag2*(dif*.55+e2)+sp*(ag2*.8+.35);B1=ab2*(dif*.55+e2)+sp*(ab2*.8+.35);}
  else{var add=sp+win+env*P.env*.25+fres;
   if(P.pearl){
    var tt=PH[i]+(1-nz)*1.4+ndl*.25,ir=Math.cos(TAU*tt),ig=Math.cos(TAU*(tt+.33)),ib=Math.cos(TAU*(tt+.67)),sat=.07+.07*(1-nz);
    var sheen=Math.pow(ndl,3)*.1;
    R1=ar2*dif*(1+ir*sat)+add+sheen;G1=ag2*dif*(1+ig*sat)+add+sheen;B1=ab2*dif*(1+ib*sat)+add+sheen;}
   else{R1=ar2*dif+add;G1=ag2*dif+add;B1=ab2*dif+add;}}
  var j=i*4;o[j]=Math.min(255,R1*ao*255);o[j+1]=Math.min(255,G1*ao*255);o[j+2]=Math.min(255,B1*ao*255);o[j+3]=a*AL[i]*255;
 }
 g.putImageData(img,0,0);
 var SH=gblur(M,S,S,R*.32),CT=gblur(M,S,S,R*.07),sc=document.createElement('canvas');sc.width=sc.height=S;var sg=sc.getContext('2d'),si=sg.createImageData(S,S),so=si.data;
 for(i=0;i<N;i++){var al=.34*SH[i]+.3*CT[i];if(al<.004)continue;so[i*4]=12;so[i*4+1]=14;so[i*4+2]=20;so[i*4+3]=Math.min(255,al*255);}
 sg.putImageData(si,0,0);
 return {c:cv2,sh:sc,S:S};
}
export function drawButton(c: CanvasRenderingContext2D, b: Btn, R: number, shadow: boolean): void {
 var sp=buttonSprite(b,R),D=sp.S*sp.k;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(shadow)c.drawImage(sp.sh,-D/2+R*.05,-D/2+R*.12,D,D);
 c.drawImage(sp.c,-D/2,-D/2,D,D);
 c.restore();
}

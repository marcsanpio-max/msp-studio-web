/* P11 — the sky: a galactic map, the path, the MAVI sculpture and the camera.
   Sculpture = P9/Hub v2 particle ribbon (same code). Camera path = van Wijk & Nuij (2003).
   Nothing follows the cursor. No visible pause: prefers-reduced-motion slows everything and swaps flights for fades. */
(() => {
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const rgb=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const REDUCE=matchMedia("(prefers-reduced-motion: reduce)").matches, SLOW=REDUCE?.15:.5;
const rnd=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x)};
const ez=x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2;

// ---------- sculpture (unchanged from P9 / Hub v2, plus "sp" dispersion and a tint)
const LANES=19;
function Sculpt(per){const Q=[];for(let l=0;l<LANES;l++){const v0=(l/(LANES-1)-.5)*2,blue=l===9,speed=(.00034+.00014*Math.cos(l*1.7))*(blue?1.7:1);for(let i=0;i<per;i++){const j=rnd(i,l);Q.push({l,i,u:(i+j*.9)/per*Math.PI*4,v0:v0+(rnd(l,i)-.5)*.05,s:speed*(.85+.3*j),blue,j,d:rnd(j,l+3),ph:rnd(i+11,l)*6.283,n:[rnd(i,l+21)-.5,rnd(i,l+31)-.5,rnd(i,l+41)-.5]})}}return{Q,rot:.6}}
function ribbon(p,t){const u=p.u,h=u/2,br=1+.045*Math.sin(t*.00021)+.02*Math.sin(t*.00047+1.3),dr=.055*Math.sin(u*3+t*.00052+p.ph)+.03*Math.sin(u*7-t*.00083+p.d*6)+.02*Math.sin(t*.0011+p.ph*2),w=.62*br*(p.v0+dr),R=1+.05*Math.sin(u*2+t*.00031)+.025*Math.sin(u*5-t*.00067);return[(R+w*Math.cos(h))*Math.cos(u),(R+w*Math.cos(h))*Math.sin(u),w*Math.sin(h)+.04*Math.sin(u*4+t*.0006+p.ph)]}
const mx3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const PAL={ice:{SH:[30,74,90],SI:[190,202,214],GL:[214,238,246],blue:true},gold:{SH:[70,56,40],SI:[214,196,166],GL:[246,232,206],blue:false}};
function drawSculpt(g,M,t,dt,cx,cy,R,al=1,dot=1,sp=0,pal=PAL.ice,stp=1){
 M.rot+=dt*.000085*(1+.28*Math.sin(t*.00011));const a=M.rot,cr=Math.cos(a),sr=Math.sin(a),ct=Math.cos(1.02),st=Math.sin(1.02),f=3.4,bl=[];
 for(let i=0;i<M.Q.length;i+=stp){const p=M.Q[i];p.u+=p.s*dt;let[x,y,z]=ribbon(p,t);if(sp){x+=p.n[0]*sp;y+=p.n[1]*sp;z+=p.n[2]*sp}
  const x1=x*cr-y*sr,yy=x*sr+y*cr,y2=yy*ct-z*st,z2=yy*st+z*ct,k=f/(f+y2),de=cl((1-y2)/2,0,1),px=cx+x1*R*k,py=cy-z2*R*k*1.05;
  if(p.blue&&pal.blue){bl.push([px,py,de,k]);continue}
  const L=cl(.64+.6*(-x1*.4+z2*.75-y2*.35),0,1),c=L<.6?mx3(pal.SH,pal.SI,L/.6):mx3(pal.SI,pal.GL,Math.max(0,(L-.6)/.4)**1.8),A=(.12+.72*de)*(.75+.25*p.j)*(.7+.3*L)*al,s=Math.max(.6,(.8+1.05*de)*k*dot);
  g.fillStyle=rgb(c,A);g.fillRect(px-s/2,py-s/2,s,s)}
 g.globalCompositeOperation="lighter";for(const[px,py,de,k]of bl){const s=Math.max(.8,(2+.6*de)*k*dot),h=s*3.2;g.fillStyle=`rgba(47,169,214,${.07*al})`;g.fillRect(px-h/2,py-h/2,h,h);g.fillStyle=`rgba(70,180,225,${(.5+.5*de)*al})`;g.fillRect(px-s/2,py-s/2,s,s)}g.globalCompositeOperation="source-over"}

// ---------- camera path (van Wijk & Nuij 2003), a,b = {x,y,w} in px
function vanWijk(a,b){const rho=Math.SQRT2,r2=2,r4=4,dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy,d1=Math.sqrt(d2),w0=a.w,w1=b.w;
 if(d1<1e-6){const S=Math.log(w1/w0)/rho;return{S:Math.abs(S),f:t=>({x:a.x,y:a.y,w:w0*Math.exp(rho*S*t)})}}
 const b0=(w1*w1-w0*w0+r4*d2)/(2*w0*r2*d1),b1=(w1*w1-w0*w0-r4*d2)/(2*w1*r2*d1),R0=Math.log(Math.sqrt(b0*b0+1)-b0),R1=Math.log(Math.sqrt(b1*b1+1)-b1),S=(R1-R0)/rho,co=Math.cosh(R0);
 return{S:Math.abs(S),f:t=>{const s=t*S,u=w0/(r2*d1)*(co*Math.tanh(rho*s+R0)-Math.sinh(R0));return{x:a.x+u*dx,y:a.y+u*dy,w:w0*co/Math.cosh(rho*s+R0)}}}}
const cr=(P,u)=>{const n=P.length-1,x=cl(u,0,.9999)*n,i=Math.floor(x),f=x-i,a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n,i+2)];return[0,1,2].map(k=>.5*((2*b[k])+(-a[k]+c[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(-a[k]+3*b[k]-3*c[k]+d[k])*f*f*f))};

// ---------- layout of the map, in fractions of the viewport. [x, y, depth 0 far … 1 near]
const ME=[.13,.86,.95], MG=[.46,.685,.66], CORE=[.70,.36];
// main path: from the author (near, bottom-left) to MAVI, then on towards the core (room for future projects, nothing announced)
const MAIN=[[.03,.97,1],ME,[.24,.80,.88],[.35,.735,.78],MG,[.56,.60,.56],[.62,.525,.46],[.66,.46,.38],[.685,.41,.32],[.70,.375,.28]];
const UM=4/9; // MAVI position along MAIN (index 4 of 9 segments)
const SPUR=[MG,[.52,.72,.70],[.565,.745,.73],[.585,.755,.74]]; // the guided case: a short side branch close to MAVI
const pp=d=>.34+.74*Math.pow(d,1.25), mz=d=>Math.pow(pp(d)/pp(MG[2]),1.6);

const Sky={};window.Sky=Sky;
let cv,g,w=0,h=0,dpr=1,last=0,clock=40000;
const M=Sculpt(240), Mini=Sculpt(34);
let cam={x:.5,y:.5,z:1}, fl=null, veil=0, fade=null, at="map";
let dock=0, dockTw=null, dockRect=null; // 0 = sculpture in the sky, 1 = docked as the tool emblem
let worldA=1, worldTw=null; // how visible the sky is behind the tool
let labels={}, onSculpt=null, S={x:0,y:0,r:1}, TS={x:0,y:0,r:0,a:0}, MS={x:0,y:0,r:0,a:0};
let tool=false, bk=null, bx_=null, bkOK=false, fN=0; // tool open → cheaper sky

// colours of the disk, written once each: 2 scales x 16 tones x 64 levels of light
const TONES=[];
function tone(k,c,a){const ci=Math.round(c*15),ai=Math.round(a*75),n=(k*16+ci)*80+ai;return TONES[n]||(TONES[n]=rgb(k?mx3([120,160,176],[250,236,212],ci/15):mx3([112,162,186],[236,214,178],ci/15),(ai/75).toFixed(3)))}
// disk of the galaxy: particles in a rotating plane (differential rotation, very slow)
const NP=REDUCE?5000:8000, disk=[];
for(let i=0;i<NP;i++){const a=rnd(i,1),b=rnd(i,2),c=rnd(i,3),e=rnd(i,4);let r,th;
 if(a<.75){r=.06+1.45*Math.pow(b,.8);const arm=c<.5?0:Math.PI;th=arm+2.6*Math.log(r+.1)+(e-.5)*(.38+.2/(r+.15))}
 else{r=.04+1.7*Math.pow(b,.7);th=c*6.283}
 disk.push({r,th,ph:e*6.283,j:rnd(i,5),lane:rnd(i,6),k:a<.75?1:0})}
// the continuous medium of the disk (glow of the arms), face-on, low resolution; it rotates with the particles
function makeArms(){const N=320,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d");x.globalCompositeOperation="lighter";
 for(const p of disk){if(!p.k&&p.j<.6)continue;const X=N/2+p.r*Math.cos(p.th)*N/3.6,Y=N/2+p.r*Math.sin(p.th)*N/3.6,core=Math.exp(-p.r*p.r*6);
  x.fillStyle=core>.2?`rgba(214,204,186,${.018+.03*core})`:`rgba(90,134,150,.04)`;x.fillRect(X-2,Y-2,4,4)}
 const o=document.createElement("canvas");o.width=o.height=N;const y=o.getContext("2d");y.filter="blur(5px)";y.drawImage(c,0,0);return o}
const stars=[];for(let i=0;i<620;i++)stars.push([rnd(i,51),rnd(i,52),rnd(i,53),rnd(i,54)]);
let neb=null,arms=null; // soft nebulae, rendered once at low resolution
function makeNeb(){const W=200,H=120,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),im=x.createImageData(W,H);
 const hs=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)},ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,k=y-j,u=f*f*(3-2*f),v=k*k*(3-2*k);return lerp(lerp(hs(i,j),hs(i+1,j),u),lerp(hs(i,j+1),hs(i+1,j+1),u),v)},fb=(x,y)=>.55*ns(x,y)+.28*ns(x*2.1+3,y*2.1+1)+.17*ns(x*4.3+7,y*4.3+5);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const X=i/W,Y=j/H,v=fb(X*5+2,Y*4+9),band=Math.exp(-((Y-(.5-.35*(X-.6)))**2)/.03),a=cl((v-.45)*1.6,0,1)*(.25+.75*band)*Math.sin(Math.PI*X)*Math.sin(Math.PI*Y),c=mx3([20,56,76],[118,104,96],cl((v-.5)*2.0,0,1));
  im.data.set([c[0],c[1],c[2],255*a],(j*W+i)*4)}x.putImageData(im,0,0);return c}

function size(){dpr=Math.min(Sky.maxDpr||2,devicePixelRatio||1);w=innerWidth;h=innerHeight;cv.width=w*dpr;cv.height=h*dpr;g=cv.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);bk=document.createElement("canvas");bk.width=w*dpr;bk.height=h*dpr;bx_=bk.getContext("2d");bx_.setTransform(dpr,0,0,dpr,0,0);bkOK=false}
// camera targets
function targets(){const sx=MG[0]*w,top=sculptTop(),R=sculptR(),small=w<720;
 const hr=Math.min(.07*w,90)+Math.min(520,.86*w)+70;let zM=small?1.2:cl((h*.21)/R,1.3,1.9);
 if(!small)zM=Math.max(.8,Math.min(zM,(w-hr)/(2.1*R)));
 const tx=small?.5*w:Math.max(.71*w,hr+R*zM*1.05), ty=small?.13*h:.46*h;
 const zE=small?1.5:1.75, ex=small?.5*w:.33*w, ey=small?.36*h:.52*h;
 return{map:{x:.5,y:.5,z:1},mavi:{x:(sx-(tx-w/2)/zM)/w,y:(top-(ty-h/2)/zM)/h,z:zM},me:{x:(ME[0]*w-(ex-w/2)/(zE*mz(ME[2])))/w,y:(ME[1]*h-(ey-h/2)/(zE*mz(ME[2])))/h,z:zE}}}
const sculptR=()=>Math.min(h*.14,w*.10), sculptTop=()=>MG[1]*h-Math.max(sculptR()*1.96,sculptR()*1.02+64);

Sky.init=(canvas,lab,onS)=>{cv=canvas;labels=lab;onSculpt=onS;size();neb=makeNeb();addEventListener("resize",()=>{size();bkOK=false;if(!fl)cam={...targets()[at==="tool"?"mavi":at]}});
 // the symbols open their stop, like their labels: the sculpture (MAVI), the miniature (Tutorial) and the star (About me)
 cv.addEventListener("click",e=>{if(at!=="map"||fl)return;if(hitS(e)){onSculpt&&onSculpt()}else if(hitP(e,TS))labels.tour&&labels.tour.click();else if(hitP(e,MS))labels.me&&labels.me.click()});
 cv.addEventListener("mousemove",e=>{cv.style.cursor=at==="map"&&(hitS(e)||hitP(e,TS)||hitP(e,MS))?"pointer":""});
 cam={...targets().map};arms=makeArms();requestAnimationFrame(loop)};
const hitP=(e,P)=>P.a>.3&&Math.hypot(e.clientX-P.x,e.clientY-P.y)<P.r;
const hitS=e=>Math.hypot((e.clientX-S.x)/1.6,(e.clientY-S.y)/.9)<S.r;
Sky.state=()=>at;
// fly the camera; returns a promise. Reduced motion: a short fade through dark.
Sky.fly=(to)=>new Promise(res=>{const T=targets(),tg=T[to==="tool"?"mavi":to];
 if(REDUCE){fade={t0:performance.now(),tg,sw:0,res,to};return}
 const p=vanWijk({x:cam.x*w,y:cam.y*h,w:w/cam.z},{x:tg.x*w,y:tg.y*h,w:w/tg.z});
 if(p.S<1e-3){at=to;res();return}
 fl={p,t0:performance.now(),D:cl(p.S*2400,1100,1800),res,to}});
Sky.jump=(to)=>{at=to;cam={...targets()[to==="tool"?"mavi":to]}};
// dock / undock the sculpture into the tool's header emblem
Sky.dock=(k,rectFn,D=900)=>new Promise(res=>{dockRect=rectFn||dockRect;if(REDUCE)D=1;dockTw={a:dock,b:k,t0:performance.now(),D,res}});
Sky.world=(k,D=900)=>{worldTw={a:worldA,b:k,t0:performance.now(),D:REDUCE?1:D}};
Sky.setTool=v=>{tool=v;if(v)at="tool"};

let lite=0,heavy=0;
function loop(now){if(Sky.paused){last=0;requestAnimationFrame(loop);return}   // paused by the Tutorial while MAVI is off screen
 const dt=(last?Math.min(50,now-last):16)*SLOW;last=now;clock+=dt;
 // tool open and docked: draw every other frame (the sky is a backdrop there)
 if(tool&&dock>=1&&!dockTw&&!worldTw&&(Math.floor(now/16.7)%2)){requestAnimationFrame(loop);return}
 const c0=performance.now();frame(now,dt,clock);const c1=performance.now()-c0;Sky.cost=(Sky.cost||c1)*.95+c1*.05;Sky.costMax=Math.max(Sky.costMax||0,c1);
 // a slow device (most frames above 24 ms) draws half the particles from then on
 if(!lite){heavy=Math.max(0,heavy+(c1>24?1:-1));if(heavy>25)Sky.lite=lite=1}requestAnimationFrame(loop)}

function frame(now,dt,t){const T=targets();let bell=0;veil=0;
 if(fl){const k=cl((now-fl.t0)/fl.D,0,1),q=fl.p.f(ez(k));cam={x:q.x/w,y:q.y/h,z:w/q.w};bell=Math.sin(Math.PI*k)**2;if(k>=1){const r=fl.res;at=fl.to;fl=null;cam={...T[at==="tool"?"mavi":at]};r()}}
 else if(fade){const k=cl((now-fade.t0)/600,0,1);veil=1-Math.abs(2*k-1);if(k>=.5&&!fade.sw){cam={...fade.tg};fade.sw=1}if(k>=1){at=fade.to;const r=fade.res;fade=null;r()}}
 if(dockTw){const k=cl((now-dockTw.t0)/dockTw.D,0,1);dock=lerp(dockTw.a,dockTw.b,ez(k));if(k>=1){const r=dockTw.res;dockTw=null;r()}}
 if(worldTw){const k=cl((now-worldTw.t0)/worldTw.D,0,1);worldA=lerp(worldTw.a,worldTw.b,ez(k));if(k>=1)worldTw=null}
 g.clearRect(0,0,w,h);
 const cx=cam.x*w,cy=cam.y*h,zM=T.mavi.z,zp=cl((cam.z-1)/(zM-1),0,1),zme=cl((cam.z-1)/(T.me.z-1),0,1);
 const nearMe=Math.hypot(cam.x-T.me.x,cam.y-T.me.y)<Math.hypot(cam.x-T.mavi.x,cam.y-T.mavi.y);
 const mapA=1-ss(.08,.7,nearMe?zme:zp), WA=worldA;
 const V=(bx,by,m)=>{const z=1+(cam.z-1)*m;return[(bx-cx)*z+w/2,(by-cy)*z+h/2,z]};
 const still=!fl&&!fade&&!dockTw&&!worldTw;fN++;const Mx=MG[0]*w,My=MG[1]*h,Cx=CORE[0]*w,Cy=CORE[1]*h,ox=w*.60,oy=h*.34;
 if(!still||!bkOK||fN%8===0){const G0=g;if(still){g=bx_;g.clearRect(0,0,w,h)}
 // 1. deep sky: nebula band, stars (almost no parallax)
 {const[a0,b0]=V(-.15*w,-.1*h,.1),[a1,b1]=V(1.15*w,.8*h,.1);g.globalAlpha=.38*WA;g.imageSmoothingEnabled=true;g.drawImage(neb,a0,b0,a1-a0,b1-b0);g.globalAlpha=1;
  for(const[x,y,d,b]of stars){const[X,Y]=V(x*w*1.2-.1*w,y*h*.9,.08+.1*d);if(X<0||X>w||Y<0||Y>h)continue;const tw=REDUCE?1:.75+.25*Math.sin(t*.0004+b*40);g.fillStyle=rgb([205,216,224],(.06+.32*b)*tw*(.6+.4*mapA)*WA);const s=.5+.9*d;g.fillRect(X,Y,s,s)}}
 // 2. galaxy disk: the terrain. Small, cool, dim particles; lit only near MAVI (selective light)
 {const cg=V(Cx,Cy,.35),core=g.createRadialGradient(cg[0],cg[1],0,cg[0],cg[1],w*.22*cg[2]);core.addColorStop(0,`rgba(255,238,208,${.34*WA})`);core.addColorStop(.10,`rgba(246,222,184,${.20*WA})`);core.addColorStop(.42,`rgba(128,146,150,${.075*WA})`);core.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=core;g.fillRect(0,0,w,h)}
 g.globalCompositeOperation="lighter";
 const lw=w*.26,lh=h*.18,step=lite||(tool&&dock>=1)?2:1,rot=t*3.2e-6;
 {const[gx,gy,gz]=V(Cx,Cy,.5);g.save();g.translate(gx,gy);g.scale(ox*gz,oy*gz);g.rotate(rot);g.globalAlpha=.50*WA*(tool?.4:1);g.drawImage(arms,-1.778,-1.778,3.556,3.556);g.restore();g.globalAlpha=1}
 const cR=Math.cos(rot),sR=Math.sin(rot);
 // P12: second, softer light along the journey path (the disk is lit where the story goes)
 const PL=[],sg=1/(w*.03)**2;if(mapA>.01)for(let k=0;k<=22;k++){const u=k/22*Math.min(1,UM+.04),[pa,pb]=cr(MAIN,u);PL.push([pa*w,pb*h])}
 for(let i=0;i<NP;i+=step){const p=disk[i],th=p.th+.035*Math.sin(t*.00005+p.ph),rr=p.r*(1+.02*Math.sin(t*.00007+p.ph*1.7));
  const X0=rr*Math.cos(th),Y0=rr*Math.sin(th),X=X0*cR-Y0*sR,Y=X0*sR+Y0*cR;
  const dep=cl(.5+Y*.4,0,1),s=.6+.7*dep,bx=Cx+X*ox,by=Cy+Y*oy;
  let px=bx,py=by;if(bell){px+=(p.j-.5)*bell*30*s;py+=(p.lane-.5)*bell*18*s}
  const[x,y,z]=V(px,py,mz(cl((by-h*.15)/(h*.85),0,1)));if(x<-4||x>w+4||y<-4||y>h+4)continue;
  const dx=(bx-Mx)/lw,dy=(by-My)/lh;let L=Math.exp(-(dx*dx+dy*dy));if(PL.length&&L<.4){if(p.pw!==w*h||(i+fN)%40===0){let m=1e9;for(const[qa,qb]of PL){const e=(bx-qa)**2+(by-qb)**2;if(e<m)m=e}p.pl=Math.exp(-m*sg);p.pw=w*h}L=Math.max(L,.38*mapA*p.pl)}const lane=p.k?(.4+.6*ss(.2,.7,p.lane)):.45,core=Math.exp(-p.r*p.r*5);
  const base=(.15+.38*p.j)*lane*(1-.55*ss(1.1,1.7,p.r))*(1-.45*core);
    const a=cl(base+.5*L*(.4+.6*p.j),0,.85)*WA*(tool?.55:1);
  g.fillStyle=tone(L>.03?1:0,L>.03?cl(L*1.2,0,1):core*.9,a);const q=Math.max(.8,(.5+1.1*s*p.j))*Math.sqrt(z);g.fillRect(x,y,q,q)}
 g.globalCompositeOperation="source-over";
 if(still){g=G0;bkOK=true}else bkOK=false}
 if(still)g.drawImage(bk,0,0,w,h);
 // light pool under MAVI (selective)
 {const[px,py,z]=V(Mx,My,1),pl=g.createRadialGradient(px,py,0,px,py,w*.20*z);pl.addColorStop(0,`rgba(232,228,214,${(.16*WA).toFixed(3)})`);pl.addColorStop(1,"rgba(220,232,236,0)");g.fillStyle=pl;g.fillRect(0,0,w,h)}
 // 3. the path: a continuous line (not dots), warm, with slow light moving forward; fades into the far disk
 const PA=mapA*WA;
 if(PA>.01){g.save();g.lineCap="round";g.lineJoin="round";const pts=[];for(let k=0;k<=160;k++){const u=k/160,[a,b,d]=cr(MAIN,u),[x,y,z]=V(a*w,b*h,mz(d));pts.push([x,y,z,u,d])}
  for(let k=1;k<pts.length;k++){const[x0,y0]=pts[k-1],[x1,y1,z,u,d]=pts[k],fo=1-ss(UM+.04,1,u),fi=ss(0,.06,u);
   g.strokeStyle=`rgba(241,221,186,${(.10*fo*fi*PA).toFixed(3)})`;g.lineWidth=7*pp(d)*Math.sqrt(z);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
   g.strokeStyle=`rgba(246,232,206,${(.75*fo*fi*PA).toFixed(3)})`;g.lineWidth=1.3*pp(d)*Math.sqrt(z);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}
  // travelling light, very slow, from the author towards the horizon
  if(!REDUCE)for(let m=0;m<5;m++){const u=((t*.0000105+m/5)%1),[a,b,d]=cr(MAIN,u),[x,y,z]=V(a*w,b*h,mz(d)),fo=(1-ss(UM+.04,1,u))*ss(0,.06,u),rr=2.4*pp(d)*Math.sqrt(z);
   const gl=g.createRadialGradient(x,y,0,x,y,rr*4);gl.addColorStop(0,`rgba(255,240,214,${(.7*fo*PA).toFixed(3)})`);gl.addColorStop(1,"rgba(255,240,214,0)");g.fillStyle=gl;g.fillRect(x-rr*4,y-rr*4,rr*8,rr*8)}
  // the side branch: thinner, dashed, ends close to MAVI
  g.beginPath();for(let k=0;k<=24;k++){const[a,b,d]=cr(SPUR,k/24),[x,y,z]=V(a*w,b*h,mz(d));k?g.lineTo(x,y):g.moveTo(x,y)}
  g.setLineDash([3,4]);g.strokeStyle=`rgba(233,211,168,${(.9*PA).toFixed(3)})`;g.lineWidth=1.4;g.stroke();g.setLineDash([]);g.restore()}
 // 4. the author: a small warm star on the path, no sculpture (secondary)
 {const[x,y,z]=V(ME[0]*w,ME[1]*h,mz(ME[2])),A=WA*(at==="mavi"&&w<720?.12:at==="me"||nearMe?1:.9),r=4*Math.sqrt(z);
  const gl=g.createRadialGradient(x,y,0,x,y,r*7);gl.addColorStop(0,`rgba(255,236,208,${(.35*A).toFixed(3)})`);gl.addColorStop(1,"rgba(255,236,208,0)");g.fillStyle=gl;g.fillRect(x-r*7,y-r*7,r*14,r*14);
  g.fillStyle=`rgba(255,250,240,${A})`;g.beginPath();g.arc(x,y,r*.75,0,7);g.fill();g.strokeStyle=`rgba(241,221,186,${(.5*A).toFixed(3)})`;g.lineWidth=1;g.beginPath();g.arc(x,y,r*2.1,0,7);g.stroke();
  MS={x,y,r:Math.max(16,r*3),a:mapA*WA};place(labels.me,x,y+r*3.2,mapA*WA)}
 // 5. the guided case: a miniature of the sculpture, in champagne, with a faint aura
 {const E=SPUR[SPUR.length-1],[x,y,z]=V(E[0]*w,E[1]*h,mz(E[2])),r=Math.max(7,h*.022)*Math.sqrt(z),A=PA;
  if(A>.01){const au=g.createRadialGradient(x,y-r*.6,0,x,y-r*.6,r*3.2);au.addColorStop(0,`rgba(241,221,186,${(.16*A).toFixed(3)})`);au.addColorStop(1,"rgba(241,221,186,0)");g.fillStyle=au;g.fillRect(x-r*3.2,y-r*3.8,r*6.4,r*6.4);
   drawSculpt(g,Mini,t*1.2,dt*1.2,x,y-r*.7,r,A,.75,bell*.3,PAL.gold)}else Mini.rot+=dt*.0001;
  TS={x,y:y-r*.7,r:Math.max(18,r*1.8),a:A};place(labels.tour,x+r*2.2,y-r*.6,A)}
 // 6. MAVI: the light column and the sculpture (it docks into the tool header when the tool opens)
 const R0=sculptR(),[sx0,sy0,sz]=V(Mx,sculptTop(),1);let SX=sx0,SY=sy0,R=R0*sz;
 if(dock>0&&dockRect){const r=dockRect();SX=lerp(sx0,r.x,dock);SY=lerp(sy0,r.y,dock);R=lerp(R,r.r,dock)}
 S={x:SX,y:SY,r:R};
 {const[gx,gy]=V(Mx,My,1),A=(1-dock)*WA,bm=g.createLinearGradient(0,SY+R*.7,0,gy);bm.addColorStop(0,"rgba(214,238,246,0)");bm.addColorStop(1,`rgba(214,238,246,${(.45*mapA*A).toFixed(3)})`);g.fillStyle=bm;g.fillRect(SX-.8,SY+R*.7,1.6,Math.max(0,gy-SY-R*.7));
  g.fillStyle=`rgba(246,232,206,${(.9*mapA*A).toFixed(3)})`;g.beginPath();g.arc(gx,gy,2.6*Math.sqrt(sz),0,7);g.fill()}
 {const hal=g.createRadialGradient(SX,SY,R*.2,SX,SY,R*1.9);hal.addColorStop(0,`rgba(4,8,12,${.6*(1-dock)})`);hal.addColorStop(1,"rgba(4,8,12,0)");g.fillStyle=hal;g.fillRect(SX-R*2,SY-R*2,R*4,R*4);
  g.globalCompositeOperation="lighter";const gl=g.createRadialGradient(SX,SY,R*.3,SX,SY,R*2.6);gl.addColorStop(0,`rgba(220,236,242,${.07+.04*zp})`);gl.addColorStop(1,"rgba(220,236,242,0)");g.fillStyle=gl;g.fillRect(SX-R*2.6,SY-R*2.6,R*5.2,R*5.2);g.globalCompositeOperation="source-over"}
 drawSculpt(g,M,t,dt,SX,SY,R,1,lerp(lerp(.9,1,zp),.55,dock),bell*.24,PAL.ice,dock>=1&&!dockTw?3:1+lite);
 place(labels.mavi,SX,SY+R*1.02,mapA*WA);
 if(veil){g.fillStyle=`rgba(17,27,35,${veil.toFixed(3)})`;g.fillRect(0,0,w,h)}
 Sky.mapA=mapA;Sky.busy=!!(fl||fade||dockTw)}
function place(el,x,y,a){if(!el)return;const hw=el.classList.contains("stop-tour")?0:el.offsetWidth/2;x=Math.max(hw+6,Math.min(w-(el.classList.contains("stop-tour")?el.offsetWidth:hw)-6,x));el.style.left=x+"px";el.style.top=y+"px";el.style.opacity=a;el.style.visibility=a>.03?"visible":"hidden";el.style.pointerEvents=a>.6&&!Sky.busy?"auto":"none"}
// the hook chart on the intro screen draws itself with the same rules (no animation needed)
})();

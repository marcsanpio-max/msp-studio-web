/* P11 — routing and transitions. One page, no reloads. Hash routes:
   #/ map · #/me · #/mavi · #/mavi/assumptions|pricing|deals[/deal-index] · #/mavi/tutorial */
(() => {
const $=s=>document.querySelector(s), wait=ms=>new Promise(r=>setTimeout(r,ms));
const REDUCE=matchMedia("(prefers-reduced-motion: reduce)").matches, FADE=REDUCE?1:420;
const L={map:$("#map"),me:$("#me"),intro:$("#intro"),tool:$("#tool")};
for(const el of Object.values(L))el.style.transition=`opacity ${FADE}ms ease, visibility ${FADE}ms`;
const show=(k,on)=>L[k].classList.toggle("on",on);
const emblem=()=>{const r=$("#emblemSlot").getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,r:15}};

Sky.init($("#sky"),{me:$("#toMe"),mavi:$("#toMavi"),tour:$("#toTour")},()=>go("#/mavi"));
show("map",true);

// ---------- intro: the Twitter hook, drawn from the data (no hand-typed figures)
// LIVE = the data file is loaded. The public site runs without it until the data review (D1) is passed:
// map, About and the MAVI presentation work; the tool and the Tutorial wait.
const LIVE=!!window.DATA;
if(!LIVE){$(".hook").hidden=true;$(".cta").innerHTML='<p class="soon">MAVI opens once its data review is complete.</p>';$(".intro-sub").textContent="Discount rates, growth and value ranges, bank by bank, each one linked to its SEC filing. Source: SEC merger proxy statements (DEFM14A), via the open dataset Fairness Ledger (MIT licence).";$("#toTour").hidden=true}
const d3m=a=>a.reduce((s,x)=>s+x,0)/a.length;
LIVE&&(function hook(){const D=DATA.D,n=D.find(d=>/^Twitter/.test(d.n)&&d.y===2022);if(!n)return;
 const B=n.B.filter(b=>b.dr&&b.v),W=460,x0=118,rw=150,vx=300,vw=150,
  r0=Math.floor(Math.min(...B.map(b=>b.dr[0]))-1),r1=Math.ceil(Math.max(...B.map(b=>b.dr[1]))+1),
  p0=Math.floor(Math.min(n.of,...B.map(b=>b.v[0]))*.92),p1=Math.ceil(Math.max(n.of,...B.map(b=>b.v[1]))*1.04),
  rx=v=>x0+(v-r0)/(r1-r0)*rw,px=v=>vx+(v-p0)/(p1-p0)*vw;
 let s=`<text x="${x0+rw/2}" y="12" class="hk-ax">Discount rate (%)</text><text x="${vx+vw/2}" y="12" class="hk-ax">DCF value per share ($)</text>`;
 B.forEach((b,i)=>{const y=40+i*42;s+=`<text x="0" y="${y+4}" class="hk-b">${b.a}</text>
  <line x1="${x0}" x2="${x0+rw}" y1="${y}" y2="${y}" class="hk-t"/><line x1="${rx(b.dr[0])}" x2="${rx(b.dr[1])}" y1="${y}" y2="${y}" class="hk-r"/>
  <text x="${(rx(b.dr[0])+rx(b.dr[1]))/2}" y="${y+16}" class="hk-n" text-anchor="middle">${b.dr[0]}–${b.dr[1]}%</text>
  <line x1="${vx}" x2="${vx+vw}" y1="${y}" y2="${y}" class="hk-t"/><line x1="${px(b.v[0])}" x2="${px(b.v[1])}" y1="${y}" y2="${y}" class="hk-v"/>
  <text x="${px(b.v[0])}" y="${y+16}" class="hk-n" text-anchor="middle">${b.v[0].toFixed(2)}</text><text x="${px(b.v[1])}" y="${y+16}" class="hk-n" text-anchor="middle">${b.v[1].toFixed(2)}</text>`});
 const y1=26,y2=40+(B.length-1)*42+8;s+=`<line x1="${px(n.of)}" x2="${px(n.of)}" y1="${y1}" y2="${y2}" class="hk-p"/><text x="${px(n.of)+4}" y="${y1+2}" class="hk-pt">offer</text>`;
 $("#hookSvg").setAttribute("viewBox",`0 0 ${W} ${y2+20}`);
 const mids=B.map(b=>(b.dr[0]+b.dr[1])/2),vm=B.map(b=>(b.v[0]+b.v[1])/2),gap=Math.max(...mids)-Math.min(...mids),vg=Math.round(100*(Math.max(...vm)/Math.min(...vm)-1));
 $(".hook figcaption").innerHTML=`${n.n.replace(/,? Inc\.?$/,"")}, ${n.y} · offer <b>$${n.of.toFixed(2)}</b> a share · ${B.length===n.B.length?(B.length===2?"both banks":`all ${B.length} banks`):`${B.length} of its ${n.B.length} banks`}`;
 const allIn=B.every(b=>n.of>=b.v[0]&&n.of<=b.v[1]),wd=Math.round(d3m(B.map(b=>b.v[1]-b.v[0])));
 $(".hook-q").innerHTML=allIn?`The price fell inside both banks' ranges, but each range spanned about $${wd} a share. <em>One range alone says little. MAVI puts it next to every comparable deal.</em>`
  :`${B.length} banks, discount rates ${gap.toFixed(1)} points apart, values within ${vg}%. <em>One number alone says little. MAVI puts it next to every comparable deal.</em>`;$("#hookSvg").innerHTML=s;
 const nd=D.filter(d=>d.B.some(b=>b.dr)).length,y0=Math.min(...D.map(d=>d.y)),y9=Math.max(...D.map(d=>d.y));
 $("#scopeLine").innerHTML=`<b>${nd.toLocaleString("en-US")} US public-company sales, ${y0}–${y9}</b> · figures checked against each filing<br>Source: SEC merger proxy statements (DEFM14A), via the open dataset Fairness Ledger 0.1.0 (MIT licence) · 10-year Treasury: treasury.gov · tender offers not covered yet`;
 // what it is useful for, with figures computed from the published data (nothing typed by hand)
 const q=(a,p)=>{a=[...a].sort((x,y)=>x-y);const k=(a.length-1)*p,f=Math.floor(k);return a[f]+(a[Math.min(f+1,a.length-1)]-a[f])*(k-f)};
 const dm=D.map(d=>d.B.filter(b=>b.dr).map(b=>(b.dr[0]+b.dr[1])/2)).filter(a=>a.length).map(a=>q(a,.5));
 const rg=D.flatMap(d=>d.B.filter(b=>b.v&&b.v[1]>b.v[0]).map(b=>200*(b.v[1]-b.v[0])/(b.v[0]+b.v[1])));
 const pr=D.filter(d=>d.of&&d.pc==="c"&&!d.px).flatMap(d=>d.B.filter(b=>b.v).map(b=>d.of>=b.v[0]&&d.of<=b.v[1]));
 $(".intro-sub").hidden=true;$("#uses").hidden=false;
 $("#uses").innerHTML=`<li><b>Building a DCF?</b> See if your discount rate is in line. Across ${dm.length.toLocaleString("en-US")} deals, banks' rates sat at <span class="n">${q(dm,.25).toFixed(1)}–${q(dm,.75).toFixed(1)}%</span> in the middle half.</li>
 <li><b>Reading a fairness opinion?</b> A typical bank's value range is <span class="n">${Math.round(q(rg,.5))}% wide</span>: "fair" is a band, not a number.</li>
 <li><b>Judging a price?</b> In all-cash deals the price fell inside the bank's range in <span class="n">${Math.round(100*pr.filter(Boolean).length/pr.length)}%</span> of ${pr.length} cases.</li>`})();

// ---------- CV: only an authorised PDF; if the file is not there, the button stays off and says so
// set to true only when Marc adds a CV authorised for publication at cv/Marcos_San_Pio_CV.pdf
const CV_READY=false;
if(!CV_READY&&$("#cvBtn")){$("#cvBtn").setAttribute("aria-disabled","true");$("#cvBtn").removeAttribute("href");$("#cvPending").hidden=false}

// ---------- routing
let cur={k:"map"}, busy=false, pending=null;
const parse=h=>{const p=(h||"").replace(/^#\/?/,"").split("/").filter(Boolean);
 if(p[0]==="me")return{k:"me"};
 if(p[0]==="mavi"){if(!p[1]||!LIVE)return{k:"intro"};if(p[1]==="tutorial"||p[1]==="anatomy")return{k:"tool",tab:"deals",tour:true};return{k:"tool",tab:["assumptions","pricing","deals"].includes(p[1])?p[1]:"assumptions",arg:p[2]}}
 return{k:"map"}};
function go(h){if(location.hash===h)route();else location.hash=h}
window.MAVI_GO=go;
addEventListener("hashchange",route);
async function route(){if(busy){pending=true;return}busy=true;
 try{let to=parse(location.hash);
  // tour asked → open the tool on its first step, then start the tour
  if(cur.k===to.k&&to.k==="tool"){Tool.open(to.tab,to.arg);if(to.tour)Tour.start();cur=to;return}
  await leave(cur,to);await enter(cur,to);cur=to}
 finally{busy=false;if(pending){pending=null;route()}}}
async function leave(from,to){
 if(from.k==="me"){show("me",false);await wait(FADE*.5)}
 if(from.k==="intro"){show("intro",false);if(to.k!=="tool")await wait(FADE*.5)}
 if(from.k==="tool"){Tour.stop();show("tool",false);Sky.setTool(false);Sky.world(1,800);await Sky.dock(0,emblem,850);if(to.k==="intro"){await wait(80)}}
 if(from.k==="map")show("map",false)}
async function enter(from,to){
 if(to.k==="map"){await Sky.fly("map");show("map",true);$("#toMavi").focus({preventScroll:true});return}
 if(to.k==="me"){if(from.k!=="map"&&Sky.state()!=="map")await Sky.fly("map");await Sky.fly("me");show("me",true);return}
 if(to.k==="intro"){if(Sky.state()!=="mavi")await Sky.fly("mavi");show("intro",true);$("#openMavi").focus({preventScroll:true});return}
 if(to.k==="tool"){if(Sky.state()==="me")await Sky.fly("map");if(Sky.state()!=="mavi"&&Sky.state()!=="tool")await Sky.fly("mavi");
  Tool.open(to.tab,to.arg);show("tool",true);Sky.world(.42,900);await Sky.dock(1,emblem,900);Sky.setTool(true);if(to.tour)Tour.start()}}

// ---------- buttons
$("#toMavi").onclick=()=>go("#/mavi");$("#toMe").onclick=()=>go("#/me");$("#toTour").onclick=()=>go("#/mavi/tutorial");
if(LIVE){$("#openMavi").onclick=()=>go("#/mavi/assumptions");$("#openTour").onclick=()=>go("#/mavi/tutorial")}
$("#mapBtn").onclick=$("#brand").onclick=()=>go("#/");$("#tourBtn").onclick=()=>{Tour.start()};
try{if(localStorage.getItem("mavi.anatomy")!=="seen")$("#tourBtn").classList.add("new")}catch(e){}
document.querySelectorAll("[data-back]").forEach(b=>b.onclick=()=>go("#/"));
addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(!$("#coach").hidden){Tour.stop();return}if(cur.k==="me"||cur.k==="intro")go("#/")});
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>go("#/mavi/"+b.dataset.tab));
// first load: deep links enter without the flight
(async()=>{const to=parse(location.hash);if(to.k==="map")return;busy=true;
 if(to.k==="me"){Sky.jump("me");show("map",false);show("me",true)}
 else if(to.k==="intro"){Sky.jump("mavi");show("map",false);show("intro",true)}
 else{Sky.jump("mavi");show("map",false);Tool.open(to.tab,to.arg);show("tool",true);if(to.tour)setTimeout(()=>Tour.start(),300);Sky.world(.42,1);await Sky.dock(1,emblem,1);Sky.setTool(true)}
 cur=to;busy=false})();
})();

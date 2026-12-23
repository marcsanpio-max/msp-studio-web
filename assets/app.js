/* P11 — routing and transitions. One page, no reloads. Hash routes:
   #/ map · #/me · #/mavi · #/mavi/assumptions|pricing|deals[/deal-index] · #/mavi/tutorial (opens the Tutorial video) */
(() => {
const $=s=>document.querySelector(s), wait=ms=>new Promise(r=>setTimeout(r,ms));
const REDUCE=matchMedia("(prefers-reduced-motion: reduce)").matches, FADE=REDUCE?1:420;
const L={map:$("#map"),me:$("#me"),intro:$("#intro"),tool:$("#tool")};
for(const el of Object.values(L))el.style.transition=`opacity ${FADE}ms ease, visibility ${FADE}ms`;
const show=(k,on)=>L[k].classList.toggle("on",on);
const emblem=()=>{const r=$("#emblemSlot").getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,r:15}};

// the map itself starts in index.html, before the data arrives
if(!/^#\/?\w/.test(location.hash))show("map",true);

// ---------- intro: three figures with their pictures, three ways in, sources. Every figure is computed from the data.
// LIVE = the data file is loaded. The public site runs without it until the data review (D1) is passed:
// map, About and the MAVI presentation work; the tool and the Tutorial wait.
const LIVE=!!window.DATA;
// the Tutorial is one video page (the public export rewrites this path to projects/mavi/tutorial/).
// Every Tutorial entry leads there. The old step-by-step tour (tour.js) is kept only as an internal backup.
const TUTORIAL_URL="projects/mavi/tutorial/",tutorial=()=>{location.href=TUTORIAL_URL};
if(!LIVE){$(".cta").innerHTML='<p class="soon">MAVI opens once its data review is complete.</p>';$("#openDeal").hidden=true;$(".intro-sub").textContent="Discount rates, growth and value ranges, bank by bank, each one linked to its SEC filing. Source: SEC merger proxy statements (DEFM14A), via the open dataset Fairness Ledger (MIT license).";$("#toTour").hidden=true}
const longDate=s=>new Date(s+"T12:00:00Z").toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric",timeZone:"UTC"});
// method and limits: one short panel, the same in the three views
LIVE&&(()=>{const m=$("#method"),D=DATA.D.filter(d=>d.same==null),y=D.map(d=>d.y);
 $("#mData").textContent=`${D.length.toLocaleString("en-US")} US mergers, ${Math.min(...y)} to ${Math.max(...y)}, from the merger proxies (DEFM14A) filed with the SEC up to ${longDate(DATA.A.hasta)}. Every deal links to its filing.`;
 $("#methodBtn").onclick=()=>m.showModal();m.querySelector(".x").onclick=()=>m.close();m.onclick=e=>{if(e.target===m)m.close()}})();
LIVE&&(function intro(){const D=DATA.D,n=D.find(d=>/^Twitter/.test(d.n)&&d.y===2022);
 if(n){$("#openDeal").href="#/mavi/deals/"+D.indexOf(n);$("#openDeal").innerHTML=`Explore a real deal: <b>${n.n.replace(/,? Inc\.?$/,"")}, ${n.y}</b> →`}else $("#openDeal").hidden=true;
 const N=D.filter(d=>d.same==null),nb=N.reduce((a,d)=>a+d.B.length,0);
 $("#built").innerHTML=[["Public data only.",`${N.length.toLocaleString("en-US")} merger proxies (DEFM14A) filed with the SEC, through ${longDate(DATA.A.hasta)}. They come from Fairness Ledger, an open dataset (MIT license), and from its open-source reader for the latest filings. Treasury yields: U.S. Department of the Treasury.`],
  ["Checked figure by figure.",`Software tests every figure of ${nb.toLocaleString("en-US")} bank analyses against its sentence in the filing. What it cannot confirm is set aside and marked.`],
  ["Updated by itself.","New filings are read every week and published only if every check passes."],
  ["Built with AI.","The questions, the financial criteria and the decisions are mine; Claude (Anthropic) wrote the code."]].map(([a,b])=>`<li><b>${a}</b> ${b}</li>`).join("")})();

// ---------- CV: only an authorised PDF; if the file is not there, the button stays off and says so
// Marc authorised his CV for publication on 2026-12-10 (cv/Marcos_San_Pio_CV.pdf; kept out of the private repo, copied by the export)
const CV_READY=true;
if(!CV_READY&&$("#cvBtn")){$("#cvBtn").setAttribute("aria-disabled","true");$("#cvBtn").removeAttribute("href")}

// ---------- routing
let cur={k:"map"}, busy=false, pending=null;
const parse=h=>{const p=(h||"").replace(/^#\/?/,"").split("/").filter(Boolean);
 if(p[0]==="me")return{k:"me"};
 if(p[0]==="mavi"){if(!p[1]||!LIVE)return{k:"intro"};if(p[1]==="tutorial"||p[1]==="anatomy")return{k:"tutorial"};return{k:"tool",tab:["assumptions","pricing","deals"].includes(p[1])?p[1]:"assumptions",arg:p[2]}}
 return{k:"map"}};
// the browser tab and the history say where you are
const name=to=>{const d=to.k==="tool"&&to.tab==="deals"&&to.arg!=null&&DATA.D[+to.arg];document.title=to.k==="map"?HOME:to.k==="me"?"Marcos San Pío — MSP Studio":d?`${d.n} (${d.y}) — MAVI`:to.k==="tool"?`${to.tab[0].toUpperCase()+to.tab.slice(1)} — MAVI`:"MAVI — MSP Studio"},HOME=document.title;
function go(h){if(location.hash===h)route();else location.hash=h}
window.MAVI_GO=go;
addEventListener("hashchange",route);
async function route(){if(busy){pending=true;return}busy=true;
 try{let to=parse(location.hash);if(to.k==="tutorial"){tutorial();return}name(to);
  if(cur.k===to.k&&to.k==="tool"){Tool.open(to.tab,to.arg);cur=to;return}
  await leave(cur,to);await enter(cur,to);cur=to}
 finally{busy=false;if(pending){pending=null;route()}}}
async function leave(from,to){
 if(from.k==="me"){show("me",false);await wait(FADE*.5)}
 if(from.k==="intro"){show("intro",false);if(to.k!=="tool")await wait(FADE*.5)}
 if(from.k==="tool"){show("tool",false);Sky.setTool(false);Sky.world(1,800);await Sky.dock(0,emblem,850);if(to.k==="intro"){await wait(80)}}
 if(from.k==="map")show("map",false)}
async function enter(from,to){
 if(to.k==="map"){await Sky.fly("map");show("map",true);$("#toMavi").focus({preventScroll:true});return}
 if(to.k==="me"){if(from.k!=="map"&&Sky.state()!=="map")await Sky.fly("map");await Sky.fly("me");show("me",true);return}
 if(to.k==="intro"){if(Sky.state()!=="mavi")await Sky.fly("mavi");show("intro",true);$("#openMavi").focus({preventScroll:true});return}
 if(to.k==="tool"){if(Sky.state()==="me")await Sky.fly("map");if(Sky.state()!=="mavi"&&Sky.state()!=="tool")await Sky.fly("mavi");
  Tool.open(to.tab,to.arg);show("tool",true);Sky.world(.42,900);await Sky.dock(1,emblem,900);Sky.setTool(true)}}

// ---------- buttons
$("#toMavi").onclick=()=>go("#/mavi");$("#toMe").onclick=()=>go("#/me");$("#toTour").onclick=tutorial;
if(LIVE){$("#openMavi").onclick=()=>go("#/mavi/assumptions")}
$("#mapBtn").onclick=$("#brand").onclick=()=>go("#/");$("#tourBtn").onclick=tutorial;
document.querySelectorAll("[data-back]").forEach(b=>b.onclick=()=>go("#/"));
addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(cur.k==="me"||cur.k==="intro")go("#/")});
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>go("#/mavi/"+b.dataset.tab));
// first load: deep links enter without the flight
(async()=>{const to=parse(location.hash);if(to.k==="tutorial"){tutorial();return}name(to);if(to.k==="map"){show("map",true);return}busy=true;
 if(to.k==="me"){Sky.jump("me");show("map",false);show("me",true)}
 else if(to.k==="intro"){Sky.jump("mavi");show("map",false);show("intro",true)}
 else{Sky.jump("mavi");show("map",false);Tool.open(to.tab,to.arg);show("tool",true);Sky.world(.42,1);await Sky.dock(1,emblem,1);Sky.setTool(true)}
 cur=to;busy=false;if(pending){pending=null;route()}})();   // a click made while the first page was still docking is not lost
})();

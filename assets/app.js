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

// ---------- intro: three figures with their pictures, three ways in, sources. Every figure is computed from the data.
// LIVE = the data file is loaded. The public site runs without it until the data review (D1) is passed:
// map, About and the MAVI presentation work; the tool and the Tutorial wait.
const LIVE=!!window.DATA;
// the film: its own page (the public export rewrites this path to projects/mavi/film/)
const FILM_READY=true,FILM_URL="projects/mavi/film/";
if(!LIVE){$(".cta").innerHTML='<p class="soon">MAVI opens once its data review is complete.</p>';$("#openDeal").hidden=true;$(".intro-sub").textContent="Discount rates, growth and value ranges, bank by bank, each one linked to its SEC filing. Source: SEC merger proxy statements (DEFM14A), via the open dataset Fairness Ledger (MIT licence).";$("#toTour").hidden=true}
LIVE&&(function intro(){const D=DATA.D,n=D.find(d=>/^Twitter/.test(d.n)&&d.y===2022);
 if(n){$("#openDeal").href="#/mavi/deals/"+D.indexOf(n);$("#openDeal").innerHTML=`Explore a real deal: <b>${n.n.replace(/,? Inc\.?$/,"")}, ${n.y}</b> →`}else $("#openDeal").hidden=true;
 // the cover only presents the site: no figures here, the data is read inside the tool
 $("#scopeLine").innerHTML=`Source: SEC merger proxy statements (DEFM14A), via the open dataset Fairness Ledger 0.1.0 (MIT licence), each figure checked against its filing · 10-year Treasury yields: U.S. Department of the Treasury, Daily Treasury Par Yield Curve Rates (CC0 1.0) · Tender offers are not covered yet.`})();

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
if(LIVE){$("#openMavi").onclick=()=>go("#/mavi/assumptions");$("#openFilm").onclick=()=>{if(FILM_READY)location.href=FILM_URL}}
if(!FILM_READY){$("#openFilm").setAttribute("aria-disabled","true");$("#openFilm small").textContent="coming soon"}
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

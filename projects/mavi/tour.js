/* P12 — "Tutorial": an optional guided case on the real tool (not a manual of buttons).
   Thread: Twitter 2022. Light as the guide: everything dims except what the step is about.
   Each step = one question → what to look at → (optionally) one thing to try. Never starts on its own. */
(() => {
const $=s=>document.querySelector(s),spot=$("#spot"),coach=$("#coach");
let i=-1,steps=null;
const nd=()=>Tool.dealByName("Twitter",2022),T=()=>Tool.st;
const setTab=(tab,arg)=>{history.replaceState(null,"","#/mavi/"+tab+(arg!=null?"/"+arg:""));Tool.open(tab,arg)};
/* small pictures: real Twitter figures where there are numbers; legends (not data) elsewhere */
const G="#E9D3A8",BL="#2FA8FF",BR="#D3DCE2";
function vBars(N,bs){bs=[...bs].sort((x,y)=>y.v[0]-x.v[0]);const lo=Math.min(N.of,...bs.map(b=>b.v[0])),hi=Math.max(N.of,...bs.map(b=>b.v[1])),
  X=v=>140+(v-lo)/(hi-lo)*112,H=24*bs.length+30;
 return `<svg class="viz" viewBox="0 0 300 ${H}" role="img" aria-label="Each bank's range and the price paid"><text x="${X(N.of)}" y="10" text-anchor="middle" class="vg">price $${N.of.toFixed(2)}</text>${bs.map((b,j)=>`<text x="0" y="${j*24+30}" class="vl">${b.a}</text><text x="${X(b.v[0])-4}" y="${j*24+30}" class="vn" text-anchor="end">$${b.v[0].toFixed(2)}</text><rect class="grow" style="animation-delay:${.15+j*.2}s" x="${X(b.v[0])}" y="${j*24+19}" width="${X(b.v[1])-X(b.v[0])}" height="14" rx="2" fill="${BR}"/><text x="${X(b.v[1])+4}" y="${j*24+30}" class="vn">$${b.v[1].toFixed(2)}</text>`).join("")}
 <line x1="${X(N.of)}" x2="${X(N.of)}" y1="14" y2="${H-4}" stroke="${G}" stroke-width="2"/></svg>`}
const vTabs=`<div class="vtabs"><span><b>Assumptions</b>Is my discount rate in line?</span><span><b>Pricing</b>Was the price inside the banks' range?</span><span><b>Deals</b>What did each bank assume?</span></div>`;
const vLegend=`<svg class="viz" viewBox="0 0 300 70" role="img" aria-label="Legend: comparable deal, other deal, your range">
 <rect x="0" y="22" width="300" height="20" fill="${BL}" opacity=".22"/><text x="296" y="36" text-anchor="end" class="vb">your range</text>
 ${[30,46,62,150,166,214].map((x,j)=>`<line class="grow-y" style="animation-delay:${j*.08}s" x1="${x}" x2="${x}" y1="${8+j%3*6}" y2="${50+j%2*8}" stroke="${BR}" stroke-width="${j<3?2.4:1.2}" opacity="${j<3?1:.3}"/>`).join("")}
 <text x="46" y="68" text-anchor="middle" class="vl">bright: comparable</text><text x="190" y="68" text-anchor="middle" class="vl" opacity=".6">faint: others</text></svg>`;
const vPrice=`<svg class="viz" viewBox="0 0 300 76" role="img" aria-label="Range crossing the price: inside. Left of it: price above. Right: price below">
 <line x1="150" x2="150" y1="0" y2="64" stroke="${G}" stroke-width="2"/><text x="150" y="75" text-anchor="middle" class="vg">price = 100</text>
 <rect class="grow" x="105" y="4" width="90" height="12" rx="2" fill="#E6F5FA"/><text x="202" y="14" class="vl">inside</text>
 <rect class="grow" style="animation-delay:.2s" x="40" y="24" width="80" height="12" rx="2" fill="var(--up)"/><text x="157" y="34" class="vl" style="fill:var(--up)">price above the range</text>
 <rect class="grow" style="animation-delay:.4s" x="180" y="44" width="80" height="12" rx="2" fill="var(--down)"/><text x="143" y="54" text-anchor="end" class="vl" style="fill:var(--down)">price below</text></svg>`;
const vSteps=`<ol class="vsteps"><li><b>Type</b>your case</li><li><b>See</b>where it sits</li><li><b>Open</b>the deals behind it</li></ol>`;
function build(){const N=nd(),b=N?N.B.filter(x=>x.dr&&x.v):[],[b1,b2]=b.sort((x,y)=>y.dr[0]-x.dr[0]);
 const wd=Math.round(((b1.v[1]-b1.v[0])+(b2.v[1]-b2.v[0]))/2);
 return[
 {tab:"deals",arg:N&&N.id,setup:()=>{T().cmpOn=false;T().sel=[]},k:"What it's for",h:"What did the banks really assume?",
  p:"Before a US company is sold, its banks value it and file the numbers with the SEC. Useful when you build a DCF, read a fairness opinion or judge a price.",v:vTabs},
 {tab:"deals",arg:N&&N.id,setup:()=>{T().ffu="usd";T().open={}},t:"#ffCard",k:"Deals",h:`Twitter, 2022: sold at $${N.of.toFixed(2)}`,
  p:"Each bar = one bank's value range. Gold line = price paid.",v:vBars(N,[b1,b2])},
 {tab:"deals",arg:N&&N.id,t:"#ffCard",k:"Deals",h:"Inside both ranges. So, fair?",
  p:`Not so fast: each range is about <b>$${wd}</b> wide. “Inside” says less than it seems.`,
  do:"Try it: click a bank to read its own sentences in the filing."},
 {tab:"assumptions",setup:()=>{Object.assign(T(),{v:"dr",peers:"close",per:"all",basis:"wn",view:"field",xax:"rev",list:false});T().cs.ex=true},t:"#case",k:"Assumptions",h:"Now your case",
  p:"Only the <b class='bl'>blue words</b> are inputs: industry, revenue, assumption, your range.",
  do:"Try it: change the revenue."},
 {tab:"assumptions",t:"#aCard",k:"Assumptions",h:"Your range vs real banks",
  p:"Each line = one bank's range in one deal. The panel says if yours is low, in line or high.",v:vLegend},
 {tab:"pricing",setup:()=>{T().pind="all";T().pper="all";T().deal=N.id},t:"#pCard",k:"Pricing",h:"Where did the price land?",
  p:"Every range rescaled so the price = 100. Wider ranges catch the price more often.",v:vPrice},
 {tab:"deals",setup:()=>{const ids=[N,Tool.dealByName("Kellanova",2024),Tool.dealByName("Nordstrom",2025)].filter(Boolean).map(d=>d.id);T().sel=ids;T().cmpOn=true},t:"#cff",k:"Deals",h:"Compare up to six deals",
  p:"Same scale for all: price = 100.",do:"In the list: Ctrl- or Shift-click deals."},
 {end:true,k:"Done",h:"That's MAVI",p:"Every figure links to its SEC filing. The Tutorial stays in the top bar.",v:vSteps}]}
function show(){const s=steps[i];
 if(!s.end){if(s.setup)s.setup();if(s.tab)setTab(s.tab,s.arg)}
 requestAnimationFrame(()=>requestAnimationFrame(place));setTimeout(place,350);setTimeout(place,1200);
 coach.innerHTML=`<div class="k">${s.k}<span>${i+1}/${steps.length}</span></div><h4>${s.h}</h4><p>${s.p}</p>${s.v||""}${s.do?`<div class="do">${s.do}</div>`:""}
 <div class="nav"><span class="dots">${steps.map((_,j)=>`<i class="${j<=i?"on":""}"></i>`).join("")}</span>
 ${s.end?`<button id="tX">Close</button><button class="pri" id="tMine">Start with my case</button>`:`<button id="tX" title="Esc">Leave</button><button id="tB" ${i?"":"disabled"}>Back</button><button class="pri" id="tN">Next</button>`}</div>`;
 coach.hidden=false;
 $("#tX").onclick=stop;if($("#tB"))$("#tB").onclick=()=>{i--;show()};if($("#tN"))$("#tN").onclick=()=>{i++;show()};
 if($("#tMine"))$("#tMine").onclick=()=>{stop();Object.assign(T(),{v:"dr",peers:"close",per:"all",view:"field",sel:[],cmpOn:false});T().cs.ex=false;setTab("assumptions");setTimeout(()=>{const e=$("#cRev");if(e){e.focus();e.select()}},50)};
 $("#tN")?.focus({preventScroll:true})}
function place(){if(i<0)return;const s=steps[i],el=s.t&&$(s.t);
 if(!el){spot.style.cssText=`left:50%;top:50%;width:0;height:0`;spot.hidden=false;coach.style.left=Math.max(10,(innerWidth-(coach.offsetWidth||380))/2)+"px";coach.style.top=Math.max(64,(innerHeight-(coach.offsetHeight||220))/2)+"px";return}
 el.scrollIntoView({block:"nearest"});const r=el.getBoundingClientRect(),p=8,top=Math.max(56,r.top-p),bot=Math.min(innerHeight-6,r.bottom+p);
 spot.hidden=false;Object.assign(spot.style,{left:(r.left-p)+"px",top:top+"px",width:(r.width+2*p)+"px",height:Math.max(20,bot-top)+"px"});
 let cw=Math.min(380,innerWidth*.9);const room=innerWidth-r.right-30;if(room<cw&&room>=340&&r.left<cw+30)cw=room;coach.style.width=cw+"px";const ch=coach.offsetHeight||220;let x,y;
 if(innerWidth-r.right>=cw+30){x=r.right+18;y=Math.min(Math.max(70,r.top),innerHeight-ch-16)}
 else if(r.left>cw+30){x=r.left-cw-18;y=Math.min(Math.max(70,r.top),innerHeight-ch-16)}
 else{x=Math.min(Math.max(12,r.left+r.width/2-cw/2),innerWidth-cw-12);y=(innerHeight-bot>ch+24)?bot+14:Math.max(64,top-ch-14);if(y<64||y+ch>innerHeight){y=innerHeight-ch-14}}
 coach.style.left=x+"px";coach.style.top=y+"px"}
function stop(){i=-1;spot.hidden=true;coach.hidden=true;coach.style.width=""}
window.Tour={start(){steps=build();i=0;try{localStorage.setItem("mavi.anatomy","seen")}catch(e){}document.querySelector("#tourBtn")?.classList.remove("new");show()},stop,refresh(){if(i>=0)requestAnimationFrame(place)}};
addEventListener("resize",()=>Tour.refresh());
addEventListener("keydown",e=>{if(i<0||!steps||e.target.matches("input,select,textarea"))return;if(e.key==="ArrowRight"&&i<steps.length-1){i++;show()}else if(e.key==="ArrowLeft"&&i>0){i--;show()}});
})();

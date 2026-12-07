/* P12 — "Tutorial": an optional guided case on the real tool (not a manual of buttons).
   Thread: Twitter 2022. Light as the guide: everything dims except what the step is about.
   Each step = one question → what to look at → (optionally) one thing to try. Never starts on its own. */
(() => {
const $=s=>document.querySelector(s),spot=$("#spot"),coach=$("#coach");
let i=-1,steps=null;
const nd=()=>Tool.dealByName("Twitter",2022),T=()=>Tool.st;
const setTab=(tab,arg)=>{history.replaceState(null,"","#/mavi/"+tab+(arg!=null?"/"+arg:""));Tool.open(tab,arg)};
function build(){const N=nd(),b=N?N.B.filter(x=>x.dr&&x.v):[],[b1,b2]=b.sort((x,y)=>y.dr[0]-x.dr[0]);
 const R=x=>`${x.dr[0]}–${x.dr[1]}%`,Vv=x=>`$${x.v[0].toFixed(2)}–${x.v[1].toFixed(2)}`;
 return[
 {tab:"deals",arg:N&&N.id,setup:()=>{T().cmpOn=false;T().sel=[]},k:"What MAVI is for",h:"What did the banks assume when they valued a company that was being sold?",
  p:"Before a US public company is sold, the banks advising its board value it, and their key assumptions are filed with the SEC. MAVI gathers them, so you can check a discount rate, a growth rate or a value against what banks actually used. Three tabs: <b>Assumptions</b> (your case against comparable deals), <b>Pricing</b> (where prices fell in the banks' ranges) and <b>Deals</b> (one deal, bank by bank)."},
 {tab:"deals",arg:N&&N.id,setup:()=>{T().ffu="usd";T().open={}},t:"#ffCard",k:"Deals · one real deal",h:`Twitter was sold at $${N.of.toFixed(2)} a share.`,
  p:"Each bar is one bank's range of value per share, from a discounted cash flow (DCF): a valuation built on forecast cash flows. The gold line is the price paid. Beside each bank, the assumptions it used."},
 {tab:"deals",arg:N&&N.id,t:"#ffCard",k:"Deals · why one number is not enough",h:`The price was inside both ranges. Was it fair?`,
  p:`${b1.a} valued Twitter at ${Vv(b1)} a share, ${b2.a} at ${Vv(b2)}. Each range is about $${Math.round(b1.v[1]-b1.v[0])} wide, so “inside the range” says less than it seems. Grey words say why a figure is missing.`,
  do:"Try: click a bank to read its own sentences in the filing."},
 {tab:"assumptions",setup:()=>{Object.assign(T(),{v:"dr",peers:"close",per:"all",basis:"wn",view:"field",xax:"rev",list:false});T().cs.ex=true},t:"#case",k:"Assumptions · your case",h:"Start with your own case.",
  p:"The blue words are the only inputs: industry, revenue, the assumption and your range. Here, Twitter as an example.",
  do:"Try: type a different revenue or rate."},
 {tab:"assumptions",t:"#aCard",k:"Assumptions · how to read it",h:"Each vertical line is one bank's range in one deal.",
  p:"<b>Bright</b>: comparable deals (same industry, ½ to 2× your revenue). <b>Faint</b>: all the others. <b>Blue band</b>: your range. With fewer than 10 comparable deals, MAVI names them instead of computing a median."},
 {tab:"assumptions",t:"#aRead",k:"Assumptions · the answer",h:"Is my range in line with what banks used?",
  p:"The panel says where your range sits against the middle half of comparable deals, and how its width compares. It describes what banks used; it does not recommend a rate. The deals behind it are listed below the chart."},
 {tab:"pricing",setup:()=>{T().pind="all";T().pper="all";T().deal=N.id},t:"#pCard",k:"Pricing · inside or outside",h:"Where did the price fall in each bank's range?",
  p:"One row per bank range, scaled so the price paid is 100 (gold line). Crossing the line: the price was <b>inside</b> the range. Entirely left: the price was <b>above</b> it. Entirely right: <b>below</b>."},
 {tab:"pricing",t:"#pCard",k:"Pricing · why width matters",h:"Wide ranges catch the price more often.",
  p:"Rows go from narrowest (top) to widest (bottom). The right edge shows how often the price fell inside for each width. So “inside” alone is not a verdict. Results are provisional until the data review."},
 {tab:"deals",setup:()=>{const ids=[N,Tool.dealByName("Kellanova",2024),Tool.dealByName("Nordstrom",2025)].filter(Boolean).map(d=>d.id);T().sel=ids;T().cmpOn=true},t:"#cff",k:"Deals · comparing deals",h:"Several deals, one scale: price = 100.",
  p:"In the Deals list, Ctrl- or Shift-click up to six deals to compare where each bank's range fell against its price."},
 {end:true,k:"Ready",h:"How to use MAVI in three steps",p:"<b>1.</b> Type your case in Assumptions. <b>2.</b> See where it sits and which deals are behind it. <b>3.</b> Open those deals to read each figure in its filing. The Tutorial stays in the top bar."}]}
function show(){const s=steps[i];
 if(!s.end){if(s.setup)s.setup();if(s.tab)setTab(s.tab,s.arg)}
 requestAnimationFrame(()=>requestAnimationFrame(place));setTimeout(place,350);setTimeout(place,1200);
 coach.innerHTML=`<div class="k">Tutorial · ${i+1} of ${steps.length} · ${s.k}</div><h4>${s.h}</h4><p>${s.p}</p>${s.do?`<div class="do">${s.do}</div>`:""}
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
 let cw=Math.min(380,innerWidth*.9);const room=innerWidth-r.right-30;if(room<cw+0&&room>=270&&r.left<cw+30)cw=room;coach.style.width=cw+"px";const ch=coach.offsetHeight||220;let x,y;
 if(innerWidth-r.right>=cw+30){x=r.right+18;y=Math.min(Math.max(70,r.top),innerHeight-ch-16)}
 else if(r.left>cw+30){x=r.left-cw-18;y=Math.min(Math.max(70,r.top),innerHeight-ch-16)}
 else{x=Math.min(Math.max(12,r.left+r.width/2-cw/2),innerWidth-cw-12);y=(innerHeight-bot>ch+24)?bot+14:Math.max(64,top-ch-14);if(y<64||y+ch>innerHeight){y=innerHeight-ch-14}}
 coach.style.left=x+"px";coach.style.top=y+"px"}
function stop(){i=-1;spot.hidden=true;coach.hidden=true;coach.style.width=""}
window.Tour={start(){steps=build();i=0;try{localStorage.setItem("mavi.anatomy","seen")}catch(e){}document.querySelector("#tourBtn")?.classList.remove("new");show()},stop,refresh(){if(i>=0)requestAnimationFrame(place)}};
addEventListener("resize",()=>Tour.refresh());
})();

/* MAVI tool: Assumptions · Pricing · Deals. Data: data/mavi.js (built and checked in the private lab, published weekly).
   Rules: one value per deal = the median of its banks; a median needs 10 deals; blue = the visitor's numbers, only;
   WACC, cost of equity and rates of unstated type are never pooled; missing data says why;
   the pointer gets an answer only on real data, and nothing where there is none. */
(() => {
const $=s=>document.querySelector(s), D=DATA.D, MIN=10;
const small=()=>innerWidth<720;

// ================= figures and words =================
const med=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const q=(a,p)=>{const s=[...a].sort((x,y)=>x-y),k=(s.length-1)*p,f=Math.floor(k),c=Math.min(f+1,s.length-1);return s[f]+(s[c]-s[f])*(k-f)};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// US formats everywhere: $5,078.50 · 10.5% · Jul 2, 2015
const US=(v,n)=>(+v).toLocaleString("en-US",{minimumFractionDigits:n,maximumFractionDigits:n}),f1=v=>v==null?"—":US(v,1),f2=v=>v==null?"—":US(v,2);
const day=s=>s?new Date(s+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):"";
const fx=v=>{if(v==null)return"—";const s=US(v,2);return s.endsWith("0")?US(v,1):s}; // filed figures keep their decimals (10.25, not 10.3)
// the price that can be compared with a value per share: the full cash price or, in mixed deals, the total value stated in the filing
const fullP=d=>d.of==null||d.rv?null:d.pc==="c"?{x:d.of,l:"Deal price"}:d.tv?{x:d.tv,l:"Total value",on:d.tvd}:null;
const money=v=>v==null?"n/a":v>=1000?"$"+US(v/1000,v>=10000?0:1)+"B":v<1?"under $1M":"$"+(v<10?+v.toFixed(1):Math.round(v))+"M";
// limits of a size, exact: $2.5M, $3.15B
const moneyX=v=>{const[x,u]=v>=1000?[v/1000,"B"]:[v,"M"];return"$"+x.toLocaleString("en-US",{maximumFractionDigits:2})+u};
const r6=v=>Math.round(v*1e6)/1e6,fu=v=>(+v).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:4});   // the visitor's figures, as typed
// a cut (median or quartile) with the decimals needed to stay on its side of the figure x: 9.46 is never shown against a cut that reads the same
const near=(v,x)=>{for(let d=1;d<5;d++)if(x==null||Math.sign(r6(x-+v.toFixed(d)))===Math.sign(r6(x-v)))return US(v,d);return US(v,4)};
const short=n=>n.replace(/,? (Inc|Corp|Corporation|Co|Ltd|plc|L\.P|LP|N\.V|S\.A)\.?$/i,"");
const cut=(t,n)=>t.length>n?t.slice(0,n-1).trim()+"…":t;
const VARS={dr:{name:"Discount rate",u:"%",fmt:v=>f1(v)+"%",fmtR:r=>`${fx(r[0])}–${fx(r[1])}%`,cap:[0,30]},
 g:{name:"Terminal growth",u:"%",fmt:v=>f1(v)+"%",fmtR:r=>`${fx(r[0])}–${fx(r[1])}%`,cap:[-5,10]},
 m:{name:"Exit multiple",u:"x",fmt:v=>f1(v)+"x",fmtR:r=>`${fx(r[0])}–${fx(r[1])}x`,cap:[0,30]}};
// what can be compared: the three types of rate are separate choices, because they are never mixed
// [key, name, the visitor's field, an example, what it means]
const KINDS=[["w","Discount rate (WACC)","Your rate","10–12","For cash flows that belong to everyone who funds the company, lenders and shareholders (unlevered free cash flow). Choose the rate that matches your cash flows."],
 ["c","Discount rate (cost of equity)","Your rate","10–12","For cash flows that belong only to shareholders, after paying the debt (dividends or levered free cash flow), as in most banks and insurers. Choose the rate that matches your cash flows."],
 ["u","Discount rate (type not stated)","Your rate","10–12","The filing gives a discount rate but not whether it is a WACC or a cost of equity."],
 ["g","Terminal growth","Your growth","2–3","How fast the company's cash is assumed to grow, forever, after the forecast ends."],
 ["m","Exit multiple (EBITDA)","Your multiple","10–12","What the company is assumed to be worth when the forecast ends, in times its yearly EBITDA."]];
const TIP={median:"The deal in the middle: half used less, half used more. Each deal counts once.",dcf:"Discounted cash flow: what the company's future cash is worth today, according to the bank."};
const term=(w,k)=>`<span class="tm" data-tip="${esc(TIP[k])}" tabindex="0">${w}</span>`;
const kind=()=>st.v==="dr"?st.basis:st.v,K=()=>KINDS.find(k=>k[0]===kind()),kindName=()=>K()[1];
const BASIS={w:"WACC",c:"Cost of equity",n:"Type not stated",b:"WACC and cost of equity"};
const BSHORT={w:"WACC",c:"cost of equity",n:"type not stated",b:"both"};
const WHY={flag:"atypical figure, or not this bank's DCF of the company",point:"a single point, not a range",conflict:"several ranges in the filing and none is clearly the main one",other:"does not pass the cleaning rules",review:"we could not confirm what this figure measures",buyer:"it values the buyer, not the company sold",combined:"it values the combined company",part:"it values only a part of the company","not-dcf":"the figure comes from another method, not a DCF",syn:"it includes the savings expected from the merger, not the company on its own",ebitdar:"a multiple of EBITDAR (before rent), not comparable with EBITDA multiples"};
// a bank's part in the deal, only as the filing states it: "lead" is rare, and without it nothing is said
const role=b=>b.sd?`${b.sd==="t"?"Sell-side":"Buy-side"} ${["","lead ","co-lead "][b.ld||0]}advisor`:"";
// a bank's revenue is not a sales figure: MAVI adds its two parts and says so
const BANKS="Banks & securities",mln=v=>`${v<0?"−":""}$${f1(Math.abs(v))}M`,
 bankRev=d=>`Net interest income ${mln(d.rb[0])} plus noninterest income ${mln(d.rb[1])}, from the annual report for the year to ${day(d.fy)}. The FDIC calls it net operating revenue.`;
const INDS=[...new Set(D.map(d=>d.i))].sort((a,b)=>(a==="Other")-(b==="Other")||a.localeCompare(b)); // "Other" always last
const Y0=d3.min(D,d=>d.y),Y1=d3.max(D,d=>d.y);
D.forEach((d,i)=>d.id=i);
const LISTED=D.filter(d=>d.same==null),real=i=>D[i]&&D[i].same!=null?D[i].same:i; // a joint proxy filed twice is one deal: its old link opens the main record
const LAST=LISTED.reduce((a,d)=>d.dt>a.dt?d:a);
// missing data, with its reason: set aside after review · not applicable (evidence in the data) · not extracted
function cell(b,k){if(b&&b[k])return{t:"v",h:k==="v"?`$${f2(b[k][0])}–${f2(b[k][1])}`:VARS[k].fmtR(b[k])};
 if(!b)return{t:"ne",h:`<span class="st ne" title="Not in MAVI's data">not extracted</span>`};
 if(k==="m"&&b.im)return{t:"na",h:`<span class="st na" title="This bank used a perpetuity-growth terminal value; the multiple is only implied">implied ${f1(b.im[0])}–${f1(b.im[1])}x</span>`};
 if(k==="g"&&b.ig)return{t:"na",h:`<span class="st na" title="This bank used an exit multiple; growth is only implied">implied ${f1(b.ig[0])}–${f1(b.ig[1])}%</span>`};
 if(b.x&&b.x[k])return{t:"x",h:`<span class="st xr" title="In the filing but set aside after review: ${WHY[b.x[k]]||WHY.other}">set aside</span>`};
 return{t:"ne",h:`<span class="st ne" title="Not in MAVI's data: the bank may not disclose it, or our software did not find it">not extracted</span>`}}

// ================= state =================
// it opens with no figure of its own: what banks used in the largest industry. A figure is called "yours" only after you type it.
// auto: same industry and size if there are enough deals, else the industry (and it says so), until the visitor picks a group
const st={tab:"assumptions",v:"dr",basis:"w",peers:"industry",auto:true,yr:[Y0,Y1],view:"size",sort:["y",-1],
 cs:{ind:"Software & IT",rev:null,rng:{}},
 pind:"all",pyr:[Y0,Y1],deal:null,sel:[],cmpOn:false,open:{},dq:""};
// numbers as people type them: 5,078.50 · 5.078,50 · 10,5 · 10.5%. What can be read in two ways is not guessed: it is asked
function num(raw,rate){const s=String(raw).replace(/[\s\u00a0\u202f]/g,"").replace(/^[$€]|[$€%]$|(?<=\d)[xX]$|(?<=\d)[mM]$/g,"").replace(/[−–]/g,"-");
 if(!/^-?[\d.,]*\d[\d.,]*$/.test(s))return{e:"Type a number, such as "+(rate?"10.5":"5,078")};
 const g=(c,t)=>new RegExp(`^-?\\d{1,3}(\\${c}\\d{3})+$`).test(t),d=s.lastIndexOf("."),k=s.lastIndexOf(","),clean=(t,c)=>+t.split(c).join("");
 if(d>=0&&k>=0){const dec=d>k?".":",",th=d>k?",":".",i=Math.max(d,k),w=s.slice(0,i),f=s.slice(i+1);return s.split(dec).length===2&&g(th,w)?{v:+(clean(w,th)+"."+f),eu:dec===","}:{e:`${raw.trim()} is not clear. Type it as ${rate?"10.5":"5,078.50"}`}}
 const c=d>=0?".":k>=0?",":null;if(!c)return{v:+s};
 if(s.split(c).length>2)return g(c,s)?{v:clean(s,c),eu:c==="."}:{e:`${raw.trim()} is not clear. Type it as ${rate?"10.5":"5,078.50"}`};
 if(g(c,s)){const w=+s.replace(c,"."),t=clean(s,c);if(c===","&&!rate)return{v:t};if(c==="."&&rate)return{v:w};return{e:`${raw.trim()} can be read as ${US(t,0)} or as ${w}. Type ${rate?w:`${t} or ${US(t,0)}`}`,opt:[t,w]}}
 return{v:+s.replace(",","."),eu:c===","}}
// a whole range typed in one box: 10,5–11,5% · 10.5 to 11.5
const range=raw=>{const p=String(raw).trim().split(/\s*(?:–|—|\bto\b)\s*|(?<=[\d%x])\s*-\s*(?=\d)/);return p.length===2&&p[0]&&p[1]?p.map(x=>num(x,true)):null};
const LIM={dr:[0,60],g:[-20,20],m:[0,100]};
const Tool={st};window.Tool=Tool;

// ================= comparable deals =================
const OB={dr:[],g:[],m:[]};   // one entry per bank range
for(const d of D)for(const b of d.B)for(const k of["dr","g","m"])if(b[k])OB[k].push({d,b,lo:b[k][0],hi:b[k][1],mid:(b[k][0]+b[k][1])/2});
const perOK=(d,yr)=>d.y>=yr[0]&&d.y<=yr[1],typeOK=(o,v,b=st.basis)=>v!=="dr"||o.b.b===({c:"c",u:"n"}[b]||"w");
const GR=[["close","Same industry & size"],["industry","Same industry"],["size","Same size"],["all","All deals"]];   // same size: half to double the revenue
const revTxt=r=>r?r.toLocaleString("en-US",{maximumFractionDigits:2}):"";
const sizeTxt=r=>`${moneyX(r/2)}–${moneyX(r*2)}`;
function peerSet(k,v=st.v){const c=st.cs,r=c.rev,size=d=>d.r&&r&&d.r>=r/2&&d.r<=r*2,ok={close:d=>d.i===c.ind&&size(d),industry:d=>d.i===c.ind,size,all:()=>true}[k];
 return OB[v].filter(o=>ok(o.d)&&perOK(o.d,st.yr)&&typeOK(o,v))}
const dealVals=obs=>[...d3.group(obs,o=>o.d)].map(([d,L])=>({d,L,v:r6(med(L.map(o=>o.mid)))}));
const stat=a=>a.length<MIN?null:{lo:r6(q(a,.25)),m:r6(med(a)),hi:r6(q(a,.75)),n:a.length};
const place=(x,s)=>!s?null:x<s.lo?"below":x>s.hi?"above":"inside";
const RL={below:"Lower than most",inside:"In line",above:"Higher than most",wide:"Too wide to tell"};
// the verdict is about one figure: yours, or the midpoint of your range. A range that goes past both ends of the middle half says nothing
const mid=my=>my?r6((my[0]+my[1])/2):null,judge=(my,s)=>!s?null:my[0]<s.lo&&my[1]>s.hi?"wide":place(mid(my),s);

// ================= shell =================
// going to the Tutorial, or reloading, keeps the case: in this browser tab only. The MAVI that runs inside the Tutorial neither reads nor writes it
const KEEP=["v","basis","peers","auto","yr","view","sort","cs","bad","pind","pyr","deal","sel","cmpOn","open","dq"],STAMP=`${DATA.A?DATA.A.hasta:""}/${D.length}`;
if(top===window){try{const o=JSON.parse(sessionStorage.getItem("mavi"));if(o&&o.stamp===STAMP)KEEP.forEach(k=>{if(k in o)st[k]=o[k]})}catch(e){}
 addEventListener("pagehide",()=>{try{sessionStorage.setItem("mavi",JSON.stringify({stamp:STAMP,...Object.fromEntries(KEEP.map(k=>[k,st[k]]))}))}catch(e){}})}
Tool.open=(tab,arg)=>{st.tab=tab;if(tab==="deals"&&arg!=null&&D[+arg]){st.deal=real(+arg);st.cmpOn=false;st.sheet=true}else if(tab==="deals"&&!st.cmpOn)st.sheet=false;
 document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===tab));render()};
const render=()=>{hideTip();({assumptions:A,pricing:P,deals:Dl})[st.tab]()};
Tool.render=render;Tool.goDeal=id=>{if(st.tab!=="deals")st.from=st.tab;st.deal=id;st.cmpOn=false;MAVI_GO("#/mavi/deals/"+id)};
addEventListener("resize",()=>{if($("#tool").classList.contains("on"))render()});
const tip=$("#tip"),hideTip=()=>{tip.hidden=true;Tool.tap=null};
const showTip=(e,html)=>{tip.innerHTML=html;tip.hidden=false;const r=tip.getBoundingClientRect();let x=e.clientX+14,y=e.clientY+14;if(x+r.width>innerWidth-8)x=e.clientX-r.width-14;if(y+r.height>innerHeight-8)y=e.clientY-r.height-14;tip.style.left=Math.max(6,x)+"px";tip.style.top=y+"px"};
// words that need explaining carry it: on hover, on focus or with a tap
for(const[ev,on]of[["mouseover",1],["focusin",1],["click",1],["mouseout",0],["focusout",0]])document.addEventListener(ev,e=>{const t=e.target.closest&&e.target.closest("[data-tip]");if(!t)return;if(!on)return hideTip();const r=t.getBoundingClientRect();if(t.classList.contains("q")&&ev==="click")e.preventDefault();showTip({clientX:r.left-14,clientY:r.bottom-6},`<span>${esc(t.dataset.tip)}</span>`)});
addEventListener("hashchange",()=>hideTip());addEventListener("scroll",()=>hideTip(),true);document.addEventListener("pointerdown",e=>{if(!e.target.closest("svg,[data-tip]"))hideTip()});
const seg=(id,opts,val,lab)=>`<span class="seg" id="${id}" role="group" aria-label="${lab}">${opts.map(([k,l])=>`<button data-k="${k}" aria-pressed="${k===val}">${l}</button>`).join("")}</span>`;
const field=(l,h,c="")=>`<label class="fld ${c}"><span>${l}</span><div>${h}</div></label>`;
const years=(id,yr,c="")=>{const o=k=>d3.range(Y0,Y1+1).map(y=>`<option ${y===yr[k]?"selected":""}>${y}</option>`).join("");
 return`<div class="fld ${c}" id="${id}" role="group" aria-label="Years"><span>Years</span><div><select data-k="0" aria-label="From year">${o(0)}</select><i>–</i><select data-k="1" aria-label="To year">${o(1)}</select></div></div>`};
const bindYears=(id,yr,fn)=>document.querySelectorAll(`#${id} select`).forEach(e=>e.onchange=()=>{yr[+e.dataset.k]=+e.value;if(yr[0]>yr[1])yr.reverse();fn()});
const svgIn=(el,H)=>{const W=el.clientWidth||800;el.innerHTML="";return[d3.select(el).append("svg").attr("viewBox",`0 0 ${W} ${H}`).attr("height",H).attr("width",W),W,H]};
// the keyboard reads a chart like the pointer: arrows go from one figure to the next, Enter opens it, Escape closes the box
const keys=(svg,what,L,at,tell,off,open)=>{let i=-1;svg.attr("tabindex",0).attr("role","group").attr("aria-label",`${what}. Use the arrow keys to read each figure`).on("keydown",e=>{const n=L.length,j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:n-1}[e.key];
  if(j!=null&&n){e.preventDefault();i=Math.max(0,Math.min(n-1,j));const r=svg.node().getBoundingClientRect(),[x,y]=at(L[i]);tell({clientX:r.left+x,clientY:r.top+y},L[i])}
  else if(e.key==="Escape")off();else if(e.key==="Enter"&&L[i])open(L[i])}).on("blur",off)};
const box=(el,min)=>small()||innerWidth<1100?min:Math.max(220,el.clientHeight);   // computer: a chart takes the height its card has left
const axes=(svg,m,W,H,x,y)=>{if(y){svg.append("g").attr("class","gridl").selectAll("line").data(y.ticks).join("line").attr("x1",m.l).attr("x2",W-m.r).attr("y1",y.s).attr("y2",y.s);
  svg.append("g").attr("class","ax").selectAll("text").data(y.ticks).join("text").attr("x",m.l-10).attr("y",d=>y.s(d)+4).attr("text-anchor","end").text(y.f)}
 svg.append("g").attr("class","ax").selectAll("text").data(x.ticks).join("text").attr("x",x.s).attr("y",H-m.b+20).attr("text-anchor","middle").text(x.f);
 if(x.t)svg.append("text").attr("class","axt").attr("x",(m.l+W-m.r)/2).attr("y",H-4).attr("text-anchor","middle").text(x.t)};
// professional export: an .xlsx workbook (see xlsx.js) with MAVI colours, real formats and links to each filing
const XNOTES=()=>["Source: SEC merger proxy statements (DEFM14A), via the open dataset Fairness Ledger (MIT license): release 0.1.0 up to 2025, later filings read with its extractor. Data through "+(DATA.A?day(DATA.A.hasta):"")+". Every row links to its filing.","Exported from MAVI (MSP Studio) on "+day(new Date().toISOString().slice(0,10))+". What banks used in past deals: context, not a recommendation."];
const xl=(file,sheets)=>XLSXW.book(file,sheets.map(s=>({...s,notes:[...(s.notes||[]),...XNOTES()]})));
const fileName=s=>s.replace(/[^\w]+/g,"_").replace(/^_|_$/g,"");
const RT={w:"WACC",c:"Cost of equity",n:"Not stated",b:"WACC and cost of equity"};

// ================= ASSUMPTIONS: is my figure usual? =================
// a redraw of the same tab keeps the page where it was
const stay=(t,f)=>{hideTip();const v=$("#view"),y=v.dataset.t===t?v.scrollTop:0;f();v.dataset.t=t;v.scrollTop=y};
const A=()=>stay("a",drawA),P=()=>stay("p",drawP);
const mineT=(V,my)=>(wide(my)?my:[my[0]]).map(fu).join("–")+V.u;
const mine=()=>kind()==="u"?null:st.cs.rng[kind()]||null,wide=my=>my&&my[1]>my[0],inside=(o,my)=>o.v>=my[0]&&o.v<=my[1];
function drawA(){st.from=null;const V=VARS[st.v],c=st.cs,my=mine(),blind=kind()==="u",sized=k=>k==="close"||k==="size",G=Object.fromEntries(GR.map(([k])=>[k,sized(k)&&!c.rev?null:dealVals(peerSet(k))]));
 const bad=st.bad=st.bad||{};if(blind)delete bad.cMy;const hold=bad.cRev?"cRev":bad.cMy?"cMy":null;
 if(st.auto||!G[st.peers])st.peers=G.close&&G.close.length>=MIN?"close":"industry";
 const deals=G[st.peers],n=deals.length,ind=st.peers==="close"||st.peers==="industry",yrs=st.yr[0]===st.yr[1]?st.yr[0]:`${st.yr[0]}–${st.yr[1]}`;
 // how many deals each choice has in this industry and these years, before choosing it
 const has=k=>{const v="wcu".includes(k)?"dr":k,m=new Set(OB[v].filter(o=>o.d.i===c.ind&&perOK(o.d,st.yr)&&typeOK(o,v,k)).map(o=>o.d)).size;return`${m} deal${m===1?"":"s"}`};
 $("#view").innerHTML=`<div class="page"><div class="ask" id="case">
  ${field("Industry",`<select id="cInd">${INDS.map(i=>`<option ${i===c.ind?"selected":""}>${esc(i)}</option>`).join("")}</select>`)}
  ${field(`Company revenue${c.ind===BANKS&&D.some(d=>d.rb)?` <b class="q" data-tip="For a bank, enter net interest income plus noninterest income. MAVI measures the banks in its deals the same way." tabindex="0" role="button" aria-label="What to enter for a bank?">?</b>`:""}`,`<i>$</i><input id="cRev" value="${esc(bad.cRev?bad.cRev.raw:revTxt(c.rev))}" class="${bad.cRev?"bad":""}" aria-invalid="${!!bad.cRev}" placeholder="any" inputmode="decimal" aria-label="Revenue in millions of dollars"><i>million</i>`)}
  <div class="fld"><span>Assumption <b class="q" data-tip="${esc(K()[4])}" tabindex="0" role="button" aria-label="What is this?">?</b></span><div class="pick"><b aria-hidden="true">${kindName()}</b><select id="cVar" aria-label="Assumption"><optgroup label="${esc(c.ind)}, ${yrs}">${KINDS.map(([k,l])=>`<option value="${k}" ${k===kind()?"selected":""}>${l} · ${has(k)}</option>`).join("")}</optgroup></select></div></div>
  ${blind?"":field(K()[2],`<input id="cMy" value="${esc(bad.cMy?bad.cMy.raw:my?(wide(my)?my:[my[0]]).map(fu).join(" – "):"")}" class="${bad.cMy?"bad":""}" aria-invalid="${!!bad.cMy}" placeholder="e.g. ${K()[3]}" aria-label="${K()[2]}: one figure or a range"><i>${V.u}</i>`,"mine")}
  ${years("sT",st.yr,"end")}<p class="cmsg" id="cMsg" role="status" hidden></p></div>
 ${hold?`<div class="lay solo"><section class="card main hold" role="alert"><h2>${bad[hold].opt?`“${esc(bad[hold].raw.trim())}” can be read in two ways`:esc(bad[hold].e)}</h2>${bad[hold].opt?`<div>${bad[hold].opt.map((v,i)=>`<button class="btn-c fix" data-i="${i}">${hold==="cRev"?`$${revTxt(v)} million`:fu(v)+V.u}</button>`).join("")}</div>`:""}</section></div>`
 :`<div class="lay"><section class="card main" id="aCard">${n?`<header><h2>${n.toLocaleString("en-US")} US deal${n===1?"":"s"} <small>${ind?esc(c.ind):"All industries"}${sized(st.peers)?`, ${sizeTxt(c.rev)} revenue`:""}</small></h2>${n<MIN?"":seg("sW",[["size","By size"],["time","By year"],["list","List"]],st.view,"View")}</header>`:""}<div class="plot" id="aChart"></div></section>
  <section class="card read" id="aRead" aria-live="polite"></section></div>`}</div>`;
 bindYears("sT",st.yr,A);document.querySelectorAll("#sW button").forEach(b=>b.onclick=()=>{st.view=b.dataset.k;A()});
 $("#cInd").onchange=e=>{c.ind=e.target.value;st.auto=true;A()};
 $("#cVar").onchange=e=>{const k=e.target.value;delete bad.cMy;if("wcu".includes(k)){st.v="dr";st.basis=k}else st.v=k;st.auto=true;A()};
 typing(V,c);
 if(hold){document.querySelectorAll(".fix").forEach(b=>b.onclick=()=>{const v=bad[hold].opt[+b.dataset.i];if(hold==="cRev")c.rev=v;else c.rng[kind()]=[v,v];delete bad[hold];A()});return}
 answer(G,my,yrs);
 if(n>=MIN&&st.view!=="list")cloud(deals,my);else if(n)list(deals,my)}

// what is typed is applied while typing, when it can be read in one way and makes sense. If not, there is no result until it is fixed: never one worked out with an older figure
function typing(V,c){const k=kind(),[L0,L1]=LIM[st.v];
 const say=t=>{const m=$("#cMsg");m.textContent=t;m.hidden=false;clearTimeout(Tool.mt);Tool.mt=setTimeout(()=>{m.hidden=true},6000)};
 const read={cRev:raw=>{if(!raw.trim())return{set:()=>c.rev=null};const x=num(raw,false);if(x.e)return{e:/^Type a number/.test(x.e)?"Type your revenue in millions, such as 2,500":x.e,opt:x.opt};
   const full=x.v>=1e6,v=full?+(x.v/1e6).toFixed(2):x.v;   // no company sells $1,000,000M: a figure that long was typed in dollars
   return v>0&&v<1e6?{...x,eu:x.eu||full,set:()=>c.rev=v,t:`$${revTxt(v)} million`}:{e:"Revenue must be above 0, in millions, such as 2,500"}},
  cMy:raw=>{if(!raw.trim())return{set:()=>delete c.rng[k]};const p=range(raw)||[num(raw,true)],bad=p.find(x=>x.e),fits=v=>v>=L0&&v<=L1&&(st.v==="g"||v!==0);if(bad)return{e:/^Type a number/.test(bad.e)?`Type one figure or a range, such as ${K()[3]}`:bad.e,opt:p.length===1&&bad.opt&&bad.opt.every(fits)?bad.opt:null};
   if(!p.every(x=>fits(x.v)))return{e:`${V.name}: type a value ${st.v==="g"?`between ${L0}% and ${L1}%`:`above 0 and up to ${L1}${V.u}`}`};
   const r=[p[0].v,p[p.length-1].v];return{eu:p.some(x=>x.eu),cross:r[0]>r[1],set:()=>c.rng[k]=[Math.min(...r),Math.max(...r)],t:V.fmtR([Math.min(...r),Math.max(...r)])}}};
 const apply=(id,raw,x)=>{if(x.e){st.bad[id]={raw,e:x.e,opt:x.opt};if(id==="cRev")c.rev=null;else delete c.rng[k]}else{delete st.bad[id];x.set()}A()};
 for(const id of["cRev","cMy"]){const el=$("#"+id);if(!el)continue;const was=el.value;el.onfocus=()=>el.select();el.onkeydown=e=>{if(e.key==="Enter")el.blur()};
  // the view follows the numbers while typing (no Enter needed); what was typed and the caret stay as they were
  el.oninput=()=>{clearTimeout(Tool.lt);Tool.lt=setTimeout(()=>{if(!el.isConnected)return;const raw=el.value,cur=el.selectionStart,x=read[id](raw);if(x.cross||/[-–−]\s*$/.test(raw))return;el.onchange=null;apply(id,raw,x);const e2=$("#"+id);e2.onfocus=null;e2.focus();e2.value=raw;e2.setSelectionRange(cur,cur);Tool.eu=x.eu?`${raw.trim()} read as ${x.t}`:null},350)};
  el.onchange=()=>{clearTimeout(Tool.lt);if(el.value===was)return;const raw=el.value,x=read[id](raw);apply(id,raw,x);if(!x.e&&(x.cross||x.eu))say(`${raw.trim()} read as ${x.t}`)};
  el.onblur=()=>{if(Tool.eu){const t=Tool.eu;Tool.eu=null;setTimeout(()=>{const e2=$("#"+id);if(!e2)return;if(id==="cRev"&&!st.bad.cRev)e2.value=revTxt(c.rev);say(t)},0)}}}}

// the group in words, wherever it is named: the answer, the copied sentence
const grpTxt=k=>{const c=st.cs,i=c.ind==="Other"?"deals in “Other”":`${c.ind} deals`;return{close:()=>`${i} with ${sizeTxt(c.rev)} revenue`,industry:()=>i+(c.rev?" of any size":""),size:()=>`deals with ${sizeTxt(c.rev)} revenue, any industry`,all:()=>`deals of any industry${c.rev?" and size":""}`}[k]()};
// the answer: one verdict, one picture, and the same question asked to the four groups of deals
function answer(G,my,yrs){const V=VARS[st.v],c=st.cs,el=$("#aRead"),vals=G[st.peers].map(o=>o.v),n=vals.length,s=stat(vals),mm=mid(my),p=my&&judge(my,s),W=wide(my);
 // the cuts carry the decimals needed to see on which side the figure falls
 const S=s&&{lo:near(s.lo,mm),m:near(s.m,mm),hi:near(s.hi,mm)};
 // does the reading rest on a single deal? Leaving one out at a time, it changes at least once
 const flip=p&&p!=="wide"&&vals.map((_,i)=>{const a=vals.filter((_,j)=>j!==i);return place(mm,{lo:r6(q(a,.25)),hi:r6(q(a,.75))})}).find(w=>w!==p);
 const rows=GR.map(([k,l])=>{const L=G[k],g=L&&stat(L.map(o=>o.v)),on=k===st.peers,w=g&&my&&judge(my,g);
  return`<button class="gr${on?" on":""}" data-k="${k}" aria-pressed="${on}"><span>${l}${k==="size"&&L?`<small>${sizeTxt(c.rev)}</small>`:""}</span>${L?`<b>${L.length.toLocaleString("en-US")}</b>${W?`<b class="in">${L.filter(o=>inside(o,my)).length.toLocaleString("en-US")}</b>`:""}<b class="${w==="above"||w==="below"?"dif":""}" ${w?`data-tip="Against this group: ${RL[w].toLowerCase()}"`:""}>${g?near(g.m,mm)+V.u:"—"}</b>`:`<em>add revenue</em>`}</button>`}).join("");
 const alt=s?null:["industry","size","all"].find(k=>G[k]&&G[k].length>=MIN),more=alt?`<button class="lnk add" id="aAlt">Use ${{industry:"the whole industry",size:"deals of the same size",all:"all deals"}[alt]} (${G[alt].length.toLocaleString("en-US")}) →</button>`:"";
 // the group was widened without being asked: it says so next to the answer
 const few=st.auto&&st.peers==="industry"&&G.close&&s?`${G.close.length?`only ${G.close.length}`:"none"} ${G.close.length>1?"are":"is"} near ${moneyX(c.rev)}`:"",grp=grpTxt(st.peers),ends=s&&room(el,s,my);
 const half=!s?"":p==="wide"?`It goes past both ends of what half of them used, <b>${S.lo}–${S.hi}${V.u}</b>.`:ends?"Grey: what half of them used.":`Half of them used <b>${S.lo}–${S.hi}${V.u}</b>.`;
 el.innerHTML=`<div class="ans">${!n?`<h2 class="few">No deals here</h2>`:!s?`<h2 class="few">Too few deals</h2><p>MAVI shows a median from ${MIN} deals up.</p>${more}`
  :my?`<p>${p==="wide"?`Your <b class="me">${mineT(V,my)}</b> is`:W?`The midpoint of your ${mineT(V,my)}, <b class="me">${fu(mm)}${V.u}</b>, is`:`Your <b class="me">${mineT(V,my)}</b> is`}</p><h2 class="${p}">${RL[p]}</h2><p class="grp">against ${esc(grp)}${few?`; <em>${few}</em>`:""}</p><div id="aLine"></div><p class="key">${half}${flip?` <span class="close" tabindex="0" data-tip="Without one of these deals it would read “${RL[flip].toLowerCase()}”">Close call</span>`:""}</p>`
  :`<p class="grp">In ${esc(grp)}${few?` (<em>${few}</em>)`:""}, banks typically used</p><h2>${S.m}${V.u}</h2><div id="aLine"></div><p class="key">${half}</p>${kind()==="u"?`<p class="key">These filings don’t say which type of rate it is, so it is shown but not compared with yours.</p>`:`<button class="lnk add" id="aAdd">Add yours to compare →</button>`}`}</div>
 <div class="grs${W?" w":""}" id="sP"><div class="gr-h"><span>${kind()==="u"?"Group":"Compare with"}</span><span>deals</span>${W?`<span class="in">${(t=>t.length<8?"used<br>"+t:"in your<br>range")(my.map(v=>fu(v).replace(/\.0$/,"")).join("–")+V.u)}</span>`:""}<span>${term("median","median")}</span></div>${rows}</div>
 ${p?`<button class="lnk copy" id="aCopy">Copy result</button>`:""}`;
 if(!n)$("#aChart").innerHTML=`<div class="empty"><p>No ${esc(grp)}, ${yrs}.</p>${more}</div>`;
 if(s)line($("#aLine"),s,S,my,V,p);if($("#aAdd"))$("#aAdd").onclick=()=>$("#cMy").focus();if($("#aAlt"))$("#aAlt").onclick=()=>{st.peers=alt;st.auto=false;A()};
 el.querySelectorAll(".gr").forEach(b=>b.onclick=()=>{if(!G[b.dataset.k])return $("#cRev").focus();st.peers=b.dataset.k;st.auto=false;A();const f=$("#sP .on");if(f)f.focus({preventScroll:true})});
 // one sentence for a report, with everything needed to defend it
 if($("#aCopy"))$("#aCopy").onclick=async e=>{const t=`${kindName()} of ${W&&p!=="wide"?`${fu(mm)}${V.u} (midpoint of ${mineT(V,my)})`:mineT(V,my)}: ${RL[p].toLowerCase()}${flip?" (close call)":""}, against ${n} US ${grp}, ${yrs}. Median ${S.m}${V.u}; the middle half used ${S.lo}–${S.hi}${V.u}. Source: SEC merger proxies, MAVI (msanpiostudio.com), ${day(new Date().toISOString().slice(0,10))}.`;
  try{await navigator.clipboard.writeText(t);e.target.textContent="Copied"}catch(x){e.target.textContent=t}}}
// where the figure falls: grey = the middle half of the deals, white = their median, blue = yours (a range is a blue strip, its midpoint the dot)
const span=(s,my,W)=>{const E=[s.lo,s.hi,...(my||[])],a=Math.min(...E),b=Math.max(...E),pad=(b-a)*.12||1;return d3.scaleLinear().domain([a-pad,b+pad]).range([2,W-2])};
const room=(el,s,my)=>{const x=span(s,my,(el.clientWidth||340)-42);return Math.min(x(s.m)-x(s.lo),x(s.hi)-x(s.m))>66};   // is there room to write both ends under the bar?
function line(el,s,S,my,V,p){const me=!!my&&p!=="wide",top=me?0:18,[svg,W]=svgIn(el,64-top),x0=mid(my);svg.attr("viewBox",`0 ${top} ${W} ${64-top}`);const x=span(s,my,W),cl=(v,h)=>Math.max(h,Math.min(W-h,v));
 svg.append("line").attr("class","l-ax").attr("x1",0).attr("x2",W).attr("y1",32).attr("y2",32);
 svg.append("rect").attr("class","l-box").attr("data-tip",`Half of the deals: ${S.lo}–${S.hi}${V.u}`).attr("x",x(s.lo)).attr("width",Math.max(3,x(s.hi)-x(s.lo))).attr("y",25).attr("height",14).attr("rx",7);
 if(wide(my))svg.append("rect").attr("class","l-mine").attr("data-tip",`Your range: ${mineT(V,my)}`).attr("x",x(my[0])).attr("width",x(my[1])-x(my[0])).attr("y",30).attr("height",4).attr("rx",2);
 svg.append("line").attr("class","l-med").attr("data-tip",`Median: ${S.m}${V.u}`).attr("x1",x(s.m)).attr("x2",x(s.m)).attr("y1",23).attr("y2",41);
 svg.append("text").attr("class","l-t").attr("x",cl(x(s.m),44)).attr("y",57).attr("text-anchor","middle").text(`median${my?` ${S.m}${V.u}`:""}`);
 if(Math.min(x(s.m)-x(s.lo),x(s.hi)-x(s.m))>62)for(const[v,t,a]of[[s.lo,S.lo,"start"],[s.hi,S.hi,"end"]])svg.append("text").attr("class","l-t end").attr("x",x(v)).attr("y",57).attr("text-anchor",a).text(t+V.u);
 if(me){svg.append("circle").attr("class","l-me").attr("data-tip",`${wide(my)?"Your midpoint":"Yours"}: ${fu(x0)}${V.u}`).attr("cx",x(x0)).attr("cy",32).attr("r",6);
  svg.append("text").attr("class","l-t me").attr("x",cl(x(x0),30)).attr("y",14).attr("text-anchor","middle").text("you")}}

// one dot per deal: across, its size or its year; blue = inside your range
function cloud(deals,my){const V=VARS[st.v],time=st.view==="time",el=$("#aChart"),[svg,W,H]=svgIn(el,box(el,320)),c=st.cs,vals=deals.map(o=>o.v),band=!time&&c.rev&&(st.peers==="industry"||st.peers==="all"),inR=o=>!!my&&inside(o,my),E=my||[Infinity,-Infinity];
 const unk=time?[]:deals.filter(o=>!(o.d.r>0)),m={l:46,r:18,t:18,b:46},x1=m.l+(unk.length?64:0);
 let lo=Math.max(V.cap[0],Math.min(q(vals,.004),E[0])),hi=Math.min(V.cap[1],Math.max(q(vals,.996),E[1]));const pd=(hi-lo)*.08||1;
 const y=d3.scaleLinear().domain([lo-pd,hi+pd]).range([H-m.b,m.t]).clamp(true);
 const R=deals.map(o=>o.d.r).filter(r=>r>0).concat(c.rev?[c.rev/2,c.rev*2]:[]),x=time?d3.scaleLinear().domain([st.yr[0]-.6,st.yr[1]+.6]).range([m.l,W-m.r]):d3.scaleLog().domain(c.rev&&(st.peers==="close"||st.peers==="size")?[c.rev/2.06,c.rev*2.06]:[d3.min(R)/1.12,d3.max(R)*1.12]).range([x1+8,W-m.r-8]);
 const steps=[1,2,5].flatMap(k=>d3.range(-1,7).map(e=>k*10**e)).sort((a,b)=>a-b).filter(t=>t>=x.domain()[0]&&t<=x.domain()[1]),xt=time?d3.range(st.yr[0],st.yr[1]+1,Math.ceil((st.yr[1]-st.yr[0]+1)/(small()?5:15))):((L,p)=>L.filter(t=>x(t)-p>=48&&(p=x(t),true)))(steps.length>8?steps.filter(t=>/^1/.test(String(t))||t<1):steps,-99);
 axes(svg,m,W,H,{ticks:xt,s:x,f:time?String:t=>money(t).replace(".0B","B"),t:time?"Year of the deal":"Company revenue"},{ticks:y.ticks(7),s:y,f:t=>t+V.u});
 if(unk.length)svg.append("text").attr("class","axt").attr("x",m.l+30).attr("y",H-m.b+20).attr("text-anchor","middle").text("no data");
 // where companies of your size would be: only when the group mixes sizes
 if(band)svg.append("rect").attr("class","c-size").attr("x",x(c.rev/2)).attr("width",x(c.rev*2)-x(c.rev/2)).attr("y",m.t).attr("height",H-m.b-m.t);
 // the scale stops where no deal goes: a figure beyond it is an arrow at the edge with its value, never a point at a false height
 const ym=y.domain(),out=!my?0:mid(my)>ym[1]?1:mid(my)<ym[0]?-1:0,gone=!!my&&(my[0]>ym[1]||my[1]<ym[0]),far=out?`${mineT(V,my)} ${out>0?"↑":"↓"}`:"";
 if(gone&&(time||!c.rev))svg.append("text").attr("class","c-l me").attr("x",time?m.l+8:W-m.r-8).attr("y",out>0?m.t-4:H-m.b-6).attr("text-anchor",time?"start":"end").text(`yours: ${far}`);
 if(my&&!gone){svg.append("rect").attr("class","c-mine").attr("x",m.l).attr("width",W-m.r-m.l).attr("y",y(my[1])).attr("height",Math.max(2,y(my[0])-y(my[1])));
 svg.append("text").attr("class","c-l me").attr("x",time?m.l+8:W-m.r-8).attr("y",y(my[1])-6).attr("text-anchor",time?"start":"end").text(wide(my)?"your range":"yours")}
 const rad=vals.length<=80?4.5:vals.length<=250?3.4:2.4,jx=o=>((o.d.id*53)%100/100-.5),px=o=>time?x(o.d.y)+jx(o)*Math.min(30,(x(1)-x(0))*.55):o.d.r>0?x(o.d.r):m.l+30+jx(o)*40;
 deals.forEach(o=>{o.x=px(o);o.y=y(o.v)});
 svg.append("g").selectAll("circle").data([...deals].sort((a,b)=>inR(a)-inR(b))).join("circle").attr("class",o=>"c-dot"+(inR(o)?" in":"")).attr("r",rad).attr("cx",o=>o.x).attr("cy",o=>o.y).style("fill-opacity",o=>inR(o)?.95:vals.length>250?.38:.62);
 // the median: one line across the group or, over time, one point per year that has enough deals
 let Y=[],kM=null;if(time){Y=d3.range(st.yr[0],st.yr[1]+1).map(k=>{const s=stat(deals.filter(o=>o.d.y===k).map(o=>o.v));return{k,s}});const ok=d=>!!d.s,g=svg.append("g");
  g.append("path").attr("class","c-med").attr("d",d3.line().defined(ok).x(d=>x(d.k)).y(d=>y(d.s.m))(Y));Y=Y.filter(ok).map(d=>({...d,x:x(d.k),y:y(d.s.m)}));g.selectAll("circle").data(Y).join("circle").attr("class","c-mp").attr("r",4).attr("cx",d=>d.x).attr("cy",d=>d.y);
  if(Y.length){const a=Y.reduce((p,d)=>d.y<p.y?d:p);g.append("text").attr("class","c-l").attr("x",Math.min(a.x,W-m.r-60)).attr("y",a.y-13).attr("text-anchor","middle").text("median of each year")}else svg.append("text").attr("class","axt").attr("x",W-m.r-6).attr("y",m.t+2).attr("text-anchor","end").text("No yearly median here: MAVI shows it from 10 deals a year up")}
 else{const k=kM=y(med(vals));svg.append("line").attr("class","c-med").attr("x1",m.l).attr("x2",W-m.r).attr("y1",k).attr("y2",k);svg.append("text").attr("class","c-l").attr("x",m.l+8).attr("y",k-7).text("median")}
 const X=x(c.rev||1),K=my?y(mid(my)):H,you=!time&&c.rev&&my;
 if(band)svg.append("text").attr("class","c-l me").attr("x",Math.max(m.l+28,Math.min(W-m.r-28,X))).attr("y",you&&K<m.t+24?H-m.b-8:m.t+2).attr("text-anchor","middle").text("your size");
 if(you){const g=svg.append("g").attr("class","c-you"),L=out&&X>W-m.r-110;if(out)g.append("path").attr("class","c").attr("d",`M${X},${K}l-7,${out*12}h14z`);else{g.append("circle").attr("cx",X).attr("cy",K).attr("r",8);g.append("circle").attr("class","c").attr("cx",X).attr("cy",K).attr("r",3)}
  g.append("text").attr("class","c-l me").attr("x",X+(L?-13:13)).attr("y",K+(out?out*6+4:4)).attr("text-anchor",L?"end":"start").text(out?`you: ${far}`:"you")}
 svg.selectAll("text.c-l").raise();const med0=stat(vals);
 const hl=svg.append("g"),pick=e=>{const[mx,my]=d3.pointer(e,svg.node());let b=null,bd=15;for(const o of Y){const t=Math.hypot(o.x-mx,o.y-my);if(t<Math.min(bd,9)){bd=t;b={year:o}}}if(!b)for(const o of deals){const t=Math.hypot(o.x-mx,o.y-my);if(t<bd){bd=t;b={deal:o}}}if(!b&&kM!=null&&Math.abs(my-kM)<6&&mx>m.l&&mx<W-m.r)b={all:med0};return b};
 const off=()=>{hideTip();hl.selectAll("*").remove()},tell=(e,n)=>{hl.selectAll("*").remove();svg.style("cursor",n&&n.deal?"pointer":"");if(!n)return hideTip();
   if(n.all)return showTip(e,`Median of these ${n.all.n.toLocaleString("en-US")} deals <b>${near(n.all.m,mid(my))}${V.u}</b>`);
   if(n.year)return showTip(e,`<b>${n.year.k}</b><br>Median ${V.fmt(n.year.s.m)}, ${n.year.s.n} deals<br>Half used ${f1(n.year.s.lo)}–${V.fmt(n.year.s.hi)}`);
   const o=n.deal;o.L.forEach(b=>hl.append("line").attr("class","c-rg").attr("x1",o.x).attr("x2",o.x).attr("y1",y(b.lo)).attr("y2",y(b.hi)));hl.append("circle").attr("class","c-on").attr("cx",o.x).attr("cy",o.y).attr("r",rad+3);
   showTip(e,`<b>${esc(short(o.d.n))}</b> ${o.d.y}<table>${o.L.map(b=>`<tr><td>${esc(b.b.a)}</td><td>${V.fmtR([b.lo,b.hi])}</td></tr>`).join("")}<tr class="mut"><td>Revenue</td><td>${o.d.r>0?money(o.d.r):"no data"}</td></tr></table>`)};
 keys(svg,`${V.name} of ${deals.length} deals`,[...Y.map(o=>({year:o})),...[...deals].sort((a,b)=>a.x-b.x||a.v-b.v).map(o=>({deal:o}))],n=>[(n.year||n.deal).x,(n.year||n.deal).y],tell,off,n=>n.deal&&Tool.goDeal(n.deal.d.id));
 svg.on("mousemove",e=>tell(e,pick(e))).on("mouseleave",off).on("click",e=>{const n=pick(e);if(n&&n.deal&&sure(e,n.deal))Tool.goDeal(n.deal.d.id)})}
// a finger has no hover: the first tap shows the figure, the second one opens the deal
const sure=(e,o)=>e.pointerType!=="touch"||Tool.tap===o||(Tool.tap=o,tip.insertAdjacentHTML("beforeend","<em>Tap again to open</em>"),false);

// the evidence, one row per deal like the dots; a click on a heading sorts
function list(deals,my){const V=VARS[st.v],W=wide(my),SK={n:o=>o.d.n.toLowerCase(),y:o=>o.d.dt,v:o=>o.v,r:o=>o.d.r||-1},[sk,sd]=st.sort,rows=[...deals].sort((a,b)=>sd*d3.ascending(SK[sk](a),SK[sk](b)));
 const th=(k,l,h)=>`<th aria-sort="${k===sk?(sd>0?"ascending":"descending"):"none"}"><button data-s="${k}" ${h?`data-tip="${h}"`:""}>${l}${k===sk?(sd>0?" ↑":" ↓"):""}</button></th>`;
 $("#aChart").innerHTML=`<div class="tblw"><table class="tbl" id="pt" role="grid" aria-multiselectable="true"><thead><tr><th class="tk">Compare</th>${th("n","Company")}${th("y","Year")}${th("v",V.name,"One figure per deal: the middle of each bank's range and, with several banks, their median")}<th>Each bank</th>${th("r","Revenue")}</tr></thead><tbody>${rows.map(o=>`<tr tabindex="-1" data-id="${o.d.id}"><td class="tk">${TICK}</td><td class="w">${esc(o.d.n)}</td><td>${o.d.y}</td><td class="${W&&inside(o,my)?"in":"w"}">${fx(o.v)}${V.u}</td><td>${o.L.map(b=>`${esc(b.b.a)} ${V.fmtR([b.lo,b.hi])}`).join(", ")}</td><td>${o.d.r>0?money(o.d.r):"no data"}</td></tr>`).join("")}</tbody></table></div>
  <footer>${W?`<span><i class="k-in"></i>In your range</span>`:""}<span id="selBar"></span><button class="lnk" id="csv">Excel ↓</button></footer>`;
 document.querySelectorAll("#pt th button").forEach(b=>b.onclick=()=>{const k=b.dataset.s;st.sort=[k,k===sk?-sd:k==="n"?1:-1];A()});
 const pk=picker($("#pt tbody"),"tr[data-id]",id=>Tool.goDeal(id),()=>cmpBar($("#selBar"),pk,()=>{st.cmpOn=true;st.sheet=true;MAVI_GO("#/mavi/deals")}));pk.set(st.sel);
 $("#csv").onclick=()=>{const c=st.cs,dr=st.v==="dr",f=st.v==="m"?"x":"pct",mm=mid(my),crit=`${GR.find(g=>g[0]===st.peers)[1]}${st.peers==="close"||st.peers==="size"?` (${sizeTxt(c.rev)})`:""}, ${st.yr[0]}–${st.yr[1]}`,obs=rows.flatMap(o=>o.L.map(b=>({...b,o})));xl(`MAVI_${fileName(V.name)}_${fileName(c.ind)}.xlsx`,[{name:"Comparable deals",title:`MAVI · ${kindName()}: comparable bank ranges`,
  sub:`${c.ind}, revenue ${c.rev?`$${revTxt(c.rev)}M`:"not given"}${my?`, your figure ${mineT(V,my)}`:""} · compared with: ${crit}`,
  cols:[{h:"Proxy date",w:12,f:"date"},{h:"Company",w:34},{h:"Industry",w:24},{h:"Bank",w:26},{h:`${V.name} low`,w:12,f},{h:`${V.name} high`,w:12,f},{h:"Deal (median of its banks)",w:14,f},...(dr?[{h:"Rate type",w:16}]:[]),{h:"Revenue, year before",w:14,f:"musd"},...(W?[{h:"Deal in your range",w:12}]:[]),{h:"Filing",w:12,f:"link"}],
  rows:obs.map(b=>[b.d.dt,b.d.n,b.d.i,b.b.a,b.lo,b.hi,b.o.v,...(dr?[RT[b.b.b]]:[]),b.d.r??null,...(W?[inside(b.o,my)?"Yes":"No"]:[]),b.d.u]),
  notes:["Each deal counts once: the median of its banks (the midpoint of each bank's range)."]},
 {name:"Four groups",title:`MAVI · ${kindName()}: the same question to four groups of deals`,sub:`${my?`${W?`Midpoint of your ${mineT(V,my)}`:"Your figure"}: ${fu(mm)}${V.u} · `:""}years ${st.yr[0]}–${st.yr[1]}`,
  cols:[{h:"Compared with",w:26},{h:"Deals",w:10},...(W?[{h:"In your range",w:12}]:[]),{h:"Median",w:12,f},{h:"Middle half, low",w:14,f},{h:"Middle half, high",w:14,f},...(my?[{h:"Your figure is",w:18}]:[])],
  rows:GR.filter(([k])=>c.rev||k==="industry"||k==="all").map(([k,l])=>{const L=dealVals(peerSet(k)),g=stat(L.map(o=>o.v));return[l,L.length,...(W?[L.filter(o=>inside(o,my)).length]:[]),g?g.m:null,g?g.lo:null,g?g.hi:null,...(my?[g?RL[judge(my,g)]:"Too few deals"]:[])]}),
  notes:["MAVI shows a median only for groups of 10 deals or more. Higher or lower: your figure, or the midpoint of your range, is outside the middle half of the deals. Too wide to tell: your range goes past both ends of it."]}])}}
// several deals side by side: a visible checkbox in every row (mouse, finger or Space key); Ctrl/Shift-click works too. A plain click opens the deal
// the choice (st.sel) is one for the whole of MAVI: what is checked in Assumptions is still checked in Deals
const MAXC=6,TICK=`<span class="tick" aria-hidden="true" title="Compare"><svg viewBox="0 0 12 12"><path d="M2.5 6.3 5 8.7 9.6 3.6"/></svg></span>`;
function picker(root,sel,open,onSel){let anchor=null;const items=()=>[...root.querySelectorAll(sel)],id=e=>+e.dataset.id;
 const paint=()=>{const L=items();root.classList.toggle("full",st.sel.length>=MAXC);L.forEach(e=>{const on=st.sel.includes(id(e));e.classList.toggle("picked",on);e.setAttribute("aria-selected",on)});if(L.length&&!L.some(e=>e.tabIndex===0))(L.find(e=>e.classList.contains("sel"))||L[0]).tabIndex=0};
 const set=a=>{st.sel=[...new Set(a)].slice(0,MAXC);paint();onSel(st.sel)},flip=i=>{anchor=i;set(st.sel.includes(i)?st.sel.filter(x=>x!==i):[...st.sel,i])};
 root.onclick=e=>{const el=e.target.closest(sel);if(!el||e.target.tagName==="A")return;const i=id(el);
  if(e.target.closest(".tick,.tk")||e.ctrlKey||e.metaKey)return flip(i);
  if(e.shiftKey){const L=items(),a=L.findIndex(x=>id(x)===anchor),b=L.indexOf(el);return a<0?flip(i):set([...st.sel,...L.slice(Math.min(a,b),Math.max(a,b)+1).map(id)])}
  open(i)};
 root.onkeydown=e=>{const L=items(),i=L.indexOf(document.activeElement);if(i<0)return;
  if(e.key==="Enter"){open(id(L[i]));e.preventDefault()}else if(e.key===" "){flip(id(L[i]));e.preventDefault()}
  else if(e.key==="ArrowDown"||e.key==="ArrowUp"){const j=Math.max(0,Math.min(L.length-1,i+(e.key==="ArrowDown"?1:-1)));L[i].tabIndex=-1;L[j].tabIndex=0;L[j].focus();e.preventDefault()}};
 return{set,paint}}
// what the choice allows now; nothing is said until something is checked
function cmpBar(el,pk,go){const n=st.sel.length;el.innerHTML=!n?"":`${n>1&&!(st.cmpOn&&st.tab==="deals")?`<button class="btn-c" id="cmpGo">Compare ${n}</button>`:`<span>${n>1?`${n} compared`:"Check one more"}</span>`}<button class="lnk" id="cmpClr">Clear</button>`;el.hidden=!n;
 const g=el.querySelector("#cmpGo"),c=el.querySelector("#cmpClr");if(g)g.onclick=go;if(c)c.onclick=()=>pk.set([])}

const pcts=r=>r.map(v=>`${v>=100?"+":"−"}${Math.abs(Math.round(v-100))}`).join(" to ")+"%";
// ================= PRICING: did the price fall inside what the banks calculated? =================
// one bar per bank range, set against the deal price (= 100). Price: all the cash or, in mixed deals, the total value stated in the filing
const NOT="Not found in the filing by our software";
const PCL={x:"this offer price is not comparable with the bank's DCF (checked in the filing)",m:"paid partly in shares, so the total moves with the buyer's share price"},PCS={c:"all cash",i:"cash plus other consideration",m:"cash and stock",s:"stock",p:"partial",o:"other structure"};
const PO=[];for(const d of D){const F=fullP(d);if(F)for(const b of d.B)if(b.v){const p=F.x;PO.push({d,b,p,F,lo:100*b.v[0]/p,hi:100*b.v[1]/p,wd:200*(b.v[1]-b.v[0])/(b.v[1]+b.v[0]),z:p>b.v[1]?"above":p<b.v[0]?"below":"inside",flag:d.px?"x":d.pc==="c"?null:"m"})}}
const ZN=[["above","Price above the range"],["inside","Price inside the range"],["below","Price below the range"]];
// the chart shows what the results count (all-cash deals); the selected deal is always drawn, counted or not
function drawP(){st.from=null;const obs=PO.filter(o=>(st.pind==="all"||o.d.i===st.pind)&&perOK(o.d,st.pyr)),ok=obs.filter(o=>!o.flag),N=ok.length,inSet=new Set(obs.map(o=>o.d)),sel=D[st.deal],on=sel&&inSet.has(sel),z=k=>ok.filter(o=>o.z===k).length;
 $("#view").innerHTML=`<div class="page"><div class="ask">
  ${field("Industry",`<select id="pInd"><option value="all">All industries</option>${INDS.map(i=>`<option ${i===st.pind?"selected":""}>${esc(i)}</option>`).join("")}</select>`)}${years("pT",st.pyr)}
  <div class="fld find end"><span>Find a deal</span><div><input id="pDeal" placeholder="Company" aria-label="Find a deal" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="pDL"></div><ul class="dd" id="pDL" role="listbox" hidden></ul></div></div>
 <div class="lay${on?"":" solo"}"><section class="card main" id="pCard"><header><h2>${N>=MIN?`<b>${Math.round(100*z("inside")/N)}%</b> of bank value ranges include the price finally agreed`:`Too few bank ranges for a percentage`} <small>${N} range${N===1?"":"s"} from ${(k=>`${k} all-cash deal${k===1?"":"s"}`)(new Set(ok.map(o=>o.d)).size)}</small></h2><button class="lnk" id="pcsv">Excel ↓</button></header>
   ${sel&&!on&&st.asked===sel.id?`<p class="hint">${esc(short(sel.n))}: outside these filters.</p>`:""}<div class="plot" id="pChart"></div></section>
  ${on?`<section class="card read" id="pRead" aria-live="polite">${dealCard(sel,obs.filter(o=>o.d===sel))}</section>`:""}</div></div>`;
 $("#pInd").onchange=e=>{st.pind=e.target.value;P()};bindYears("pT",st.pyr,P);
 if($("#pOpen"))$("#pOpen").onclick=()=>Tool.goDeal(sel.id);if($("#pClr"))$("#pClr").onclick=()=>{st.deal=null;P()};
 finder([...inSet].sort((a,b)=>b.dt.localeCompare(a.dt)),on?sel:null);
 bars(obs.filter(o=>!o.flag||o.d===sel),on?sel:null,k=>N>=MIN?Math.round(100*z(k)/N)+"%":String(z(k)));
 $("#pcsv").onclick=()=>xl(`MAVI_Pricing_${fileName((st.pind==="all"?"All_industries":st.pind)+"_"+st.pyr.join("_"))}.xlsx`,[{name:"Price vs bank ranges",title:"MAVI · Pricing: deal price against each bank's DCF range",
  sub:`${st.pind==="all"?"All industries":st.pind} · ${st.pyr[0]}–${st.pyr[1]} · ${obs.length} bank ranges from ${inSet.size} deals, of which ${N} ranges from ${new Set(ok.map(o=>o.d)).size} all-cash deals count in the results`,
  cols:[{h:"Proxy date",w:12,f:"date"},{h:"Company",w:34},{h:"Industry",w:24},{h:"Bank",w:26},{h:"DCF value low ($/share)",w:14,f:"usd"},{h:"DCF value high ($/share)",w:14,f:"usd"},{h:"Full price ($/share)",w:14,f:"usd"},{h:"Price is",w:26},{h:"Low, % of price",w:12,f:"num1"},{h:"High, % of price",w:12,f:"num1"},{h:"Range width (% of midpoint)",w:14,f:"num1"},{h:"Price vs range",w:14},{h:"Payment",w:22},{h:"Counted in results",w:12},{h:"Filing",w:12,f:"link"}],
  rows:[...obs].sort((a,b)=>a.wd-b.wd).map(o=>[o.d.dt,o.d.n,o.d.i,o.b.a,o.b.v[0],o.b.v[1],o.p,o.F.l+(o.F.on?` on ${day(o.F.on)}`:""),+o.lo.toFixed(1),+o.hi.toFixed(1),+o.wd.toFixed(1),{inside:"Inside",above:"Above the range",below:"Below the range"}[o.z],PCS[o.d.pc],o.flag?"No":"Yes",o.d.u]),
  notes:["Full price: the cash price in all-cash deals, or the total value stated in the filing in cash-and-stock deals.","Counted in results: only all-cash deals. Percentages count bank ranges, so a deal with two banks counts twice. Deals paid partly in shares are listed but not counted, because their total moves with the buyer's share price. Deals without a full price are not listed."]}])}
const dealCard=(d,L)=>`<div class="seld"><header><h3>${esc(short(d.n))} <small>${d.y}</small></h3><button class="lnk" id="pClr" aria-label="Clear the selected deal">✕</button></header>
 <div class="paid"><span>${L[0].F.l}${L[0].F.on?` on ${day(L[0].F.on)}`:""}</span><b>$${f2(L[0].p)}</b></div>
 <div class="banks">${L.map(o=>`<div><span>${esc(o.b.a)}</span><b>$${f2(o.b.v[0])}–${f2(o.b.v[1])}</b><i class="z ${o.z}" title="${ZN.find(k=>k[0]===o.z)[1]}"></i></div>`).join("")}</div>
 ${L[0].flag?`<p>Not in the percentages: ${PCL[L[0].flag]}.</p>`:""}<button class="lnk" id="pOpen">Open deal →</button></div>`;
function finder(deals,sel){const inp=$("#pDeal"),ul=$("#pDL"),go=d=>{st.deal=st.asked=d.id;P()};let hi=0,L=[];
 // nothing to choose: the filters hide it, MAVI cannot compare it, or there is no such deal
 const none=t=>{const is=d=>d.n.toLowerCase().includes(t);return PO.some(o=>is(o.d))?"Outside these filters":D.some(is)?"No price or bank range to compare":"No deal with that name"};
 const fill=()=>{const t=inp.value.trim().toLowerCase();L=deals.filter(d=>!t||d.n.toLowerCase().includes(t)).slice(0,300);hi=0;ul.innerHTML=L.map((d,i)=>`<li role="option" data-i="${i}"><span>${esc(short(d.n))}</span><small>${d.y}</small></li>`).join("")||`<li class="nd">${none(t)}</li>`;ul.hidden=false;inp.setAttribute("aria-expanded","true")};
 inp.onfocus=inp.onclick=inp.oninput=fill;inp.onblur=()=>setTimeout(()=>{ul.hidden=true;inp.setAttribute("aria-expanded","false")},150);
 ul.onmousedown=e=>{const li=e.target.closest("li[data-i]");if(li){e.preventDefault();go(L[+li.dataset.i])}};
 inp.onkeydown=e=>{const it=ul.querySelectorAll("li[data-i]");if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();hi=Math.max(0,Math.min(it.length-1,hi+(e.key==="ArrowDown"?1:-1)));it.forEach((x,i)=>x.classList.toggle("hi",i===hi));it[hi]&&it[hi].scrollIntoView({block:"nearest"})}
  else if(e.key==="Enter"&&L[hi]){e.preventDefault();go(L[hi])}else if(e.key==="Escape"){ul.hidden=true;inp.blur()}}}
// three blocks from top to bottom: price above, inside and below the bank's range; each block says what it is and its share
function bars(obs,sel,share){const el=$("#pChart"),mob=small(),[svg,W,H]=svgIn(el,box(el,430)),m={l:14,r:mob?14:190,t:mob?14:30,b:46},cx=o=>(o.lo+o.hi)/2;
 const R=ZN.flatMap(([k])=>obs.filter(o=>o.z===k).sort((a,b)=>k==="above"?a.hi-b.hi:k==="below"?a.lo-b.lo:cx(a)-cx(b))),x=d3.scaleLinear().domain(mob?[40,180]:[20,200]).range([m.l,W-m.r]).clamp(true),gap=mob?30:10;
 let y=m.t,n=ZN.filter(([k])=>obs.some(o=>o.z===k)).length;const bh=Math.min(26,(H-m.b-m.t-gap*(mob?n:n-1))/Math.max(1,R.length)),B=[];if(!R.length){el.innerHTML=`<p class="empty">No all-cash deals with a bank range here.</p>`;return}
 ZN.forEach(([k,l])=>{const L=R.filter(o=>o.z===k);if(!L.length)return;if(mob)y+=gap;const y0=y;L.forEach(o=>{o.y=y;y+=bh});B.push({k,l,y0,y1:y});if(!mob)y+=gap});
 axes(svg,m,W,H,{ticks:mob?[60,100,140]:[40,60,80,100,120,140,160,180],s:x,f:t=>t===100?"Deal price":`${t>100?"+":"−"}${Math.abs(t-100)}%`,t:mob?"":"Each bar: one bank's value range per share, compared with the deal price"});
 svg.selectAll(".ax text").filter(t=>t===100).attr("class","gold");
 const bar=(g,o,h,cl)=>g.append("rect").attr("class",cl).attr("x",x(o.lo)).attr("width",Math.max(1.5,x(o.hi)-x(o.lo))).attr("y",o.y+bh/2-h/2).attr("height",h);
 const g0=svg.append("g").classed("dim",!!sel),h0=Math.max(.8,bh>4?bh-1:bh);R.forEach(o=>bar(g0,o,h0,"p-bar "+(o.flag?"off":o.z)));
 (mob?B.map(b=>[b.y0-2,b.y1+2]):[[m.t-8,H-m.b+4]]).forEach(([a,b])=>svg.append("line").attr("class","p-price").attr("x1",x(100)).attr("x2",x(100)).attr("y1",a).attr("y2",b));
 // block labels, never on top of each other
 let ly=-99;B.forEach(b=>{const g=svg.append("g").attr("class","p-lab "+b.k);if(mob){g.append("text").attr("class","p-n s").attr("x",m.l).attr("y",b.y0-8).text(share(b.k));g.append("text").attr("class","p-t").attr("x",m.l+44).attr("y",b.y0-8).text(b.l);return}
  const yc=Math.max(ly+50,Math.min(H-m.b-20,(b.y0+b.y1)/2));ly=b.yc=yc;g.append("line").attr("x1",W-m.r+14).attr("x2",W-m.r+14).attr("y1",b.y0).attr("y2",Math.max(b.y0+2,b.y1));g.append("text").attr("class","p-n").attr("x",W-m.r+28).attr("y",yc).text(share(b.k));g.append("text").attr("class","p-t").attr("x",W-m.r+28).attr("y",yc+18).text(b.l)});
 const mark=(g,d,names)=>{let t=-99;R.filter(o=>o.d===d).forEach(o=>{bar(g,o,Math.max(5,bh),"p-on "+o.z);if(names&&!mob){t=Math.max(o.y+bh/2+4,t+17);const r=x(o.hi)+10,left=r+130>W-m.r;g.append("text").attr("class","p-b").attr("x",left?x(o.lo)-10:r).attr("text-anchor",left?"end":"start").attr("y",t).text(o.b.a)}})};
 if(sel)mark(svg.append("g"),sel,true);const hv=svg.append("g");
 // bars can be under a pixel tall: the pointer takes the one under it, or the nearest within 5 px
 const at=e=>{const[mx,my]=d3.pointer(e,svg.node());let b=null,bd=5+bh/2;for(const o of R){const d=Math.abs(o.y+bh/2-my);if(d<bd&&mx>=x(o.lo)-3&&mx<=x(o.hi)+3){bd=d;b=o}}return b};let cur=null;
 const inLab=e=>{const[mx,my]=d3.pointer(e,svg.node());return mob||mx<W-m.r+10?null:B.find(b=>Math.abs(my-b.yc)<26)};
 svg.on("mousemove",e=>{const o=at(e),lb=!o&&inLab(e);if(lb){hv.selectAll("*").remove();cur=null;const c=R.filter(o=>!o.flag);return showTip(e,`<b>${c.filter(o=>o.z===lb.k).length}</b> of ${c.length} bank ranges`)}if((o&&o.d)!==cur){cur=o&&o.d;hv.selectAll("*").remove();if(o)mark(hv,o.d)}svg.style("cursor",o?"pointer":"");if(!o)return hideTip();tell(e,o)})
  .on("mouseleave",()=>off()).on("click",e=>{const o=at(e);if(o)choose(o)});
 const off=()=>{hv.selectAll("*").remove();cur=null;hideTip()},choose=o=>{st.deal=o.d.id;P()},tell=(e,o)=>
   showTip(e,`<b>${esc(short(o.d.n))}</b> ${o.d.y}<table><tr><td>${esc(o.b.a)}</td><td>$${f2(o.b.v[0])}–${f2(o.b.v[1])}</td></tr><tr class="mut"><td>vs. deal price</td><td>${pcts([o.lo,o.hi])}</td></tr><tr class="g"><td>${o.F.l}</td><td>$${f2(o.p)}</td></tr></table>`);
 keys(svg,`${R.length} bank value ranges against the deal price`,R,o=>[x(Math.min(o.hi,190)),o.y+bh/2],(e,o)=>{hv.selectAll("*").remove();mark(hv,o.d);cur=o.d;tell(e,o)},off,choose)}

// ================= DEALS: how each bank got to its value =================
function Dl(){hideTip();const vw=$("#view"),phone=small();if(phone&&vw.dataset.t==="d"&&!vw.querySelector(".m-sheet"))Tool.ly=vw.scrollTop;
 $("#view").innerHTML=`<div class="deals${small()&&st.sheet?" m-sheet":""}"><section class="card lib"><input id="dq" type="search" placeholder="Search a company, bank or buyer" value="${esc(st.dq)}" aria-label="Search"><ul id="dl" role="listbox" aria-multiselectable="true" aria-label="Deals"></ul><div class="cmpbar" id="cmpbar" hidden></div></section><section class="card sheet" id="sheet"></section></div>`;
 if(st.sel.length<2)st.cmpOn=false;const cur=()=>D[st.deal]||LAST;
 const fill=()=>{const t=$("#dq").value.toLowerCase().trim();st.dq=$("#dq").value;const has=s=>s.toLowerCase().includes(t),L=LISTED.filter(x=>!t||has(x.n)||x.B.some(b=>has(b.a))||(x.by||[]).some(has)).sort((a,b)=>b.dt.localeCompare(a.dt));
  $("#dl").innerHTML=L.map(x=>`<li tabindex="-1" role="option" data-id="${x.id}" class="${x===cur()&&!st.cmpOn?"sel":""}">${TICK}<span class="nm">${esc(x.n)}</span><span class="dt">${x.y}</span></li>`).join("")||`<li class="nd">No match</li>`;
  sx.paint();const se=$("#dl li.sel"),ul=$("#dl");if(se&&!small())ul.scrollTop+=se.getBoundingClientRect().top-ul.getBoundingClientRect().top-ul.clientHeight/2};
 // while a comparison is open, checking or unchecking a deal changes it at once
 const bar=()=>{cmpBar($("#cmpbar"),sx,()=>{st.cmpOn=true;st.sheet=true;Dl()});if(!st.cmpOn)return;if(st.sel.length>1)sheet(st.sel.map(i=>D[i]),sx);else{st.cmpOn=false;if(st.sel.length)st.deal=st.sel[0];Dl()}};
 const sx=picker($("#dl"),"li[data-id]",id=>Tool.goDeal(id),bar);
 $("#dq").oninput=fill;fill();bar();if(!st.cmpOn)sheet([cur()],sx);vw.dataset.t="d";vw.scrollTop=phone&&!st.sheet&&Tool.ly||0}
function dealSheet(d){const pair=(b,k)=>b[k]?[b[k][0],b[k][1],"Used by the bank"]:k==="g"&&b.ig?[b.ig[0],b.ig[1],"Implied by its exit multiple"]:k==="m"&&b.im?[b.im[0],b.im[1],"Implied by its growth rate"]:[null,null,b.x&&b.x[k]?"Set aside after review":"Not in the data"];
 return{name:"Banks",title:`MAVI · ${d.n} (${d.y}): how each bank valued the company`,
  sub:`${d.i}${d.by?` · buyer: ${d.by.filter(Boolean).join(", through ")}`:""}${d.r!=null?` · ${d.rb?"net operating revenue":"revenue"} ${money(d.r)}`:""} · ${d.of==null?"price per share not available":d.pc==="c"?`deal price $${f2(d.of)} per share, all cash`:d.tv===d.of?`cash option $${f2(d.of)} per share (${PCS[d.pc]})`:`cash per share $${f2(d.of)} (${PCS[d.pc]||"payment not verified"})${d.tv?`, $${f2(d.tv)} in total with the shares${d.tvd?` valued on ${day(d.tvd)}`:""}`:""}`}${d.pr!=null?` · premium ${f1(d.pr)}% to the unaffected price`:""} · merger proxy dated ${day(d.dt)}`,
  cols:[{h:"Bank",w:26},{h:"Role",w:23},{h:"Fairness opinion",w:15,f:"date"},{h:"Discount rate low",w:11,f:"pct"},{h:"Discount rate high",w:11,f:"pct"},{h:"Rate type",w:15},{h:"Terminal growth low",w:11,f:"pct"},{h:"Terminal growth high",w:11,f:"pct"},{h:"Growth: used or implied",w:24},{h:"Exit multiple low",w:11,f:"x"},{h:"Exit multiple high",w:11,f:"x"},{h:"Multiple: used or implied",w:24},{h:"DCF value low ($/share)",w:13,f:"usd"},{h:"DCF value high ($/share)",w:13,f:"usd"},{h:"Full price ($/share)",w:12,f:"usd"},{h:"10-year Treasury on opinion date",w:13,f:"pct"},{h:"Filing",w:12,f:"link"}],
  rows:d.B.map(b=>[b.a,role(b),b.od||null,...(b.dr||[null,null]),b.dr?RT[b.b]:"",...pair(b,"g"),...pair(b,"m"),...(b.v||[null,null]),(fullP(d)||{x:null}).x,b.t??null,d.u]),
  notes:["Each range is that bank's own analysis for its client. It is not an offer or the final price.","Full price: the cash price in all-cash deals, or the total value stated in the filing in cash-and-stock deals. Empty when neither is available.","Implied: not an input of the bank. A bank that values the end of its forecast with an exit multiple sometimes also reports the growth rate that multiple implies (and the reverse)."]}}
// one deal or several, the same picture: one row per bank, one column per figure. The grey column is the middle half of the other deals; the gold line, the deal price
function sheet(ds,sx){const el=$("#sheet"),one=ds.length===1?ds[0]:null,mob=small(),ind=ds.every(d=>d.i===ds[0].i)?ds[0].i:null,bk=["w","c","n","b"].find(t=>ds.some(d=>d.B.some(b=>b.dr&&b.b===t))),F1=one&&fullP(one);
 const rows=ds.flatMap(d=>d.B.length||one?d.B.map((b,i)=>({d,b,i,first:!i})):[{d,b:{a:"No bank read"},i:0,first:true}]),rel={fmt:v=>v,fmtR:pcts},usd={fmtR:r=>`$${f2(r[0])}–${f2(r[1])}`};
 const cols=[{k:"v",t:one?"Value per share":"Value vs. deal price",V:one?usd:rel,ref:one?F1&&F1.x:100,get:r=>{const F=fullP(r.d);return!r.b.v?null:one?r.b.v:F?r.b.v.map(v=>100*v/F.x):null}},
  ...["dr","g","m"].map(k=>({k,t:k==="dr"?{w:"Discount rate (WACC)",c:"Cost of equity"}[bk]||"Discount rate":VARS[k].name,note:k==="dr"&&{n:"type not stated",b:"WACC and cost of equity"}[bk],V:VARS[k],get:r=>r.b[k]&&(k!=="dr"||r.b.b===bk)?r.b[k]:null,s:k==="dr"&&bk!=="w"&&bk!=="c"?null:stat(dealVals(OB[k].filter(o=>!ds.includes(o.d)&&(!ind||o.d.i===ind)&&(k!=="dr"||o.b.b===bk))).map(o=>o.v))}))];
 // a figure no bank here has is named once, below; a missing one shows a dash and says why on hover
 const none=cols.filter(c=>!rows.some(c.get)&&!rows.some(r=>/^(na|x)$/.test(cell(r.b,c.k).t)));none.forEach(c=>cols.splice(cols.indexOf(c),1));
 const why=(c,r)=>c.k==="v"&&r.b.v?["—","The filing gives no full price per share to compare with"]:c.k==="dr"&&r.b.dr?[VARS.dr.fmtR(r.b.dr),`This bank's rate: ${BSHORT[r.b.b]}. Another type, so it is not drawn on this scale`,BSHORT[r.b.b]]:(z=>z.t==="ne"?["—",NOT]:[z.h.replace(/<[^>]+>/g,""),(z.h.match(/title="([^"]*)"/)||[])[1]])(cell(r.b,c.k));
 const back=st.from?`<button class="lnk back2" id="fBack">← ${st.from==="pricing"?"Pricing":"Assumptions"}</button>`:mob?`<button class="lnk back2" id="mBack">← Deals</button>`:"";
 el.innerHTML=`${back}<header class="s-h"><div><h2>${one?esc(one.n):`${ds.length} deals side by side`}</h2><p>${one?facts(one):`Against ${ind?`other ${esc(ind)} deals`:"all other deals"}`}</p></div>${one?price(one):""}
  <div class="s-a">${one?`<a class="lnk" href="${one.u}" target="_blank" rel="noopener">SEC filing ↗</a>`:`<button class="lnk" id="cmpX">Close</button>`}<button class="lnk" id="dcsv">Excel ↓</button></div></header>
  <div id="ffCard"></div><div class="keys">${cols.some(c=>c.s)?`<span><i class="k-box"></i>Middle half of other${ind?` ${esc(ind)}`:""} deals</span><span><i class="k-med"></i>Median</span>`:""}${none.length&&rows.length?`<span>Not found in ${one?"this filing":"these filings"}: ${none.map(c=>c.t.toLowerCase().replace("wacc","WACC")).join(", ")}</span>`:""}${one&&one.B.length?`<span class="tap">Click a bank to read it in the filing</span>`:""}</div><div id="src"></div>`;
 // the same deal in Pricing: filters that would hide it are cleared
 if($("#toP"))$("#toP").onclick=()=>{st.deal=st.asked=one.id;if(st.pind!==one.i)st.pind="all";if(!perOK(one,st.pyr))st.pyr=[Y0,Y1];MAVI_GO("#/mavi/pricing")};
 if($("#fBack"))$("#fBack").onclick=()=>MAVI_GO("#/mavi/"+st.from);if($("#mBack"))$("#mBack").onclick=()=>{st.sheet=st.cmpOn=false;Dl()};if($("#cmpX"))$("#cmpX").onclick=()=>{st.cmpOn=false;st.deal=st.sel[0];Dl()};
 $("#dcsv").onclick=()=>one?xl(`MAVI_${fileName(short(one.n))}_${one.y}.xlsx`,[dealSheet(one)]):xl(`MAVI_comparison_${ds.length}_deals.xlsx`,ds.map(d=>({...dealSheet(d),name:short(d.n).slice(0,24)+" "+d.y})));
 const bx=$("#ffCard");if(!rows.length){bx.innerHTML=`<p class="empty">No bank analysis could be read in this filing.</p>`;return}
 const click=r=>{if(!one)return Tool.goDeal(r.d.id);st.open[one.id]=st.open[one.id]===r.i?null:r.i;src(one)},drop=d=>sx.set(st.sel.filter(i=>i!==d.id));
 const scale=(c,a,b)=>{const v=rows.map(c.get).filter(Boolean).flat().concat(c.s?[c.s.lo,c.s.hi]:[],c.ref||[]),lo=Math.min(...v),hi=Math.max(...v),p=(hi-lo)*.08||1;return d3.scaleLinear().domain([lo-p,hi+p]).range([a+6,b-6])};
 // column head: its name, the reference that crosses the rows, and the reference in figures
 const head=(g,c,a,b,y,to,R,ry,rh)=>{const x=c.x,mid=v=>Math.max(a+24,Math.min(b-24,v));g.append("text").attr("class","g-h").attr("x",a).attr("y",y-26).text(c.t);
  if(c.k==="v"){if(c.ref!=null&&rows.some(c.get)){g.append("line").attr("class","p-price").attr("x1",x(c.ref)).attr("x2",x(c.ref)).attr("y1",y).attr("y2",to);g.append("text").attr("class","g-n gold").attr("x",Math.max(a+44,Math.min(b-44,x(c.ref)))).attr("y",y-7).attr("text-anchor","middle").text(one?`${F1.l.toLowerCase()} $${f2(F1.x)}`:"deal price")}}
  else if(c.note)g.append("text").attr("class","g-n").attr("x",a).attr("y",y-7).text(c.note);
  else if(c.s){   // the grey column skips the banks whose rate is of another type
   const no=r=>c.k==="dr"&&r.b.dr&&!c.get(r);let y0=y;const part=(p,q)=>{if(q-p<12)return;g.append("rect").attr("class","g-box").attr("x",x(c.s.lo)).attr("width",Math.max(2,x(c.s.hi)-x(c.s.lo))).attr("y",p).attr("height",q-p);g.append("line").attr("class","g-med").attr("x1",x(c.s.m)).attr("x2",x(c.s.m)).attr("y1",p).attr("y2",q)};
   R.forEach((r,i)=>{if(no(r)){part(y0,ry(r,i));y0=ry(r,i)+rh}});part(y0,to);
   g.append("text").attr("class","g-n").attr("x",mid((x(c.s.lo)+x(c.s.hi))/2)).attr("y",y-7).attr("text-anchor","middle").text(`${f1(c.s.lo)}–${c.V.fmt(c.s.hi)}`)}};
 const mk=(g,c,r,a,b,y,txt)=>{const v=c.get(r);if(!v){const z=why(c,r);if(z[2])g.append("text").attr("class","g-s").attr("x",a).attr("y",y+13).text(z[2]);g.append("text").attr("class","g-s").attr("x",a).attr("y",y+(z[2]?-2:4)).text(cut(z[0],Math.floor((b-a)/5.8)));return}
  const l=c.x(v[0]),z=Math.max(l+4,c.x(v[1]));g.append("rect").attr("class","g-bar").attr("x",l).attr("width",z-l).attr("y",y-(txt?10:4)).attr("height",8).attr("rx",4);
  if(txt)g.append("text").attr("class","g-v").attr("x",Math.max(a+40,Math.min(b-40,(l+z)/2))).attr("y",y+14).attr("text-anchor","middle").text(c.V.fmtR(v))};
 const tipOf=(c,r)=>e=>{const v=c.get(r);if(!v)return showTip(e,`<span>${why(c,r)[1]||""}</span>`);const w=c.s&&place((v[0]+v[1])/2,c.s);showTip(e,`<b>${esc(r.b.a)}</b>${one?"":` ${esc(short(r.d.n))}`}<table><tr><td>${c.t}</td><td>${c.k==="v"?`${one?"":`${rel.fmtR(v)}</td></tr><tr class="mut"><td>In dollars</td><td>`}${usd.fmtR(r.b.v)}`:c.V.fmtR(v)}</td></tr>${c.s?`<tr class="mut"><td>Median of ${c.s.n.toLocaleString("en-US")} other deals</td><td>${c.V.fmt(c.s.m)}</td></tr>`:""}</table>${w?`<em>${RL[w]}</em>`:""}`)};
 const W=bx.clientWidth;
 if(!mob){const L=one?190:310,gp=34,t=50,sep=one?0:12,free=el.clientHeight-(bx.getBoundingClientRect().top-el.getBoundingClientRect().top)-t-60-(one?150:0),rh=Math.max(46,Math.min(one?72:54,Math.floor((free-sep*(ds.length-1))/rows.length)));
  const u=cols.reduce((s,c)=>s+(c.k==="v"?1.5:1),0),w0=Math.min(W-L-20-gp*(cols.length-1),420*u);let xa=L;cols.forEach(c=>{c.a=xa;c.b=xa+w0*(c.k==="v"?1.5:1)/u;xa=c.b+gp;c.x=scale(c,c.a,c.b)});
  let y=t;rows.forEach(r=>{if(!r.i&&r!==rows[0])y+=sep;r.y=y;y+=rh});const[svg]=svgIn(bx,y+8),G=svg.append("g");cols.forEach(c=>head(G,c,c.a,c.b,t-2,y,rows,r=>r.y,rh));
  rows.forEach(r=>{const yc=r.y+rh/2,g=svg.append("g").attr("class","ffrow").attr("data-i",r.i).attr("tabindex",0).attr("role","button").attr("aria-label",`${r.b.a}, ${short(r.d.n)}`).on("click",()=>click(r));let ci=-1;const cellAt=j=>{ci=Math.max(0,Math.min(cols.length-1,j));const c=cols[ci],q=svg.node().getBoundingClientRect();tipOf(c,r)({clientX:q.left+(c.a+c.b)/2,clientY:q.top+yc})};
   g.on("keydown",e=>{if(e.key==="Enter"){e.preventDefault();click(r)}else if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();cellAt(ci+(e.key==="ArrowRight"?1:-1))}else if(e.key==="Escape")hideTip()}).on("blur",()=>{ci=-1;hideTip()});
   if(r!==rows[0]&&(one||r.first))svg.insert("line",".ffrow").attr("class","g-sep").attr("x1",18).attr("x2",W-18).attr("y1",r.y-sep/2).attr("y2",r.y-sep/2);
   g.append("rect").attr("class","hit").attr("x",8).attr("width",W-16).attr("y",r.y).attr("height",rh).attr("rx",6);
   if(one){g.append("text").attr("class","g-b").attr("x",20).attr("y",yc-1).text(cut(r.b.a,24));if(r.b.sd)g.append("text").attr("class","g-s").attr("x",20).attr("y",yc+15).text(role(r.b))}
   else{if(r.first){g.append("text").attr("class","g-b").attr("x",36).attr("y",yc-1).text(cut(short(r.d.n),21));g.append("text").attr("class","g-s").attr("x",36).attr("y",yc+15).text(r.d.y+(p=>p&&!r.d.rv?` · $${f2(p.x)}`:"")(fullP(r.d)));
     svg.append("text").attr("class","g-x").attr("x",20).attr("y",yc).attr("text-anchor","middle").attr("role","button").attr("tabindex",0).attr("aria-label",`Remove ${r.d.n}`).text("✕").on("click",()=>drop(r.d)).on("keydown",e=>{if(e.key==="Enter")drop(r.d)})}
    g.append("text").attr("class","g-s w").attr("x",190).attr("y",yc+4).text(cut(r.b.a,18))}
   cols.forEach(c=>{mk(g,c,r,c.a,c.b,yc,true);g.append("rect").attr("class","cellhit").attr("x",c.a).attr("width",c.b-c.a).attr("y",r.y).attr("height",rh).on("mousemove",tipOf(c,r)).on("mouseleave",hideTip)})})}
 else{   // phone: the same rows, one figure after another
  bx.innerHTML=one?"":`<div class="chips">${ds.map(d=>`<button class="chip" data-id="${d.id}" aria-label="Remove ${esc(d.n)}">${esc(short(d.n))} ${d.y} ✕</button>`).join("")}</div>`;bx.querySelectorAll(".chip").forEach(b=>b.onclick=()=>drop(D[+b.dataset.id]));
  cols.forEach(c=>{const R=one?rows:rows.filter(c.get),t=54,rh=44,a=14,b=W-14,div=bx.appendChild(document.createElement("div")),svg=d3.select(div).append("svg").attr("viewBox",`0 0 ${W} ${t+R.length*rh+12}`).attr("width",W).attr("height",t+R.length*rh+12);c.x=scale(c,a,b);head(svg.append("g"),c,a,b,t-4,t+R.length*rh+4,R,(r,i)=>t+i*rh,rh);
   R.forEach((r,i)=>{const y=t+i*rh,g=svg.append("g").attr("class","ffrow").attr("data-i",r.i).on("click",()=>click(r));g.append("rect").attr("class","hit").attr("x",4).attr("width",W-8).attr("y",y).attr("height",rh).attr("rx",6);
    g.append("text").attr("class","g-b s").attr("x",a).attr("y",y+16).html(one?esc(r.b.a):`${esc(cut(short(r.d.n),16))} <tspan class="g-s">${esc(cut(r.b.a,15))}</tspan>`);const v=c.get(r);if(v){g.append("text").attr("class","g-v").attr("x",b).attr("y",y+16).attr("text-anchor","end").text(c.V.fmtR(v));mk(g,c,r,a,b,y+30,false)}else g.append("text").attr("class","g-s").attr("x",b).attr("y",y+16).attr("text-anchor","end").text(cut((z=>z[2]?`${z[0]} ${z[2]}`:z[0])(why(c,r)),30))})})}
 if(one)src(one)}
const facts=d=>[d.me?"Merger of two companies":d.by?`Bought by ${esc(d.by[0]||d.by[1])}`:"",(d.me||d.by?"proxy":"Proxy")+" filed "+day(d.dt),esc(d.i),d.r==null?"":d.rb?`${money(d.r)} <span class="tm" tabindex="0" data-tip="${esc(bankRev(d))}">net operating revenue</span>`:`${money(d.r)} revenue`].filter(Boolean).join(" · ");
// the price, with the words its type of payment needs
const price=d=>{if(d.rv)return`<div class="s-p"><em>Price under review</em></div>`;if(d.of==null)return`<div class="s-p"><em>${d.pc==="s"?"Paid in shares":"Price per share not found"}</em></div>`;const F=fullP(d),part=!F||d.tv&&d.tv!==d.of;
 return`<div class="s-p"><b>$${f2(F?F.x:d.of)}</b><em>${F?`${F.l.toLowerCase()} per share`:d.pc==="p"?"per share, not for every share":d.pc==="i"?`in cash per share, <span class="tm" tabindex="0" data-tip="The buyer also pays with something other than cash, such as shares or a right to a later payment. The filing gives the detail.">plus other consideration</span>`:"in cash per share, plus shares"}${F&&part?`<br>$${f2(d.of)} in cash, the rest in shares`:""}${d.pr!=null?`<br><span class="tm" tabindex="0" data-tip="Compared with the unaffected share price: the last one before news of the deal moved it.">${f1(Math.abs(d.pr))}% ${d.pr<0?"discount":"premium"}</span>`:""}</em>${PO.some(o=>o.d===d)?`<button class="lnk" id="toP">Compare the price →</button>`:""}</div>`};
const QL={drs:"Discount rate",gs:"Terminal growth",ms:"Exit multiple",vs:"Value per share"};
// mark the ranges quoted in a sentence: "10.0 to 12.0 percent", "$36.50 to $57.60", "6.0x–8.0x"
const figs=t=>t.replace(/\$?\d[\d,]*(?:\.\d+)?\s*(?:%|percent|x)?\s*(?:to|–|-)\s*\$?\d[\d,]*(?:\.\d+)?\s*(?:%|percent|x)?/g,m=>/\d.*(to|–|-).*\d/.test(m)?`<mark>${m}</mark>`:m);
// the bank's own sentences, exactly as filed
function src(d){const el=$("#src"),i=st.open[d.id];document.querySelectorAll(".ffrow").forEach(r=>r.classList.toggle("on",+r.dataset.i===i));if(i==null){el.innerHTML="";return}
 const b=d.B[i],Q=["vs","drs","gs","ms"].filter(k=>b[k]);el.innerHTML=`<div class="srcbox"><header><b>${esc(b.a)}, in the filing <small>${[role(b),b.od&&`fairness opinion dated ${day(b.od)}`].filter(Boolean).join(", ")}</small></b><button class="x" aria-label="Close">×</button></header><div class="quotes">${Q.map(k=>`<figure class="quote"><figcaption>${QL[k]}${k==="drs"&&b.dr?` (${BSHORT[b.b]})`:""}</figcaption><blockquote>“${/^[A-Z(]/.test(b[k])?"":"… "}${figs(esc(b[k]))}”</blockquote></figure>`).join("")||`<p>No sentence stored for this bank.</p>`}</div><a class="lnk src-f" href="${d.u}" target="_blank" rel="noopener">Read it at the SEC ↗</a></div>`;
 el.querySelector(".x").onclick=()=>{st.open[d.id]=null;src(d)};if(small()||innerWidth<1100)el.scrollIntoView({block:"nearest",behavior:"smooth"})}
})();

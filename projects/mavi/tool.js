/* P12 — MAVI tool: Assumptions · Pricing · Deals. Data: datos_d1.js (built by d1/build_d1.py, checked by d1/V_auditoria.py).
   Rules: one value per deal = median of its banks; statistics only with 10+ deals; blue = the user's data only;
   WACC, cost of equity and unidentified rates are never pooled; missing data says why; axes titled, centred, with units;
   tooltips only on real marks; click opens the deal; wheel zoom + drag pan + discreet reset. */
(() => {
const $=s=>document.querySelector(s), D=DATA.D, MIN=10;
// payment type read in each filing (D1): only all-cash offers with the full price count in Pricing results
const PCL={x:"checked in the filing: this offer price is not comparable with the bank's DCF",m:"paid partly in shares, so the total moves with the buyer's share price"},PCS={c:"all cash",i:"cash plus other consideration",m:"cash and stock",s:"stock",p:"partial",o:"other structure"};
const med=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const q=(a,p)=>{const s=[...a].sort((x,y)=>x-y),k=(s.length-1)*p,f=Math.floor(k),c=Math.min(f+1,s.length-1);return s[f]+(s[c]-s[f])*(k-f)};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// US formats everywhere: $5,078.50 · 10.5% · Jul 2, 2015
const US=(v,n)=>(+v).toLocaleString("en-US",{minimumFractionDigits:n,maximumFractionDigits:n}),f1=v=>v==null?"—":US(v,1),f2=v=>v==null?"—":US(v,2);
const day=s=>s?new Date(s+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):"";
const fx=v=>{if(v==null)return"—";const s=US(v,2);return s.endsWith("0")?US(v,1):s}; // filed figures keep their decimals (10.25, not 10.3)
// the price that can be compared with a value per share: the full cash price or, in mixed deals, the total value stated in the filing
const fullP=d=>d.of==null||d.rv?null:d.pc==="c"?{x:d.of,l:"Deal price"}:d.tv?{x:d.tv,l:"Total value",on:d.tvd}:null;
const PCHIP={c:["Deal price","per share, all in cash"],m:["Cash per share","this deal also pays in shares; total not stated here"],i:["Cash per share","plus other consideration, not included"],p:["Price per share","not for every share"]};
const priceChip=d=>{if(d.rv)return`<div class="price-chip"><span>Deal price</span><em>under review</em></div>`;if(d.of==null)return"";const[a,b]=PCHIP[d.pc]||["Price in the filing","payment type not verified"],all=d.tv===d.of;
 return d.tv&&!all?`<div class="price-chip" id="pChip"><span>Total value per share</span><b>$${f2(d.tv)}</b><em>$${f2(d.of)} in cash, the rest in shares${d.tvd?`, valued on ${day(d.tvd)}`:""}</em></div>`
  :`<div class="price-chip" id="pChip"><span>${all?"Cash option per share":a}</span><b>$${f2(d.of)}</b><em>${all?"holders could choose cash or shares, within limits":b}</em></div>`};
const buyer=d=>d.me?`<div class="meta by">Combination of two companies: no single buyer</div>`:!d.by?"":`<div class="meta by">${d.by[0]?`Buyer: ${esc(d.by[0])}${d.by[1]?`, through ${esc(d.by[1])}`:""}`:`Buyer: ${esc(d.by[1])}, an acquisition vehicle`}</div>`;
const money=v=>v==null?"n/a":v>=1000?"$"+US(v/1000,v>=10000?0:1)+"B":"$"+Math.round(v)+"M";
const VARS={dr:{name:"Discount rate",short:"rate",u:"%",fmt:v=>f1(v)+"%",fmtR:r=>`${fx(r[0])}–${fx(r[1])}%`,w:"pts",dom:[4,20]},
 g:{name:"Terminal growth",short:"growth rate",u:"%",fmt:v=>f1(v)+"%",fmtR:r=>`${fx(r[0])}–${fx(r[1])}%`,w:"pts",dom:[-2,8]},
 m:{name:"Exit multiple",short:"multiple",u:"x",fmt:v=>f1(v)+"x",fmtR:r=>`${fx(r[0])}–${fx(r[1])}x`,w:"turns",dom:[2,22]}};
const BASIS={w:"WACC",c:"Cost of equity",n:"Type not stated",b:"WACC and cost of equity"};
const BSHORT={w:"WACC",c:"cost of equity",n:"type not stated",b:"both"};
const WHY={flag:"atypical figure, or not this bank's DCF of the company",point:"a single point, not a range",conflict:"several ranges in the filing and none is clearly the main one",other:"does not pass the cleaning rules",review:"we could not confirm what this figure measures",buyer:"it values the buyer, not the company sold",combined:"it values the combined company",part:"it values only a part of the company","not-dcf":"the figure comes from another method, not a DCF",syn:"it includes the savings expected from the merger, not the company on its own",ebitdar:"a multiple of EBITDAR (before rent), not comparable with EBITDA multiples"};
const INDS=[...new Set(D.map(d=>d.i))].sort((a,b)=>(a==="Other")-(b==="Other")||a.localeCompare(b)); // "Other" always last
const Y0=d3.min(D,d=>d.y),Y1=d3.max(D,d=>d.y);
D.forEach((d,i)=>d.id=i);
const LISTED=D.filter(d=>d.same==null),real=i=>D[i]&&D[i].same!=null?D[i].same:i; // a joint proxy filed twice is one deal: its old link opens the main record
const NORD=D.find(d=>/^Twitter/.test(d.n)&&d.y===2022); // the case MAVI opens with
const LAST=D.reduce((a,d)=>d.dt>a.dt?d:a,D[0]);
const tip=$("#tip");
const showTip=(e,html)=>{tip.innerHTML=html;tip.hidden=false;const r=tip.getBoundingClientRect();let x=e.clientX+14,y=e.clientY+14;if(x+r.width>innerWidth-8)x=e.clientX-r.width-14;if(y+r.height>innerHeight-8)y=e.clientY-r.height-14;tip.style.left=x+"px";tip.style.top=y+"px"};
const hideTip=()=>tip.hidden=true;
const small=()=>innerWidth<720;

// missing data, with its reason: set aside after review · not applicable (evidence in the data) · not extracted
function cell(b,k){if(b&&b[k])return{t:"v",h:k==="v"?`$${f2(b[k][0])}–${f2(b[k][1])}`:VARS[k].fmtR(b[k])};
 if(!b)return{t:"ne",h:`<span class="st ne" title="Not in MAVI's data">not extracted</span>`};
 if(k==="m"&&b.im)return{t:"na",h:`<span class="st na" title="This bank used a perpetuity-growth terminal value; the multiple is only implied">implied ${f1(b.im[0])}–${f1(b.im[1])}x</span>`};
 if(k==="g"&&b.ig)return{t:"na",h:`<span class="st na" title="This bank used an exit multiple; growth is only implied">implied ${f1(b.ig[0])}–${f1(b.ig[1])}%</span>`};
 if(b.x&&b.x[k])return{t:"x",h:`<span class="st xr" title="In the filing but set aside after review: ${WHY[b.x[k]]||WHY.other}">set aside</span>`};
 return{t:"ne",h:`<span class="st ne" title="Not in MAVI's data: the bank may not disclose it, or our software did not find it">not extracted</span>`}}

const caseOf=d=>{const c={self:d.id,ind:d.i,rev:d.r??null,rng:{},src:{}};for(const k of["dr","g","m"]){const b=d.B.find(x=>x[k]);c.rng[k]=b?[...b[k]]:null;if(b)c.src[k]=b.a}return c};
// ---------- state (it opens with a past deal, Twitter 2022, clearly marked)
const st={tab:"assumptions",v:"dr",peers:"close",yr:[Y0,Y1],basis:"w",view:"field",xax:"rev",t10:false,list:false,
 cs:{self:null,ind:"Software & IT",rev:5000,rng:{dr:[10,12],g:[2,3],m:[10,12]},src:null},
 pind:"all",pyr:[Y0,Y1],deal:NORD?NORD.id:LAST.id,sel:[],cmpOn:false,ffu:"usd",open:{},dq:""};
if(NORD)st.cs=caseOf(NORD);const CS0=JSON.stringify(st.cs); // the starting case, to come back to it
try{const h=JSON.parse(sessionStorage.getItem("mavi.handover")||"null");sessionStorage.removeItem("mavi.handover");
 if(h){for(const k of["cs","v","peers","yr","basis","view","xax"])if(h[k]!=null&&(k!=="cs"||"src"in h.cs))st[k]=h[k];if(!["w","c","u"].includes(st.basis))st.basis="w";if(D[h.deal])st.deal=real(h.deal)}}catch(e){} // after the Tutorial
// the case is either a past deal, exactly as filed (st.cs.self), or the user's own numbers. A past deal is never compared with
// itself; the user's own case is compared with every deal. Editing any figure turns a past deal into the user's own case
const DEF={dr:[10,12],g:[2,3],m:[10,12]},past=()=>st.cs.self==null?null:D[st.cs.self],caseN=()=>past()?`${short(past().n)} ${past().y}`:"your case";
const own=()=>{const c=st.cs;c.self=null;c.src=null;for(const k in DEF)if(!c.rng[k])c.rng[k]=[...DEF[k]]};
// numbers as people type them: 5,078.50 · 5.078,50 · 10,5 · 10.5%. What can be read in two ways is not guessed: it is asked
function num(raw,rate){const s=String(raw).replace(/[\s\u00a0\u202f]/g,"").replace(/^[$€]|[$€%]$|(?<=\d)[xX]$|(?<=\d)[mM]$/g,"").replace(/[−–]/g,"-");
 if(!/^-?[\d.,]*\d[\d.,]*$/.test(s))return{e:"Type a number, such as "+(rate?"10.5":"5,078")};
 const g=(c,t)=>new RegExp(`^-?\\d{1,3}(\\${c}\\d{3})+$`).test(t),d=s.lastIndexOf("."),k=s.lastIndexOf(","),clean=(t,c)=>+t.split(c).join("");
 if(d>=0&&k>=0){const dec=d>k?".":",",th=d>k?",":".",i=Math.max(d,k),w=s.slice(0,i),f=s.slice(i+1);return s.split(dec).length===2&&g(th,w)?{v:+(clean(w,th)+"."+f),eu:dec===","}:{e:`${raw.trim()} is not clear. Type it as ${rate?"10.5":"5,078.50"}`}}
 const c=d>=0?".":k>=0?",":null;if(!c)return{v:+s};
 if(s.split(c).length>2)return g(c,s)?{v:clean(s,c),eu:c==="."}:{e:`${raw.trim()} is not clear. Type it as ${rate?"10.5":"5,078.50"}`};
 if(g(c,s)){const w=+s.replace(c,"."),t=clean(s,c);if(c===","&&!rate)return{v:t};if(c==="."&&rate)return{v:w};return{e:`${raw.trim()} can be read as ${US(t,0)} or as ${w}. Type ${rate?w:`${t} or ${US(t,0)}`}`}}
 return{v:+s.replace(",","."),eu:c===","}}
// a whole range typed in one box: 10,5–11,5% · 10.5 to 11.5
const range=raw=>{const p=String(raw).trim().split(/\s*(?:–|—|\bto\b)\s*|(?<=[\d%x])\s*-\s*(?=\d)/);return p.length===2&&p[0]&&p[1]?p.map(x=>num(x,true)):null};
const LIM={dr:[0,60],g:[-20,20],m:[0,100]};
const Tool={st};window.Tool=Tool;

// ---------- one visual code for every comparison with past deals (Assumptions, Deals, Compare):
// steel dots = one past deal each · steel box = their middle 50% · white tick = their median · light bar = one bank's range
// blue = the case being analyzed · gold = the deal price
const stat=a=>a.length<MIN?null:{lo:q(a,.25),m:med(a),hi:q(a,.75),n:a.length};
// the box with its three figures on top; "to" is the bottom of the lanes below, which the box crosses as a faint guide
function refBox(g,x,s,V,y,h,to,xmin=-1e9,xmax=1e9){const a=x(s.lo),b=x(s.hi),c=x(s.m);
 if(to>y+h){g.append("rect").attr("class",h?"r-guide":"r-box").attr("x",a).attr("width",Math.max(1,b-a)).attr("y",y+h).attr("height",to-y-h);g.append("line").attr("class","r-mguide").attr("x1",c).attr("x2",c).attr("y1",y+h).attr("y2",to)}
 if(h)g.append("rect").attr("class","r-box").attr("x",a).attr("width",Math.max(2,b-a)).attr("y",y).attr("height",h).attr("rx",3);
 if(h)g.append("line").attr("class","r-med").attr("x1",c).attr("x2",c).attr("y1",y-3).attr("y2",y+h+3);
 const cx=Math.max(xmin+16,Math.min(xmax-16,c)),l=Math.min(a,cx-21),r=Math.max(b,cx+21),t=(tx,an,v,cl)=>g.append("text").attr("class",cl).attr("x",tx).attr("y",y-7).attr("text-anchor",an).text(V.fmt(v));
 if(l-32>=xmin)t(l,"end",s.lo,"r-n");g.append("text").attr("class","r-n r-m").attr("x",cx).attr("y",y-7).attr("text-anchor","middle").text((h&&cx-a>46&&b-cx>46?"median ":"")+V.fmt(s.m));if(r+32<=xmax)t(r,"start",s.hi,"r-n")}

// ---------- observations
const OB={dr:[],g:[],m:[]};
for(const d of D)for(const b of d.B)for(const k of["dr","g","m"])if(b[k])OB[k].push({d,b,lo:b[k][0],hi:b[k][1],mid:(b[k][0]+b[k][1])/2});
const perOK=(d,yr)=>d.y>=yr[0]&&d.y<=yr[1];
const basisOK=(o,v)=>v!=="dr"||o.b.b===({c:"c",u:"n"}[st.basis]||"w");
function peerSet(v=st.v,lvl=st.peers,per=st.yr){const c=st.cs,r=c.rev,me=past();
 const inSize=d=>d.r&&r&&d.r>=r/2&&d.r<=r*2;
 const f={close:d=>d.i===c.ind&&inSize(d),industry:d=>d.i===c.ind,size:d=>inSize(d),all:()=>true}[lvl];
 return OB[v].filter(o=>o.d!==me&&f(o.d)&&perOK(o.d,per)&&basisOK(o,v))}
const inMine=(o,my)=>o.v>=my[0]&&o.v<=my[1];   // o: a dealVals entry (median of its banks); my: [low, high]
const dealVals=obs=>{const m=new Map();for(const o of obs){if(!m.has(o.d))m.set(o.d,[]);m.get(o.d).push(o.mid)}return[...m].map(([d,a])=>({d,v:med(a)}))};

// ---------- shell
Tool.open=(tab,arg)=>{st.tab=tab;if(tab==="deals"&&arg!=null&&D[+arg]){st.deal=real(+arg);st.cmpOn=false;st.mobileSheet=true}
 document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===tab));render()};
const render=()=>{hideTip();({assumptions:A,pricing:P,deals:Dl})[st.tab]();if(window.Tour)Tour.refresh()};
Tool.render=render;Tool.goDeal=id=>{if(st.tab!=="deals")st.from=st.tab;st.deal=id;st.cmpOn=false;MAVI_GO("#/mavi/deals/"+id)};
Tool.dealByName=(n,y)=>D.find(d=>d.n.startsWith(n)&&(!y||d.y===y));
const seg=(id,opts,val)=>`<span class="seg" id="${id}">${opts.map(([k,l,t])=>`<button data-k="${k}" aria-pressed="${k===val}" ${t?`title="${esc(t)}"`:""}>${l}</button>`).join("")}</span>`;
const bindSeg=(id,fn)=>document.querySelectorAll(`#${id} button`).forEach(b=>b.onclick=()=>fn(b.dataset.k));
const axisT=(svg,x,y,t,rot,cls="axt")=>svg.append("text").attr("class",cls).attr("transform",`translate(${x},${y})${rot?" rotate(-90)":""}`).text(t);
// professional export: an .xlsx workbook (see xlsx.js) with MAVI colours, real formats and links to each filing
const XNOTES=()=>["Source: SEC merger proxy statements (DEFM14A), via the open dataset Fairness Ledger (MIT license): release 0.1.0 up to 2025, later filings read with its extractor. Data through "+(DATA.A?day(DATA.A.hasta):"")+". Every row links to its filing.","Exported from MAVI (MSP Studio) on "+day(new Date().toISOString().slice(0,10))+". What banks used in past deals: context, not a recommendation."];
const xl=(file,sheets)=>XLSXW.book(file,sheets.map(s=>({...s,notes:[...(s.notes||[]),...XNOTES()]})));
const fileName=s=>s.replace(/[^\w]+/g,"_").replace(/^_|_$/g,"");
const RT={w:"WACC",c:"Cost of equity",n:"Not stated",b:"WACC and cost of equity"};
// zoom: wheel + drag, reset button shown only when zoomed
function zoomable(svg,card,W,H,m,onZ,{y=true}={}){const z=d3.zoom().scaleExtent([1,40]).extent([[m.l,m.t],[W-m.r,H-m.b]]).translateExtent([[m.l,m.t],[W-m.r,H-m.b]])
  .filter(e=>(!e.ctrlKey||e.type==="wheel")&&!e.button&&e.type!=="dblclick")
  .on("zoom",e=>{onZ(e.transform);rs.hidden=e.transform.k===1&&e.transform.x===0&&e.transform.y===0;hideTip()});
 svg.call(z).on("dblclick.zoom",null);
 let rs=card.querySelector(".reset");if(!rs){rs=document.createElement("button");rs.className="reset";rs.textContent="Reset zoom";card.appendChild(rs)}rs.hidden=true;rs.onclick=()=>svg.transition().duration(350).call(z.transform,d3.zoomIdentity);
 return z}

// ================= ASSUMPTIONS =================
// year interval: two selects, start and end, inclusive
const yrSel=(id,yr)=>{const o=k=>d3.range(Y0,Y1+1).map(y=>`<option ${y===yr[k]?"selected":""}>${y}</option>`).join("");
 return `<span class="yrs" id="${id}"><span class="ctl-l">Years</span><select class="in plain" data-k="0" aria-label="From year">${o(0)}</select><span>to</span><select class="in plain" data-k="1" aria-label="To year">${o(1)}</select></span>`};
const bindYr=(id,yr,fn)=>document.querySelectorAll(`#${id} select`).forEach(e=>e.onchange=()=>{yr[+e.dataset.k]=+e.value;if(yr[0]>yr[1])yr.reverse();fn()});
const sizeTxt=r=>r?`${money(r/2)} to ${money(r*2)} revenue`:"revenue not available";
function A(){st.from=null;const pd=past();if(!st.cs.rng[st.v])st.v=["dr","g","m"].find(k=>st.cs.rng[k])||(own(),"dr");
 const v=st.v,V=VARS[v],c=st.cs,my=c.rng[v],obs=peerSet(),deals=dealVals(obs),n=deals.length;
 const cnt=k=>new Set(peerSet(v,k).map(o=>o.d)).size,bN=b=>{const a=st.basis;st.basis=b;const n=cnt(st.peers);st.basis=a;return n},sz=sizeTxt(c.rev);
 const lv=[["close","Same industry & size",`${c.ind}, ${sz} (half to double ${pd?"its":"your"} revenue)`],["industry","Same industry",`${c.ind}, any size`],["size","Same size",`Any industry, ${sz} (half to double ${pd?"its":"your"} revenue)`],["all","All deals","Every deal in MAVI"]];
 $("#view").innerHTML=`
 <div class="case${pd?" pastc":""}" id="case">
  <span>A</span><select class="in" id="cInd" aria-label="Industry">${INDS.map(i=>`<option ${i===c.ind?"selected":""}>${esc(i)}</option>`).join("")}</select>
  <span>company with revenue of $</span><input class="in rev" id="cRev" value="${c.rev?US(c.rev,0):""}" placeholder="not available" inputmode="decimal" aria-label="Revenue, $ million"><span>M. ${pd?"Its":"My"}</span>
  <select class="in" id="cVar" aria-label="Assumption">${Object.entries(VARS).map(([k,x])=>`<option value="${k}" ${k===v?"selected":""} ${c.rng[k]?"":"disabled"}>${x.name.toLowerCase()}${c.rng[k]?"":" (not in this filing)"}</option>`).join("")}</select><span>is</span>
  <input class="in num" id="cLo" value="${fx(my[0])}" inputmode="decimal" aria-label="Low">–<input class="in num" id="cHi" value="${fx(my[1])}" inputmode="decimal" aria-label="High"><span>${V.u}.</span>
  <span class="ex-note">${pd?`<span class="who"><span class="tag" title="A real deal, with the figures in its filing. It is left out of its own comparison. Edit any figure to work on your own case">Past deal</span> <b>${esc(short(pd.n))} ${pd.y}</b>${c.src&&c.src[v]?`, as used by ${esc(c.src[v])}`:""}</span> <button class="chip own" id="cClear">Use my own numbers</button>`
   :`<span class="who"><span class="tag mine">Your case</span> compared with every deal</span> ${NORD?`<button class="link2 back" id="cReset">back to ${esc(short(NORD.n))} ${NORD.y}</button>`:""}`}</span>
  <span class="cmsg" id="cMsg" role="status" hidden></span></div>
 <div class="ctl">
  <span class="ctl-l">Compare with</span>${seg("sP",lv.map(([k,l,t])=>[k,`${l} <b>${cnt(k)}</b>`,t]),st.peers)}
  ${yrSel("sT",st.yr)}
  ${v==="dr"?`<span class="rate" id="sRate"><span class="ctl-l">Rate</span>${seg("sB",[["w","WACC","Weighted average cost of capital: the rate for the whole company, debt and equity. Used by most banks"],["c","Cost of equity","The rate for shareholders only. Used mostly for banks and insurers"],["u","Not stated","The filing gives the rate but not its type. Kept apart: it is never mixed with the other two"]].map(([k,l,t])=>[k,`${l} <b>${bN(k)}</b>`,t]),st.basis)}</span>`:""}
  <span class="vw">${seg("sW",[["field","By size"],["time","Over time"]],st.view)}</span></div>
 <div class="lay"><div class="lcol"><div class="card lit-card" id="aCard"><div class="chart" id="aChart"></div><div class="legend" id="aLeg"></div></div>
  <div class="card peers" id="aList"></div></div>
  <div class="card read" id="aRead"></div></div>`;
 bindSeg("sP",k=>{st.peers=k;A()});bindYr("sT",st.yr,A);bindSeg("sW",k=>{st.view=k;A()});
 if(v==="dr")bindSeg("sB",k=>{st.basis=k;A()});
 // what is typed is applied while typing only when it can be read in one way and makes sense; if not, the box says why and the last valid value stays
 const say=(el,t,bad)=>{const m=$("#cMsg");m.textContent=t||"";m.hidden=!t;m.classList.toggle("bad",!!bad);el.classList.toggle("bad",!!bad);el.setAttribute("aria-invalid",!!bad);clearTimeout(Tool.mt);if(t&&!bad)Tool.mt=setTimeout(()=>{m.hidden=true},6000)};
 const [L0,L1]=LIM[v],read=(id,raw)=>{if(id==="cRev"){const x=num(raw,false);return x.e?x:x.v>0&&x.v<5e6?{...x,set:()=>c.rev=x.v,t:`$${x.v.toLocaleString("en-US",{maximumFractionDigits:2})}M`}:{e:"Revenue is in millions of dollars, above 0"}}
  const two=range(raw),k=id==="cLo"?0:1,p=two||[num(raw,true)],bad=p.find(x=>x.e);if(bad)return bad;
  if(p.some(x=>x.v<L0||x.v>L1||v!=="g"&&x.v===0))return{e:`${V.name}: type a value ${v==="g"?`between ${L0}% and ${L1}%`:`above 0 and up to ${L1}${V.u}`}`};
  const r=[...c.rng[v]];if(two){r[0]=p[0].v;r[1]=p[1].v}else r[k]=p[0].v;return{eu:p.some(x=>x.eu),two:!!two,cross:r[0]>r[1],set:()=>c.rng[v]=[Math.min(...r),Math.max(...r)],t:two?V.fmtR([Math.min(...r),Math.max(...r)]):fx(p[0].v)+V.u}};
 $("#cInd").onchange=e=>{own();c.ind=e.target.value;A()};
 $("#cVar").onchange=e=>{st.v=e.target.value;A()};
 for(const id of["cRev","cLo","cHi"]){const el=$("#"+id),was=el.value;el.ondblclick=()=>el.select();el.onkeydown=e=>{if(e.key==="Enter")el.blur()};
  // the view follows the numbers while typing (no Enter needed); what was typed and the caret stay as they were
  el.oninput=()=>{clearTimeout(Tool.lt);Tool.lt=setTimeout(()=>{const raw=el.value,cur=el.selectionStart,x=read(id,raw);if(x.e||x.cross||x.two)return;own();x.set();el.onchange=null;A();const e2=$("#"+id);e2.focus();e2.value=raw;e2.setSelectionRange(cur,cur);Tool.eu=x.eu?`${raw.trim()} read as ${x.t}`:null},300)};
  el.onchange=()=>{clearTimeout(Tool.lt);if(el.value===was)return;const raw=el.value,x=read(id,raw);if(x.e){say(el,x.e,true);return}own();x.set();A();if(x.cross)say($("#"+id),`The low was above the high: read as ${V.fmtR(c.rng[v])}`);else if(x.eu||x.two)say($("#"+id),`${raw.trim()} read as ${x.t}`)};
  el.onblur=()=>{if(Tool.eu){const t=Tool.eu;Tool.eu=null;setTimeout(()=>{const e2=$("#"+id);if(e2)say(e2,t)},0)}}}
 if($("#cClear"))$("#cClear").onclick=()=>{own();A();$("#cRev").focus();$("#cRev").select()};
 if($("#cReset"))$("#cReset").onclick=()=>{st.cs=JSON.parse(CS0);st.v=st.cs.rng[st.v]?st.v:"dr";A()};
 const LH=Math.round(Math.max(130,Math.min(230,innerHeight*.22)));document.documentElement.style.setProperty("--listH",LH+"px");fitChart("aChart",LH+118);const draw=()=>(st.view==="field"?fieldChart:timeChart)(obs,deals);draw();reading(obs,deals);peerList(obs,deals,`${st.peers==="all"?"All deals in MAVI":lv.find(l=>l[0]===st.peers)[2]} · ${st.yr[0]}–${st.yr[1]}`);
 // measured fit: if the page still overflows, take the difference off the chart (never below 300 px)
 // measured fit: whatever still overflows comes off the list first (down to 96 px), then off the chart (down to 200 px)
 const vw=$("#view");let over=vw.scrollHeight-vw.clientHeight;if(fitH()&&over>0){const cut=Math.min(over,LH-72);if(cut>0){document.documentElement.style.setProperty("--listH",(LH-cut)+"px");over-=cut}
  if(over>0){window.__fitH=Math.max(150,fitH()-over);$("#aChart").innerHTML="";draw()}}}
// desktop: the chart takes the height left in the window, so the page itself does not scroll (lists scroll inside)
const fitH=()=>window.__fitH||0;
function fitChart(id,reserve){window.__fitH=0;if(small()||innerWidth<1100)return;const v=$("#view"),el=$("#"+id),top=el.getBoundingClientRect().top-v.getBoundingClientRect().top;
 window.__fitH=Math.max(220,v.clientHeight-top-reserve)}

const XAX={rev:{t:"Target revenue, year before the deal ($, log scale)",get:d=>d.r,log:true,dom:[10,300000],fmt:d=>money(d).replace(".0B","B")},
 year:{t:"Year of the merger proxy",get:d=>d.y+((d.id*37)%100)/110,dom:[Y0-.4,Y1+1],fmt:d3.format("d")},
 mg:{t:"Target operating margin, year before (%)",get:d=>d.mg,dom:[-40,60],fmt:d=>d+"%"}};
function fieldChart(obs,deals){const v=st.v,V=VARS[v],c=st.cs,my=c.rng[v],el=$("#aChart"),card=$("#aCard"),W=el.clientWidth||900,H=fitH()||Math.max(340,Math.min(500,innerHeight-300)),m={l:58,r:small()||deals.length<MIN?16:62,t:16,b:52},NA=st.xax==="year"?0:40;
 const XA=XAX[st.xax],all=OB[v].filter(o=>perOK(o.d,st.yr)&&basisOK(o,v)),ps=new Set(obs),few=new Set(obs.map(o=>o.d)).size<MIN;
 const x0=(XA.log?d3.scaleLog():d3.scaleLinear()).domain(XA.dom).range([m.l+NA+8,W-m.r]).clamp(true),y0=d3.scaleLinear().domain(V.dom).range([H-m.b,m.t]);
 const svg=d3.select(el).append("svg").attr("viewBox",`0 0 ${W} ${H}`).attr("height",H);
 svg.append("defs").append("clipPath").attr("id","clA").append("rect").attr("x",m.l).attr("y",m.t).attr("width",W-m.l-m.r).attr("height",H-m.t-m.b);
 const gG=svg.append("g").attr("class","gridl"),gX=svg.append("g").attr("class","ax").attr("transform",`translate(0,${H-m.b})`),gY=svg.append("g").attr("class","ax").attr("transform",`translate(${m.l},0)`);
 // x axis title is also the discreet explorer: choose what goes on X
 const xt=svg.append("foreignObject").attr("x",(m.l+NA+8+W-m.r)/2-170).attr("y",H-24).attr("width",340).attr("height",22);
 xt.append("xhtml:div").attr("class","axsel").html(`<select id="xAx" title="Explore: change the horizontal axis">${Object.entries(XAX).map(([k,a])=>`<option value="${k}" ${k===st.xax?"selected":""}>${a.t} ▾</option>`).join("")}</select>`);
 $("#xAx").onchange=e=>{st.xax=e.target.value;A()};
 axisT(svg,16,(m.t+H-m.b)/2,`${V.name} (${V.u==="x"?"x EBITDA":"%"})`,1);
 const P=svg.append("g").attr("clip-path","url(#clA)");
 const naBox=P.append("rect").attr("fill","rgba(255,255,255,.025)"),naT=svg.append("text").attr("class","axt").style("font-size","10.5px").text("n/a");
 const sizeWin=P.append("rect").attr("fill","rgba(58,180,236,.05)"),band=P.append("rect").attr("fill","rgba(58,180,236,.12)").attr("stroke","rgba(58,180,236,.55)").attr("stroke-width",.6);
 const revLine=P.append("line").attr("stroke","var(--blue)").attr("stroke-dasharray","3 3"),sized=st.peers==="close"||st.peers==="size";
 const winT=svg.append("text").attr("class","win-t").attr("text-anchor","middle").attr("y",m.t-5).text(sized?"same size":"");
 const jit=o=>((o.b.a.length*7)%9-4)*.6,has=o=>{const v=XA.get(o.d);return v!=null&&(!XA.log||v>0)};
 const bg=P.append("g").selectAll("line").data(all.filter(o=>!ps.has(o))).join("line").attr("stroke","#7f939d").attr("stroke-opacity",.10);
 const glow=P.append("g").selectAll("line").data(obs).join("line").attr("stroke","#bfe6f5").attr("stroke-opacity",0).attr("stroke-width",6).attr("stroke-linecap","round");
 const inD=new Set(deals.filter(o=>inMine(o,my)).map(o=>o.d)),isIn=o=>inD.has(o.d);
 const lit=P.append("g").selectAll("line").data([...obs].sort((a,b)=>isIn(a)-isIn(b))).join("line").attr("stroke",o=>isIn(o)?"#3AB4EC":"#E6F5FA").attr("stroke-width",o=>isIn(o)?2.2:1.6);
 const dots=P.append("g").selectAll("circle").data(obs).join("circle").attr("r",2).attr("fill",o=>isIn(o)?"#3AB4EC":"#fff");
 const top1=few?[...d3.group(obs,o=>o.d).values()].map(a=>a.reduce((p,o)=>o.hi>p.hi?o:p)):[];
 const names=few?P.append("g").selectAll("text").data(top1).join("text").attr("fill","#E6F5FA").style("font-size","10.5px").text(o=>`${o.d.n.replace(/,? Inc\.?| Corp\.?| Corporation/,"")} ’${String(o.d.y).slice(2)}`):null;
 const myT=P.append("text").attr("text-anchor","end").attr("fill","var(--blue)").style("font-size","11px").text(`${past()?caseN():"Your "+V.short} ${V.fmtR(my)}`);
 const md=few?null:med(deals.map(o=>o.v)),mdL=P.append("line").attr("stroke","#E6F5FA").attr("stroke-opacity",.75).attr("stroke-width",1.2).attr("opacity",md==null?0:1),mdT=P.append("text").attr("class","mdt").attr("opacity",md==null?0:1).text(md==null?"":`Median of ${deals.length} deals ${V.fmt(md)}`);
 const hl=P.append("g");
 // the answer, drawn beside the plot: where the case's midpoint falls against the middle 50% of these deals
 const S=stat(deals.map(o=>o.v)),bx=svg.append("g").attr("class","v-box");
 const hit=P.append("g").selectAll("line").data(obs).join("line").attr("stroke","transparent").attr("stroke-width",5).style("cursor","pointer")
  .on("mousemove",(e,o)=>{showTip(e,`<b>${esc(o.d.n)}</b> · ${o.d.y}<br>${esc(o.b.a)}: ${V.fmtR([o.lo,o.hi])}${v==="dr"?` · ${BASIS[o.b.b].toLowerCase()}`:""}<br>${isIn(o)?`<span style="color:#3AB4EC">Deal inside ${past()?"the case's range":"your range"} (median of its banks)</span><br>`:""}${st.xax==="mg"?`Margin ${f1(o.d.mg)}%`:`Revenue ${money(o.d.r)}`} · ${esc(o.d.i)}<br><span class='mut'>Click to open the deal</span>`);hlDeal(o.d)})
  .on("mouseleave",()=>{hideTip();hl.selectAll("*").remove()}).on("click",(e,o)=>Tool.goDeal(o.d.id));
 let X=x0,Y=y0;
 const xp=o=>has(o)?X(XA.get(o.d))+jit(o):m.l+4+((o.d.id*37)%100)/100*(NA-8);
 function hlDeal(d){hl.selectAll("*").remove();all.filter(o=>o.d===d).forEach(o=>hl.append("line").attr("x1",xp(o)).attr("x2",xp(o)).attr("y1",Y(o.lo)).attr("y2",Y(o.hi)).attr("stroke","#F1DDBA").attr("stroke-width",2.4))}
 function draw(){if(!XA.log)gX.call(d3.axisBottom(X).ticks(8).tickFormat(XA.fmt).tickSizeOuter(0));else gX.call(d3.axisBottom(X).tickValues([10,100,1000,10000,100000].filter(t=>t>=X.domain()[0]&&t<=X.domain()[1])).tickFormat(XA.fmt).tickSizeOuter(0));
  gY.call(d3.axisLeft(Y).ticks(8).tickFormat(d=>d+V.u).tickSizeOuter(0));
  gG.selectAll("line").data(Y.ticks(8)).join("line").attr("x1",m.l).attr("x2",W-m.r).attr("y1",d=>Y(d)).attr("y2",d=>Y(d));
  naBox.attr("x",m.l+2).attr("y",m.t).attr("width",NA?NA:0).attr("height",H-m.b-m.t);naT.attr("x",m.l+4).attr("y",H-m.b+15).attr("opacity",NA?1:0);
  const rv=st.xax==="rev"&&c.rev;sizeWin.attr("opacity",rv&&sized?1:0);winT.attr("opacity",rv&&X(c.rev)>m.l&&X(c.rev)<W-m.r?1:0).attr("x",rv?X(c.rev):0);if(rv)sizeWin.attr("x",X(c.rev/2)).attr("width",Math.max(0,X(c.rev*2)-X(c.rev/2))).attr("y",m.t).attr("height",H-m.b-m.t);
  revLine.attr("opacity",rv?1:0);if(rv)revLine.attr("x1",X(c.rev)).attr("x2",X(c.rev)).attr("y1",m.t).attr("y2",H-m.b);
  band.attr("x",m.l+NA+8).attr("width",Math.max(0,W-m.r-m.l-NA-8)).attr("y",Y(my[1])).attr("height",Math.max(1.5,Y(my[0])-Y(my[1])));myT.attr("x",W-m.r-6).attr("y",Y(my[1])-6);
  if(md!=null){mdL.attr("x1",m.l+NA+8).attr("x2",W-m.r).attr("y1",Y(md)).attr("y2",Y(md));mdT.attr("x",m.l+NA+16).attr("y",Y(md)-5)}
  bx.selectAll("*").remove();if(S&&!small()){const cl=z=>Math.max(m.t,Math.min(H-m.b,Y(z))),x=W-m.r+10,a=cl(S.hi),b=cl(S.lo),mm=(my[0]+my[1])/2;
   if(b-a>1){bx.append("rect").attr("class","r-box").attr("x",x).attr("width",12).attr("y",a).attr("height",b-a).attr("rx",3);bx.append("line").attr("class","r-med").attr("x1",x-3).attr("x2",x+15).attr("y1",cl(S.m)).attr("y2",cl(S.m));
    const gap=b-a<14?6:0;bx.append("text").attr("class","r-n").attr("x",x+18).attr("y",a+4-gap).text(f1(S.hi));bx.append("text").attr("class","r-n").attr("x",x+18).attr("y",b+4+gap).text(f1(S.lo))}
   if(cl(mm)===Y(mm))bx.append("line").attr("class","r-me").attr("x1",x-5).attr("x2",x+17).attr("y1",Y(mm)).attr("y2",Y(mm));
   bx.append("title").text(`Middle 50% of these deals: ${V.fmtR([+S.lo.toFixed(1),+S.hi.toFixed(1)])}. Blue: the midpoint of ${past()?"this case":"your range"}, ${V.fmt(mm)}`)}
  for(const s of[bg,glow,lit,hit])s.attr("x1",xp).attr("x2",xp).attr("y1",o=>Y(o.lo)).attr("y2",o=>Y(o.hi));
  dots.attr("cx",xp).attr("cy",o=>Y(o.mid));
  if(names){const L=top1.map(o=>({o,x:xp(o),y:Y(o.hi)-4})).sort((a,b)=>a.y-b.y);for(let i=1;i<L.length;i++)for(let j=0;j<i;j++)if(Math.abs(L[i].x-L[j].x)<150&&L[i].y-L[j].y<13)L[i].y=L[j].y+13;const pos=new Map(L.map(l=>[l.o,l]));
   names.attr("x",o=>pos.get(o).x+6).attr("y",o=>pos.get(o).y).attr("text-anchor",o=>pos.get(o).x>W-160?"end":"start").attr("dx",o=>pos.get(o).x>W-160?-12:0)}}
 draw();
 zoomable(svg,card,W,H,m,t=>{X=t.rescaleX(x0);Y=t.rescaleY(y0);draw()});
 $("#aLeg").innerHTML=`<span><i class="k-lit"></i>One bank's range in a comparable deal</span><span><i class="k-lit" style="background:#3AB4EC;box-shadow:none"></i>Same, deal inside ${past()?"this case's range":"your range"}</span><span><i class="k-dim"></i>Other deals</span>${S&&!small()?`<span><i class="k-box"></i>Middle 50% of comparable deals</span>`:""}`}

function timeChart(obs,deals){const v=st.v,V=VARS[v],my=st.cs.rng[v],el=$("#aChart"),card=$("#aCard"),W=el.clientWidth||900,H=fitH()||Math.max(340,Math.min(500,innerHeight-300)),m={l:58,r:16,t:16,b:60};
 const yrs=d3.range(st.yr[0],st.yr[1]+1),by=new Map(yrs.map(y=>[y,[]]));deals.forEach(o=>by.get(o.d.y)?.push(o));
 const S=yrs.map(y=>{const a=by.get(y).map(o=>o.v),ok=a.length>=MIN;return{y,n:a.length,m:ok?med(a):null,p25:ok?q(a,.25):null,p75:ok?q(a,.75):null}});
 const x0=d3.scaleLinear().domain([st.yr[0]-.5,st.yr[1]+.5]).range([m.l,W-m.r]),y0=d3.scaleLinear().domain(v==="dr"?[0,18]:V.dom).range([H-m.b,m.t]);
 const svg=d3.select(el).append("svg").attr("viewBox",`0 0 ${W} ${H}`).attr("height",H);
 svg.append("defs").append("clipPath").attr("id","clT").append("rect").attr("x",m.l).attr("y",m.t).attr("width",W-m.l-m.r).attr("height",H-m.t-m.b);
 const gG=svg.append("g").attr("class","gridl"),gX=svg.append("g").attr("class","ax").attr("transform",`translate(0,${H-m.b})`),gY=svg.append("g").attr("class","ax").attr("transform",`translate(${m.l},0)`);
 axisT(svg,(m.l+W-m.r)/2,H-8,"Year of the merger proxy");axisT(svg,16,(m.t+H-m.b)/2,`${V.name} (${V.u==="x"?"x EBITDA":"%"}), one value per deal`,1);
 const nT=svg.selectAll("text.n").data(S).join("text").attr("y",H-m.b+30).attr("text-anchor","middle").attr("fill",d=>d.n>=MIN?"#9fb0b8":"#6b7c85").style("font-size","10.5px").text(d=>"n="+d.n);
 const P=svg.append("g").attr("clip-path","url(#clT)");
 const band=P.append("rect").attr("fill","rgba(58,180,236,.12)"),t10=v==="dr"&&st.t10?d3.rollups(DATA.T10,a=>d3.mean(a,d=>d[1]),d=>+d[0].slice(0,4)).filter(d=>d[0]>=st.yr[0]&&d[0]<=st.yr[1]).sort((a,b)=>a[0]-b[0]):null;
 const tp=P.append("path").attr("fill","none").attr("stroke","#E3B97F").attr("stroke-dasharray","4 3").attr("stroke-width",1.3);
 const iqr=P.append("path").attr("fill","rgba(220,239,245,.10)"),ok=d=>d.m!=null;
 const inR=o=>inMine(o,my),nIn=deals.filter(inR).length;   // deals whose value falls inside the user's range: lit in blue
 const dots=P.append("g").selectAll("circle").data([...deals].sort((a,b)=>inR(a)-inR(b))).join("circle").attr("r",o=>inR(o)?2.8:1.8).attr("fill",o=>inR(o)?"#3AB4EC":"#c3d2d8").attr("fill-opacity",o=>inR(o)?1:.32).style("cursor","pointer")
  .on("mousemove",(e,o)=>showTip(e,`<b>${esc(o.d.n)}</b> · ${day(o.d.dt)}<br>${V.name}: ${V.fmt(o.v)} (median of its banks)${inR(o)?`<br><span style="color:#3AB4EC">Inside ${past()?"the case's range":"your range"}</span>`:""}<br><span class='mut'>Click to open the deal</span>`)).on("mouseleave",hideTip).on("click",(e,o)=>Tool.goDeal(o.d.id));
 const ln=P.append("path").attr("fill","none").attr("stroke","#fff").attr("stroke-width",2),lg=P.append("path").attr("fill","none").attr("stroke","#fff").attr("stroke-opacity",0).attr("stroke-width",8);
 const md=P.append("g").selectAll("circle").data(S.filter(ok)).join("circle").attr("r",3.3).attr("fill","#fff");
 let X=x0,Y=y0;const jx=o=>X(o.d.y)+(((o.d.id*53)%100)/100-.5)*14*(X(1)-X(0))/(x0(1)-x0(0));
 function draw(){gX.call(d3.axisBottom(X).ticks(Math.min(14,st.yr[1]-st.yr[0]+1)).tickFormat(d3.format("d")).tickSizeOuter(0));gY.call(d3.axisLeft(Y).ticks(8).tickFormat(d=>d+V.u).tickSizeOuter(0));
  gG.selectAll("line").data(Y.ticks(8)).join("line").attr("x1",m.l).attr("x2",W-m.r).attr("y1",d=>Y(d)).attr("y2",d=>Y(d));
  nT.attr("x",d=>X(d.y)).attr("opacity",d=>X(d.y)<m.l||X(d.y)>W-m.r?0:1);
  band.attr("x",m.l).attr("width",W-m.r-m.l).attr("y",Y(my[1])).attr("height",Math.max(1.5,Y(my[0])-Y(my[1])));
  if(t10)tp.attr("d",d3.line().x(d=>X(d[0])).y(d=>Y(d[1]))(t10));
  iqr.attr("d",d3.area().defined(ok).x(d=>X(d.y)).y0(d=>Y(d.p25)).y1(d=>Y(d.p75))(S));
  dots.attr("cx",jx).attr("cy",o=>Y(o.v));const L=d3.line().defined(ok).x(d=>X(d.y)).y(d=>Y(d.m))(S);ln.attr("d",L);lg.attr("d",L);md.attr("cx",d=>X(d.y)).attr("cy",d=>Y(d.m))}
 draw();zoomable(svg,card,W,H,m,t=>{X=t.rescaleX(x0);Y=t.rescaleY(y0);draw()});
 $("#aLeg").innerHTML=`<span><i class="k-line"></i>Median deal each year (shown when a year has ${MIN}+ deals)</span><span><i class="k-iqr"></i>Middle 50% of deals</span>${st.t10&&v==="dr"?`<span><i class="sw" style="background:#E3B97F"></i>10-year Treasury</span>`:""}<span><i class="k-dot"></i>One deal</span><span><i class="k-blue"></i>${past()?esc(caseN()):"Your range"}</span><span><i class="k-dot" style="background:#3AB4EC;width:6px;height:6px"></i>Inside it: <b>${nIn}</b> of ${deals.length}</span>${v==="dr"?`<label style="margin-left:auto" title="Discount rates are built on a risk-free rate. This line shows whether the rates banks used moved with US interest rates. Source: US Treasury, 10-year par yield, yearly average"><input type="checkbox" id="t10" ${st.t10?"checked":""}> Compare with the 10-year US Treasury yield (risk-free rate)</label>`:""}`;
 if($("#t10"))$("#t10").onchange=e=>{st.t10=e.target.checked;A()}}

// the same question asked to four groups of deals: same years, same type of rate, one value per deal, the case's own deal left out
const GR=[["close","Same industry & size"],["industry","Same industry"],["size","Same size"],["all","All deals"]];
const GN={close:"deals of similar size in the same industry",industry:"the whole industry",size:"deals of similar size in any industry",all:"all deals"};
const RD={below:["Lower","lower than most"],above:["Higher","higher than most"],inside:["In line","in line"]};
const group=(v,k)=>{const a=dealVals(peerSet(v,k)).map(o=>o.v);return a.length<MIN?{k,n:a.length}:{k,n:a.length,m:med(a),lo:q(a,.25),hi:q(a,.75)}};
const place=(x,g)=>g.m==null?null:x<g.lo?"below":x>g.hi?"above":"inside";
// would other comparables change the reading? One sentence, then the four groups on one scale. Each row switches the comparison
function others(mm){const v=st.v,V=VARS[v],G=GR.map(([k,l])=>({l,...group(v,k)})),cur=G.find(g=>g.k===st.peers),p=place(mm,cur),ok=G.filter(g=>g.m!=null);if(!ok.length)return"";
 const pick=f=>["industry","close","size","all"].map(k=>ok.find(g=>g.k===k)).find(g=>g&&g.k!==st.peers&&f(g)),dif=pick(g=>place(mm,g)!==p),alt=pick(()=>true),x=V.fmt(mm),big=v==="g"?.5:1;
 const say=!p?`Against ${GN[alt.k]}, ${x} is ${RD[place(mm,alt)][1]}.`:!alt?"The other groups have too few deals to tell.":dif?`<b>Yes.</b> Against ${GN[dif.k]}, ${x} is ${RD[place(mm,dif)][1]}.`
  :`<b>No.</b> ${x} is ${RD[p][1]} in every group${ok.length<G.length?" with enough deals":""}${Math.abs(alt.m-cur.m)>=big?`, though the median moves from ${V.fmt(cur.m)} to ${V.fmt(alt.m)}`:""}.`;
 const lo=Math.min(mm,...ok.map(g=>g.lo)),hi=Math.max(mm,...ok.map(g=>g.hi)),W=Math.max(200,$("#aRead").clientWidth-(small()?48:44)),X=z=>38+(z-lo)/((hi-lo)||1)*(W-76),xm=X(mm),Z=DATA.A&&DATA.A.sz,me=past()?"this deal":"yours";
 // the ends of the middle 50%, written beside the box and never under the blue mark
 const ends=g=>{let l=X(g.lo)-5,r=X(g.hi)+5;if(xm>l-30&&xm<l+3)l=xm-5;if(xm<r+30&&xm>r-3)r=xm+5;return`<text x="${l}" y="13.5" text-anchor="end">${V.fmt(g.lo)}</text><text x="${r}" y="13.5">${V.fmt(g.hi)}</text>`};
 const row=g=>{const w=place(mm,g);return`<button class="gr${g.k===st.peers?" on":""}" data-k="${g.k}" aria-pressed="${g.k===st.peers}" title="${g.m==null?`Fewer than ${MIN} deals: no median`:`Middle 50% of deals: ${V.fmtR([+g.lo.toFixed(1),+g.hi.toFixed(1)])}. Click to compare with this group`}"><span>${g.l} <small>${g.n.toLocaleString("en-US")}</small></span><b>${g.m==null?"—":V.fmt(g.m)}</b><em class="${w&&w!=="inside"?"dif":""}">${w?RD[w][0]:"too few"}</em>
  <svg viewBox="0 0 ${W} 19" aria-hidden="true">${g.m==null?"":`<rect x="${X(g.lo)}" y="4" width="${Math.max(2,X(g.hi)-X(g.lo))}" height="11" rx="2.5" class="r-box"/><rect x="${X(g.m)-1}" y="2" width="2" height="15" class="g-med"/>${ends(g)}`}<rect x="${xm-1.25}" y="0" width="2.5" height="19" rx="1" class="g-me"/></svg></button>`};
 return`<div class="oth"><h3>${p?"Would other comparables change this?":"What larger groups say"}</h3><p class="say">${say}</p>
  <div class="gr-h"><span></span><span>median</span><span>${past()?"this deal":"yours"} is</span></div>${G.map(row).join("")}
  <div class="gr-k"><span><i class="k-box"></i>middle 50%</span><span><i class="g2"></i>median</span><span class="me"><i class="g3"></i>${me}, ${V.fmt(mm)}</span></div>
  <details id="oWhy" ${st.why?"open":""}><summary>Which group should I use?</summary><p>MAVI does not choose for you. A closer group is more alike; a wider one has more deals, so its median is steadier. If they disagree, say which one you used and why.</p>${past()&&st.yr[1]>past().y?`<p>Later deals are included. To see only what was known at the time, end the years in ${past().y}.</p>`:""}${v==="dr"&&st.basis==="w"&&Z?`<p>It happens often with WACC. In ${Z.n} past deals, dropping the size filter moved the median by 1 point or more in ${Z.ch}% of cases; about ${Z.az}% would by chance alone. Rates tend to be higher for smaller companies.</p>`:""}</details></div>`}
function bindOthers(el){el.querySelectorAll(".gr").forEach(b=>b.onclick=()=>{st.peers=b.dataset.k;A();const f=document.querySelector("#aRead .gr.on");if(f)f.focus({preventScroll:true})});const w=$("#oWhy");if(w)w.ontoggle=()=>{st.why=w.open}}
function reading(obs,deals){const v=st.v,V=VARS[v],c=st.cs,my=c.rng[v],n=deals.length,el=$("#aRead"),yours=past()?"this case":"yours";
 const head=`<div class="rd-k">Result<br><span>${n} comparable deal${n===1?"":"s"}${past()?`, without ${esc(short(past().n))} itself`:""}</span></div>`,foot=`<p class="note">What banks used, not a recommendation.</p>`;
 if(n===0){const alt=["industry","size","all"].filter(k=>k!==st.peers).map(k=>[k,new Set(peerSet(v,k).map(o=>o.d)).size]).filter(a=>a[1]>0);
  el.innerHTML=head+`<p class="concl">No comparable deal with these filters.</p><p>MAVI does not widen the comparison on its own. You can compare with:</p>${alt.map(([k,m])=>`<button class="chip" data-k="${k}">${{industry:"Same industry",size:"Same size",all:"All deals"}[k]} · ${m}</button>`).join(" ")}`;
  el.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{st.peers=b.dataset.k;A()});return}
 const vals=deals.map(o=>o.v),mm=(my[0]+my[1])/2,above=vals.filter(x=>x>mm).length;
 if(n<MIN){el.innerHTML=head+`<div class="verdict few">Too few deals to call it</div><p class="sub">A median needs ${MIN} deals. ${above} of ${n===1?"this 1":`these ${n}`} used a higher ${V.short} than ${V.fmt(mm)}, the midpoint of ${yours}. Each one is on the chart and in the list.</p>${others(mm)}${foot}`;bindOthers(el);return}
 const p25=q(vals,.25),p75=q(vals,.75),pk=mm<p25?"below":mm>p75?"above":"inside",pos={below:`Lower than most comparable deals`,above:`Higher than most comparable deals`,inside:`In line with comparable deals`}[pk];
 const flip=vals.map((_,i)=>{const a=vals.filter((_,j)=>j!==i);return place(mm,{m:1,lo:q(a,.25),hi:q(a,.75)})}).find(w=>w!==pk); // does the reading rest on a single deal?
 el.innerHTML=head+`<div class="verdict ${pk}">${pos}</div>
 <div class="keyn"><div class="me" title="The midpoint of ${V.fmtR(my)}"><b>${V.fmt(mm)}</b><span>${past()?"its midpoint":"your midpoint"}</span></div><div title="Each deal counts once: the median of its banks"><b>${V.fmt(med(vals))}</b><span>median deal</span></div><div><b>${f1(p25)}–${V.fmt(p75)}</b><span>middle 50%</span></div></div>
 <p class="sub">${above} of ${n} deals used a higher ${V.short}.${flip?` <span title="Leaving out one deal at a time, the reading changes at least once">Close call: without one of them it would read “${RD[flip][1]}”.</span>`:""}</p>${others(mm)}${foot}`;bindOthers(el)}
// the evidence, always visible under the chart: each comparable bank range, drawn on one shared scale next to the user's band
function peerList(obs,deals,crit){const v=st.v,V=VARS[v],my=st.cs.rng[v],inD=new Set(deals.filter(o=>inMine(o,my)).map(o=>o.d)),all=[...obs].sort((a,b)=>b.d.dt.localeCompare(a.d.dt)),el=$("#aList");
 const rows=st.onlyIn?all.filter(o=>inD.has(o.d)):all,nD=new Set(all.map(o=>o.d)).size;
 if(!all.length){el.innerHTML="";el.hidden=true;return}el.hidden=false;
 el.classList.toggle("full",!!st.list);if(st.list)el.style.top=Math.max(0,$("#view").getBoundingClientRect().top)+"px";
 const lo=Math.min(my[0],...rows.map(o=>o.lo)),hi=Math.max(my[1],...rows.map(o=>o.hi)),rx=x=>4+(x-lo)/((hi-lo)||1)*132,B0=10+rx(my[0]),B1=10+Math.max(rx(my[0])+1.5,rx(my[1]));
 const band=`background:linear-gradient(90deg,transparent ${B0}px,rgba(58,180,236,.2) ${B0}px,rgba(58,180,236,.2) ${B1}px,transparent ${B1}px)`;   // one blue column through every row
 const bar=o=>`<svg viewBox="0 0 140 14" class="mini" aria-hidden="true"><line x1="${rx(o.lo)}" x2="${Math.max(rx(o.lo)+1.5,rx(o.hi))}" y1="7" y2="7" stroke="${inD.has(o.d)?"#3AB4EC":"#E6F5FA"}" stroke-width="4" stroke-linecap="round"/></svg>`;
 el.innerHTML=`<div class="peers-h">${st.list?`<button class="link2 lback" id="lBack">← Back</button>`:""}<b>Comparable deals <span class="mut">${nD}</span></b><button class="chip ${st.onlyIn?"on":""}" id="onlyIn" title="Deals whose median bank value falls inside ${past()?"the case's range":"your range"}" aria-pressed="${!!st.onlyIn}"><i class="in-dot" style="margin:0"></i>Inside ${past()?"its range":"your range"}: ${inD.size}</button>${st.list?"":`<button class="link2" id="lFull" title="Open the whole list">See all ⤢</button>`}<span id="selBar"></span><button class="link2" id="csv">Export to Excel</button></div>
 <div class="peers-b"><table class="tbl" id="pt" role="grid" aria-multiselectable="true"><thead><tr><th class="tk"><span class="vh">Compare</span></th><th>Year</th><th>Company</th><th>Bank</th><th>${V.name}</th><th class="mini-h"><i class="k-blue"></i>${past()?"this case":"your range"} ${V.fmtR(my)}</th><th>Revenue</th></tr></thead><tbody>
 ${rows.map(o=>`<tr tabindex="-1" data-id="${o.d.id}"><td class="tk">${TICK}</td><td>${o.d.y}</td><td class="w">${inD.has(o.d)?`<i class="in-dot" title="Deal inside ${past()?"the case's range":"your range"}"></i>`:""}${esc(o.d.n)}</td><td>${esc(o.b.a)}</td><td>${V.fmtR([o.lo,o.hi])}${v==="dr"&&o.b.b==="n"?` <span class="bs">type not stated</span>`:""}</td><td class="mini-c" style="${band}">${bar(o)}</td><td>${money(o.d.r)}</td></tr>`).join("")||`<tr><td colspan="7" class="mut">No deal inside ${past()?"the case's range":"your range"}.</td></tr>`}</tbody></table></div>`;
 $("#onlyIn").onclick=()=>{st.onlyIn=!st.onlyIn;A()};
 const setFull=on=>{st.list=on;A();if(on)$("#aList").focus()};if($("#lFull"))$("#lFull").onclick=()=>setFull(true);if($("#lBack"))$("#lBack").onclick=()=>setFull(false);
 el.tabIndex=-1;el.onkeydown=e=>{if(e.key==="Escape"&&st.list)setFull(false)};
 const pk=picker($("#pt tbody"),"tr[data-id]",id=>Tool.goDeal(id),()=>cmpBar($("#selBar"),pk,()=>{st.cmpOn=true;st.mobileSheet=true;MAVI_GO("#/mavi/deals")}));pk.set(st.sel);
 $("#csv").onclick=()=>{const c=st.cs,f=v==="m"?"x":"pct";xl(`MAVI_${fileName(V.name)}_${fileName(c.ind)}.xlsx`,[{name:"Comparable deals",title:`MAVI · ${V.name}: comparable bank ranges`,
  sub:`${past()?`Past deal: ${short(past().n)} ${past().y}, left out of the comparison`:"Your own case, compared with every deal"} · ${c.ind}, revenue ${c.rev?`$${US(c.rev,0)}M`:"not available"}, ${V.name.toLowerCase()} ${V.fmtR(my)} · compared with: ${crit}`,
  cols:[{h:"Proxy date",w:12,f:"date"},{h:"Company",w:34},{h:"Industry",w:24},{h:"Bank",w:26},{h:`${V.name} low`,w:12,f},{h:`${V.name} high`,w:12,f},...(v==="dr"?[{h:"Rate type",w:16}]:[]),{h:"Revenue, year before",w:14,f:"musd"},{h:"Deal inside the range",w:12},{h:"Filing",w:12,f:"link"}],
  rows:all.map(o=>[o.d.dt,o.d.n,o.d.i,o.b.a,o.lo,o.hi,...(v==="dr"?[RT[o.b.b]]:[]),o.d.r??null,inD.has(o.d)?"Yes":"No",o.d.u]),
  notes:["Deal inside the range: the median of the deal's banks (midpoint of each bank's range) falls inside the case's range.",...(past()?[`${past().n} is the past deal being analysed, so it is left out.`]:["Your own case: no deal is left out."])]},
 {name:"Other comparables",title:`MAVI · ${V.name}: would other comparables change the reading?`,sub:`Midpoint of the case: ${V.fmt((my[0]+my[1])/2)} · same years (${st.yr[0]}–${st.yr[1]})${v==="dr"?" and same type of rate":""} in the four groups`,
  cols:[{h:"Compared with",w:26},{h:"Deals",w:10},{h:"Median",w:12,f},{h:"Middle 50%, low",w:14,f},{h:"Middle 50%, high",w:14,f},{h:"The case is",w:16}],
  rows:GR.map(([k,l])=>{const g=group(v,k),w=place((my[0]+my[1])/2,g);return[l,g.n,g.m??null,g.lo??null,g.hi??null,w?RD[w][0]:"Too few deals"]}),
  notes:["Each deal counts once: the median of its banks. A group needs 10 deals for a median. Higher or lower: outside the middle 50% of deals."]}])}}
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
// what the choice allows now: check one more, compare, or clear
function cmpBar(el,pk,go){const n=st.sel.length,open=st.cmpOn&&st.tab==="deals"&&!small();el.innerHTML=n>1&&open?`<span><b>Comparing ${n}.</b> Check or uncheck to change</span><button class="link2" id="cmpClr">Clear</button>`:n>1?`<button class="btn-c" id="cmpGo">Compare ${n} deals</button><button class="link2" id="cmpClr">Clear</button>`:n?`<span><b>1 checked.</b> Check one more to compare</span><button class="link2" id="cmpClr">Clear</button>`:`<span class="mut">Check 2 to ${MAXC} deals to compare</span>`;
 const g=el.querySelector("#cmpGo"),c=el.querySelector("#cmpClr");if(g)g.onclick=go;if(c)c.onclick=()=>pk.set([])}
// ================= PRICING =================
// one row per bank range with a price: the range relative to the price paid (price = 100), rows sorted by width
// price: all the cash or, in mixed deals, the total value stated in the filing. Without a full price a range cannot be placed
const PO=[];for(const d of D){const F=fullP(d);if(F)for(const b of d.B)if(b.v){const p=F.x,mid=(b.v[0]+b.v[1])/2;PO.push({d,b,p,F,lo:100*b.v[0]/p,hi:100*b.v[1]/p,wd:100*(b.v[1]-b.v[0])/mid,z:p>b.v[1]?"above":p<b.v[0]?"below":"inside",flag:d.px?"x":d.pc==="c"?null:"m"})}}
const BANDS=[[0,20,"Narrow","under 20%"],[20,40,"Medium","20–40%"],[40,1e9,"Wide","over 40%"]];
const ZC={above:"var(--up)",inside:"#E6F5FA",below:"var(--down)"};
// the deals shown: one industry (or all) and a range of years
function pricingSet(){return PO.filter(o=>(st.pind==="all"||o.d.i===st.pind)&&perOK(o.d,st.pyr))}
const short=n=>n.replace(/,? (Inc|Corp|Corporation|Co|Ltd|plc|L\.P|LP|N\.V|S\.A)\.?$/i,"");
const ZT={inside:"inside",above:"price above",below:"price below"};
// the chart shows what the results count (all-cash deals); the selected deal is always drawn, counted or not
function P(){st.from=null;st.list=false;const obs=pricingSet().sort((a,b)=>a.wd-b.wd),ok=obs.filter(o=>!o.flag),shown=obs.filter(o=>!o.flag||o.d.id===st.deal);
 const inSet=new Set(obs.map(o=>o.d)),nD=inSet.size,sel=D[st.deal],selIn=sel&&inSet.has(sel);
 const deals=[...inSet].sort((a,b)=>b.dt.localeCompare(a.dt));
 $("#view").innerHTML=`<div class="ctl"><select class="in plain" id="pInd" aria-label="Industry"><option value="all">All industries</option>${INDS.map(i=>`<option ${i===st.pind?"selected":""}>${esc(i)}</option>`).join("")}</select>${yrSel("pT",st.pyr)}
  <button class="link2" id="pcsv" style="margin-left:auto">Export to Excel</button></div>
 <div class="lay"><div class="card lit-card" id="pCard"><div class="chart" id="pChart"></div><div class="legend" id="pLeg"></div></div><div class="card read" id="pRead"></div></div>`;
 $("#pInd").onchange=e=>{st.pind=e.target.value;P()};bindYr("pT",st.pyr,P);
 $("#pcsv").onclick=()=>xl(`MAVI_Pricing_${fileName((st.pind==="all"?"All_industries":st.pind)+"_"+st.pyr.join("_"))}.xlsx`,[{name:"Price vs bank ranges",title:"MAVI · Pricing: deal price against each bank's DCF range",
  sub:`Deals shown: ${st.pind==="all"?"All industries":st.pind} · ${st.pyr[0]}–${st.pyr[1]} · ${obs.length} bank ranges from ${nD} deals, of which ${ok.length} ranges from ${new Set(ok.map(o=>o.d)).size} all-cash deals count in the results`,
  cols:[{h:"Proxy date",w:12,f:"date"},{h:"Company",w:34},{h:"Industry",w:24},{h:"Bank",w:26},{h:"DCF value low ($/share)",w:14,f:"usd"},{h:"DCF value high ($/share)",w:14,f:"usd"},{h:"Full price ($/share)",w:14,f:"usd"},{h:"Price is",w:26},{h:"Low, % of price",w:12,f:"num1"},{h:"High, % of price",w:12,f:"num1"},{h:"Range width (% of midpoint)",w:14,f:"num1"},{h:"Price vs range",w:14},{h:"Payment",w:22},{h:"Counted in results",w:12},{h:"Filing",w:12,f:"link"}],
  rows:obs.map(o=>[o.d.dt,o.d.n,o.d.i,o.b.a,o.b.v[0],o.b.v[1],o.p,o.F.l+(o.F.on?` on ${day(o.F.on)}`:""),+o.lo.toFixed(1),+o.hi.toFixed(1),+o.wd.toFixed(1),{inside:"Inside",above:"Above the range",below:"Below the range"}[o.z],PCS[o.d.pc],o.flag?"No":"Yes",o.d.u]),
  notes:["Full price: the cash price in all-cash deals, or the total value stated in the filing in cash-and-stock deals.","Counted in results: only all-cash deals. Deals paid partly in shares are listed but not counted, because their total moves with the buyer's share price. Deals without a full price are not listed."]}]);
 window.__pCut=0;ladder(shown,selIn?sel:null);
 const z=k=>ok.filter(o=>o.z===k).length,N=ok.length,nOk=new Set(ok.map(o=>o.d)).size,pc=k=>N?Math.round(100*z(k)/N):0;
 const ZL={above:"Price above the bank's range",inside:"Price inside it",below:"Price below it"};
 const selR=selIn?obs.filter(o=>o.d===sel):[];
 const pick=`<div class="pick"><input class="in" id="pDeal" placeholder="Select a deal: click or type a company" aria-label="Select a deal" autocomplete="off" role="combobox" aria-expanded="false"><ul class="dd" id="pDL" role="listbox" hidden></ul></div>`;
 $("#pRead").innerHTML=`<div class="seld"><div class="rd-k">Selected deal</div>${pick}
  ${selR.length?`<div class="seln"><b>${esc(short(sel.n))} · ${sel.y}</b><button class="link2" id="pClr" title="Clear the selected deal" aria-label="Clear the selected deal">✕ Clear</button></div>
   <div class="paid"><span>${selR[0].F.l} per share${selR[0].F.on?`<small> on ${day(selR[0].F.on)}</small>`:""}</span><b>$${f2(selR[0].p)}</b></div>
   <div class="banks"><div class="rd-s">Each bank's DCF value per share</div>
   ${selR.map(o=>`<div class="row"><span>${esc(o.b.a)}</span><b><small>$${f2(o.b.v[0])}–${f2(o.b.v[1])}</small> <i class="zt ${o.flag?"fl":o.z}">${o.flag?"not counted":ZT[o.z]}</i></b></div>`).join("")}</div>
   ${selR.some(o=>o.flag)?`<p class="why"><span class="warn">Not counted: ${PCL[selR.find(o=>o.flag).flag]}.</span></p>`:""}
   <button class="link2" id="pOpen">See each bank's assumptions →</button>`
  :`<p class="why">${sel&&!selIn?`${esc(short(sel.n))} ${fullP(sel)?sel.B.some(b=>b.v)?"is not among the deals shown":"has no DCF value per share in MAVI":"has no full price per share in MAVI"}. `:""}Pick one above, or click a bar.</p>`}</div>
 <div class="rd-k" style="margin-top:20px">All-cash deals shown</div>
 ${N>=MIN?`<div class="hero"><b>${pc("inside")}%</b><span>of bank ranges contain the deal price</span></div>`:`<p class="concl">Too few ranges for percentages.</p>`}
 ${["above","inside","below"].map(k=>`<div class="row"><span><i class="sw" style="background:${ZC[k]}"></i>${ZL[k]}</span><b title="${z(k)} bank ranges">${N>=MIN?pc(k)+"%":z(k)}</b></div>`).join("")}
 <div class="cnt"><span><b>${N}</b> bank ranges</span><span><b>${nOk}</b> deals</span></div><p class="note">Percentages count ranges: a deal with two banks counts twice. Inside a range does not mean fair.</p>`;
 if($("#pOpen"))$("#pOpen").onclick=()=>Tool.goDeal(sel.id);
 if($("#pClr"))$("#pClr").onclick=()=>{st.deal=-1;P()};
 {const inp=$("#pDeal"),ul=$("#pDL"),pickD=d=>{st.deal=d.id;P()};let hi=0,L=[];
  const fill=()=>{const t=inp.value.trim().toLowerCase();L=deals.filter(d=>!t||d.n.toLowerCase().includes(t)).slice(0,300);hi=0;
   ul.innerHTML=L.map((d,i)=>`<li role="option" data-i="${i}" class="${d===sel?"cur":""}"><span>${esc(short(d.n))}</span><small>${d.y} · $${f2(fullP(d).x)}</small></li>`).join("")||`<li class="nd">No deal with that name here</li>`;ul.hidden=false;inp.setAttribute("aria-expanded","true")};
  const close=()=>{setTimeout(()=>{ul.hidden=true;inp.setAttribute("aria-expanded","false")},150)};
  inp.onfocus=fill;inp.onclick=fill;inp.oninput=fill;inp.onblur=close;
  ul.onmousedown=e=>{const li=e.target.closest("li[data-i]");if(li){e.preventDefault();pickD(L[+li.dataset.i])}};
  inp.onkeydown=e=>{const it=ul.querySelectorAll("li[data-i]");if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();hi=Math.max(0,Math.min(it.length-1,hi+(e.key==="ArrowDown"?1:-1)));it.forEach((x,i)=>x.classList.toggle("hi",i===hi));it[hi]&&it[hi].scrollIntoView({block:"nearest"})}
   else if(e.key==="Enter"&&L[hi]){e.preventDefault();pickD(L[hi])}else if(e.key==="Escape"){ul.hidden=true;inp.blur()}};
  inp.onchange=()=>{const t=inp.value.trim().toLowerCase(),d=t&&deals.find(d=>d.n.toLowerCase().startsWith(t));if(d&&ul.hidden)pickD(d)}}
 $("#pLeg").innerHTML=`<span><i class="k-bar"></i>One bar = one bank's range. A deal with two banks has two bars.</span><span><i class="k-price"></i>Deal price</span><span class="mut">Click a bar to see its deal</span>`;
 // measured last, with the legend and the panel in place: whatever overflows comes off the chart
 {const vw=$("#view"),over=vw.scrollHeight-vw.clientHeight;if(!small()&&innerWidth>=1100&&over>0){window.__pCut=over;$("#pChart").innerHTML="";ladder(shown,selIn?sel:null);window.__pCut=0}}}
function ladder(obs,sel){const el=$("#pChart"),card=$("#pCard"),W=el.clientWidth||900,H=small()?Math.max(380,innerHeight-250):Math.max(300,$("#view").clientHeight-($("#pChart").getBoundingClientRect().top-$("#view").getBoundingClientRect().top)-56-(window.__pCut||0)),m={l:58,r:small()?70:178,t:22,b:50};
 const x0=d3.scaleLinear().domain([20,220]).range([m.l,W-m.r]),y0=d3.scaleLinear().domain([0,Math.max(1,obs.length)]).range([m.t,H-m.b]);
 const svg=d3.select(el).append("svg").attr("viewBox",`0 0 ${W} ${H}`).attr("height",H);
 const dfs=svg.append("defs"),lg=dfs.append("linearGradient").attr("id","pGlow");[[0,0],[.5,.13],[1,0]].forEach(([o,a])=>lg.append("stop").attr("offset",o).attr("stop-color","#E9D3A8").attr("stop-opacity",a));
 dfs.append("clipPath").attr("id","clP").append("rect").attr("x",m.l).attr("y",m.t).attr("width",W-m.l-m.r).attr("height",H-m.t-m.b);
 const gX=svg.append("g").attr("class","ax").attr("transform",`translate(0,${H-m.b})`),gG=svg.append("g").attr("class","gridl");
 axisT(svg,(m.l+W-m.r)/2,H-10,small()?"DCF value, % of deal price":"Bank's DCF value per share, as a % of the deal price");axisT(svg,18,(m.t+H-m.b)/2,small()?"Narrow ranges top · wide bottom":"Narrow ranges at the top, wide at the bottom",1);
 const plot=svg.append("g").attr("clip-path","url(#clP)");   // not "P": that name is the Pricing view, which a bar click re-renders
 const bandBg=plot.append("g"),glow=plot.append("rect").attr("fill","url(#pGlow)"),pl=plot.append("line").attr("stroke","var(--gold)").attr("stroke-width",1.8);
 const col=o=>o.flag?"#56656d":ZC[o.z];
 const bars=plot.append("g").selectAll("rect").data(obs).join("rect").attr("fill",col).attr("fill-opacity",o=>(o.flag?.35:.75)*(sel?.72:1));
 const hv=plot.append("g"),sl=plot.append("g");
 // right edge: share inside by width band, placed next to the rows it describes
 const right=svg.append("g");
 const slT=svg.append("g").attr("id","selG");
 const lab=svg.append("text").attr("fill","var(--gold)").style("font-size","11.5px").style("font-weight",600).attr("text-anchor","middle").text(sel&&!small()?`Deal price = 100% · ${short(sel.n)} $${f2(fullP(sel).x)}`:"Deal price = 100%");
 // which side of the price each bar is on, said in words at both ends of the scale
 if(!small())[[m.l,"start","← bank values below the deal price"],[W-m.r,"end","bank values above it →"]].forEach(([x,a,t])=>svg.append("text").attr("class","side-t").attr("x",x).attr("y",m.t-7).attr("text-anchor",a).text(t));
 let X=x0,Y=y0;
 function draw(){gX.call(d3.axisBottom(X).ticks(small()?5:8).tickFormat(d=>d+"%").tickSizeOuter(0));gX.selectAll(".tick").classed("t100",d=>d===100);gG.selectAll("line").data(X.ticks(small()?5:8)).join("line").attr("y1",m.t).attr("y2",H-m.b).attr("x1",d=>X(d)).attr("x2",d=>X(d));
  const bh=Math.max(.8,Y(1)-Y(0)-(Y(1)-Y(0)>4?1:0));
  bars.attr("x",o=>X(o.lo)).attr("width",o=>Math.max(1,X(o.hi)-X(o.lo))).attr("y",(o,i)=>Y(i)).attr("height",bh);
  glow.attr("x",X(100)-36).attr("width",72).attr("y",m.t).attr("height",H-m.b-m.t);pl.attr("x1",X(100)).attr("x2",X(100)).attr("y1",m.t).attr("y2",H-m.b);lab.attr("x",X(100)).attr("y",m.t-7);
  // highlighted deal: its own bars redrawn on top (same colour, full opacity, a little taller), a fine outline and a
  // label with the bank and its $ range; labels sit right of the bar (left if no room) and never overlap each other
  // a range beyond the 20–220 scale is drawn to the edge and its label ends with an arrow, so it never leaves the chart
  sl.selectAll("*").remove();slT.selectAll("*").remove();let ly=-99;if(sel)obs.forEach((o,i)=>{if(o.d!==sel)return;const L0=m.l,R0=W-m.r,ar=X(o.lo)>R0?" →":X(o.hi)<L0?"← ":"",cl=v=>Math.max(L0,Math.min(R0,v));
   const hb=Math.max(bh,3),yb=Y(i)+bh/2-hb/2,x1=cl(X(o.lo)),x2=cl(X(o.hi));
   sl.append("rect").attr("x",x1).attr("width",Math.max(1.5,x2-x1)).attr("y",yb).attr("height",hb).attr("fill",col(o)).attr("fill-opacity",1);
   sl.append("rect").attr("x",x1-2).attr("width",Math.max(1,x2-x1)+4).attr("y",yb-2).attr("height",hb+4).attr("rx",1.5).attr("fill","none").attr("stroke","#F1DDBA").attr("stroke-width",1.2);
   const ty=Math.max(Y(i)+bh/2+4,ly+22);ly=ty;const rg=`$${f2(o.b.v[0])}–${f2(o.b.v[1])}`,pre=ar==="← "?"← ":"",post=ar===" →"?" →":"";
   const box=slT.append("rect").attr("class","sel-box"),t=slT.append("text").attr("y",ty).attr("class","sel-lab");
   t.append("tspan").attr("class","sl-b").text(pre+o.b.a);t.append("tspan").attr("dx",7).attr("class","sl-r").text(rg+post);
   const tw=t.node().getBBox().width,rt=ar!==" →"&&(x2+12+tw<W-m.r||x1-12-tw<2),tx=rt?Math.max(6,Math.min(x2+12,W-m.r-tw-4)):Math.max(6,x1-12-tw);   // labels stay inside the plot: never over the band figures on the right
   t.attr("x",tx);t.select(".sl-b").attr("x",tx);box.attr("x",tx-6).attr("y",ty-12.5).attr("width",tw+12).attr("height",17).attr("rx",3)});
  right.selectAll("*").remove();bandBg.selectAll("*").remove();let i0=0,bk=0;BANDS.forEach(([a,b,l,t])=>{const s=obs.filter(o=>o.wd>=a&&o.wd<b),n=s.length;if(!n)return;const i1=i0+n,ya=Y(i0),yb=Y(i1),okk=s.filter(o=>!o.flag),ins=okk.filter(o=>o.z==="inside").length;i0=i1;
   if(yb<m.t||ya>H-m.b)return;const y1=Math.max(m.t,ya),y2=Math.min(H-m.b,yb),xr=W-m.r+10;if(bk++%2===1)bandBg.append("rect").attr("x",m.l).attr("width",W-m.r-m.l).attr("y",y1).attr("height",y2-y1).attr("fill","rgba(154,168,179,.045)");
   right.append("line").attr("x1",xr).attr("x2",xr).attr("y1",y1+1).attr("y2",y2-1).attr("stroke","#6f828c");
   right.append("text").attr("x",xr+8).attr("y",(y1+y2)/2-6).attr("fill","#B9C6C7").style("font-size","11px").text(small()?l:`${l} ranges`).append("title").text(`Width ${t} of the midpoint`);
   const sh=okk.length?ins/okk.length:0;
   right.append("text").attr("x",xr+8).attr("y",(y1+y2)/2+9).attr("fill","#fff").style("font-size","12px").style("font-weight",500).text(okk.length>=MIN?`${Math.round(100*sh)}%${small()?"":" contain the price"}`:`${ins} of ${okk.length}${small()?"":" contain it"}`)})}
 draw();
 // bars can be under a pixel tall: the pointer takes the bar under it, or else the nearest one within 6 px up or down that spans it
 const at=e=>{const[mx,my]=d3.pointer(e);if(mx<m.l||mx>W-m.r||my<m.t||my>H-m.b)return null;const hit=o=>{const a=Math.max(m.l,X(o.lo)),b=Math.min(W-m.r,X(o.hi));return mx>=a-3&&mx<=Math.max(a+1,b)+3};
  const i0=Math.max(0,Math.floor(Y.invert(my-6))),i1=Math.min(obs.length-1,Math.floor(Y.invert(my+6)));let best=null,bd=1e9;
  for(let i=i0;i<=i1;i++){const o=obs[i];if(!o||!hit(o))continue;const dd=Math.abs(Y(i+.5)-my);if(dd<bd){bd=dd;best=o}}return best};
 let hd=null;const mark=d=>{if(d===hd)return;hd=d;hv.selectAll("*").remove();if(d)obs.forEach((o,i)=>{if(o.d!==d)return;const bh=Math.max(3,Y(1)-Y(0));hv.append("rect").attr("x",X(o.lo)).attr("width",Math.max(2,X(o.hi)-X(o.lo))).attr("y",Y(i+.5)-bh/2).attr("height",bh).attr("fill",col(o)).attr("stroke","#fff").attr("stroke-width",.8)})};   // every bank of the deal under the pointer
 svg.on("mousemove",e=>{const o=at(e);mark(o&&o.d);if(!o){hideTip();svg.style("cursor","");return}
  showTip(e,`<b>${esc(o.d.n)}</b> · ${o.d.y}<br>${esc(o.b.a)}: DCF value $${f2(o.b.v[0])}–${f2(o.b.v[1])} per share<br>${o.F.l} $${f2(o.p)}${o.F.on?` (${day(o.F.on)})`:""} · ${o.z==="inside"?"inside the range":o.z==="above"?"above the range":"below the range"} · ${(n=>n>1?`one of ${n} bank ranges in this deal`:"the only bank range in this deal")(o.d.B.filter(b=>b.v).length)}${o.flag?`<br><span class="warn">Not counted: ${PCL[o.flag]}</span>`:""}<br><span class="mut">Click to select this deal</span>`);svg.style("cursor","pointer")})
  .on("mouseleave",()=>{mark(null);hideTip();svg.style("cursor","")}).on("click",e=>{const o=at(e);if(o){st.deal=o.d.id;hideTip();P()}});
 zoomable(svg,card,W,H,m,t=>{X=t.rescaleX(x0);Y=t.rescaleY(y0);mark(null);draw()})}

// ================= DEALS =================
function Dl(){if(!st.from)st.list=false;   // the full list reopens only when coming back from a deal opened in it
 const mob=small();
 $("#view").innerHTML=`<div class="deals ${mob&&st.mobileSheet?"m-sheet":""}"><div class="card lib"><input id="dq" placeholder="Search a company, bank or buyer" value="${esc(st.dq)}" aria-label="Search">
  <ul id="dl" role="listbox" aria-multiselectable="true" aria-label="Deals"></ul><div class="cmpbar" id="cmpbar"></div></div><div class="card sheet" id="sheet"></div></div>`;
 const list=()=>{const t=($("#dq").value||"").toLowerCase();st.dq=t;const L=LISTED.filter(x=>!t||x.n.toLowerCase().includes(t)||x.B.some(b=>b.a.toLowerCase().includes(t))||(x.by||[]).some(b=>b.toLowerCase().includes(t))).sort((a,b)=>b.dt.localeCompare(a.dt)).slice(0,400);
  $("#dl").innerHTML=L.map(x=>`<li tabindex="-1" role="option" data-id="${x.id}" class="${x.id===st.deal&&!st.cmpOn?"sel":""}">${TICK}<span class="nm">${esc(x.n)}</span><span class="dt">${x.y}</span></li>`).join("")||`<li class="nd">No match</li>`;
  sx.paint();const se=$("#dl li.sel"),ul=$("#dl");if(se&&!small())ul.scrollTop+=se.getBoundingClientRect().top-ul.getBoundingClientRect().top-ul.clientHeight/2};
 // while a comparison is open, checking or unchecking a deal changes it at once
 const bar=()=>{cmpBar($("#cmpbar"),sx,()=>{st.cmpOn=true;st.mobileSheet=true;Dl()});if(!st.cmpOn)return;if(st.sel.length>1)compare(sx);else{st.cmpOn=false;if(st.sel.length)st.deal=st.sel[0];Dl()}};
 const sx=picker($("#dl"),"li[data-id]",id=>Tool.goDeal(id),bar);
 $("#dq").oninput=list;if(st.sel.length<2)st.cmpOn=false;list();bar();
 if(!st.cmpOn)sheet(D[st.deal]||LAST)}
Tool.compareWith=ids=>{st.sel=ids;st.cmpOn=true;Dl()};
const backBtn=()=>st.from?`<button class="link2 mback" id="fBack">← Back to ${st.from==="pricing"?"Pricing":"your case"}</button>`:small()?`<button class="link2 mback" id="mBack">← Deals</button>`:"";
function bindBack(){if($("#fBack"))$("#fBack").onclick=()=>MAVI_GO("#/mavi/"+st.from);if($("#mBack"))$("#mBack").onclick=()=>{st.mobileSheet=false;st.cmpOn=false;Dl()}}
function dealSheet(d){const pair=(b,k)=>b[k]?[b[k][0],b[k][1],"Used by the bank"]:k==="g"&&b.ig?[b.ig[0],b.ig[1],"Implied by its exit multiple"]:k==="m"&&b.im?[b.im[0],b.im[1],"Implied by its growth rate"]:[null,null,b.x&&b.x[k]?"Set aside after review":"Not in the data"];
 return{name:"Banks",title:`MAVI · ${d.n} (${d.y}): how each bank valued the company`,
  sub:`${d.i}${d.by?` · buyer: ${d.by.filter(Boolean).join(", through ")}`:""}${d.r!=null?` · revenue ${money(d.r)}`:""} · ${d.of==null?"price per share not available":d.pc==="c"?`deal price $${f2(d.of)} per share, all cash`:d.tv===d.of?`cash option $${f2(d.of)} per share (${PCS[d.pc]})`:`cash per share $${f2(d.of)} (${PCS[d.pc]||"payment not verified"})${d.tv?`, $${f2(d.tv)} in total with the shares${d.tvd?` valued on ${day(d.tvd)}`:""}`:""}`}${d.pr!=null?` · premium ${f1(d.pr)}% to the unaffected price`:""} · merger proxy dated ${day(d.dt)}`,
  cols:[{h:"Bank",w:26},{h:"Advisor to",w:11},{h:"Opinion date",w:12,f:"date"},{h:"Discount rate low",w:11,f:"pct"},{h:"Discount rate high",w:11,f:"pct"},{h:"Rate type",w:15},{h:"Terminal growth low",w:11,f:"pct"},{h:"Terminal growth high",w:11,f:"pct"},{h:"Growth: used or implied",w:24},{h:"Exit multiple low",w:11,f:"x"},{h:"Exit multiple high",w:11,f:"x"},{h:"Multiple: used or implied",w:24},{h:"DCF value low ($/share)",w:13,f:"usd"},{h:"DCF value high ($/share)",w:13,f:"usd"},{h:"Full price ($/share)",w:12,f:"usd"},{h:"10-year Treasury on opinion date",w:13,f:"pct"},{h:"Filing",w:12,f:"link"}],
  rows:d.B.map(b=>[b.a,b.sd==="t"?"Seller":b.sd==="a"?"Buyer":"",b.od||null,...(b.dr||[null,null]),b.dr?RT[b.b]:"",...pair(b,"g"),...pair(b,"m"),...(b.v||[null,null]),(fullP(d)||{x:null}).x,b.t??null,d.u]),
  notes:["Each range is that bank's own analysis for its client. It is not an offer or the final price.","Full price: the cash price in all-cash deals, or the total value stated in the filing in cash-and-stock deals. Empty when neither is available.","Implied: not an input of the bank. A bank that values the end of its forecast with an exit multiple sometimes also reports the growth rate that multiple implies (and the reverse)."]}}
function sheet(d){const el=$("#sheet"),B=d.B;
 el.innerHTML=`${backBtn()}<div class="sheet-h"><div><h2>${esc(d.n)}</h2>${buyer(d)}<div class="meta">Proxy filed ${day(d.dt)}${d.fb?" by the buyer":d.fs?` by the seller, ${esc(d.fs)}`:""} · ${esc(d.i)}${d.r!=null?` · revenue ${money(d.r)}${d.fy?` (year to ${day(d.fy)})`:""}`:""}${d.pc&&PCS[d.pc]?` · ${PCS[d.pc]}`:""}${d.pr!=null?` · premium ${f1(d.pr)}% to the unaffected price`:""}${d.au?` · <span title="Recent deal: software read every figure and checked it against the filing text">read by software</span>`:""}</div></div>
  ${priceChip(d)}
  <div class="sheet-a"><a class="link2" href="${d.u}" target="_blank" rel="noopener">Filing (SEC) ↗</a><button class="link2" id="dcsv">Export to Excel</button></div></div>
 <div class="zone ff-zone" id="ffCard"><div class="ff-top"><span class="sec-t">How each bank valued ${esc(short(d.n))}</span><span class="mut">Click a bank to read its words in the filing</span></div><div id="ff"></div></div>
 <div id="src"></div>
 <div class="ctx"><div class="ctx-h"><span>How its assumptions compare with other ${esc(d.i)} deals</span>${B.some(b=>b.dr||b.g||b.m)?`<button class="link2" id="asCase">Analyze this deal in Assumptions →</button>`:""}</div><div id="ctx"></div></div>
 ${d.ua?`<p class="note" style="padding:0 18px">${d.ua} DCF figure${d.ua>1?"s":""} in this filing could not be tied to a bank and ${d.ua>1?"are":"is"} not shown.</p>`:""}`;
 bindBack();
 $("#dcsv").onclick=()=>xl(`MAVI_${fileName(short(d.n))}_${d.y}.xlsx`,[dealSheet(d)]);
 if($("#asCase"))$("#asCase").onclick=()=>{st.cs=caseOf(d);const K=["dr","g","m"].filter(k=>st.cs.rng[k]);
  const b=d.B.find(x=>x.dr);if(b)st.basis={c:"c",n:"u"}[b.b]||"w";st.v=K[0];st.peers=d.r?"close":"industry";st.view="field";MAVI_GO("#/mavi/assumptions")};
 ctx(d);ff(d)}
// the football field: one row per bank, its assumptions beside its bar, the price as a lit line
// row height so that the whole deal fits in the sheet without scrolling (desktop)
function fitRows(el,n,max,min,pad){const sh=el.closest(".sheet");if(!sh)return max;let used=0;for(const c of sh.children)if(!c.contains(el))used+=c.id==="src"?28:c.getBoundingClientRect().height;const top=el.parentElement.querySelector(".ff-top");const avail=sh.clientHeight-used-(top?top.getBoundingClientRect().height:0)-34;return Math.max(min,Math.min(max,Math.floor((avail-pad)/n)))}
// no $ axis: each bar is drawn to scale and carries its own figures; the price paid is one gold line
function ff(d){const el=$("#ff"),B=d.B,W=el.clientWidth||800,mob=small(),nar=mob||W<860;
 const m={l:mob?130:nar?250:560,r:62,t:50,b:12},rh=mob?78:fitRows(el,B.length,nar?78:54,nar?74:30,m.t+m.b),H=m.t+m.b+B.length*rh,vv=B.filter(b=>b.v),FP=fullP(d);
 const vals=vv.length?vv.flatMap(b=>b.v).concat(FP?[FP.x]:[]):[0,1],lo=Math.min(...vals),hi=Math.max(...vals),pad=(hi-lo)*.14||1;
 const x=d3.scaleLinear().domain([lo-pad,hi+pad]).range([m.l+40,W-m.r]),svg=d3.select(el).append("svg").attr("viewBox",`0 0 ${W} ${H}`).attr("height",H);
 if(!nar){[["Bank",14],["Discount rate",150],["Terminal growth",285],["Exit multiple",420]].forEach(([t,xx])=>svg.append("text").attr("x",xx).attr("y",14).attr("class","colh").text(t))}
 svg.append("text").attr("x",m.l+40).attr("y",14).attr("class","colh").text("DCF value per share");

 B.forEach((b,i)=>{const y=m.t+i*rh+rh/2,g=svg.append("g").attr("class","ffrow").attr("data-i",i).style("cursor","pointer");
  if(i)svg.append("line").attr("x1",8).attr("x2",W-8).attr("y1",y-rh/2).attr("y2",y-rh/2).attr("stroke","rgba(255,255,255,.05)");
  g.append("rect").attr("x",0).attr("width",W).attr("y",y-rh/2).attr("height",rh).attr("fill","transparent");
  g.append("text").attr("x",14).attr("y",nar?y-20:y+4).attr("fill","#EDF2F1").style("font-size","13px").style("font-weight",500).text(b.a).filter(()=>rh>=44||nar).attr("dy",nar?0:-6);
  g.append("text").attr("x",14).attr("y",y+(rh>=44?14:4)).attr("class","side").style("display",nar||rh<44?"none":null).text(SIDE[b.sd]||"advisor, side not stated");
  const fo=g.append("foreignObject").attr("x",nar?14:150).attr("y",nar?y-15:y-10).attr("width",nar?m.l-14:m.l-160).attr("height",nar?56:rh<44?20:40);
  fo.append("xhtml:div").attr("class",nar?"ffa nar":"ffa").html(nar?`${cell(b,"dr").h}${b.dr?`${mob?"<br>":" "}<span class="bs"${mob?' style="margin-left:0"':""}>${BSHORT[b.b]}</span>`:""}${mob?"":`<br><span class="mut">growth</span> ${cell(b,"g").h}`}<br><span class="mut" style="font-size:11px">${SIDE[b.sd]||"side not stated"}</span>`:`<span>${cell(b,"dr").h}${b.dr?(b.b==="w"||rh<44?` <span class="bs">${({n:"not stated",c:"equity"})[b.b]||BSHORT[b.b]}</span>`:`<br><span class="bs" style="margin-left:0">${BSHORT[b.b]}</span>`):""}</span><span>${cell(b,"g").h}</span><span>${cell(b,"m").h}</span>`);
  if(b.v){const a=x(b.v[0]),z=x(b.v[1]);g.append("rect").attr("x",a).attr("width",Math.max(2,z-a)).attr("y",y-8).attr("height",16).attr("rx",2).attr("fill","#D3DCE2").attr("opacity",.92);
   g.append("text").attr("x",a-6).attr("y",y+4).attr("text-anchor","end").attr("class","ffn").text("$"+f2(b.v[0]));g.append("text").attr("x",z+6).attr("y",y+4).attr("class","ffn").text("$"+f2(b.v[1]))}
  });
 if(FP&&vv.length){const px=x(FP.x);svg.append("rect").attr("x",px-6).attr("width",12).attr("y",m.t-8).attr("height",H-m.b-m.t+8).attr("fill","rgba(233,211,168,.07)");
  svg.append("line").attr("x1",px).attr("x2",px).attr("y1",m.t-8).attr("y2",H-m.b).attr("stroke","var(--gold)").attr("stroke-width",1.8);
  const t=svg.append("text").attr("y",m.t-13).attr("fill","var(--gold)").style("font-size","12px").style("font-weight",600).attr("class","sel-lab").text(`${FP.l} $${f2(FP.x)}`);
  const tw=t.node().getComputedTextLength();t.attr("x",Math.max(m.l+40,Math.min(W-tw-4,px-tw/2)))}
 // written after the price line, on its own background, so the line never crosses the words
 B.forEach((b,i)=>{if(!b.v)svg.append("foreignObject").attr("x",m.l+40).attr("y",m.t+i*rh+rh/2-10).attr("width",240).attr("height",20).style("pointer-events","none").append("xhtml:div").attr("class","ffa").html(`<span style="background:#0a1015;padding-right:8px;justify-self:start">${cell(b,"v").h}</span>`)});
 svg.selectAll(".ffrow").on("click",function(){const i=+this.dataset.i;st.open[d.id]=st.open[d.id]===i?null:i;src(d)});
 src(d)}

const SIDE={t:"advisor to the seller",a:"advisor to the buyer"};
const QL={drs:"Discount rate",gs:"Terminal growth",ms:"Exit multiple",vs:"Value per share"};
// mark the ranges quoted in a sentence: "10.0 to 12.0 percent", "$36.50 to $57.60", "6.0x–8.0x"
const figs=t=>t.replace(/\$?\d[\d,]*(?:\.\d+)?\s*(?:%|percent|x)?\s*(?:to|–|-)\s*\$?\d[\d,]*(?:\.\d+)?\s*(?:%|percent|x)?/g,m=>/\d.*(to|–|-).*\d/.test(m)?`<mark>${m}</mark>`:m);
function src(d){const el=$("#src"),i=st.open[d.id];document.querySelectorAll(".ffrow").forEach(r=>r.classList.toggle("on",+r.dataset.i===i));
 if(i==null){el.innerHTML="";return}const b=d.B[i];
 el.innerHTML=`<div class="srcbox"><button class="x" aria-label="Close">×</button><b>${esc(b.a)}</b> · ${SIDE[b.sd]||"advisor, side not stated in the sentence read"}${b.od?` · opinion dated ${day(b.od)} (10-year Treasury that day: ${f2(b.t)}%)`:""}<div class="quotes">${["drs","gs","ms","vs"].filter(k=>b[k]).map(k=>`<figure class="quote"><figcaption>${QL[k]}</figcaption><blockquote>“${/^[A-Z(]/.test(b[k])?"":"… "}${figs(esc(b[k]))}”</blockquote></figure>`).join("")||`<p class="nd">No sentence stored for this bank.</p>`}</div><div class="src-f">Merger proxy statement (DEFM14A), filed with the SEC · <a class="link2" href="${d.u}" target="_blank" rel="noopener">Open the filing ↗</a></div></div>`;$("#src .x").onclick=()=>{st.open[d.id]=null;src(d)}}

const RL={below:"Lower than most",inside:"In line",above:"Higher than most"};
// each assumption on its own scale: first the other deals (dots, box, median), then one lane per bank, so its range is read against the box above
function ctx(d){const el=$("#ctx"),W=el.clientWidth||700,mob=small(),bk=["w","c","n"].find(t=>d.B.some(b=>b.dr&&b.b===t)),same=(b,k)=>b[k]&&(k!=="dr"||b.b===bk),rows=["dr","g","m"].filter(k=>d.B.some(b=>same(b,k)));if(!rows.length){el.innerHTML='<p class="nd">No assumptions to place.</p>';return}
 const of=k=>d.B.filter(b=>same(b,k)),nb=d3.sum(rows,k=>of(k).length),fit=(v,a,b)=>Math.max(a,Math.min(b,Math.floor(v)));
 // computer: the lanes share the height left by the header and by the smallest table above, so the whole deal is seen without scrolling
 const sh=el.closest(".sheet"),free=mob||innerWidth<1100?1e9:sh.clientHeight-d3.sum([...sh.children],c=>c.id==="ffCard"||c.id==="src"||c.contains(el)?0:c.getBoundingClientRect().height)-(98+30*d.B.length)-100;
 const top=mob?58:42,lane=mob?34:fit((free-rows.length*(top+6))/nb,13.5,30),gap=mob?16:fit((free-rows.length*top-nb*lane)/rows.length,6,34);
 const m=mob?{l:8,r:8}:{l:190,r:140},H=rows.length*(top+gap)+nb*lane,svg=d3.select(el).append("svg").attr("viewBox",`0 0 ${W} ${H}`).attr("height",H).style("width","100%").attr("role","img").attr("aria-label",`Assumptions of ${short(d.n)} against other ${d.i} deals`);
 let y0=0;rows.forEach((k,i)=>{const V=VARS[k],mine=of(k),peers=dealVals(OB[k].filter(o=>o.d!==d&&o.d.i===d.i&&(k!=="dr"||o.b.b===bk))),vals=peers.map(o=>o.v),s=stat(vals),x=d3.scaleLinear().domain(d3.extent(vals.concat(mine.flatMap(b=>b[k])))).range([m.l+8,W-m.r-8]);
  const g=svg.append("g"),by=y0+(mob?34:16),cy=by+10,end=y0+top+mine.length*lane;
  if(i)g.append("line").attr("class","r-sep").attr("x1",0).attr("x2",W).attr("y1",y0-gap/2).attr("y2",y0-gap/2);
  g.append("text").attr("class","r-t").attr("x",mob?m.l:m.l-18).attr("y",mob?y0+12:cy).attr("text-anchor",mob?"start":"end").text(k==="dr"?`${V.name}${{w:" (WACC)",c:" (cost of equity)",n:" (type not stated)"}[bk]}`:V.name);
  g.append("text").attr("class","r-s").attr("x",mob?W-m.r:m.l-18).attr("y",mob?y0+12:cy+14).attr("text-anchor","end").text(`${vals.length} deals${s?"":": too few for a median"}`);
  if(s)refBox(g,x,s,V,by,20,end,0,mob?W:1e9);else g.append("line").attr("class","r-sep").attr("x1",m.l).attr("x2",W-m.r).attr("y1",cy).attr("y2",cy);
  g.append("g").selectAll("circle").data(peers).join("circle").attr("class","r-dot").attr("cx",o=>x(o.v)).attr("cy",o=>cy+((o.d.id*37)%13-6)*1.05).attr("r",2.1)
   .on("mousemove",(e,o)=>showTip(e,`<b>${esc(o.d.n)}</b> · ${o.d.y}<br>${V.name}: ${V.fmt(o.v)} (median of its banks)<br><span class="mut">Click to open the deal</span>`)).on("mouseleave",hideTip).on("click",(e,o)=>Tool.goDeal(o.d.id));
  if(s)g.append("line").attr("class","r-med").attr("x1",x(s.m)).attr("x2",x(s.m)).attr("y1",by-3).attr("y2",by+23);
  mine.forEach((b,j)=>{const yc=y0+top+j*lane+lane/2+(mob?8:0),a=x(b[k][0]),z=Math.max(a+3,x(b[k][1])),w=s&&place((b[k][0]+b[k][1])/2,s),bh=mob?8:Math.min(9,lane-7),L=g.append("g").attr("class","r-lane");
   L.append("rect").attr("x",0).attr("width",W).attr("y",yc-lane/2).attr("height",lane).attr("fill","transparent");
   L.append("rect").attr("class","r-bar").attr("x",a).attr("width",z-a).attr("y",yc-bh/2).attr("height",bh).attr("rx",2);
   if(mob){L.append("text").attr("class","r-b").attr("x",m.l).attr("y",yc-9).html(`${esc(b.a)} <tspan class="r-v">${V.fmtR(b[k])}</tspan>`);if(w)L.append("text").attr("class","r-w "+w).attr("x",W-m.r).attr("y",yc-9).attr("text-anchor","end").text(RL[w])}
   else{L.append("text").attr("class","r-b").attr("x",m.l-18).attr("y",yc+4).attr("text-anchor","end").text(b.a);const R=z+84<W-m.r+8;L.append("text").attr("class","r-v").attr("x",R?z+8:a-8).attr("y",yc+4).attr("text-anchor",R?"start":"end").text(V.fmtR(b[k]));
    if(w)L.append("text").attr("class","r-w "+w).attr("x",W-m.r+18).attr("y",yc+4).text(RL[w])}
   if(w)L.on("mousemove",e=>showTip(e,`<b>${esc(b.a)}</b>: ${V.fmtR(b[k])}<br>Midpoint ${V.fmt((b[k][0]+b[k][1])/2)}, median of other deals ${V.fmt(s.m)}<br><span class="mut">In line = midpoint inside the middle 50%</span>`)).on("mouseleave",hideTip)});
  y0=end+gap});
 const lg=document.createElement("div");lg.className="legend ctx-leg";lg.innerHTML=`<span><i class="k-bar"></i>A bank's range in this deal</span><span><i class="k-dot"></i>One other deal</span><span><i class="k-box"></i>Middle 50% of other deals</span><span><i class="g2"></i>Their median</span>${d.B.some(b=>b.dr&&!same(b,"dr"))?`<span class="mut">Banks with another type of rate are left out</span>`:""}`;el.appendChild(lg)}
// several deals: one row per bank, one column per figure. The box and the median of the other deals cross each column from top to bottom
function compare(sx){const ds=st.sel.map(i=>D[i]),el=$("#sheet"),mob=small(),ind=ds.every(d=>d.i===ds[0].i)?ds[0].i:null,bk=["w","c","n"].find(t=>ds.some(d=>d.B.some(b=>b.dr&&b.b===t)));
 const rows=ds.flatMap(d=>d.B.map((b,i)=>({d,b,first:!i}))),pct={fmt:v=>Math.round(v)+"%",fmtR:r=>`${Math.round(r[0])}–${Math.round(r[1])}%`};
 const cols=[{k:"v",t:"DCF value, % of deal price",V:pct,get:r=>{const F=fullP(r.d);return r.b.v&&F?r.b.v.map(v=>100*v/F.x):null}},
  ...["dr","g","m"].map(k=>({k,t:k==="dr"?{w:"Discount rate (WACC)",c:"Cost of equity"}[bk]||"Discount rate":VARS[k].name,t2:k==="dr"&&bk==="w"?"WACC":null,V:VARS[k],get:r=>r.b[k]&&(k!=="dr"||r.b.b===bk)?r.b[k]:null,s:stat(dealVals(OB[k].filter(o=>!ds.includes(o.d)&&(!ind||o.d.i===ind)&&(k!=="dr"||o.b.b===bk))).map(o=>o.v))}))].filter(c=>rows.some(c.get));
 const why=(c,r)=>c.k==="v"&&r.b.v?"no full price":c.k==="dr"&&r.b.dr?BSHORT[r.b.b]:(z=>z.t==="ne"?"—":z.h.replace(/<[^>]+>/g,""))(cell(r.b,c.k));
 el.innerHTML=`${backBtn()}<div class="sheet-h"><div><h2>${ds.length} deals side by side</h2><div class="meta">One row per bank, against ${ind?`other ${esc(ind)} deals`:"all other deals in MAVI"}</div></div>
  <div class="sheet-a"><button class="link2" id="ccsv">Export to Excel</button><button class="link2" id="cmpX">Close</button></div></div><div class="zone ff-zone" id="cff"></div>
  <div class="legend cmp-leg"><span><i class="k-bar"></i>A bank's range</span><span><i class="k-price"></i>Deal price = 100%</span><span><i class="k-box"></i>Middle 50% of other deals</span><span><i class="g2"></i>Their median</span></div>`;
 bindBack();$("#cmpX").onclick=()=>{st.cmpOn=false;st.deal=st.sel[0];Dl()};
 $("#ccsv").onclick=()=>xl(`MAVI_comparison_${ds.length}_deals.xlsx`,ds.map(d=>({...dealSheet(d),name:short(d.n).slice(0,24)+" "+d.y})));
 const box=$("#cff"),W=(box.clientWidth||800)-12,drop=d=>sx&&sx.set(st.sel.filter(i=>i!==d.id)),cut=(t,n)=>t.length>n?t.slice(0,n-1).trim()+"…":t;
 const scale=(c,a,b)=>{const v=rows.map(c.get).filter(Boolean).flat().concat(c.s?[c.s.lo,c.s.hi]:[],c.k==="v"?[100]:[]),lo=Math.min(...v),hi=Math.max(...v),p=(hi-lo)*.06||1;return d3.scaleLinear().domain([lo-p,hi+p]).range([a+28,b-26])};
 const head=(g,c,x,a,b,y,to)=>{g.append("text").attr("class","colh").attr("x",a).attr("y",y-24).text(c.t2&&c.t.length*7.6>b-a?c.t2:c.t);
  if(c.k==="v"){g.append("line").attr("class","r-price").attr("x1",x(100)).attr("x2",x(100)).attr("y1",y).attr("y2",to);g.append("text").attr("class","r-n r-p").attr("x",Math.max(a+16,Math.min(b-16,x(100)))).attr("y",y-7).attr("text-anchor","middle").text("100%")}
  else if(c.s)refBox(g,x,c.s,c.V,y,0,to,a-6,b+6)};
 const bar=(g,c,r,x,a,b,y,yt)=>{const v=c.get(r);if(!v)return g.append("text").attr("class","r-s").attr("x",a).attr("y",y+4).text(cut(why(c,r),Math.floor((b-a)/5.6)));
  const l=x(v[0]),z=Math.max(l+3,x(v[1]));g.append("rect").attr("class","r-bar").attr("x",l).attr("width",z-l).attr("y",y-(yt?8:4)).attr("height",8).attr("rx",2);
  if(yt)g.append("text").attr("class","r-v").attr("x",Math.max(a+34,Math.min(b-34,(l+z)/2))).attr("y",y+13).attr("text-anchor","middle").text(c.V.fmtR(v))};
 const tipOf=r=>e=>showTip(e,`<b>${esc(r.d.n)}</b> · ${r.d.y}<br>${esc(r.b.a)}${r.b.v?`: DCF value $${f2(r.b.v[0])}–${f2(r.b.v[1])}`:""}${fullP(r.d)?`<br>${fullP(r.d).l} $${f2(fullP(r.d).x)}`:""}${r.b.dr?`<br>Discount rate ${VARS.dr.fmtR(r.b.dr)}, ${BSHORT[r.b.b]}`:""}<br><span class="mut">Click to open the deal</span>`);
 if(!mob){const sh=el,used=d3.sum([...sh.children],c=>c===box?0:c.getBoundingClientRect().height),t=44,sep=10,rh=Math.max(32,Math.min(46,Math.floor((sh.clientHeight-used-t-30-sep*(ds.length-1))/rows.length))),L=300,gp=30;
  const w0=(W-L-gp*cols.length),un=cols.reduce((a,c)=>a+(c.k==="v"?1.5:1),0);let xa=L;cols.forEach(c=>{c.a=xa;c.b=xa+w0*(c.k==="v"?1.5:1)/un;xa=c.b+gp});
  let y=t;rows.forEach((r,i)=>{if(i&&r.first)y+=sep;r.y=y;y+=rh});const H=y+6,svg=d3.select(box).append("svg").attr("viewBox",`0 0 ${W} ${H}`).attr("height",H).attr("role","img").attr("aria-label",`${ds.length} deals side by side`);
  const G=svg.append("g");cols.forEach(c=>{c.x=scale(c,c.a,c.b);head(G,c,c.x,c.a,c.b,t-4,H-4)});
  rows.forEach((r,i)=>{const yc=r.y+rh/2,g=svg.append("g").attr("class","r-row").on("mousemove",tipOf(r)).on("mouseleave",hideTip).on("click",()=>Tool.goDeal(r.d.id));
   if(i&&r.first)svg.insert("line","g").attr("class","r-sep").attr("x1",8).attr("x2",W-8).attr("y1",r.y-sep/2).attr("y2",r.y-sep/2);
   g.append("rect").attr("x",0).attr("width",W).attr("y",r.y).attr("height",rh).attr("fill","transparent");
   if(r.first){const F=fullP(r.d);g.append("text").attr("class","r-t").attr("x",28).attr("y",yc-1).text(cut(short(r.d.n),22));g.append("text").attr("class","r-s").attr("x",28).attr("y",yc+13).text(`${r.d.y}${F?` · $${f2(F.x)}`:""}`);
    svg.append("text").attr("class","r-x").attr("x",10).attr("y",yc-1).attr("role","button").attr("tabindex",0).attr("aria-label",`Remove ${r.d.n}`).text("✕").on("click",()=>drop(r.d)).on("keydown",e=>{if(e.key==="Enter")drop(r.d)}).append("title").text("Remove from the comparison")}
   g.append("text").attr("class","r-b").attr("x",190).attr("y",yc+4).text(cut(r.b.a,16));cols.forEach(c=>bar(g,c,r,c.x,c.a,c.b,yc,true))});return}
 // phone: the same rows, one figure after another
 box.innerHTML=`<div class="cmp-chips">${ds.map(d=>`<button class="chip" data-id="${d.id}" aria-label="Remove ${esc(d.n)}">${esc(short(d.n))} ${d.y} ✕</button>`).join("")}</div>`;box.querySelectorAll(".chip").forEach(b=>b.onclick=()=>drop(D[+b.dataset.id]));
 cols.forEach(c=>{const R=rows.filter(c.get),t=48,rh=36,H=t+R.length*rh+8,a=10,b=W-10,svg=d3.select(box).append("svg").attr("viewBox",`0 0 ${W} ${H}`).attr("height",H),x=scale(c,a,b);head(svg.append("g"),c,x,a,b,t-4,H-6);
  R.forEach((r,i)=>{const y=t+i*rh,g=svg.append("g").on("click",()=>Tool.goDeal(r.d.id));g.append("rect").attr("x",0).attr("width",W).attr("y",y).attr("height",rh).attr("fill","transparent");
   g.append("text").attr("class","r-b").attr("x",a).attr("y",y+13).html(`<tspan class="r-t">${esc(cut(short(r.d.n),16))}</tspan> ${esc(cut(r.b.a,14))}`);g.append("text").attr("class","r-v").attr("x",b).attr("y",y+13).attr("text-anchor","end").text(c.V.fmtR(c.get(r)));bar(g,c,r,x,a,b,y+24,false)})})}

addEventListener("resize",()=>{if($("#tool").classList.contains("on"))render()});
})();

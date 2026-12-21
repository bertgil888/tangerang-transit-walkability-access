// @ts-nocheck
// Imperative D3 map, ported from the original index.html.
// D = map layers from /api/map, S = coverage summary from /api/summary.
import * as d3 from 'd3';

export function initMap(D, S) {
const AREA={5:S[5].area,10:S[10].area,all:S.areaAll};
const TYPES=[["railway_station","Train stations","var(--rail)",6],["bus_station","Bus stations","var(--bus)",4.6],["bus_stop","Bus stops","var(--stop)",2.2]];
const st={tm:"both",vw:"plain",base:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"soft",maj:0,city:1,dist:1,vil:1,on:new Set(TYPES.map(t=>t[0]))};
const fmt=n=>Math.round(n).toLocaleString("en-US");
const proj=d3.geoMercator().fitSize([1000,760],{type:"Feature",geometry:D.bd});
const path=d3.geoPath(proj);
const svg=d3.select("#map").attr("viewBox","0 0 1000 760").attr("preserveAspectRatio","xMidYMid meet");
const g=svg.append("g");
const tip=document.getElementById("tip");
const coarse=matchMedia("(hover: none)");
function showTip(e,html){if(coarse.matches)return;tip.innerHTML=html;tip.style.opacity=1;const r=document.querySelector("main").getBoundingClientRect();tip.style.left=Math.min(e.clientX-r.left+12,r.width-250)+"px";tip.style.top=(e.clientY-r.top+12)+"px"}
function hideTip(){tip.style.opacity=0}
const KK={Tangerang:"Kabupaten Tangerang"};
const share=(p,m)=>p.pop>=1?(m===5?p.c5:p.c10)/p.pop:(m===5?p.f5:p.f10);
function villHtml(p){const r=(m,c)=>`<br>${fmt(c)} within ${m} min (${Math.round(c/p.pop*100)}%)`;return `<b>${p.n}</b> village<br>${p.d} district, ${KK[p.k]||p.k}<br>`+(p.pop>=1?`${fmt(p.pop)} residents`+r(5,p.c5)+r(10,p.c10):"No residents in the population data")}
function nodeHtml(d){return `<b>${d[3]||"Unnamed"}</b><br>${TYPES.find(t=>t[0]===d[2])[1].replace(/s$/,"")}`}
const card=document.getElementById("card"),cbody=document.getElementById("cbody");
const showCard=h=>{cbody.innerHTML=h;card.dataset.on=1},hideCard=()=>{delete card.dataset.on};
document.getElementById("cclose").onclick=hideCard;
if(coarse.matches)document.querySelector(".hint").textContent="Pinch to zoom, tap for details";
const gapScale=d3.scaleLinear().domain([0,1]).range([0,1]);
const gapCol=f=>`color-mix(in srgb, var(--gap) ${Math.round((1-f)*100)}%, var(--gap0))`;
const vill=g.append("g").selectAll("path").data(D.v.features).join("path").attr("d",path).attr("fill","transparent").attr("stroke","var(--bd)").attr("stroke-opacity",.6).attr("stroke-dasharray","1.5 2.5").attr("stroke-width",.8).attr("vector-effect","non-scaling-stroke")
 .on("mousemove",(e,d)=>showTip(e,villHtml(d.properties))).on("mouseleave",hideTip);
const w10=g.append("path").datum(D.i10).attr("d",path).attr("fill","var(--w10)").attr("fill-opacity",.65).attr("pointer-events","none");
const w5=g.append("path").datum(D.i5).attr("d",path).attr("fill","var(--w5)").attr("fill-opacity",.8).attr("pointer-events","none");
g.append("path").datum(D.bd).attr("d",path).attr("fill","none").attr("stroke","var(--ink)").attr("stroke-width",1).attr("vector-effect","non-scaling-stroke").attr("pointer-events","none");
const GC=a=>({type:"GeometryCollection",geometries:a});
const gd=g.append("path").datum(GC(D.dist)).attr("d",path).attr("fill","none").attr("stroke","var(--bd)").attr("stroke-width",1.3).attr("stroke-dasharray","7 4").attr("vector-effect","non-scaling-stroke").attr("pointer-events","none");
const gc=g.append("path").datum(GC(D.city)).attr("d",path).attr("fill","none").attr("stroke","var(--bd)").attr("stroke-width",2.6).attr("vector-effect","non-scaling-stroke").attr("pointer-events","none");
const lg=g.append("g").attr("pointer-events","none").attr("text-anchor","middle").style("font-weight",700).style("paint-order","stroke").attr("stroke","var(--land)").attr("stroke-linejoin","round");
const mkL=(a,sz)=>lg.append("g").selectAll("text").data(a).join("text").attr("x",d=>proj(d)[0]).attr("y",d=>proj(d)[1]).text(d=>d[2]).attr("fill",sz>12?"var(--ink)":"var(--bd)").attr("data-s",sz);
const cl=mkL(D.cl,16),dl=mkL(D.dl,9);
function labelUpdate(){lg.selectAll("text").attr("font-size",function(){return this.dataset.s/k}).attr("stroke-width",3/k);dl.attr("display",st.dist&&k>=2.5?null:"none")}
const cv=document.getElementById("net"),cx=cv.getContext("2d");
const netPath=new Path2D(path(GC(D.net))||"");const majP=D.maj.map(a=>new Path2D(path(GC(a))));const MW=[2.2,1.5,1];let T=d3.zoomIdentity;
function drawNet(){const m=document.querySelector("main"),W=m.clientWidth,H=m.clientHeight,r=devicePixelRatio||1;
 if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r)}
 cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height); const s=Math.min(W/1000,H/760),ox=(W-1000*s)/2,oy=(H-760*s)/2;
 cx.setTransform(r*s*T.k,0,0,r*s*T.k,r*(ox+s*T.x),r*(oy+s*T.y));
 const cs=getComputedStyle(document.documentElement),u=1/(s*T.k);
 if(st.net){cx.strokeStyle=cs.getPropertyValue("--line").trim();cx.lineWidth=.8*u;cx.stroke(netPath)}
 if(st.maj){cx.strokeStyle=cs.getPropertyValue("--road").trim();cx.lineCap="round";majP.slice().reverse().forEach((p,i)=>{cx.lineWidth=MW[2-i]*u;cx.stroke(p)})}}
addEventListener("resize",drawNet);
const OA="© <a href='https://www.openstreetmap.org/copyright' target='_blank' rel='noopener'>OpenStreetMap</a> contributors",OSMU=(z,x,y)=>`https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const BASE={soft:[OA,OSMU,"grayscale(1) brightness(1.1) contrast(.85)"],dark:[OA,OSMU,"invert(1) hue-rotate(180deg) grayscale(.75) brightness(.8) contrast(.95)"],osm:[OA,OSMU,""]};
const tc=document.getElementById("tiles"),tx=tc.getContext("2d"),imgs=new Map();let raf=0;
const schedule=()=>{if(!raf)raf=requestAnimationFrame(drawTiles)};
const t2lon=(x,n)=>x/n*360-180,t2lat=(y,n)=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI;
const l2x=(lo,n)=>Math.floor((lo+180)/360*n),l2y=(la,n)=>{const q=la*Math.PI/180;return Math.floor((1-Math.log(Math.tan(q)+1/Math.cos(q))/Math.PI)/2*n)};
function drawTiles(){raf=0;
 const m=document.querySelector("main"),W=m.clientWidth,H=m.clientHeight,r=devicePixelRatio||1,B=BASE[st.base];
 if(tc.width!==Math.round(W*r)||tc.height!==Math.round(H*r)){tc.width=Math.round(W*r);tc.height=Math.round(H*r)}
 tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,tc.width,tc.height);
 document.getElementById("attr").innerHTML=B?B[0]:"";tc.style.filter=B?B[2]:"";if(!B)return;
 const s=Math.min(W/1000,H/760),ox=(W-1000*s)/2,oy=(H-760*s)/2;
 const inv=(px,py)=>proj.invert([((px-ox)/s-T.x)/T.k,((py-oy)/s-T.y)/T.k]);
 const a=inv(0,0),b=inv(W,H);
 const z0=Math.max(5,Math.min(18,Math.round(Math.log2(2*Math.PI*proj.scale()*T.k*s*Math.min(r,2)/256))));
 tx.setTransform(r*s*T.k,0,0,r*s*T.k,r*(ox+s*T.x),r*(oy+s*T.y));
 const eps=.6/(r*s*T.k);
 for(const z of [z0-1,z0]){const n=2**z,x0=Math.max(0,l2x(Math.min(a[0],b[0]),n)),x1=Math.min(n-1,l2x(Math.max(a[0],b[0]),n)),y0=Math.max(0,l2y(Math.max(a[1],b[1]),n)),y1=Math.min(n-1,l2y(Math.min(a[1],b[1]),n));
  if((x1-x0+1)*(y1-y0+1)>90)continue;
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const u=B[1](z,x,y);let im=imgs.get(u);
   if(!im){im=new Image();im.onload=schedule;im.src=u;imgs.set(u,im)}
   if(im.complete&&im.naturalWidth){const p=proj([t2lon(x,n),t2lat(y,n)]),q=proj([t2lon(x+1,n),t2lat(y+1,n)]);tx.drawImage(im,p[0],p[1],q[0]-p[0]+eps,q[1]-p[1]+eps)}}}}
addEventListener("resize",schedule);

const ng=g.append("g");
const nodeSel=ng.selectAll("circle").data([...D.nodes].sort((a,b)=>TYPES.findIndex(t=>t[0]===b[2])-TYPES.findIndex(t=>t[0]===a[2]))).join("circle")
 .each(function(d){const p=proj([d[0],d[1]]);d3.select(this).attr("cx",p[0]).attr("cy",p[1])})
 .attr("fill",d=>TYPES.find(t=>t[0]===d[2])[2]).attr("stroke","var(--land)").attr("stroke-width",.8).attr("vector-effect","non-scaling-stroke")
 .on("mousemove",(e,d)=>showTip(e,nodeHtml(d))).on("mouseleave",hideTip);
let k=1;
const nodePx=D.nodes.map(n=>proj([n[0],n[1]]));
const tapAt=e=>{
 const [x,y]=d3.pointer(e,g.node()),m=document.querySelector("main"),s=Math.min(m.clientWidth/1000,m.clientHeight/760);
 let best=null,bd=14/(s*k);
 D.nodes.forEach((n,i)=>{if(!st.on.has(n[2]))return;const dd=Math.hypot(nodePx[i][0]-x,nodePx[i][1]-y);if(dd<bd){bd=dd;best=n}});
 const d=e.target.__data__;
 if(best)showCard(nodeHtml(best));else if(d&&d.properties&&d.properties.pop!==undefined)showCard(villHtml(d.properties));else hideCard()};
const tp=new Map();let multi=false;
svg.on("pointerdown.tap",e=>{if(e.pointerType==="mouse")return;tp.set(e.pointerId,{x:e.clientX,y:e.clientY,t:Date.now()});if(tp.size>1)multi=true})
 .on("pointerup.tap",e=>{const p=tp.get(e.pointerId);tp.delete(e.pointerId);if(!p||tp.size)return;const was=multi;multi=false;if(!was&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<10&&Date.now()-p.t<700)tapAt(e)})
 .on("pointercancel.tap",e=>{tp.delete(e.pointerId);if(!tp.size)multi=false});
function sizeNodes(){nodeSel.attr("r",d=>TYPES.find(t=>t[0]===d[2])[3]/Math.pow(k,.55))}
const zoomer=d3.zoom().scaleExtent([1,40]).on("zoom",e=>{k=e.transform.k;T=e.transform;g.attr("transform",T);sizeNodes();labelUpdate();drawNet();schedule()});
svg.call(zoomer);
document.querySelectorAll("#zc button").forEach(b=>b.onclick=()=>svg.transition().duration(250).call(zoomer.scaleBy,+b.dataset.z));
const total=S.total;
const C={5:S[5].covered,10:S[10].covered};
function update(){
 document.documentElement.dataset.theme=st.base==="dark"?"dark":"light";
 const m=st.tm==="5"?5:10, c=C[m];
 w10.attr("display",st.tm==="5"?"none":null);w5.attr("display",st.tm==="10"?"none":null);
 w5.attr("fill-opacity",st.tm==="both"?.8:.75);w10.attr("fill",st.tm==="10"?"var(--w5)":"var(--w10)");
 document.getElementById("pct").innerHTML=Math.round(c/total*1000)/10+"<small>%</small>";
 document.getElementById("lead").textContent=`of residents live within a ${m}-minute walk of a station or stop${st.tm==="both"?`, and ${Math.round(C[5]/total*1000)/10}% within 5 minutes`:""}.`;
 document.getElementById("s1").textContent="≈ "+fmt(c/1000)+"k of "+fmt(total/1000)+"k";
 document.getElementById("s2").textContent="≈ "+fmt((total-c)/1000)+"k";
 document.getElementById("s3").textContent=`${AREA[m].toFixed(1)} of ${fmt(AREA.all)} km² (${(AREA[m]/AREA.all*100).toFixed(1)}%)`;
 document.getElementById("s4").textContent=D.nodes.filter(n=>st.on.has(n[2])).length+" of "+D.nodes.length;
 nodeSel.attr("display",d=>st.on.has(d[2])?null:"none");
 const gap=st.vw==="gap";
 vill.attr("fill",d=>gap?gapCol(share(d.properties,m)):"transparent").attr("fill-opacity",gap?.8:1).attr("stroke",st.vil?"var(--bd)":"none");
 gd.attr("display",st.dist?null:"none");gc.attr("display",st.city?null:"none");cl.attr("display",st.city?null:"none");labelUpdate();drawNet();schedule();
 w10.attr("fill-opacity",gap?.5:.65);
 document.getElementById("ramp").hidden=!gap;
 const top=S[m].gaps.map(x=>({p:{n:x.n,d:x.d},u:x.u}));
 document.getElementById("gaps").innerHTML=top.map(t=>`<li><span>${t.p.n}, ${t.p.d} district</span><span>${fmt(t.u/1000)}k beyond</span></li>`).join("");
 for(const b of document.querySelectorAll("#tm button"))b.setAttribute("aria-pressed",b.dataset.v===st.tm);
 for(const b of document.querySelectorAll("#vw button"))b.setAttribute("aria-pressed",b.dataset.v===st.vw);
}
for(const b of document.querySelectorAll("#tm button"))b.onclick=()=>{st.tm=b.dataset.v;update()};
for(const b of document.querySelectorAll("#vw button"))b.onclick=()=>{st.vw=b.dataset.v;update()};
const SMP={maj:'stroke="var(--road)" stroke-width="2.5" stroke-linecap="round"',net:'stroke="var(--line)" stroke-width="1"',city:'stroke="var(--bd)" stroke-width="2.6"',dist:'stroke="var(--bd)" stroke-width="1.3" stroke-dasharray="7 4"',vil:'stroke="var(--bd)" stroke-opacity=".6" stroke-width=".9" stroke-dasharray="1.5 2.5"'};
const LY=[["maj","Major roads"],["city","City outlines"],["dist","District outlines"],["vil","Village outlines"]];
document.getElementById("lyr").innerHTML=`<label class="t">Basemap<select id="bm"><option value="soft">Muted gray</option><option value="dark">Dark</option><option value="osm">Standard OpenStreetMap</option><option value="none">None</option></select></label>`+LY.map(l=>`<label class="t"><input type="checkbox" ${st[l[0]]?"checked":""} data-l="${l[0]}">${l[1]}<svg viewBox="0 0 30 8"><line x1="0" x2="30" y1="4" y2="4" ${SMP[l[0]]}/></svg></label>`).join("");
document.getElementById("bm").value=st.base;document.getElementById("bm").onchange=e=>{st.base=e.target.value;update()};
for(const i of document.querySelectorAll("#lyr input"))i.onchange=()=>{st[i.dataset.l]=i.checked?1:0;update()};
const cnt=t=>D.nodes.filter(n=>n[2]===t).length;
document.getElementById("types").innerHTML=TYPES.map(t=>`<label class="t"><input type="checkbox" checked data-t="${t[0]}"><span class="sw" style="background:${t[2]}"></span>${t[1]}<span class="c">${cnt(t[0])}</span></label>`).join("");
for(const i of document.querySelectorAll("#types input"))i.onchange=()=>{i.checked?st.on.add(i.dataset.t):st.on.delete(i.dataset.t);update()};
sizeNodes();update();
}

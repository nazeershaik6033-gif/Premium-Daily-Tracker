// === PLANNER SCREEN: MONTH AND SHEET ===
// Month: the balance day by day (graph or calendar) and what is coming. Sheet: every budget line as a table.
let _plnMV="graph";
const plnMonHero=(S,cur)=>{const F=S.F,mon=plaMon(S.from),b=x=>fm(Math.round(x),cur);
  return o("div",{"data-hero":"month",className:c.aurora?"au-hero":undefined,style:{background:`linear-gradient(135deg,${c.ac}26 0%,${c.sfg} 60%)`,border:`1px solid ${c.brs}`,borderRadius:22,padding:18},children:[
    t("div",{style:{fontSize:13,color:c.td},children:F.past?`${mon} ended with`:`You will end ${mon} with`}),t("div",{"data-pln":"m-end",style:{fontFamily:c.hf,fontSize:34,fontWeight:700,letterSpacing:-.5},children:b(F.end)}),
    t("div",{style:{fontSize:13,color:c.td,marginTop:4,lineHeight:1.4},children:F.past?`${b(S.got)} came in, ${b(S.paid)} went out`
      :`${b(F.nowBal)} ${F.cur?"now":"at the start"}${F.inLeft>0?` + ${b(F.inLeft)} coming`:""} − ${b(F.outLeft)} to pay${F.flexCash>0?` − ${b(F.flexCash)} daily spending`:""}`})]})};
// Balance line: solid for days that happened, dotted for what is expected. Touch it to read any day.
function PlnBalChart({F,cur}){
  const D=F.days.map((x,i)=>F.cur&&i===F.i0?{...x,bal:F.nowBal}:x),n=D.length,W=320,H=130,[at,sAt]=useState(null),ref=useRef(null);if(!n)return null;
  const vals=[...(F.start!=null?[F.start]:[]),...D.map(x=>x.bal)],hi=Math.max(...vals,0),lo=Math.min(...vals,0),sp=hi-lo||1,X=i=>n>1?i/(n-1)*W:0,Y=v=>8+(1-(v-lo)/sp)*(H-16);
  const P=(a,b)=>D.slice(a,b).map((x,i)=>`${i?"L":"M"}${X(a+i).toFixed(1)},${Y(x.bal).toFixed(1)}`).join(""),i0=F.past?n-1:F.cur?F.i0:-1,sel=at!=null?Math.min(n-1,at):Math.max(0,i0),x=D[sel],px=X(sel)/W*100;
  const pick=e=>{const r=ref.current.getBoundingClientRect();sAt(Math.max(0,Math.min(n-1,Math.round((e.clientX-r.left)/r.width*(n-1)))))},col=v=>v<0?c.ro:c.ac;
  const lab=(sel===F.i0&&F.cur?"Today":plnD(x.ts))+" "+fm(Math.round(x.bal),cur);
  return plnCard([o("div",{key:"g",style:{position:"relative",paddingTop:26},children:[
    t("div",{"data-pln":"m-lab",style:{position:"absolute",top:0,left:px<30?0:px>70?"auto":px+"%",right:px>70?0:"auto",transform:px>=30&&px<=70?"translateX(-50%)":"none",fontSize:13,fontWeight:600,color:c.tx,whiteSpace:"nowrap"},children:lab}),
    o("div",{ref,role:"img","aria-label":`Balance for each day. ${lab}. Ends at ${fm(Math.round(D[n-1].bal),cur)}`,onPointerDown:pick,onPointerMove:e=>{if(e.buttons||e.pointerType==="mouse")pick(e)},onPointerLeave:()=>sAt(null),style:{position:"relative",height:H,touchAction:"pan-y"},children:[
      o("svg",{viewBox:`0 0 ${W} ${H}`,preserveAspectRatio:"none",style:{width:"100%",height:"100%",display:"block",overflow:"visible"},children:[
        t("defs",{children:o("linearGradient",{id:"plnMG",x1:0,y1:0,x2:0,y2:1,children:[t("stop",{offset:"0%",stopColor:c.ac,stopOpacity:.28}),t("stop",{offset:"100%",stopColor:c.ac,stopOpacity:.02})]})}),
        t("path",{d:P(0,n)+`L${W},${Y(Math.max(lo,0))}L0,${Y(Math.max(lo,0))}Z`,fill:"url(#plnMG)"}),lo<0&&t("line",{x1:0,x2:W,y1:Y(0),y2:Y(0),stroke:c.ro,strokeWidth:1,strokeDasharray:"3 4",vectorEffect:"non-scaling-stroke"}),
        i0>0&&t("path",{d:P(0,i0+1),fill:"none",stroke:c.ac,strokeWidth:2.5,strokeLinejoin:"round",vectorEffect:"non-scaling-stroke"}),
        i0<n-1&&t("path",{d:P(Math.max(0,i0),n),fill:"none",stroke:c.ac,strokeWidth:2.5,strokeDasharray:"1 5",strokeLinecap:"round",vectorEffect:"non-scaling-stroke"}),
        at!=null&&t("line",{x1:X(sel),x2:X(sel),y1:0,y2:H,stroke:c.tm,strokeWidth:1,vectorEffect:"non-scaling-stroke"})]}),
      t("i",{style:{position:"absolute",left:px+"%",top:Y(x.bal),width:12,height:12,borderRadius:99,background:col(x.bal),border:`2px solid ${c.sfg}`,transform:"translate(-50%,-50%)",boxSizing:"border-box"}})]}),
    o("div",{className:"f jb",style:{fontSize:12,color:c.tm,marginTop:8,position:"relative"},children:[t("span",{children:new Date(D[0].ts).getDate()}),
      F.cur&&F.i0>n*.12&&F.i0<n*.88&&t("span",{style:{position:"absolute",left:X(F.i0)/W*100+"%",transform:"translateX(-50%)"},children:new Date(D[F.i0].ts).getDate()}),t("span",{children:new Date(D[n-1].ts).getDate()})]})]})],{padding:"14px 16px 12px",marginTop:12},{"data-pln":"m-graph"});
}
// What a planned entry does when you tap it or its button. Used by Live and Month.
const plnRowGo=(U,r)=>r.kind==="emi"?U.open({kind:"loan",raw:r.src.L}):r.kind==="card"?U.open({pay:"card",raw:r.src}):r.kind==="rec"&&r.src.r?U.open({kind:"rec",raw:r.src.r}):r.kind==="bill"?U.open({kind:"bill",raw:r.src})
  :r.kind==="sip"?U.open({kind:"inv",raw:r.src}):r.kind==="sav"&&!r.item?U.open({kind:"plan",raw:r.src}):r.exp?U.open({kind:"inc"}):U.open({kind:"row",raw:r});
const plnRowBtn=(data,persist,U,r)=>{const dn=plnCanDone(r)&&!r.auto,pay=r.kind==="emi"||(r.kind==="card"&&!r.est);
  return(dn||pay)&&plnBtn(pay?"Pay":r.cash>0?"Got it":"Done",()=>{if(r.kind==="emi")return U.open({kind:"loan",raw:r.src.L,ctx:{pay:true}});if(pay)return plnRowGo(U,r);const p=plnDone(data,r);if(p)persist(p)},true)};
function PlnDue({r,data,persist,U,last,leaves}){
  const D=new Date(r.ts),cur=data.currency,done=r.state==="done",btn=r.state==="due"&&plnRowBtn(data,persist,U,r);
  return o("div",{"data-due":r.kind,className:"f ia",style:{gap:11,minHeight:66,borderBottom:last?"none":`1px solid ${c.brs}`},children:[
    o("div",{style:{width:32,flexShrink:0,textAlign:"center"},children:[t("div",{style:{fontSize:12,color:r.late?c.co:c.tm},children:D.toLocaleDateString("en-GB",{weekday:"short"})}),t("div",{style:plnNf(15,{fontWeight:700,color:r.late?c.co:c.tx}),children:D.getDate()})]}),
    o("button",{onClick:()=>r.e&&done?U.open({kind:r.e.type==="income"?"inc":"tx",raw:r.e}):plnRowGo(U,r),"aria-label":"Open "+r.name,className:"f ia f1 minw0 tl act98 tr",
      style:{gap:11,background:"none",border:"none",padding:"9px 0",color:c.tx},children:[t(PlnIcon,{v:plnIconOf(data,r.key,r.em,r.def),size:38}),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:500},children:r.name}),
        t("div",{className:"tru",style:{fontSize:13,color:r.late?c.co:c.tm},children:[r.late&&"Late",leaves&&r.kind==="rec"?null:leaves&&r.kind==="emi"?"EMI":r.sub||"Planned",
        leaves&&r.after!=null&&"leaves "+plnShort(Math.round(r.after),cur)].filter(Boolean).join(" · ").replace(/^l/,"L")})]})]}),
    o("div",{style:{textAlign:"right",flexShrink:0,display:"grid",gap:5,justifyItems:"end",padding:"8px 0"},children:[t("span",{style:plnNf(15,{color:r.cash>0?c.mt:c.tx}),children:(r.cash>0?"+":"")+plnShort(r.amount,cur)}),
      done?plnTag("Done",c.mt):r.state==="skipped"?plnTag("Skipped",c.tm):btn||plnTag(r.auto?"Adds itself":"Expected",c.tm)]})]});
}
function PlnCal({S,data,persist,U}){
  const F=S.F,cur=data.currency,today=plnDay0(Date.now()),[day,sDay]=useState(()=>F.cur?today:F.days[0].ts),by={},E=(data.expenses||[]).filter(e=>!e.archived&&e.date>=S.from&&e.date<S.to&&["expense","income"].includes(e.type));
  for(const e of E)if(e.type==="expense"){const k=plnDay0(e.date);by[k]=(by[k]||0)+netAmt(e)}
  const top=Object.values(by).sort((a,b)=>a-b),mx=top.length?top[Math.floor((top.length-1)*.85)]:0,on=k=>F.rows.filter(r=>r.state!=="skipped"&&plnDay0(r.ts)===k),pad=(new Date(S.from).getDay()+6)%7;
  const R=F.rows.filter(r=>plnDay0(r.ts)===day),ids=new Set(R.map(r=>r.e&&r.e.id)),X=E.filter(e=>plnDay0(e.date)===day&&!ids.has(e.id)).sort((a,b)=>b.date-a.date),spent=by[day]||0,left=(F.days.find(x=>x.ts===day)||{}).bal;
  return o("div",{"data-pln":"m-cal",children:[o("div",{className:"g",style:{gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:5,marginTop:14},children:[
      ...["M","T","W","T","F","S","S"].map((x,i)=>t("div",{key:"h"+i,style:{textAlign:"center",fontSize:12,color:c.tm,paddingBottom:2},children:x})),...Array.from({length:pad},(_,i)=>t("i",{key:"p"+i})),
      ...F.days.map(x=>{const v=by[x.ts]||0,D=on(x.ts),n=new Date(x.ts).getDate(),a=v>0?.14+.5*Math.min(1,Math.sqrt(v/(mx||v))):0,sel=x.ts===day;
        return o("button",{key:x.ts,"data-day":n,"aria-pressed":sel,"aria-label":`${plnD(x.ts)}${v?`, spent ${fm(Math.round(v),cur)}`:""}${D.length?`, ${D.length} planned`:""}`,onClick:()=>sDay(x.ts),className:"act95 tr",
          style:{height:48,borderRadius:12,padding:"7px 0 0",textAlign:"center",background:v>0?`color-mix(in srgb,${c.co} ${Math.round(a*100)}%,${c.sfg})`:c.sfg,color:c.tx,
            border:`2px solid ${sel?c.ac:x.ts===today?c.tm:"transparent"}`,fontSize:13,fontWeight:x.ts===today?700:500,boxSizing:"border-box"},
          children:[t("div",{children:n}),t("div",{className:"f jc",style:{gap:3,height:6,marginTop:4},children:D.slice(0,3).map(r=>t("i",{key:r.id,style:{width:6,height:6,borderRadius:9,background:plnTint(plnIconOf(data,r.key,null,r.def).col),boxShadow:`0 0 0 1px ${c.sfg}`}}))})]})})]}),
    t("div",{style:{fontSize:13,color:c.tm,margin:"10px 2px 0"},children:"Redder = more spent · dots = planned items"}),
    plnHead(new Date(day).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}),
      t("button",{onClick:()=>U.open({add:true,day}),className:"act95 tr",style:{background:"none",border:"none",color:c.ac,fontSize:13,fontWeight:600,minHeight:36,flexShrink:0,padding:"0 2px"},children:"+ Add on this day"})),
    t("div",{style:{fontSize:13,color:c.td,margin:"-4px 2px 10px"},children:[spent>0?`${fm(Math.round(spent),cur)} spent`:null,left!=null?`${day>today?"About ":""}${fm(Math.round(left),cur)} at the end of the day`:null].filter(Boolean).join(" · ")}),
    R.length+X.length?plnCard([...R.map((r,i)=>t(PlnDue,{key:r.id,r,data,persist,U,last:i===R.length-1&&!X.length})),...X.map((e,i)=>{const ct=co(e.category)||{};
      return plaLine({key:e.id,attr:{"data-ent":"1"},v:plnIconOf(data,"cat:"+e.category,ct.emoji,e.type==="income"?"@income":"@exp"),a:e.merchant||ct.label||"Entry",b:ct.label,last:i===X.length-1,onClick:()=>U.open({kind:e.type==="income"?"inc":"tx",raw:e}),
        right:t("span",{style:plnNf(15,{color:e.type==="income"?c.mt:c.tx}),children:(e.type==="income"?"+":"")+plnShort(e.amount,cur)})})})]):plnCard([t("div",{key:"e",children:plaSay(day>today?"Nothing planned.":"Nothing on this day.",{textAlign:"center"})})])]});
}
function PlnMonth({S,data,persist,U}){
  const F=S.F,cur=data.currency,[v,sV0]=useState(_plnMV),sV=x=>{_plnMV=x;sV0(x)},[all,sAll]=useState(false),b=x=>plnShort(Math.round(x),cur),L=F.due,show=all?L:L.slice(0,8);
  const st=F.past?[["Came in",b(S.got)],["Went out",b(S.paid)],["Saved",b(S.G.sav.paid+S.G.sip.paid)]]:[["Safe per day",b(F.perDay)],["Still to pay",b(F.outLeft)],["Days left",String(F.daysLeft)]];
  return o("div",{"data-pln":"month",children:[plnMonHero(S,cur),
    t("div",{style:{width:230,maxWidth:"100%",marginTop:12},children:t(PlnSeg,{v,onPick:sV,items:[["graph","Graph",t(PLN_IC.pulse.I,{size:16})],["cal","Calendar",t(PLN_IC.cal.I,{size:16})]]})}),
    v==="cal"?t(PlnCal,{key:S.from,S,data,persist,U}):o(Fragment,{children:[t(PlnBalChart,{key:S.from,F,cur}),plnStats(st),
      !F.past&&plnHead("Coming up"),!F.past&&(L.length?plnCard(show.map((r,i)=>t(PlnDue,{key:r.id,r,data,persist,U,leaves:true,last:i===show.length-1}))):plnCard([t("div",{key:"e",children:plaSay("Nothing left to pay this month.",{textAlign:"center"})})])),
      !all&&L.length>8&&t("div",{style:{textAlign:"center",marginTop:12},children:plnBtn(`Show all ${L.length}`,()=>sAll(true))})]})]});
}
const plnStats=(L,mt=12)=>t("div",{className:"g",style:{gridTemplateColumns:`repeat(${L.length},minmax(0,1fr))`,gap:8,marginTop:mt},
  children:L.map(([l,x,col])=>plnCard([t("div",{key:"a",style:{fontSize:12,color:c.tm},children:l}),t("div",{key:"b",className:"tru",style:plnNf(17,{fontWeight:700,marginTop:3,color:col||c.tx}),children:x})],
  {padding:"11px 13px"},{key:l,"data-stat":l}))});

// ---- Sheet ----
const plnLineEntries=(d,bm,id,from,to)=>{const lm=plEmiLineOf(d.loanTracker);return(d.expenses||[]).filter(e=>e.type==="expense"&&!e.archived&&e.date>=from&&e.date<to&&plLineKey(bm,e.source==="loan_emi"&&lm[e.loanId]?"@line:"+lm[e.loanId]:e.category)===id)};
const plnCell=(n,cu)=>Math.abs(n)>=1e5?plnShort(n,cu).replace(cu,""):Math.round(n).toLocaleString(numLoc(cu));
function PlnTable({S,data,persist,U}){
  const cur=data.currency,F=S.F,A=useMemo(()=>plnLines(data,F).rows,[data,F]),L0=A.filter(l=>l.used),off=A.filter(l=>!l.used&&l.id!=="__other"),[ed,sEd]=useState(null),[op,sOp]=useState(null),[more,sMore]=useState(false),[so,sSo]=useState(null);
  const L=so?[...L0].sort((a,b)=>(so.up?1:-1)*(a[so.k]-b[so.k])):L0,sum=k=>L0.reduce((s,l)=>s+l[k],0),pl=sum("plan"),sp=sum("spent"),n=x=>plnCell(x,cur),empty=L0.filter(l=>!(l.plan>0)&&l.usual>0&&l.id!=="__other");
  const save=l=>{const v=plnNum(ed.v,0);sEd(null);if(v!==l.plan)persist(PLN_KIND.line(data,l,{S}).save({amount:ed.v}))},cell=(x,m,k)=>t("div",{key:k,style:{textAlign:"right",fontFamily:"var(--nf)",fontSize:13,color:c.tx,...m},children:x});
  const grid={display:"grid",gridTemplateColumns:"minmax(0,1fr) repeat(4,46px)",gap:6,alignItems:"center"},lin=`1px solid ${c.brs}`,row=l=>{const e=ed&&ed.id===l.id;
    return o("div",{key:l.id,"data-line":l.id,style:{...grid,minHeight:48,borderBottom:lin},children:[
      o("button",{onClick:()=>sOp(l.id),"aria-label":"Open "+l.label,className:"f ia tl act98 tr minw0",style:{gap:7,minHeight:44,background:"none",border:"none",padding:0,color:c.tx,fontSize:13},
        children:[t("span",{style:{flexShrink:0,display:"flex"},children:plnIcEl(l.ic,17)}),t("span",{style:{minWidth:0,overflowWrap:"anywhere",lineHeight:1.25},children:l.label})]}),
      l.id==="__other"?cell(l.plan?n(l.plan):"–",{color:l.plan?c.tx:c.tm},"p"):e?t("input",
        {key:"p",autoFocus:true,value:ed.v,inputMode:"decimal","aria-label":"Plan for "+l.label,onChange:x=>sEd({id:l.id,v:savNum(x.target.value)}),onBlur:()=>save(l),
        onKeyDown:x=>{if(x.key==="Enter")x.target.blur();if(x.key==="Escape"){x.stopPropagation();sEd(null)}},
          style:{width:"100%",boxSizing:"border-box",height:36,textAlign:"right",border:`1.5px solid ${c.ac}`,borderRadius:8,background:c.sf2,color:c.tx,fontFamily:"var(--nf)",fontSize:16,padding:"0 4px"}})
        :t("button",{key:"p","data-plan":l.id,onClick:()=>sEd({id:l.id,v:l.plan?String(l.plan):""}),"aria-label":`Plan for ${l.label}, ${l.plan||"none"}`,className:"act95 tr",
          style:{minHeight:44,background:"none",border:"none",padding:0,textAlign:"right",fontFamily:"var(--nf)",fontSize:13,color:c.ac,fontWeight:600},children:l.plan?n(l.plan):"Set"}),
      cell(n(l.spent),{color:l.status==="over"?c.co:l.status==="fast"?c.gd:c.tx},"s"),cell(l.plan?n(l.left):"–",{color:l.plan&&l.left<0?c.co:c.tx},"l"),cell(n(l.usual),{color:c.tm},"u")]})};
  const hd=(k,l)=>t("button",{key:k,onClick:()=>sSo(s=>s&&s.k===k?(s.up?null:{k,up:1}):{k}),"aria-label":"Sort by "+l.toLowerCase(),className:"tr",
    style:{minHeight:44,background:"none",border:"none",padding:0,textAlign:"right",fontSize:12,color:so&&so.k===k?c.tx:c.tm},children:l+(so&&so.k===k?(so.up?" ↑":" ↓"):"")});
  const ol=op&&A.find(l=>l.id===op);
  return o("div",{"data-pln":"sheet",children:[plnStats([["Planned",plnShort(pl,cur)],["Spent",plnShort(sp,cur)],["Left",plnShort(pl-sp,cur),pl-sp<0?c.co:null]],0),t("div",{style:{height:12}}),
    plnCard([o("div",{key:"h",style:{...grid,borderBottom:lin},children:[t("div",{key:"i",style:{fontSize:12,color:c.tm},children:"Item"}),hd("plan","Plan"),hd("spent","Spent"),hd("left","Left"),hd("usual","Usual")]}),...L.map(row),...(more?off.map(row):[]),
      o("div",{key:"t","data-line":"total",style:{...grid,minHeight:48},
        children:[t("div",{key:"i",style:{fontSize:13,fontWeight:700},children:"Total"}),...["plan","spent"].map(k=>cell(n(sum(k)),{fontWeight:700,fontSize:12},k)),cell(n(pl-sp),{fontWeight:700,fontSize:12,color:pl-sp<0?c.co:c.tx},"left"),
        cell(n(sum("usual")),{fontWeight:700,fontSize:12},"usual")]})],{padding:"0 12px"}),
    t("div",{style:{fontSize:13,color:c.tm,margin:"12px 2px 0",lineHeight:1.45},children:"Usual = your average over the last 3 months. Tap a plan amount to type a new one. Tap an item to see more."}),
    o("div",{className:"f fw",style:{gap:8,marginTop:12},children:[off.length>0&&!more&&plnBtn("+ Plan another item",()=>sMore(true)),
      empty.length>0&&plnBtn(`Plan the usual for ${empty.length} empty`,()=>persist(plnMonthPatch(data,S.C.mk,()=>({lines:{...S.C.cats,...Object.fromEntries(empty.map(l=>[l.id,l.usual]))},cats:undefined}))))]}),
    ol&&t(PlnLineSheet,{l:ol,S,data,persist,U,onClose:()=>sOp(null)})]});
}
function PlnLineSheet({l,S,data,persist,U,onClose}){
  const cur=data.currency,m=x=>fm(Math.round(x),cur),F=S.F,bm=S.C.bm,[pick,sPick]=useState(5);
  const H=useMemo(()=>Array.from({length:6},(_,i)=>{const f=new Date(S.from),e=new Date(S.from);f.setMonth(f.getMonth()-5+i);e.setMonth(e.getMonth()-4+i);const a=f.getTime(),z=i===5?S.to:e.getTime(),L=plnLineEntries(data,bm,l.id,a,z);
    return{a,L,v:_r2(L.reduce((s,x)=>s+netAmt(x),0)),n:f.toLocaleDateString("en-GB",{month:"short"})}}),[data,l.id,S.from]);
  const mx=Math.max(...H.map(x=>x.v),l.plan,1),P=PLN_ST[l.status],col=plnTint(l.ic.col),run=F.cur&&F.i0>=3?l.fixed+l.due+Math.max(0,l.spent-l.fixed)/(F.i0+1)*F.n:null,ov=run!=null&&l.plan>0?run-l.plan:0,E=[...H[pick].L].sort((a,b)=>b.date-a.date);
  const catId=(ceAll().find(x=>bm.lineOf[x.id]===l.id)||{}).id||"",
    note=(a,b)=>o("div",{style:{border:`1px solid ${c.brs}`,borderRadius:14,padding:"11px 14px",marginTop:8},
    children:[t("div",{style:{fontSize:15,fontWeight:600},children:a}),t("div",{style:{fontSize:13,color:c.td,marginTop:2},children:b})]});
  return t(Sht,{onClose,footer:o("div",{className:"f",style:{gap:10},
    children:[l.id!=="__other"&&t("button",{onClick:()=>{onClose();U.open({kind:"line",raw:l})},className:"act98 tr",
    style:{padding:"15px 18px",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:c.sf2,color:c.tx},children:"Change plan"}),
      t("button",{onClick:()=>{onClose();U.open({kind:"tx",ctx:{cat:catId}})},className:"f1 act98 tr",style:{padding:"15px 0",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:c.ac,color:c.onAc||fgOn(c.ac)},children:"Add an expense"})]}),
    children:o("div",{"data-pln":"line-sheet",children:[o("div",
      {className:"f ia",style:{gap:12},children:[t(PlnIcon,{v:l.ic,size:46}),t("div",{className:"f1 minw0",style:{fontFamily:c.hf,fontSize:22,fontWeight:700,lineHeight:1.2},children:l.label}),
      t("div",{style:{flexShrink:0},children:plnTag(P[0],plnTint(P[1]))})]}),
      plnStats([["Plan",l.plan?plnShort(l.plan,cur):"None"],["Spent",plnShort(l.spent,cur)],["Left",l.plan?plnShort(l.left,cur):"–",l.plan&&l.left<0?c.co:null]]),
      o("div",{className:"f jb",style:{fontSize:13,color:c.td,margin:"18px 0 8px"},children:[t("span",{children:"Last 6 months"}),t("span",{"data-pln":"bar-val",style:{color:c.tx,fontWeight:600},children:`${H[pick].n} ${m(H[pick].v)}`})]}),
      o("div",{style:{position:"relative"},children:[t("div",{className:"f",style:{gap:12,height:110,alignItems:"flex-end"},children:H.map((x,i)=>t("button",{key:i,"data-bar":i,"aria-label":`${x.n} ${m(x.v)}`,"aria-pressed":pick===i,onClick:()=>sPick(i),className:"f1 tr",
          style:{height:"100%",display:"flex",alignItems:"flex-end",background:"none",border:"none",padding:0},
            children:t("i",{style:{width:"100%",height:x.v>0?Math.max(4,x.v/mx*100)+"%":2,borderRadius:"4px 4px 0 0",background:i===5?col:c.tm,opacity:i===5?1:pick===i?.7:.4,outline:pick===i?`2px solid ${c.tm}`:"none",
            outlineOffset:2}})}))}),
        l.plan>0&&t("i",{style:{position:"absolute",left:0,right:0,bottom:l.plan/mx*110,borderTop:`2px dashed ${c.ac}`,pointerEvents:"none"}})]}),
      t("div",{className:"f",style:{gap:12,marginTop:6},children:H.map((x,i)=>t("div",{key:i,className:"f1",style:{textAlign:"center",fontSize:12,color:i===pick?c.tx:c.tm},children:x.n}))}),
      l.plan>0&&t("div",{style:{fontSize:13,color:c.tm,marginTop:10},children:`Dashed line = your ${m(l.plan)} plan`}),
      l.plan>0&&F.cur&&note(l.left<0?`${m(-l.left)} over the plan`:`${Math.round(l.pct*100)}% used with ${F.daysLeft} ${F.daysLeft===1?"day":"days"} left`,
        l.left<0?"Move some from another item, or change the plan":l.due>0?`${m(l.due)} of the rest is already due. ${l.perDay>0?`${m(l.perDay)} a day keeps you inside the plan`:""}`:l.left>0?`${m(l.perDay)} a day keeps you inside the plan`:"Nothing left to spend"),
      run!=null&&l.spent>l.fixed&&note(`At this speed: ${m(run)} by month end`,l.plan>0?ov>=1?`${m(ov)} over the plan`:`${m(-ov)} under the plan`:l.usual?`Usual is ${m(l.usual)}`:"No plan set"),
      E.length>0&&plnHead(`Entries in ${H[pick].n}`),E.length>0&&plnCard(E.slice(0,
        8).map((e,i)=>plaLine({key:e.id,v:l.ic,a:e.merchant||(co(e.category)||{}).label||"Expense",b:plnD(e.date),last:i===Math.min(8,E.length)-1,onClick:()=>{onClose();U.open({kind:"tx",raw:e})},
        right:t("span",{style:plnNf(15),children:m(netAmt(e))})})),{background:c.sf2,boxShadow:"none"}),
      E.length>8&&t("div",{style:{fontSize:13,color:c.tm,marginTop:8},children:`${E.length-8} more`})]})});
}

// ---- notes on the whiteboard ----
const PLN_NC=[["Y","#FFF4C2"],["G","#DDF5E3"],["B","#DCE8FF"],["R","#FFE0E0"],["P","#F0E2FF"]];
const plnNotes=d=>((((d||{}).calculators||{}).planner||{}).notes)||[];
const plnNotePut=(d,n)=>plnPL(d,{notes:plnNotes(d).some(x=>x.id===n.id)?plnNotes(d).map(x=>x.id===n.id?n:x):[...plnNotes(d),n]});
const plnNoteDel=(d,id)=>plnPL(d,{notes:plnNotes(d).filter(x=>x.id!==id)});
const plnNoteNew=text=>({id:"nt_"+uid(),text,col:"Y",at:Date.now()});
function PlnNoteSheet({note,data,persist,onClose}){
  const[v,sV]=useState(note||plnNoteNew("")),ok=v.text.trim();
  return t(Sht,{onClose,footer:o("div",{className:"f",style:{gap:10},
    children:[note&&t("button",{onClick:()=>{persist(plnNoteDel(data,note.id));onClose()},className:"act98 tr",style:{padding:"15px 20px",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:c.sf2,color:c.ro},
    children:"Delete"}),
      t("button",{disabled:!ok,onClick:()=>{persist(plnNotePut(data,{...v,text:v.text.trim(),at:Date.now()}));onClose()},className:"f1 act98 tr",
        style:{padding:"15px 0",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:ok?c.ac:c.sf2,color:ok?c.onAc||fgOn(c.ac):c.tm},children:"Save note"})]}),
    children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,marginBottom:12},children:note?"Edit note":"New note"}),
      t("textarea",{value:v.text,rows:4,maxLength:400,"aria-label":"Note",autoFocus:!note,placeholder:"Ask the bank about the car loan",onChange:e=>sV({...v,text:e.target.value}),style:{...savInp(),padding:"12px 14px",resize:"vertical",lineHeight:1.45,fontFamily:"inherit"}}),savLab("Colour"),
      t("div",{className:"f",style:{gap:10},children:PLN_NC.map(([k,bg],i)=>t("button",
        {key:k,"aria-label":["Yellow","Green","Blue","Red","Purple"][i],"aria-pressed":v.col===k,onClick:()=>sV({...v,col:k}),className:"act90 tr",
        style:{width:44,height:44,borderRadius:12,background:bg,border:`3px solid ${v.col===k?c.ac:"transparent"}`}}))})]})});
}

// === PLANNER: DASHBOARD WHITEBOARD ===
// The whole month on one printed whiteboard (silver frame, grey corners, hanging rings), upright or sideways.
// The board is always white, so its colours are fixed and don't follow the theme.
const PB={G:"#15803D",R:"#C62828",Y:"#A15C00",B:"#1D4ED8",P:"#7E22CE",O:"#B4460F",I:"#1F2430",D:"#5F6675",L:"#E6E8EF"};
const PB_COL={income:"G",bills:"Y",expenses:"O",recurring:"P",loans:"B",savings:"G",cards:"R",lending:"Y",accounts:"B",goals:"P",budget:"Y",investments:"G",groceries:"O",once:"B",payslips:"B",categories:"P"};
const PB_PART={rec:"P",emi:"B",daily:"O",sav:"G",card:"R",bill:"Y",ue:"I",sip:"D"};
const pbCorner=(p,r)=>o("svg",{key:"c"+r,viewBox:"0 0 34 34","aria-hidden":true,style:{position:"absolute",width:34,height:34,zIndex:1,transform:`rotate(${r}deg)`,...p},children:[
  t("path",{d:"M0,12 Q0,0 12,0 H34 V12 L25,12 L12,25 V34 H0Z",fill:"#8E96A3"}),t("path",{d:"M1,12 Q1,1 12,1 H33",stroke:"#B9C0CB",strokeWidth:2,fill:"none"})]});
const pbRing=(p,k)=>o("svg",{key:k,viewBox:"0 0 20 26","aria-hidden":true,style:{position:"absolute",top:-22,width:20,height:26,zIndex:1,...p},children:[t("path",{d:"M2,10 A8,8 0 0 1 18,10",fill:"none",stroke:"#8A8F99",strokeWidth:2}),t("rect",{x:3.5,y:9,width:13,height:16,rx:2,fill:"#A9ACBE"})]});
function PbFrame({children,pad,scRef,foot,wd,z}){
  return o("div",{style:{position:"absolute",left:pad[3],right:pad[1],top:pad[0],bottom:pad[2],boxSizing:"border-box",border:"11px solid #D5D8DD",borderRadius:12,
    background:"linear-gradient(140deg,#FDFDFF,#F4F5FD 45%,#FBFBFF)",boxShadow:"0 8px 18px #0003,0 0 0 1px #AAB0BA,inset 0 0 0 1px #AEB3BD,inset 0 2px 7px #0002"},children:[
    pbCorner({left:-13,top:-13},0),pbCorner({right:-13,top:-13},90),pbCorner({right:-13,bottom:-13},180),pbCorner({left:-13,bottom:-13},270),pbRing({left:"24%"},"r1"),pbRing({right:"24%"},"r2"),
    t("div",{ref:scRef,"data-pln":"board-in",className:"oy",style:{position:"absolute",inset:0,overflowX:"auto",boxSizing:"border-box",overscrollBehavior:"contain",WebkitOverflowScrolling:"touch",touchAction:"pan-x pan-y"},
      children:t("div",{"data-pln":"board-z",style:{width:wd,zoom:z,padding:`16px 8px ${Math.round(68/z)}px`,boxSizing:"border-box"},children})}),foot]});
}
const pbBtn=(l,el,f)=>t("button",{onClick:f,"aria-label":l,className:"act90 tr f ia jc",style:{width:40,height:40,borderRadius:10,border:"1.5px solid #C9CEDA",background:"#fff",color:PB.I,flexShrink:0,padding:0},children:el});
// tail = the part that must stay readable when the name is cut short (a date or a tick).
const pbLine=(a,b,col,k,tail)=>o("div",{key:k,className:"f jb",style:{gap:6,fontSize:12,lineHeight:"16px",padding:"5px 9px",borderTop:k?`1px solid ${PB.L}`:"none",color:col||PB.I,fontWeight:col?600:400},
  children:[o("span",{className:"f minw0 f1",children:[t("span",{className:"tru",children:a}),tail&&t("span",{style:{flexShrink:0,whiteSpace:"pre"},children:tail})]}),
  t("b",{style:{fontWeight:600,flexShrink:0},children:b})]});
// What each box shows: [total, lines [[text, amount, colour]], done %].
function pbBox(k,d,S){
  const cu=d.currency,G=S.G,m=x=>fm(Math.round(x),cu),sh=x=>plnShort(x,cu),day=ts=>plnOrd(new Date(ts).getDate()),pct=g=>g.total>0?g.paid/g.total*100:null,t0=plnDay0(Date.now());
  const st=r=>[r.name.replace(/ (EMI|bill)$/,""),m(r.amount),r.state==="due"&&r.ts<plnAddDays(t0,3)&&!r.auto?PB.R:null,r.state==="done"?" ✓":", "+day(r.ts)],by=(a,b)=>(a.state==="done"?1:0)-(b.state==="done"?1:0)||b.amount-a.amount;
  const plan=(g,none)=>[m(g.total),g.n?pbTop([...g.rows].sort(by).map(st),g.rows.length,4):[[none,""]],pct(g)];
  if(k==="income"){const due=G.income.rows.filter(r=>r.state==="due").map(r=>[r.name,m(r.amount),null,", "+day(r.ts)]),by1={};for(const e of S.incs){const n=(co(e.category)||{}).label||"Other";by1[n]=(by1[n]||0)+(+e.amount||0)}
    const L=[...Object.entries(by1).sort((a,b)=>b[1]-a[1]).map(([n,v])=>[n,m(v),null," ✓"]),...due];return[m(S.inc),L.length?pbTop(L,L.length,4):[["Nothing yet",""]],null]}
  if(k==="expenses")return[m(S.daily.spent),S.daily.cats.length?pbTop(S.daily.cats.map(x=>[(co(x.id)||{}).label||"Other",m(x.total)]),S.daily.cats.length,4):[["Nothing spent",""]],S.daily.plan>0?S.daily.spent/S.daily.plan*100:null];
  if(k==="recurring")return plan(G.rec,"Nothing this month");
  if(k==="bills")return plan(G.bill,"No bills");
  if(k==="loans"){const p=plan(G.emi,"No EMIs"),w=plnOwe(d);return[p[0],w>0?[...p[1].slice(0,3),["Still owed",sh(w)]]:p[1],p[2]]}
  if(k==="cards"){const nx=(d.cards||[]).reduce((s,x)=>{try{return s+(x.type==="credit"?cc(x,d.expenses||[]).currentSpend||0:0)}catch(e){return s}},0),p=plan(G.card,"Nothing due");return[p[0],nx>0&&S.F.cur?[...p[1].slice(0,3),["Next bill",m(nx)]]:p[1],p[2]]}
  if(k==="savings"){const pots=(d.savingsPots||[]).map(p=>[p.name,savPotBal(p,d.expenses)]).sort((a,b)=>b[1]-a[1]).slice(0,3),nx=G.sav.next;
    return[m(G.sav.total),[...pots.map(([n,v])=>[n,sh(v)]),...(nx?[["To come, "+day(nx.ts),m(G.sav.left)]]:[]),...(!pots.length&&!nx?[["No pots yet",""]]:[])],pct(G.sav)]}
  if(k==="lending"){const L=(d.ledger||[]).map(p=>[p.name,ledBal(p)]).filter(x=>x[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
    return[sh(L.reduce((s,x)=>s+x[1],0)),L.length?pbTop(L.map(([n,b])=>b>0?[n,sh(b),null," owes you"]:["You owe "+n,sh(-b),PB.R]),L.length,4):[["All settled",""]],null]}
  const X=PLN_SEC[k],R=X.rows(d,S).filter(r=>r.used!==false);
  return[X.num(d,S),R.length?pbTop([...R].sort((a,b)=>(b.amount||0)-(a.amount||0)).map(r=>[r.name,r.amount!=null?sh(r.amount):""]),R.length,4):[["Nothing yet",""]],null];
}
const pbTop=(L,n,max)=>n>max?[...L.slice(0,max-1),[`${n-max+1} more`,"›"]]:L;
// Zoom of the whiteboard, kept on this phone. With larger text it starts smaller, so names and amounts are not cut. Below 100% the boxes get more room side by side; above it the board can be dragged around.
const PB_Z=[.4,2.4],pbZGet=fz=>{const z0=fz>1?Math.floor(100/fz)/100:1;try{const z=+localStorage.getItem("etp-board-zoom");return z>=PB_Z[0]&&z<=PB_Z[1]?z:z0}catch(e){return z0}};
function PlnBoard({S,data,persist,U,lab,onClose,onArrange}){
  const d=data,cu=d.currency,F=S.F,[box,sBox]=useState(null),[nt,sNt]=useState(null),[turn,sTurn]=useState(false),[sz,sSz]=useState([0,0]),scRef=useRef(null),wRef=useRef(null);
  const fz=gFZ(d)||1,[z,sZ0]=useState(()=>pbZGet(fz)),[fit,sFit]=useState(false),[iw,sIw]=useState(0),zNow=useRef(z);zNow.current=z;
  // Zooming keeps the middle of what you see in the middle.
  const sZ=v=>{const n=Math.round(Math.max(PB_Z[0],Math.min(PB_Z[1],v))*100)/100,e=scRef.current;if(n===zNow.current)return;const k=n/zNow.current;
    if(e)mid.current=[(e.scrollLeft+e.clientWidth/2)*k-e.clientWidth/2,k>1||e.scrollTop>4?(e.scrollTop+e.clientHeight/2)*k-e.clientHeight/2:0];zNow.current=n;sZ0(n);try{localStorage.setItem("etp-board-zoom",n)}catch(x){}},mid=useRef(null);
  React.useLayoutEffect(()=>{const e=scRef.current;if(e&&mid.current){e.scrollLeft=mid.current[0];e.scrollTop=mid.current[1];mid.current=null}},[z]);
  // Fit: smaller steps until the whole board is on the screen.
  React.useLayoutEffect(()=>{const e=scRef.current;if(!fit||!e)return;if(e.scrollHeight>e.clientHeight+1&&z>PB_Z[0])sZ(z-.04);else{e.scrollTop=0;sFit(false)}},[fit,z]);
  // Two fingers.
  useEffect(()=>{const e=scRef.current;if(!e)return;let d0=0,z0=1;const D=x=>Math.hypot(x[0].clientX-x[1].clientX,x[0].clientY-x[1].clientY);
    const a=x=>{if(x.touches.length===2){d0=D(x.touches);z0=zNow.current}},b=x=>{if(x.touches.length===2&&d0){x.preventDefault();sZ(z0*D(x.touches)/d0)}},c0=()=>{d0=0};
    e.addEventListener("touchstart",a,{passive:true});e.addEventListener("touchmove",b,{passive:false});e.addEventListener("touchend",c0);return()=>{e.removeEventListener("touchstart",a);e.removeEventListener("touchmove",b);e.removeEventListener("touchend",c0)}},[]);
  React.useLayoutEffect(()=>{const f=()=>{const e=wRef.current;if(e)sSz(s=>s[0]===e.clientWidth&&s[1]===e.clientHeight?s:[e.clientWidth,e.clientHeight])};f();window.addEventListener("resize",f);return()=>window.removeEventListener("resize",f)},[turn]);
  React.useLayoutEffect(()=>{if(scRef.current)sIw(scRef.current.clientWidth)},[sz,turn]);
  useEffect(()=>{if(scRef.current)scRef.current.scrollTop=0},[box,turn]);
  const[w,h]=sz,wide=w>h&&w>=640,side=turn&&!wide,room=iw/fz/Math.min(z,1),cols=wide||side||room>=620?4:room>=470?3:2,inl=cols===4&&room>=700,O=plnOrder(d,"board"),colr=k=>PB[PB_COL[k]||"I"],nm=k=>k==="expenses"?"Daily":PLN_SEC[k].l,m=x=>fm(Math.round(x),cu);
  const ico=(v,s)=>v.em?t("span",{style:{fontSize:s,lineHeight:1},children:v.em}):t(PLN_IC[v.ic].I,{size:s,color:"#fff"});
  const head=(k,v,tot,Tag,p)=>o(Tag||"div",{...p,className:"f ia w100"+(Tag?" tl":""),
    style:{gap:5,padding:"6px 8px",minHeight:30,background:colr(k),color:"#fff",border:"none",fontSize:13,fontWeight:700,boxSizing:"border-box"},
    children:[ico(v,15),t("span",{className:"f1 tru",children:p.t}),t("span",{style:{flexShrink:0},children:tot})]});
  const bar=(pc,col,mg)=>t("div",{style:{height:7,borderRadius:4,background:"#E3E6EE",margin:mg||"4px 9px 9px",overflow:"hidden"},children:t("div",{style:{height:"100%",width:Math.max(0,Math.min(100,pc))+"%",background:col}})});
  const card=k=>{const[tot,L,pc]=pbBox(k,d,S);return o("button",
    {key:k,"data-bbox":k,"aria-label":`${nm(k)} ${tot}`,onClick:()=>{sTurn(false);sBox(k)},className:"act98 tr",
    style:{display:"block",width:"100%",padding:0,textAlign:"left",border:`1.5px solid ${colr(k)}`,borderRadius:8,overflow:"hidden",background:"#fff",color:PB.I},children:[
    head(k,plnSecIcon(d,k),tot,null,{t:nm(k)}),...L.map(([a,b,c1,x],i)=>pbLine(a,b,c1,i,x)),pc!=null&&bar(pc,colr(k))]})};
  // Boxes go to the shortest column, in the user's order.
  const C=Array.from({length:cols},()=>({h:0,k:[]}));for(const k of O.on){const[,L,pc]=pbBox(k,d,S),i=C.reduce((b,x,j)=>x.h<C[b].h-1?j:b,0);C[i].k.push(k);C[i].h+=42+27*L.length+(pc!=null?20:0)}
  const kp=[["Month end",m(F.end),F.end<0?PB.R:PB.G],F.cur?["Now",m(F.nowBal),PB.I]:["Income",m(S.inc),PB.I],F.cur?["Spend a day",m(F.perDay),PB.B]:["Going out",m(F.past?S.paid:S.out),PB.B]];
  const went=S.parts.filter(p=>p.paid>0),wT=went.reduce((s,p)=>s+p.paid,0),Z=fz*z,frame={border:`1.5px solid ${PB.I}`,borderRadius:8,background:"#fff"};
  const title=o("div",{className:"f ia",style:{gap:8,padding:"0 4px"},
    children:[t("button",{onClick:onClose,"aria-label":"Close the dashboard",className:"act90 tr f ia jc",style:{width:32,height:40,background:"none",border:"none",color:PB.I,padding:0},children:t(CL,{size:22})}),
    o("div",{className:"f1 minw0",children:[t("b",{className:"tru",style:{display:"block",fontSize:cols===4||lab.length>9?17:22,lineHeight:"24px",fontWeight:700},children:lab}),
    F.cur&&t("div",{style:{fontSize:12,lineHeight:"14px",color:PB.G,fontWeight:600},children:"● Live"})]}),
    inl&&o("div",{className:"f",style:{gap:14,marginRight:4},children:kp.map(([a,b,x])=>o("span",{key:a,style:{fontSize:12,color:PB.D,whiteSpace:"nowrap"},children:[a+" ",t("b",{style:{fontSize:15,color:x},children:b})]}))}),
    !wide&&pbBtn(side?"Turn upright":"Turn sideways",t(PLN_IC.turn.I,{size:18}),()=>sTurn(x=>!x)),pbBtn("Arrange boxes",t(PLN_IC.sliders.I,{size:18}),()=>{sTurn(false);onArrange()}),pbBtn("Add",t(Plus,{size:19}),()=>{sTurn(false);U.open({add:true})})]});
  const over=o(Fragment,{children:[title,!inl&&t("div",{className:"g",style:{gridTemplateColumns:"1.25fr 1fr 1fr",...frame,margin:"12px 0 8px"},
    children:kp.map(([a,b,x],i)=>o("div",{key:a,className:"minw0",style:{padding:"8px 9px",borderLeft:i?"1px solid #D5D9E3":"none"},
    children:[t("div",{style:{fontSize:12,color:PB.D},children:a}),t("b",{"data-kpi":a,className:"tru",style:{display:"block",fontSize:i?15:b.length>8?17:22,color:x,lineHeight:"28px"},children:b})]}))}),
    t("div",{className:"g",style:{gridTemplateColumns:`repeat(${cols},minmax(0,1fr))`,gap:8,marginTop:inl?10:0,alignItems:"start"},children:C.map((x,i)=>t("div",{key:i,className:"g minw0",style:{gap:8},children:x.k.map(card)}))}),
    o("div",{"data-pln":"notes",style:{...frame,padding:"4px 6px 8px 10px",marginTop:8},
      children:[o("div",{className:"f ia jb",style:{fontSize:13,fontWeight:700},
      children:["Notes",t("button",{onClick:()=>{sTurn(false);sNt({})},className:"act95 tr",style:{minHeight:36,background:"none",border:"none",color:PB.B,fontSize:13,fontWeight:700,padding:"0 6px"},children:"+ Note"})]}),
      plnNotes(d).length?t("div",{className:"g",style:{gridTemplateColumns:`repeat(${cols},minmax(0,1fr))`,gap:8,paddingRight:4},children:plnNotes(d).map(n=>t("button",{key:n.id,"data-note":n.id,onClick:()=>{sTurn(false);sNt(n)},className:"tl act98 tr",
        style:{border:"1px solid #C9CEDA",borderRadius:6,background:(PLN_NC.find(x=>x[0]===n.col)||PLN_NC[0])[1],color:PB.I,fontSize:13,lineHeight:"18px",padding:"8px 9px",minHeight:44,whiteSpace:"pre-wrap",
          overflowWrap:"anywhere"},children:n.text}))}):t("div",{style:{fontSize:12,color:PB.D,paddingBottom:4},children:"Type a reminder and it stays on the board."})]}),
    wT>0&&o("div",{"data-pln":"went",style:{...frame,padding:"8px 10px",marginTop:8},children:[o("div",{className:"f jb",style:{fontSize:13,fontWeight:700},children:[t("span",{children:"Where the money went"}),t("span",{children:m(wT)})]}),
      t("div",{className:"f",style:{gap:2,height:16,margin:"8px 0"},children:went.map(p=>t("i",{key:p.k,style:{flex:p.paid,minWidth:3,background:PB[PB_PART[p.k]],borderRadius:2}}))}),
        t("div",{className:"f fw",style:{gap:"4px 12px",fontSize:12},
        children:went.map(p=>o("span",{key:p.k,children:[t("i",{style:{display:"inline-block",width:9,height:9,borderRadius:2,background:PB[PB_PART[p.k]],marginRight:5}}),`${p.l} ${Math.round(p.paid/wT*100)||"<1"}%`]}))})]})]});
  const inside=k=>{const X=PLN_SEC[k],R=X.rows(d,S),col=colr(k),[tot,,pc]=pbBox(k,d,S),groups=[];
    const grp=(id,l,v,add)=>{let g=groups.find(x=>x.id===id);if(!g)groups.push(g={id,l,v,rows:[],sum:0});g.rows.push(add);g.sum+=+add.amount||0};
    for(const r of R){if((k==="expenses"&&!plnIsDaily(r.raw))||r.used===false)continue;if(k==="expenses"||k==="groceries"){const ct=co(r.raw.category)||{};grp(r.raw.category,ct.label||"Other",plnIconOf(d,"cat:"+r.raw.category,ct.emoji,"@exp"),r)}else grp(r.grp||"all",r.grp||X.l,plnSecIcon(d,k),r)}
    if(k==="expenses")groups.sort((a,b)=>b.sum-a.sum);const add=()=>{if(X.add.length===1){const r=plnRoute(X.add[0][0]);r.go?U.onView(r.go):U.open(r)}else U.open({add:k})},x=S.daily.usual!=null&&k==="expenses"?Math.round(S.daily.spent-S.daily.usual):0,left=S.daily.plan-S.daily.spent;
    const ed=r=>r.kind==="slip"?U.onView("payslips"):U.open({kind:r.kind,raw:r.raw}),ib=(l,I,c1,f)=>t("button",{onClick:f,"aria-label":l,className:"act90 tr f ia jc",style:{width:32,height:40,background:"none",border:"none",color:c1,padding:0},children:t(I,{size:16})});
    return o("div",{"data-pln":"board-"+k,children:[o("div",{className:"f ia",style:{gap:6,padding:"0 4px"},
      children:[t("button",{onClick:()=>sBox(null),"aria-label":"Back to the board",className:"act90 tr f ia jc",style:{width:32,height:40,background:"none",border:"none",color:PB.I,padding:0},children:t(CL,{size:22})}),
      t("b",{className:"tru",style:{fontSize:22,fontWeight:700},children:k==="expenses"?"Daily spending":X.l}),t("span",{className:"f1"}),X.add.length>0&&pbBtn("Add to "+X.l,t(Plus,{size:19}),add)]}),
      o("div",{style:{...frame,margin:"12px 0 9px",padding:"9px 11px"},
        children:[o("div",{className:"f jb",style:{alignItems:"baseline",gap:8},
        children:[t("b",{style:{fontSize:22,color:col},children:tot}),k==="expenses"&&left>0&&t("span",{style:{fontSize:12,color:PB.D},children:`${m(left)} left of ${m(S.daily.plan)}`})]}),pc!=null&&bar(pc,col,"8px 0"),
        x!==0&&t("div",{style:{fontSize:12,fontWeight:600,color:x>0?PB.R:PB.G},children:`${m(Math.abs(x))} ${x>0?"more":"less"} than usual by the ${plnOrd(new Date().getDate())}`})]}),
      !groups.length&&t("div",{style:{padding:"24px 0",textAlign:"center",fontSize:15,color:PB.D},children:"Nothing here yet"+(X.add.length?". Tap + to add one.":".")}),
      ...groups.map(g=>o("div",{key:g.id,style:{border:`1.5px solid ${col}`,borderRadius:8,overflow:"hidden",background:"#fff",marginBottom:9},children:[head(k,g.v,g.sum>0&&!["accounts","payslips"].includes(k)?plnShort(g.sum,cu):String(g.rows.length),null,{t:g.l}),
        ...g.rows.slice(0,100).map((r,i)=>o("div",{key:r.kind+r.id,"data-brow":r.kind,className:"f ia",style:{padding:"2px 2px 2px 9px",borderTop:i?`1px solid ${PB.L}`:"none",minHeight:44},
          children:[o("button",{onClick:()=>ed(r),"aria-label":"Open "+r.name,className:"f1 minw0 tl",style:{background:"none",border:"none",padding:0,color:PB.I},
          children:[t("div",{className:"tru",style:{fontSize:13},children:r.name}),t("div",{className:"tru",style:{fontSize:12,color:PB.D},children:k==="expenses"?plnD(r.raw.date):r.sub})]}),
          r.amount!=null&&t("b",{style:{fontSize:13,fontWeight:600,margin:"0 4px 0 8px"},children:plnShort(r.amount,cu)}),ib("Edit "+r.name,Pencil,PB.D,()=>ed(r)),r.kind!=="slip"&&ib("Delete "+r.name,Trash2,PB.R,()=>U.open({kind:r.kind,raw:r.raw,ctx:{del:true}}))]}))]}))]})};
  const zb=(l,x,f,w,off)=>t("button",{key:l,onClick:f,disabled:off,"aria-label":l,className:"act90 tr f ia jc",style:{width:w,height:44,background:"none",border:"none",padding:0,color:off?"#A7ACB8":PB.I,fontSize:x.length>1?13:22,fontWeight:600},children:x});
  const zoomer=o("div",{"data-pln":"board-zoom",className:"f ia",style:{position:"absolute",right:10,bottom:10,zIndex:2,background:"#fff",border:"1.5px solid #C9CEDA",borderRadius:14,boxShadow:"0 3px 10px #0003"},children:[
    zb("Zoom out","−",()=>sZ(z-.1),44,z<=PB_Z[0]),zb("Back to 100%",Math.round(z*100)+"%",()=>sZ(1),50),zb("Zoom in","+",()=>sZ(z+.1),44,z>=PB_Z[1]),t("i",{style:{width:1,height:24,background:"#C9CEDA"}}),zb("Fit the whole board","Fit",()=>{sZ(1);sFit(true)},48)]});
  const st=side?{position:"absolute",left:"50%",top:"50%",width:h,height:w,transform:"translate(-50%,-50%) rotate(90deg)"}:{position:"absolute",inset:0};
  return o(Fragment,{children:[nt&&t(PlnNoteSheet,{key:"nt",note:nt.id?nt:null,data:d,persist,onClose:()=>sNt(null)}),createPortal(t("div",{ref:wRef,"data-pln":"board",role:"dialog","aria-label":"Dashboard",
    style:{position:"fixed",inset:0,top:side?0:"calc(var(--hdr-h) * var(--fz))",zIndex:side?56:48,background:"linear-gradient(#E9EBF0,#DADDE5)",color:PB.I,fontFamily:"var(--nf)"},
    children:t("div",{style:st,children:t(PbFrame,{scRef,z:Z,wd:iw?Math.floor(iw/fz/Math.min(z,1)):"100%",foot:zoomer,pad:side?["26px","34px","14px","max(34px,env(safe-area-inset-top),var(--sat-fb,0px))"]:["30px","8px","calc(12px + env(safe-area-inset-bottom))","8px"],
    children:box?inside(box):over})})}),document.body)]});
}

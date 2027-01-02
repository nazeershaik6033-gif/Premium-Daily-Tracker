// === PLANNER SCREEN: LIVE AND CONTROL ===
// Live reads the month from every section; Control manages every section with one form (planner-sections.js).
// The Dashboard whiteboard is in planner-board.js. Nothing is copied: a change anywhere shows here at once.
let _plnUi={tab:"live",sec:null,auto:null,off:0,board:false};     // kept while you visit another screen
let _plnSeen=null,_plnMoved=null;                        // numbers last shown, for "What moved"
const PLN_TABS=[["live","Live","pulse","mt"],["month","Month","cal","ac"],["control","Control","sliders","lv"],["sheet","Sheet","table","gd"],["auto","Auto","bot","cr"]];
const plnNf=(s,more)=>({fontFamily:"var(--nf)",fontSize:s,fontWeight:600,color:c.tx,...more});
const plnTint=k=>c[k]||c.tm;
const plnCard=(children,more,p)=>o("div",{...p,style:{background:c.sfg,borderRadius:18,padding:"4px 16px",border:c.aurora?"none":`1px solid ${c.brs}`,boxShadow:c.aurora?cardSh():undefined,...more},children});
const plnTag=(x,col)=>t("span",{className:"tru",style:{display:"inline-block",maxWidth:"100%",boxSizing:"border-box",padding:"3px 9px",borderRadius:999,fontSize:12,fontWeight:600,background:col+"22",color:col},children:x});
const plnBtn=(x,onClick,main,more)=>t("button",{onClick,className:"act95 tr",style:{minHeight:36,padding:"8px 14px",borderRadius:999,border:"none",fontSize:13,fontWeight:600,flexShrink:0,background:main?c.ac:c.sf2,color:main?(c.onAc||fgOn(c.ac)):c.tx,...more},children:x});
const plnHead=(x,right)=>o("div",{className:"f ia jb",style:{margin:"20px 2px 10px",gap:8},children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:700,color:c.tx},children:x}),right]});
const plnBar=(pct,col,h=6)=>t("div",{style:{height:h,borderRadius:99,background:c.sf3,overflow:"hidden"},children:t("div",{style:{width:Math.max(0,Math.min(100,pct||0))+"%",height:"100%",borderRadius:99,background:col}})});
const plnIBtn=(label,Ic,onClick,col,more)=>t("button",{onClick,"aria-label":label,className:"act90 tr f ia jc",style:{width:40,height:44,background:"transparent",border:"none",color:col||c.td,flexShrink:0,...more},children:t(Ic,{size:18})});
function PlnSeg({v,items,onPick}){
  return t("div",{role:"tablist",className:"f hsc",style:{gap:4,padding:4,background:c.sf2,borderRadius:14,overflowX:"auto"},children:items.map(([k,l,ic])=>o("button",{key:k,role:"tab","aria-selected":v===k,"data-seg":k,onClick:()=>onPick(k),className:"f1 f ia jc act95 tr",
    style:{minHeight:42,gap:items.length>3?4:7,...(items.length>3?{flex:"1 0 auto",padding:"0 3px"}:{}),border:"none",borderRadius:11,fontSize:items.length>3?13:15,fontWeight:600,background:v===k?c.sf3:"transparent",
      color:v===k?c.tx:c.td,boxShadow:v===k&&!c.dk?"0 1px 4px rgba(15,19,36,.12)":"none"},children:[ic,t("span",{children:l})]}))});
}

// ---- the form used for every kind of item ----
const plnRoute=add=>{const[a,b]=add.split(":");return a==="go"?{go:b}:a==="once"?{kind:"once",ctx:{once:b}}:a==="tx"&&b?{kind:"tx",ctx:{cat:b}}:{kind:a}};
function PlnField({f,v,vals,set,data,persist}){
  const inp=more=>({...savInp(),...more});
  if(f.t==="cat")return t(CatField,{kind:f.ck,value:v||null,sub:null,merchant:vals.name,data,persist,onChange:x=>set(typeof x==="string"?x:(x&&(x.category||x.id))||""),empty:"Choose a category",style:{minHeight:48,background:c.sf2,fontSize:15}});
  if(f.t==="money")return t("input",{value:v,inputMode:"decimal","aria-label":f.l,placeholder:f.ph||"0",onChange:e=>set(e.target.value.replace(f.neg?/[^\d.-]/g:/[^\d.]/g,"")),style:inp(f.k==="amount"?{fontSize:22,fontWeight:700,fontFamily:"var(--nf)"}:{fontFamily:"var(--nf)"})});
  if(f.t==="date")return t("input",{type:"date",value:v,"aria-label":f.l,onChange:e=>set(e.target.value),style:inp()});
  const opts=f.t==="day"?Array.from({length:f.max||28},(_,i)=>[String(i+1),plnOrd(i+1)]):f.t==="acc"?[...(f.none?[["",f.none]]:[]),...(data.accounts||[]).map(a=>[a.id,(a.emoji||"")+" "+a.name])]
    :f.t==="pay"?[...(v?[]:[["","Not set"]]),...(data.accounts||[]).map(a=>["acc:"+a.id,(a.emoji||"")+" "+a.name]),...(f.accOnly?[]:(data.cards||[]).map(x=>["card:"+x.id,"💳 "+x.name]))]:f.opts;
  if(opts){if(!opts.length&&f.empty)return t("div",{style:{fontSize:13,color:c.co,padding:"12px 0"},children:f.empty});
    return t("select",{value:v,"aria-label":f.l,onChange:e=>set(e.target.value),style:inp(),children:opts.map(([k,l])=>t("option",{key:k,value:k,children:l}))})}
  return t("input",{value:v,"aria-label":f.l,placeholder:f.ph||"",onChange:e=>set(e.target.value),style:inp()});
}
function PlnForm({kind,raw:raw0,ctx={},S,data,persist,onClose,U}){
  const raw=plnFresh(data,kind,raw0),spec=PLN_KIND[kind](data,raw,{...ctx,S}),cur=data.currency,
    [v,sV]=useState(()=>!raw&&ctx.day?{...spec.init,..."date" in spec.init?{date:tsToYMD(ctx.day)}:{},..."dueDay" in spec.init?{dueDay:String(Math.min(28,new Date(ctx.day).getDate()))}:{}}:spec.init),
    [del,sDel]=useState(raw&&ctx.del?0:null),[icS,sIcS]=useState(false),[ed,sEd]=useState(false);
  const F=spec.fields.filter(f=>!f.when||f.when(v)),bad=F.find(f=>f.t==="money"&&f.req&&!(plnNum(v[f.k])>0))||F.find(f=>f.req&&f.t!=="money"&&!String(v[f.k]||"").trim())||F.find(f=>f.t==="date"&&!f.opt&&!v[f.k]);
  const issue=!bad&&spec.check?spec.check(v):null,ok=!bad&&!issue&&F.length>0&&(!raw||ed);
  // What saving (or deleting) would do to the month, worked out on a copy.
  const eff=useMemo(()=>{const D=del!=null&&spec.dels[del];if(!D&&!ok)return null;
    try{const p=D?D.patch():spec.save(v);if(!p)return null;const a=S.F.end,b=plnFlow({...data,...p},S.from,S.to).end;return{a,b,year:D||!spec.year?0:spec.year(v)}}catch(e){return null}},[JSON.stringify(v),del,ok,data]);
  const done=p=>{if(p){persist(p);onClose()}},mon=new Date(S.from).toLocaleDateString("en-GB",{month:"long"});
  const effEl=eff&&(Math.abs(eff.a-eff.b)>=1||Math.abs(eff.year)>=1)?o("div",{"data-pln":"effect",style:{border:`1px solid ${c.ac}66`,background:c.ac+"14",borderRadius:14,padding:"10px 14px",margin:del!=null?"16px 0 0":"0 0 10px"},children:[
    t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:Math.abs(eff.a-eff.b)>=1?`${mon} ends with ${fm(Math.round(eff.a),cur)} → ${fm(Math.round(eff.b),cur)}`:`${mon} ends the same`}),
    Math.abs(eff.year)>=1&&t("div",{style:{fontSize:13,color:c.td,marginTop:3},children:`${fm(Math.abs(Math.round(eff.year)),cur)} ${eff.year>0?"more":"less"}${spec.yearL?" "+spec.yearL:""} in a year`})]}):null;
  const iv=spec.key?plnIconOf(data,spec.key,spec.em,spec.def):plnIconOf(data,"",spec.em,spec.def);
  const head=o("div",{className:"f ia",style:{gap:12,marginBottom:14},
    children:[t(spec.key?"button":"div",{onClick:spec.key?()=>sIcS(true):undefined,"aria-label":spec.key?"Change the icon":undefined,className:spec.key?"act90 tr":undefined,style:{background:"none",border:"none",padding:0},
    children:t(PlnIcon,{v:iv,size:48})}),
    o("div",{className:"minw0 f1",children:[t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},
      children:del!=null?`Delete ${v.name||spec.title.toLowerCase()}?`:raw?(v.name||spec.title):`Add ${/income$/i.test(spec.title)?"":/^[aeiou]/i.test(spec.title)?"an ":"a "}${spec.title.toLowerCase()}`}),
      raw&&t("div",{className:"tru",style:{fontSize:13,color:c.tm},children:spec.sub||(v.name?spec.title:"")+(spec.key&&del==null?" · tap the icon to swap it":"")})]})]});
  if(icS)return t(PlnIconSheet,{title:v.name||spec.title,value:iv,target:plnIconTarget(data,spec.key),onClose:()=>sIcS(false),onPick:(p,all)=>persist(plnIconPatch(data,spec.key,p,all)),onReset:()=>persist(plnIconPatch(data,spec.key,null))});
  if(del!=null){const D=spec.dels;return t(Sht,{onClose:()=>ctx.del?onClose():sDel(null),
    footer:o("div",{className:"f",style:{gap:10},children:[lnBtn("Keep it",()=>ctx.del?onClose():sDel(null)),
    D.length>0&&t("button",{onClick:()=>done(D[del].patch()),className:"act95 tr f1",style:{padding:"14px 0",borderRadius:14,border:"none",background:c.ro,color:fgOn(c.ro),fontSize:15,fontWeight:600},children:"Delete"})]}),
    children:o(Fragment,{children:[head,!D.length&&t("div",{style:{fontSize:15,color:c.td},children:spec.noDel||"This one can't be deleted here."}),
      ...D.map((x,i)=>o("button",{key:i,onClick:()=>sDel(i),"aria-pressed":del===i,className:"w100 tl act98 tr",
      style:{display:"block",background:del===i?c.ro+"18":c.sf2,border:`1.5px solid ${del===i?c.ro:"transparent"}`,borderRadius:14,padding:"13px 15px",marginBottom:8,color:c.tx},
      children:[t("div",{style:{fontSize:15,fontWeight:600},children:x.l}),t("div",{style:{fontSize:13,color:c.td,marginTop:3},children:x.sub})]})),effEl,t("div",{style:{fontSize:13,color:c.tm,marginTop:12},children:"You can undo this from Changes."})]})})}
  const act=a=>{if(a.patch)return done(a.patch());onClose();if(a.view)U.onView(a.view);else a.run(U)};
  return t(Sht,{onClose,footer:F.length?o("div",{children:[effEl,t("button",{disabled:!ok,onClick:()=>done(spec.save(v)),className:"w100 act98 tr",style:{padding:"15px 0",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:ok?c.ac:c.sf2,color:ok?(c.onAc||fgOn(c.ac)):c.tm},
      children:bad?(bad.t==="cat"?"Choose a category":"Enter: "+bad.l.toLowerCase()):issue||(raw?(ed?"Save change":"No changes yet"):"Save")})]}):null,
    children:o(Fragment,{children:[head,spec.acts.length>0&&t("div",{className:"f fw",style:{gap:8,marginBottom:6},children:spec.acts.map((a,i)=>t(Fragment,{key:i,children:plnBtn(a.l,()=>act(a),a.main)}))}),
      !F.length&&spec.ro&&t("div",{style:{fontSize:15,color:c.td,marginTop:10},children:spec.ro}),
      t("div",{className:"g",style:{gridTemplateColumns:"repeat(2,minmax(0,1fr))",columnGap:10},children:F.map(f=>o("div",{key:f.k,style:{gridColumn:["date","day"].includes(f.t)||(f.t==="sel"&&f.k!=="scope"&&F.some(x=>["date","day"].includes(x.t)))?undefined:"1/-1"},children:[savLab(f.l),
        t(PlnField,{f,v:v[f.k]==null?"":v[f.k],vals:v,set:x=>{sEd(true);sV(s=>({...s,[f.k]:x}))},data,persist}),f.hint&&t("div",{style:{fontSize:12,color:c.tm,marginTop:5},children:f.hint})]}))}),
      raw&&(spec.dels.length>0||spec.noDel)&&t("button",{onClick:()=>sDel(0),className:"act95 tr",style:{marginTop:18,padding:"10px 0",background:"none",border:"none",color:c.ro,fontSize:15,fontWeight:600},children:"Delete"})]})});
}
// A loan has its own schedule, so it gets its own sheet: this month's EMI, what is left, and what a bit extra would save.
function PlnLoan({raw,S,data,persist,onClose,U,ctx={}}){
  const L=(data.loanTracker||[]).find(x=>x.id===raw.id),[m,sM]=useState(ctx.del?"del":ctx.pay?"pay":null),[ex,sEx]=useState(5000),cur=data.currency;if(!L)return null;
  const st=loanState(L),emi=!st.flexi&&!st.od&&st.next,put=p=>{persist(p);onClose()},last=[...(L.payments||[])].sort((a,b)=>b.n-a.n)[0],w=emi?loanWhatIf(L,ex,"tenure"):null,split=st.next;
  if(m==="pay")return t(LnPaySheet,{L,data,row:st.next,onClose,onSave:(p,pw,fund)=>put(lnPayPatch(data,L,p,pw,fund))});
  if(m==="edit")return t(LnEditSheet,{L,data,onClose,onSave:p=>put(plnPut(data,"loanTracker",L.id,p))});
  if(m==="del")return t(CSht,{onClose,title:"Delete this loan?",subtitle:"The loan and its schedule go. Expenses you logged stay. You can undo this from Changes.",confirmLabel:"Delete",onConfirm:()=>put(lnDeletePatch(data,L))});
  const kv=(a,b)=>o("div",{key:a,className:"f1 minw0",style:{background:c.sf2,borderRadius:14,padding:"10px 12px"},children:[t("div",{style:{fontSize:12,color:c.tm},children:a}),t("div",{className:"tru",style:plnNf(15,{marginTop:3}),children:b})]});
  const open=tab=>{_lnJump={id:L.id,tab};onClose();U.onView("loanTracker")};
  return t(Sht,{onClose,children:o(Fragment,{children:[o("div",
    {className:"f ia",style:{gap:12,marginBottom:14},children:[t(PlnIcon,{v:plnIconOf(data,"loan:"+L.id,null,"@emi"),size:48}),
    o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:22,fontWeight:700},children:L.lender||"Loan"}),
    t("div",{style:{fontSize:13,color:c.tm},children:`${lnCurRate(L)}% interest`+(L.purpose?" · "+L.purpose:"")})]})]}),
    o("div",{className:"f",style:{gap:8},children:[kv("Still owed",plnShort(st.outstanding,cur)),emi&&kv("EMI",fm(st.next.emi,cur)),emi&&kv("Left",st.remainingN+" EMIs")]}),
    st.progress>0&&t("div",{style:{marginTop:12},children:plnBar(st.progress,c.ac)}),
    split&&t("div",{style:{fontSize:13,color:c.td,marginTop:10},children:`Next EMI on ${plnD(split.due)}: ${fm(Math.round(split.interest),cur)} interest, ${fm(Math.round(split.principal),cur)} off the loan`}),
    w&&!st.closed&&o("div",{style:{border:`1px solid ${c.ac}66`,background:c.ac+"14",borderRadius:14,padding:14,marginTop:14},
      children:[t("div",{style:{fontSize:13,color:c.td},children:"If you pay this much extra once"}),
      t("div",{className:"f",style:{gap:8,margin:"8px 0 10px"},children:[2000,5000,10000,25000].map(x=>t(Fragment,{key:x,children:plnBtn(plnShort(x,cur),()=>sEx(x),ex===x,{flex:1,padding:"8px 0"})}))}),
      t("div",{style:{fontSize:15,fontWeight:600},children:w.closed?"This closes the loan":`Saves about ${fm(Math.round(w.saved),cur)}`+(w.oldN>w.newN?` and ends ${w.oldN-w.newN} ${w.oldN-w.newN===1?"month":"months"} sooner`:"")})]}),
    o("div",{className:"f fw",style:{gap:8,marginTop:16},children:[emi&&plnBtn(`Pay ${fm(st.next.emi,cur)}`,()=>sM("pay"),true),plnBtn("Edit",()=>sM("edit")),
      last&&!st.flexi&&plnBtn("Undo last payment",()=>put(lnUndoPatch(data,L,last.n))),plnBtn("Open loan",()=>open("details")),plnBtn("Delete",()=>sM("del"),false,{color:c.ro,background:c.ro+"1F"})]})]})});
}
// Any sheet the Planner or the Dashboard can open: {kind,raw,ctx} | {pay:"card"|"deposit"|"withdraw",raw} | {add:true}
function PlnSheets({sh,sSh,S,data,persist,U}){
  if(!sh)return null;const close=()=>sSh(null),P={S,data,persist,onClose:close,U};
  if(sh.add){const pick=a=>{const r=plnRoute(a);if(r.go){close();U.onView(r.go)}else sSh(sh.day?{...r,ctx:{...r.ctx,day:sh.day}}:r)},on=sh.day&&(sh.day>Date.now()?["once:ue","once:income","bill","rec","plan"]:["tx","inc","lent"]),secs=sh.add===true?null:[sh.add];
    const items=secs?PLN_SEC[sh.add].add.map(x=>[...x,sh.add]):[["tx","Expense","expenses"],["inc","Income","income"],["rec","Recurring expense","recurring"],["bill","Bill","bills"],["plan","Automatic saving","savings"],
      ["pot","Savings pot","savings"],["once:ue","Planned expense","once"],["once:income","Expected income","income"],
      ["lent","Money given or taken","lending"],["goal","Goal","goals"],["inv","Investment","investments"],["go:loanTracker","Loan","loans"],["card","Card","cards"],["acc","Account","accounts"],["person","Person","lending"],["cat","Category","categories"]].filter(x=>!on||on.includes(x[0]));
    return t(Sht,{onClose:close,children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,marginBottom:14},children:sh.day?`Add on ${plnD(sh.day)}`:"What do you want to add?"}),
      t("div",{className:"g g2",style:{gap:8},children:items.map(([a,l,s])=>o("button",
        {key:a,"data-add":a,onClick:()=>pick(a),className:"f ia tl act95 tr",style:{gap:10,minHeight:56,padding:"8px 12px",background:c.sf2,border:"none",borderRadius:14,color:c.tx,fontSize:13,fontWeight:600},
        children:[t(PlnIcon,{v:plnSecIcon(data,s),size:34}),t("span",{children:l})]}))})]})})}
  if(sh.pay==="card"){const cy=(()=>{try{return cc(sh.raw,data.expenses||[])}catch(e){return null}})();
    return t(CardBillPaySheet,{data,cardId:sh.raw.id,amount:cy&&cy.outstanding>0?cy.outstanding:"",monthLabel:cy?plnD(cy.dueDate):"Card",onCancel:close,onSave:p=>{persist(plnCardPay(data,p));close()}})}
  if(sh.pay)return t(SavMoveSht,{data,pot:sh.raw,kind:sh.pay,onClose:close,onSave:m=>{const p=plnPotMove(data,m);if(p)persist(p);close()}});
  if(sh.kind==="loan")return t(PlnLoan,{key:sh.raw.id,raw:sh.raw,ctx:sh.ctx,...P});
  return t(PlnForm,{key:sh.kind+(sh.raw?sh.raw.id:"new")+((sh.ctx||{}).once||""),kind:sh.kind,raw:sh.raw,ctx:sh.ctx,...P});
}
const plnSecIcon=(d,k)=>{const s=PLN_SEC[k],u=plnIcons(d)["sec:"+k];return u?plnIconOf(d,"sec:"+k,null,"@exp"):{ic:s.ic,col:s.col}};
const plnTabIcon=(d,[k,,ic,col])=>{const u=plnIcons(d)["tab:"+k];return u?plnIconOf(d,"tab:"+k,null,"@exp"):{ic,col}};
const plnIcEl=(v,size)=>v.em?t("span",{style:{fontSize:size,lineHeight:1},children:v.em}):t(PLN_IC[v.ic].I,{size,color:plnTint(v.col)});

// ---- one row of any section, with its edit and delete buttons ----
function PlnRow({r,data,onOpen,onDel,sel,onSel,last}){
  const v=plnIconOf(data,r.key||"",r.em,r.def);
  return o("div",{className:"f ia","data-row":r.kind,style:{gap:11,minHeight:62,borderBottom:last?"none":`1px solid ${c.brs}`},children:[
    onSel?t("button",{onClick:onSel,"aria-pressed":sel,"aria-label":"Select "+r.name,style:{width:24,height:24,borderRadius:999,flexShrink:0,background:sel?c.ac:"transparent",border:`2px solid ${sel?c.ac:c.br}`,color:c.onAc||fgOn(c.ac),fontSize:13,lineHeight:1},children:sel?"✓":""}):null,
    o("button",{onClick:onSel||onOpen,"aria-label":"Open "+r.name,className:"f ia f1 minw0 tl act98 tr",style:{gap:11,background:"none",border:"none",padding:"9px 0",color:c.tx},children:[t(PlnIcon,{v,size:38}),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:500},children:r.name}),t("div",{className:"tru",style:{fontSize:13,color:r.tone?plnTint(r.tone):c.tm,marginTop:1},children:r.sub})]}),
      r.amount!=null&&t("span",{style:plnNf(15,{flexShrink:0}),children:plnShort(r.amount,data.currency)})]}),
    !onSel&&onDel&&o("div",{className:"f",style:{marginRight:-10},children:[plnIBtn("Edit "+r.name,Pencil,onOpen,c.td,{width:34}),plnIBtn("Delete "+r.name,Trash2,onDel,c.ro,{width:34})]})]});
}
function PlnSection({k,S,data,persist,U,onBack,onTools}){
  const X=PLN_SEC[k],rows=X.rows(data,S),grps=[...new Set(rows.map(r=>r.grp).filter(Boolean))],[g,sG]=useState(null),[q,sQ]=useState(""),[many,sMany]=useState(null),[ask,sAsk]=useState(false),[lim,sLim]=useState(60),cur=data.currency;
  const g0=g||(grps.length>1&&k!=="savings"&&k!=="lending"?null:null),L=rows.filter(r=>(!g0||r.grp===g0)&&(!q||(r.name+" "+r.sub).toLowerCase().includes(q.toLowerCase()))),sum=_r2(L.reduce((s,r)=>s+(+r.amount||0),0));
  const canDel=r=>r.kind==="slip"?null:()=>U.open({kind:r.kind,raw:r.raw,ctx:{del:true}}),open=r=>r.kind==="slip"?U.onView("payslips"):U.open({kind:r.kind,raw:r.raw});
  const chip=(l,on,f)=>t("button",{key:l,onClick:f,"aria-pressed":on,className:"act95 tr",style:{minHeight:36,padding:"7px 14px",borderRadius:999,border:"none",flexShrink:0,fontSize:13,fontWeight:600,background:on?c.ac:c.sf2,color:on?(c.onAc||fgOn(c.ac)):c.tx},children:l});
  const tot={recurring:"Each time",expenses:"This month",groceries:"This month",bills:"This month",budget:"Planned"}[k];
  return o("div",{"data-pln":"sec-"+k,children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:14},
      children:[t(BB,{onClick:onBack}),o("div",{className:"f1 minw0",
      children:[t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:22,fontWeight:700},children:X.l}),
      t("div",{style:{fontSize:13,color:c.tm},children:tot&&sum>0?`${tot}: ${fm(sum,cur)}`:`${rows.length} ${rows.length===1?"item":"items"}`})]}),
      X.add.length>0&&t("button",{onClick:()=>X.add.length===1?(()=>{const r=plnRoute(X.add[0][0]);r.go?U.onView(r.go):U.open(r)})():U.open({add:k}),"aria-label":"Add to "+X.l,className:"act90 tr f ia jc",
        style:{width:42,height:42,borderRadius:14,background:c.ac,border:"none",color:c.onAc||fgOn(c.ac)},children:t(Plus,{size:20})})]}),
    rows.length>8&&t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search "+X.l.toLowerCase(),"aria-label":"Search",style:{...savInp(),marginBottom:10}}),
    rows.length>1&&t("div",{className:"f",style:{gap:8,overflowX:"auto",paddingBottom:10},children:[...(grps.length>1?[chip("All "+rows.length,!g0,()=>sG(null)),...grps.map(x=>chip(x,g0===x,()=>sG(x)))]:[]),
      !["budget","payslips","accounts","categories"].includes(k)&&chip(many?"Cancel":"Select many",!!many,()=>sMany(many?null:new Set()))]}),
    L.length?plnCard(L.slice(0,lim).map((r,i)=>t(PlnRow,{key:r.kind+r.id,r,data,last:i===Math.min(L.length,lim)-1,onOpen:()=>open(r),onDel:canDel(r),sel:many&&many.has(r.kind+r.id),onSel:many?()=>sMany(s=>{const n=new Set(s),id=r.kind+r.id;n.has(id)?n.delete(id):n.add(id);return n}):null})))
      :plnCard([t("div",{key:"e",style:{padding:"22px 0",fontSize:15,color:c.td,textAlign:"center"},children:q?"Nothing matches that word.":`Nothing here yet.${X.add.length?" Tap + to add one.":""}`})]),
    L.length>lim&&t("div",{style:{marginTop:12,textAlign:"center"},children:plnBtn(`Show ${L.length-lim} more`,()=>sLim(x=>x+200))}),
    many&&many.size>0&&t("button",{onClick:()=>sAsk(true),className:"w100 act98 tr",style:{marginTop:12,padding:"14px 0",borderRadius:14,border:"none",background:c.ro,color:fgOn(c.ro),fontSize:15,fontWeight:600},children:`Delete ${many.size} selected`}),
    o("div",{className:"f fw",style:{gap:8,marginTop:16},children:[k==="budget"&&plnBtn("Budget tools and suggestions",onTools,true),X.view&&plnBtn(`Open the full ${X.l} screen`,()=>U.onView(X.view))]}),
    ask&&t(CSht,{onClose:()=>sAsk(false),title:`Delete ${many.size} ${many.size===1?"item":"items"}?`,subtitle:"You can undo this from Changes.",confirmLabel:"Delete",onConfirm:()=>{const p=plnDelMany(data,rows.filter(r=>many.has(r.kind+r.id)),S);if(p)persist(p);sAsk(false);sMany(null)}})]});
}
// Order, hide and swap icons. which = "secs" (Control) or "board" (Dashboard).
function PlnArrange({which,data,persist,onClose,title}){
  const O=plnOrder(data,which),[ic,sIc]=useState(null),save=p=>persist(plnPL(data,{[which]:{order:O.order,off:O.off,...p}}));
  const move=(k,by)=>{const L=[...O.order],i=L.indexOf(k),j=i+by;if(j<0||j>=L.length)return;L.splice(i,1);L.splice(j,0,k);save({order:L})};
  if(ic)return t(PlnIconSheet,{title:ic.l,value:ic.v,target:null,onClose:()=>sIc(null),onPick:p=>persist(plnIconPatch(data,ic.key,p)),onReset:()=>persist(plnIconPatch(data,ic.key,null))});
  const icB=(key,l,v)=>t("button",{onClick:()=>sIc({key,l,v}),"aria-label":"Swap icon of "+l,className:"act90 tr",style:{background:"none",border:"none",padding:0},children:t(PlnIcon,{v,size:38})});
  return t(Sht,{onClose,footer:lnBtn("Done",onClose,true,{width:"100%"}),
    children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700},children:title}),
    t("div",{style:{fontSize:13,color:c.tm,margin:"4px 0 10px"},children:"Tap an icon to swap it. Use the arrows to move."}),
    ...O.order.map((k,i)=>{const on=!O.off.includes(k),s=PLN_SEC[k];
      return o("div",{key:k,"data-arr":k,className:"f ia",style:{gap:10,padding:"8px 0",borderBottom:`1px solid ${c.brs}`,opacity:on?1:.55},
      children:[icB("sec:"+k,s.l,plnSecIcon(data,k)),t("div",{className:"f1 tru",style:{fontSize:15},children:s.l}),
      t("button",{onClick:()=>move(k,-1),disabled:!i,"aria-label":"Move up "+s.l,className:"act90 tr",style:{width:36,height:40,border:"none",background:"none",color:i?c.tx:c.br,fontSize:17},children:"↑"}),
        t("button",{onClick:()=>move(k,1),"aria-label":"Move down "+s.l,className:"act90 tr",style:{width:36,height:40,border:"none",background:"none",color:c.tx,fontSize:17},children:"↓"}),
      plnBtn(on?"Hide":"Show",()=>save({off:on?[...O.off,k]:O.off.filter(x=>x!==k)}),!on,{width:66,padding:"8px 0"})]})}),
    which==="secs"&&o(Fragment,{children:[savLab("Tab icons"),t("div",{className:"f",style:{gap:14},children:PLN_TABS.map(T=>o("div",{key:T[0],className:"f ia",style:{gap:8},children:[icB("tab:"+T[0],T[1],plnTabIcon(data,T)),t("span",{style:{fontSize:15},children:T[1]})]}))})]})]})});
}
function PlnChanges({data,persist,onClose}){
  const L=usePlnLog(),cur=data.currency;
  return t(Sht,{onClose,children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,marginBottom:10},children:"Changes"}),
    !L.length&&t("div",{style:{fontSize:15,color:c.td,padding:"12px 0"},children:"Nothing has changed yet. Every add, edit and delete from any section will show here."}),
    ...L.map(g=>{const can=plnLogCan(data,g);return o("div",{key:g.id,"data-chg":g.f,className:"f ia",style:{gap:11,padding:"10px 0",borderBottom:`1px solid ${c.brs}`},
      children:[t(PlnIcon,{v:plnIconOf(data,"",g.em,g.k==="recurring"?"@rec":g.k==="loanTracker"?"@emi":g.k==="bills"?"@bill":g.k==="savingsPots"||g.k==="savingsAuto"?"@sav":"@exp"),size:36}),
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,lineHeight:1.3},children:plnLogText(g,cur)}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:`${g.f} · ${g.auto?"by itself · ":""}${plnAgo(g.ts)}`})]}),
      can?plnBtn("Undo",()=>{const p=plnLogUndo(data,g);if(p)persist({_noLog:g.id,_noReview:true,...p})},false,{color:c.ac}):t("span",{style:{fontSize:12,color:c.tm,flexShrink:0},children:"Changed since"})]})})]})});
}

// ---- Live ----
function PlnFlowChart({S,cur}){
  const top=Math.max(S.inc,S.out,1),over=S.out>S.inc,W=340,H0=190,rows=[...S.parts.map(p=>({l:p.l,v:p.plan,col:plnTint(p.col)})),...(S.free>0?[{l:"Left over",v:S.free,col:c.tm}]:[])],k=H0/top;
  let a=26,b=26;const G=rows.map(r=>{const h=Math.max(1.5,r.v*k),x={...r,a,b,h};a+=r.v*k;b+=Math.max(h,16)+11;return x}),H=Math.max(b,a)+4,m=(14+168)/2;
  return o("svg",{viewBox:`0 0 ${W} ${H}`,width:"100%",role:"img","aria-label":"Where this month's money goes",style:{display:"block"},children:[
    t("text",{key:"t",x:0,y:15,fontSize:13,fontWeight:600,fill:c.mt,children:`Income ${plnShort(S.inc,cur)}`}),t("rect",{key:"r",x:0,y:26,width:8,height:Math.max(2,S.inc*k),rx:3,fill:over?c.co:c.mt}),
    ...G.map(g=>o("g",{key:g.l,children:[t("path",{d:`M9,${g.a} C${m},${g.a} ${m},${g.b} 168,${g.b} v${g.h} C${m},${g.b+g.h} ${m},${g.a+g.h} 9,${g.a+g.h}z`,fill:g.col,opacity:.32}),t("rect",{x:168,y:g.b,width:7,height:g.h,rx:Math.min(3,g.h/2),fill:g.col}),
      t("text",{x:184,y:g.b+g.h/2+4.5,fontSize:13,fill:c.tx,children:g.l}),t("text",{x:W,y:g.b+g.h/2+4.5,fontSize:13,fontWeight:600,textAnchor:"end",fill:c.tx,children:plnShort(g.v,cur)})]}))]});
}
function plnSay(d,S){
  const F=S.F,cur=d.currency,out=[],lim=d.alertThreshold!=null?d.alertThreshold:0,low=F.low;
  if(low){const bad=low.bal<lim;out.push({ic:"trend",col:bad?"co":"mt",a:`Lowest: ${fm(Math.round(low.bal),cur)} on ${plnD(low.ts)}`,
    b:bad?(lim>0?`Below your ${fm(lim,cur)} limit`:"You may run short"):lim>0?`Stays above your ${fm(lim,cur)} limit`:"You stay above zero",tag:bad?["Low","co"]:["Safe","mt"]})}
  if(S.inc>0&&!F.past)out.push(S.free>=0?{ic:"piggy",col:"mt",a:`${fm(Math.round(S.free),cur)} is free`,b:"Not planned from this month's income",
    btn:["Save it",(d.savingsPots||[])[0]?{pay:"deposit",raw:d.savingsPots[0]}:{kind:"pot"}]}:{ic:"piggy",col:"co",a:`${fm(Math.round(-S.free),cur)} more is going out than coming in`,
    b:"This month's plan is over your income",tag:["Over","co"]});
  if(S.daily.usual!=null&&S.daily.spent>0){const x=Math.round(S.daily.spent-S.daily.usual);if(Math.abs(x)>=1)out.push({ic:"cart",col:x>0?"gd":"mt",a:`${fm(Math.abs(x),cur)} ${x>0?"more":"less"} than usual`,b:`Daily spending by the ${plnOrd(new Date().getDate())}`,sec:"expenses"})}
  try{for(const w of planWarnings(d).slice(0,2))out.push({ic:"chart",col:w.level==="over"?"co":"gd",a:`${w.label}: ${Math.round(w.pct*100)}% used`,b:w.level==="over"?`Over plan by ${fm(w.spent-w.plan,cur)}`:`${w.daysLeft} days still to go`,sec:"budget"})}catch(e){}
  const X=plnLoans(d).filter(x=>!x.st.closed&&x.st.next).sort((a,b)=>lnCurRate(b.L)-lnCurRate(a.L))[0];
  if(X&&!F.past){const ex=S.free>=1000?Math.min(10000,Math.floor(S.free/1000)*1000):2000;let w=null;try{w=loanWhatIf(X.L,ex,"tenure")}catch(e){}
    if(w&&w.saved>0)out.push({ic:"bank",col:"ac",a:`Pay ${fm(ex,cur)} extra on ${X.L.lender||"your loan"}`,b:`Saves about ${fm(Math.round(w.saved),cur)} at ${lnCurRate(X.L)}%`,btn:["See",{kind:"loan",raw:X.L}]})}
  return out;
}
const plnMetrics=S=>[["Month end",S.F.end],["Still to pay",S.F.outLeft],["Can spend a day",S.F.perDay],["Money now",S.F.nowBal],["Income",S.inc],["Recurring",S.G.rec.total],["Loan EMIs",S.G.emi.total],
  ["Bills",S.G.bill.total],["Savings",S.G.sav.total],["Card bills",S.G.card.total],["Daily spending",S.daily.spent],["Free from income",S.free]].map(([k,v])=>[k,Math.round(v||0)]);
function plnTrack(key,S){const m=plnMetrics(S);
  if(!_plnSeen||_plnSeen.key!==key){_plnSeen={key,m};_plnMoved=null;return}
  const ch=m.map(([k,v],i)=>[k,_plnSeen.m[i][1],v]).filter(x=>x[1]!==x[2]);if(ch.length){_plnMoved={key,ch,ts:Date.now()};_plnSeen={key,m}}}
function PlnLive({S,data,persist,U,mv,onMvClose}){
  const F=S.F,G=S.G,cur=data.currency,mon=new Date(S.from).toLocaleDateString("en-GB",{month:"long"}),big=x=>fm(Math.round(x),cur),[all,sAll]=useState(false),nW=useMemo(()=>plaWaiting(data).length,[data]);
  const pc=(a,b)=>b>0?a/b*100:0,nx=(g,none)=>g.next?`${g.next.name.replace(/ (EMI|bill)$/,"")} on ${plnOrd(new Date(g.next.ts).getDate())}`:g.n?"All done":none;
  const box=(k,l,total,sub,pct,tag,col)=>{const v=plnSecIcon(data,k);
    return o("button",{key:k,"data-box":k,onClick:()=>U.sec(k),className:"tl act95 tr",
    style:{display:"block",minWidth:0,padding:"13px 14px",background:c.sfg,border:c.aurora?"none":`1px solid ${c.brs}`,boxShadow:c.aurora?cardSh():undefined,borderRadius:18,color:c.tx},children:[
    o("div",{className:"f ia",style:{gap:8},children:[plnIcEl(v,18),t("span",{className:"f1 tru",style:{fontSize:13,fontWeight:600},children:l}),t("span",{style:{color:c.tm},children:"›"})]}),t("div",{className:"tru",style:plnNf(17,{fontWeight:700,marginTop:8}),children:plnShort(total,cur)}),
    t("div",{className:"tru",style:{fontSize:12,color:c.tm,margin:"2px 0 9px"},children:sub}),plnBar(pct,plnTint(v.col)),t("div",{style:{marginTop:9},children:plnTag(tag,plnTint(col||v.col))})]})};
  const due=F.due.filter(r=>r.ts<plnAddDays(S.to,0)),soon=all?due:due.slice(0,6),t0=plnDay0(Date.now()),say=plnSay(data,S),r1=(x,y)=>`${x} of ${y}`;
  const flow=F.past?`${big(S.got)} in, ${big(S.paid)} out`:`${big(F.nowBal)} ${F.cur?"now":"at the start"}${F.inLeft>0?` + ${big(F.inLeft)} coming`:""} − ${big(F.outLeft)} due${F.flexCash>0?` − ${big(F.flexCash)} daily`:""}`;
  return o("div",{"data-pln":"live",children:[
    o("div",{"data-hero":"planner",className:c.aurora?"au-hero":undefined,style:{background:`linear-gradient(135deg,${c.ac}26 0%,${c.sfg} 60%)`,border:`1px solid ${c.brs}`,borderRadius:22,padding:18},
      children:[t("div",{style:{fontSize:13,color:c.td},children:F.past?`${mon} ended with`:`You will end ${mon} with`}),
      o("div",{className:"f ia fw",style:{gap:10},children:[t("span",{"data-pln":"end",style:plnNf(34,{fontWeight:700,letterSpacing:-.5}),children:t(CountUp,{v:Math.round(F.end),fmt:x=>fm(Math.round(x),cur)})}),
        mv&&(()=>{const e=mv.ch.find(x=>x[0]==="Month end");return e?t("span",
        {style:{fontSize:13,fontWeight:600,padding:"4px 10px",borderRadius:99,background:"rgba(255,255,255,.2)"},children:(e[2]>e[1]?"+ ":"− ")+fm(Math.abs(e[2]-e[1]),cur)}):null})()]}),
      t("div",{style:{fontSize:13,color:c.td,marginTop:4,lineHeight:1.45},children:flow}),F.cur&&F.perDay>0&&t("div",{style:{fontSize:13,color:c.td,marginTop:2},children:`You can spend about ${big(F.perDay)} a day`})]}),
    mv&&o(Fragment,{children:[plnHead("What moved",plnBtn("OK",onMvClose)),
      plnCard(mv.ch.map(([k,a,b],i)=>o("div",{key:k,className:"f ia jb",style:{gap:10,minHeight:46,borderBottom:i<mv.ch.length-1?`1px solid ${c.brs}`:"none"},
      children:[t("span",{style:{fontSize:15},children:k}),o("span",{style:{fontSize:13,color:c.tm,whiteSpace:"nowrap"},children:[fm(a,cur)+"  →  ",t("b",{style:plnNf(15),children:fm(b,cur)})]})]})),null,
      {"data-pln":"moved"})]}),
    nW>0&&F.cur&&o("button",{"data-pln":"to-approve",onClick:()=>U.auto({wait:true}),className:"w100 f ia act98 tr",
      style:{gap:12,marginTop:12,minHeight:56,padding:"10px 14px",borderRadius:18,background:c.ac+"1c",border:`1px solid ${c.ac}66`,color:c.tx},
      children:[t(PlnIcon,{v:{ic:"bot",col:"ac"},size:36}),t("span",{className:"f1 tl",style:{fontSize:15,fontWeight:600},children:`${nW} waiting for your OK`}),t("span",{style:{color:c.tm,fontSize:17},children:"›"})]}),
    o("div",{className:"f jb",style:{fontSize:13,color:c.tm,margin:"16px 2px 10px"},children:[t("span",{children:`${F.rows.length} entries read from your app`}),t("span",{style:{color:c.mt,fontWeight:600},children:`${S.done} done · ${S.due} ${F.past?"not marked":"to come"}`})]}),
    o("div",{className:"g g2",style:{gap:10},children:[
      box("recurring","Recurring",G.rec.total,G.rec.n?r1(G.rec.nDone,G.rec.n)+" added":"Nothing this month",pc(G.rec.paid,G.rec.total),G.rec.left>0?`${plnShort(G.rec.left,cur)} to come`:nx(G.rec,"Add one")),
      box("loans","Loans",G.emi.total,G.emi.n?r1(G.emi.nDone,G.emi.n)+(G.emi.n===1?" EMI paid":" EMIs paid"):"No EMIs this month",pc(G.emi.paid,G.emi.total),nx(G.emi,"Add one"),G.emi.next&&G.emi.next.late?"co":null),
      box("savings","Savings",G.sav.total,G.sav.n?r1(G.sav.nDone,G.sav.n)+" done":"Nothing planned",pc(G.sav.paid,G.sav.total),G.sav.left>0?`${plnShort(G.sav.left,cur)} to come`:nx(G.sav,"Start saving")),
      box("cards","Card bills",G.card.total,G.card.n?r1(G.card.nDone,G.card.n)+" paid":"Nothing due",pc(G.card.paid,G.card.total),nx(G.card,"Clear"),G.card.next?"gd":"mt"),
      box("bills","Bills",G.bill.total,G.bill.n?r1(G.bill.nDone,G.bill.n)+" paid":"No bills yet",pc(G.bill.paid,G.bill.total),nx(G.bill,"Add one"),G.bill.next&&G.bill.next.late?"co":null),
      box("expenses","Daily spending",S.daily.spent,F.past?`${S.daily.list.length} entries`:S.daily.plan>S.daily.spent?`of ${plnShort(S.daily.plan,cur)} ${F.usual?"usual":"planned"}`:"this month",
        pc(S.daily.spent,S.daily.plan),F.cur&&F.perDay>0?`${plnShort(F.perDay,cur)} a day left`:`${S.daily.list.length} entries`,F.cur&&F.perDay>0?"mt":null)]}),
    due.length>0&&o(Fragment,{children:[plnHead(F.past?"Not marked as paid":"Coming up",due.length>6&&plnBtn(all?"Show less":`All ${due.length}`,()=>sAll(v=>!v))),
      plnCard(soon.map((r,i)=>{const go=()=>plnRowGo(U,r),late=r.ts<t0;
          return o("div",{key:r.id,"data-due":r.kind,className:"f ia",style:{gap:11,minHeight:62,borderBottom:i<soon.length-1?`1px solid ${c.brs}`:"none"},
          children:[o("button",{onClick:go,"aria-label":"Open "+r.name,className:"f ia f1 minw0 tl act98 tr",style:{gap:11,background:"none",border:"none",padding:"9px 0",color:c.tx},
          children:[t(PlnIcon,{v:plnIconOf(data,r.key,r.em,r.def),size:38}),
          o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:500},children:r.name}),
            t("div",{className:"tru",style:{fontSize:13,color:late?c.co:c.tm},children:(late?"Late · ":"")+plnD(r.ts)+(r.auto?" · adds itself":r.est?" · expected":"")})]}),
            t("span",{style:plnNf(15,{color:r.cash>0?c.mt:c.tx}),children:(r.cash>0?"+":"")+plnShort(r.amount,cur)})]}),
          plnRowBtn(data,persist,U,r)]})}))]}),
    (S.inc>0||S.out>0)&&o(Fragment,{children:[plnHead("Where the money goes"),plnCard([t(PlnFlowChart,{key:"c",S,cur})],{padding:"16px 16px 12px"}),
      S.inc>0&&t("div",{className:"g",style:{gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:10,marginTop:10},
      children:[["Fixed costs",G.rec.cash+G.emi.cash+G.bill.cash],["Loan EMIs",G.emi.cash],
      ["Saved",G.sav.cash+G.sip.cash]].map(([l,x])=>plnCard([t("div",{key:"a",style:{fontSize:12,color:c.tm},children:l}),t("div",{key:"b",style:plnNf(17,{fontWeight:700,marginTop:3}),children:Math.round(x/S.inc*100)+"%"})],
      {padding:"11px 13px"},{key:l}))})]}),
    say.length>0&&o(Fragment,{children:[plnHead("What the numbers say"),
      plnCard(say.map((x,i)=>o("div",{key:i,className:"f ia",style:{gap:11,padding:"11px 0",borderBottom:i<say.length-1?`1px solid ${c.brs}`:"none"},
      children:[t(PlnIcon,{v:{ic:x.ic,col:x.col},size:38}),o("div",
      {className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,lineHeight:1.3},children:x.a}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:x.b})]}),
      x.tag?plnTag(x.tag[0],plnTint(x.tag[1])):x.btn?plnBtn(x.btn[0],()=>U.open(x.btn[1])):x.sec?plnBtn("See",()=>U.sec(x.sec)):null]})))]})]});
}
function PlnControl({S,data,persist,U,onArrange}){
  const O=plnOrder(data,"secs"),[cmd,sCmd]=useState(false);
  return o("div",{"data-pln":"control",children:[o("button",{"data-pln":"cmd",onClick:()=>sCmd(true),className:"f ia w100 tl act98 tr",
    style:{gap:10,minHeight:52,padding:"0 16px",borderRadius:16,border:`1px solid ${c.ac}66`,background:c.ac+"14",color:c.td,fontSize:15,marginBottom:12},
    children:[plnIcEl({ic:"pencil",col:"ac"},18),t("span",{className:"tru",children:"Type: gym is now 2,000 a month"})]}),
    cmd&&t(PlnCmdSheet,{S,data,persist,onClose:()=>sCmd(false)}),t("div",{style:{fontSize:13,color:c.tm,margin:"0 2px 12px"},children:"Tap a section to add, edit or delete anything in it."}),
    t("div",{className:"g",style:{gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:10},
      children:O.on.map(k=>o("button",{key:k,"data-sec":k,onClick:()=>U.sec(k),className:"tl act95 tr",
      style:{minWidth:0,minHeight:98,padding:"13px 12px",background:c.sfg,border:c.aurora?"none":`1px solid ${c.brs}`,boxShadow:c.aurora?cardSh():undefined,borderRadius:18,color:c.tx},children:[
      plnIcEl(plnSecIcon(data,k),22),t("div",{className:"tru",style:{fontSize:13,fontWeight:600,marginTop:9},children:PLN_SEC[k].l}),t("div",{className:"tru",style:{fontFamily:"var(--nf)",fontSize:12,color:c.td,marginTop:2},children:PLN_SEC[k].num(data,S)})]}))}),
    t("div",{style:{textAlign:"center",marginTop:16},children:plnBtn("Arrange and swap icons",onArrange)})]});
}

function PlannerPage({data,persist,onClose,onView,onTx}){
  const[ui,sUi0]=useState(_plnUi),sUi=p=>sUi0(s=>_plnUi={...s,...p}),[sh,sSh]=useState(null),[x,sX]=useState(null),[,tick]=useState(0),d=data,off=ui.off;
  // A new day, or coming back to the app, moves the dates on.
  useEffect(()=>{const f=()=>tick(n=>n+1),iv=setInterval(f,6e4);window.addEventListener("focus",f);return()=>{clearInterval(iv);window.removeEventListener("focus",f)}},[]);
  const day=plnDay0(Date.now()),{from,to}=plnRange(d,off),S=useMemo(()=>plnSum(d,from,to),[d,from,to,day]);
  plnTrack(from+":"+((d.accounts||[])[0]||{}).id,S);const mv=_plnMoved;
  const U={open:sSh,sec:k=>{sUi({sec:k});sTop()},onView,onTx},sTop=()=>{const e=document.querySelector("[data-pln=page]");if(e&&e.parentElement)e.parentElement.scrollTop=0};
  const go=auto=>{sUi({tab:"auto",auto});sTop()};U.auto=go;
  useNavAction("Add to planner",()=>sSh(ui.sec&&PLN_SEC[ui.sec].add.length>1?{add:ui.sec}:ui.sec&&PLN_SEC[ui.sec].add.length&&!PLN_SEC[ui.sec].add[0][0].startsWith("go:")?plnRoute(PLN_SEC[ui.sec].add[0][0]):{add:true}));
  const lab=new Date(from).toLocaleDateString("en-GB",new Date(from).getFullYear()!==new Date().getFullYear()?{month:"short",year:"numeric"}:{month:"long"}),
    sq=(l,ic,f,main)=>t("button",{onClick:f,"aria-label":l,className:"act90 tr f ia jc",style:{width:42,height:42,borderRadius:14,flexShrink:0,border:"none",background:main?c.ac:c.sf2,color:main?(c.onAc||fgOn(c.ac)):c.td},
    children:t(PLN_IC[ic].I,{size:20})});
  const arrow=(l,s,by)=>t("button",{onClick:()=>sUi({off:off+by}),"aria-label":l,className:"act90 tr",style:{width:34,height:44,background:"none",border:"none",color:c.td,fontSize:22,lineHeight:1},children:s});
  const income=S.C.income||S.inc;
  return o("div",{"data-pln":"page",style:{padding:`8px ${GUT}px 150px`,color:c.tx},children:[
    ui.sec?t(PlnSection,{key:ui.sec,k:ui.sec,S,data:d,persist,U,onBack:()=>{sUi({sec:null});sTop()},onTools:()=>sX("tools")}):ui.auto?t(PlaPages,{at:ui.auto,data:d,persist,U,go}):o(Fragment,{children:[
      o("div",{className:"f ia",style:{gap:8,marginBottom:12},
        children:[t(BB,{onClick:onClose}),o("div",{className:"f ia f1 minw0",
        children:[arrow("Previous month","‹",-1),t("button",{onClick:()=>sUi({off:0}),"aria-label":"Go to this month",className:"tru",
        style:{background:"none",border:"none",color:c.tx,fontFamily:c.hf,fontSize:22,fontWeight:700,padding:"0 2px"},children:lab}),arrow("Next month","›",1)]}),
        sq("Changes","history",()=>sX("log")),sq("Dashboard","board",()=>sUi({board:true}),true)]}),
      t(PlnSeg,{v:ui.tab,onPick:tab=>sUi({tab}),items:PLN_TABS.map(T=>[T[0],T[1],plnIcEl(plnTabIcon(d,T),17)])}),t("div",{style:{height:14}}),
      ui.tab==="auto"?t(PlnAuto,{data:d,persist,U,go}):ui.tab==="month"?t(PlnMonth,{key:from,S,data:d,persist,U}):ui.tab==="sheet"?t(PlnTable,{key:from,S,data:d,persist,U}):ui.tab==="control"?t(PlnControl,
        {S,data:d,persist,U,onArrange:()=>sX("secs")}):t(PlnLive,{S,data:d,persist,U,mv,onMvClose:()=>{_plnMoved=null;tick(n=>n+1)}})]}),
    ui.board&&t(PlnBoard,{S,data:d,persist,U,lab,onClose:()=>sUi({board:false}),onArrange:()=>sX("board")}),
    t(PlnSheets,{sh,sSh,S,data:d,persist,U}),x==="log"&&t(PlnChanges,{data:d,persist,onClose:()=>sX(null)}),(x==="secs"||x==="board")&&t(PlnArrange,{which:x,title:x==="secs"?"Arrange Control":"Boxes on the board",data:d,persist,onClose:()=>sX(null)}),
    x==="tools"&&t(BudgetPlanner,{data:d,persist,cur:d.currency,income,baseStart:plnRange(d).from,onClose:()=>sX(null),onOpenLoan:L=>{sX(null);_lnJump={id:L.id,tab:"details"};onView("loanTracker")}})]});
}

// === CARDS (CRED-style) ===
// === CARDS HUB: swipeable cards, quick actions, insights ===
const chAddM=(ts,k)=>{const d=new Date(ts);const day=d.getDate();const r=new Date(d.getFullYear(),d.getMonth()+k,1);r.setDate(Math.min(day,new Date(r.getFullYear(),r.getMonth()+1,0).getDate()));r.setHours(0,0,0,0);return r.getTime()};
const chSpendOf=e=>e.type==="reimbursement"?-(e.amount||0):(e.amount||0);
const chIsSpend=e=>e&&e.cardId&&e.type!=="card-payment"&&e.type!=="reimbursement"&&!e.archived;
// Everything the hub shows for one card, computed once per data change.
function chCardInfo(card,expenses,now){
  const credit=card.type==="credit",cy=credit?cc(card,expenses,now):null;
  const lastClose=cy?cy.lastClose:new Date(new Date(now).getFullYear(),new Date(now).getMonth(),1).getTime();
  const nextClose=cy?cy.nextClose:chAddM(lastClose,1);
  const mine=expenses.filter(e=>e.cardId===card.id&&!e.archived);
  const spends=mine.filter(chIsSpend),pays=mine.filter(e=>e.type==="card-payment"||e.type==="reimbursement");
  const cycSpend=spends.filter(e=>e.date>=lastClose).reduce((s,e)=>_ad(s,e.amount),0);
  const out=cy?cy.outstanding:0,used=out+(cy?cy.currentSpend:0),lim=Number(card.limit)||0;
  const util=lim>0?Math.min(999,used/lim*100):null;
  const freeDays=cy?Math.ceil((nextClose+(cy.dueDate-lastClose)-now)/864e5):null;   // days until the bill for spends made today falls due
  return{card,cy,credit,lastClose,nextClose,spends,pays,cycSpend,out,used,lim,util,freeDays};
}
function chRanges(info,now){
  const d=new Date(now),ms=(k)=>new Date(d.getFullYear(),d.getMonth()-k,1).getTime();
  return[{id:"cycle",label:"This cycle",s:info.lastClose,e:Infinity},{id:"last",label:"Last cycle",s:chAddM(info.lastClose,-1),e:info.lastClose},{id:"3m",label:"3 months",s:ms(2),e:Infinity},{id:"12m",label:"12 months",s:ms(11),e:Infinity}];
}
// Where you were inside Cards (card, tab, statement check). Kept in memory so opening an entry, editing it and
// coming back lands you on the same screen; cleared when you leave Cards with the back arrow.
let _hubState={},_stmtDraft={};
function ChCardFace({info,cur,active,onClick}){
  const card=info.card,g=gr(card.gradient||"ink"),nw=NW.find(x=>x.id===card.network)||NW[5],cy=info.cy,hasDue=cy&&cy.outstanding>0;
  return o("button",{onClick,"aria-label":"Open "+card.name,className:"act98",style:{flex:"0 0 82%",scrollSnapAlign:"center",border:"none",padding:0,background:"transparent",color:"inherit",textAlign:"left",transform:active?"scale(1)":"scale(.93)",opacity:active?1:.62,transition:"transform .35s cubic-bezier(.2,.9,.2,1),opacity .35s ease",willChange:"transform"},children:
    o("div",{style:{position:"relative",overflow:"hidden",borderRadius:20,padding:"18px 18px 16px",minHeight:176,background:`linear-gradient(135deg,${g.from} 0%,${g.to} 100%)`,boxShadow:active?"0 18px 36px rgba(0,0,0,.28)":"0 6px 14px rgba(0,0,0,.16)",transition:"box-shadow .35s ease"},children:[
      t("div",{style:{position:"absolute",top:-50,right:-40,width:180,height:180,borderRadius:"50%",background:"rgba(255,255,255,.08)"}}),
      t("div",{style:{position:"absolute",inset:0,background:"linear-gradient(150deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,0) 45%)",pointerEvents:"none"}}),
      o("div",{className:"f ist jb",style:{position:"relative"},children:[o("div",{className:"minw0",children:[t("div",{style:{fontSize:10.5,letterSpacing:1,color:"rgba(255,255,255,.7)",fontFamily:'var(--nf)'},children:(card.bankName||"BANK").toUpperCase()}),t("div",{className:"tru",style:{fontSize:16,color:"#fff",fontWeight:600,marginTop:2},children:card.name})]}),t("span",{style:{fontSize:10,letterSpacing:1,color:"rgba(255,255,255,.85)",fontFamily:'var(--nf)',fontWeight:700},children:nw.label.toUpperCase()})]}),
      t("div",{style:{position:"relative",fontFamily:'var(--nf)',fontSize:15,letterSpacing:3,color:"rgba(255,255,255,.88)",margin:"22px 0 14px"},children:card.last4?"•••• •••• •••• "+card.last4:"•••• •••• •••• ····"}),
      o("div",{className:"f ib jb",style:{position:"relative"},children:[
        info.credit?o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:19,fontWeight:700,color:"#fff"},children:fm(hasDue?cy.outstanding:info.cycSpend,cur)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:.6,fontWeight:700,marginTop:2,color:hasDue?(cy.overdue?"rgba(255,130,130,.95)":cy.daysUntilDue<=5?"rgba(255,210,100,.95)":"rgba(255,255,255,.8)"):"rgba(255,255,255,.7)"},children:hasDue?(cy.overdue?"OVERDUE":cy.daysUntilDue===0?"DUE TODAY":"DUE IN "+cy.daysUntilDue+" DAYS"):"NO DUES · SPENT THIS CYCLE"})]})
          :o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:19,fontWeight:700,color:"#fff"},children:fm(info.cycSpend,cur)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:.6,fontWeight:700,marginTop:2,color:"rgba(255,255,255,.7)"},children:"SPENT THIS MONTH"})]}),
        t("span",{style:{fontSize:10,letterSpacing:1,color:"rgba(255,255,255,.6)",fontFamily:'var(--nf)',textTransform:"uppercase"},children:card.type})]})
    ]})});
}
function ChPaySheet({info,data,cur,onClose,onPay}){
  const accts=data.accounts||[],[am,sAm]=useState(info.out>0?String(Math.round(info.out*100)/100):""),[aId,sAId]=useState((accts[0]||{}).id||""),[dt,sDt]=useState(tsToYMD(Date.now()));
  const v=parseFloat(am)>0&&aId&&lnFromYMD(dt);
  const chip=(l,val)=>t("button",{key:l,onClick:()=>sAm(String(val)),className:"act95 trt",style:{padding:"6px 12px",borderRadius:999,fontSize:12,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx},children:l});
  return t(Sht,{onClose,footer:o("div",{className:"f",style:{gap:10},children:[lnBtn("Cancel",onClose),lnBtn("Record payment",()=>{onPay({cardId:info.card.id,accountId:aId,amount:parseFloat(am),date:lnFromYMD(dt)+12*36e5});onClose()},true,v?null:{opacity:.5,pointerEvents:"none"})]}),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:"Mark as paid"}),
    t("div",{style:{fontSize:12.5,color:c.td,margin:"4px 0 14px"},children:info.card.name+(info.out>0?" · outstanding "+fm(info.out,cur):" · nothing outstanding")}),
    t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"AMOUNT"}),
    t("input",{value:am,inputMode:"decimal",onChange:e=>sAm(e.target.value.replace(/[^\d.]/g,"")),style:{...lnInp(),margin:"6px 0 8px"}}),
    o("div",{className:"f",style:{gap:6,flexWrap:"wrap",marginBottom:14},children:[info.out>0&&chip("Full "+fm(info.out,cur),Math.round(info.out*100)/100),info.cy&&info.cy.lastStmt>0&&chip("Statement "+fm(info.cy.lastStmt,cur),info.cy.lastStmt)]}),
    t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"PAY FROM"}),
    o("div",{className:"f",style:{gap:6,flexWrap:"wrap",margin:"6px 0 14px"},children:accts.length?accts.map(a=>t("button",{key:a.id,onClick:()=>sAId(a.id),className:"act95 trt",style:{padding:"8px 13px",borderRadius:10,fontSize:12.5,background:aId===a.id?c.ac+"26":c.sf2,border:`1px solid ${aId===a.id?c.ac:c.brs}`,color:c.tx},children:a.name})):t("span",{style:{fontSize:12,color:c.tm},children:"Add an account first"})}),
    t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"PAID ON"}),
    t("input",{type:"date",value:dt,onChange:e=>sDt(e.target.value),style:{...lnInp(),margin:"6px 0 16px"}})]})});
}
// === CARD MILESTONES (spend targets that waive a fee / unlock a reward) ===
function chMsCounts(card,m,expenses){
  const s=lnFromYMD(m.from)||0,e=cbNextDay(lnFromYMD(m.to)||Date.now());
  const words=String(m.exclWords||"").toLowerCase().split(",").map(x=>x.trim()).filter(Boolean),cats=m.exclCats||[],xi=m.exclIds||[],ii=m.inclIds||[];
  const all=expenses.filter(x=>chIsSpend(x)&&x.cardId===card.id&&x.date>=s&&x.date<e).sort((a,b)=>b.date-a.date);
  const counted=[],excluded=[];
  for(const x of all){
    const hay=[x.merchant,x.payee,x.note,x.subcategory].filter(Boolean).join(" ").toLowerCase();
    const auto=cats.includes(x.category)||words.some(w=>hay.includes(w));
    const forced=ii.includes(x.id),out=xi.includes(x.id)||(auto&&!forced);
    (out?excluded:counted).push({e:x,why:xi.includes(x.id)?"manual":cats.includes(x.category)?"category":"keyword"});
  }
  return{s,e,counted,excluded};
}
function chMsState(card,m,expenses,now){
  const k=chMsCounts(card,m,expenses),adj=Number(m.adj)||0,target=Number(m.target)||0;
  const spend=Math.max(0,k.counted.reduce((a,r)=>a+r.e.amount,0)+adj),total=Math.max(1,k.e-k.s),elapsed=Math.max(0,Math.min(total,now-k.s));
  const daysLeft=Math.max(0,Math.ceil((k.e-now)/864e5)),remaining=Math.max(0,target-spend),pct=target>0?Math.min(100,spend/target*100):0,timePct=elapsed/total*100;
  const projected=elapsed>0?spend/elapsed*total:spend;
  let status;
  if(target>0&&spend>=target)status="achieved";else if(now>=k.e)status="missed";else if(now<k.s)status="upcoming";else if(projected>=target)status="ontrack";else status=daysLeft<=30?"danger":"behind";
  return{...k,spend,target,remaining,pct,timePct,daysLeft,perDay:daysLeft>0?remaining/daysLeft:remaining,projected,status,adj};
}
const CH_MS_ST={achieved:{l:"Achieved",c:()=>c.mt},ontrack:{l:"On track",c:()=>c.mt},behind:{l:"Behind",c:()=>c.gd},danger:{l:"At risk",c:()=>c.ro},missed:{l:"Missed",c:()=>c.ro},upcoming:{l:"Not started",c:()=>c.tm}};
function chMsAlerts(data,now){
  const out=[];for(const card of data.cards||[])for(const m of card.milestones||[]){const st=chMsState(card,m,data.expenses||[],now);if(st.status==="danger"||(st.status==="behind"&&st.daysLeft<=60))out.push({card,m,st})}
  return out.sort((a,b)=>a.st.daysLeft-b.st.daysLeft);
}
function ChRing({pct,col,size=68,label}){
  const r=size/2-6,cf=2*Math.PI*r;
  return o("div",{style:{position:"relative",width:size,height:size,flexShrink:0},children:[o("svg",{width:size,height:size,style:{transform:"rotate(-90deg)"},children:[t("circle",{cx:size/2,cy:size/2,r,fill:"none",stroke:c.sf2,strokeWidth:6}),t("circle",{cx:size/2,cy:size/2,r,fill:"none",stroke:col,strokeWidth:6,strokeLinecap:"round",strokeDasharray:cf,strokeDashoffset:cf*(1-Math.min(100,pct)/100),style:{transition:"stroke-dashoffset .8s cubic-bezier(.2,.9,.2,1)"}})]}),t("div",{style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:'var(--nf)',fontSize:size>60?14:12,color:c.tx},children:label||Math.round(pct)+"%"})]});
}
function ChMsForm({init,cur,onClose,onSave,onDelete}){
  const[f,sF]=useState(init),up=p=>sF(v=>({...v,...p}));
  const cats=ceAll(),ok=f.name.trim()&&parseFloat(f.target)>0&&lnFromYMD(f.from)&&lnFromYMD(f.to)&&lnFromYMD(f.to)>=lnFromYMD(f.from);
  const lab=x=>t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",margin:"14px 0 6px"},children:x});
  return t(Sht,{onClose,footer:o("div",{className:"f",style:{gap:10},children:[init.id&&lnBtn("Delete",onDelete,false,{color:c.ro,flex:"0 0 auto",padding:"13px 18px"}),lnBtn("Cancel",onClose),lnBtn("Save",()=>onSave({...f,name:f.name.trim(),target:parseFloat(f.target),fee:parseFloat(f.fee)||0,adj:parseFloat(f.adj)||0}),true,ok?null:{opacity:.5,pointerEvents:"none"})]}),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:init.id?"Edit milestone":"New milestone"}),
    lab("NAME"),t("input",{value:f.name,onChange:e=>up({name:e.target.value}),placeholder:"e.g. Annual fee waiver",style:lnInp()}),
    lab("SPEND TARGET"),t("input",{value:f.target,inputMode:"decimal",onChange:e=>up({target:e.target.value.replace(/[^\d.]/g,"")}),placeholder:"150000",style:lnInp()}),
    o("div",{className:"f",style:{gap:10},children:[o("div",{className:"f1",children:[lab("FROM"),t("input",{type:"date",value:f.from,onChange:e=>up({from:e.target.value}),style:lnInp()})]}),o("div",{className:"f1",children:[lab("TO"),t("input",{type:"date",value:f.to,onChange:e=>up({to:e.target.value}),style:lnInp()})]})]}),
    lab("FEE YOU PAY IF MISSED (OPTIONAL)"),t("input",{value:f.fee,inputMode:"decimal",onChange:e=>up({fee:e.target.value.replace(/[^\d.]/g,"")}),placeholder:"e.g. 2999",style:lnInp()}),
    lab("REWARD / NOTE (OPTIONAL)"),t("input",{value:f.note,onChange:e=>up({note:e.target.value}),placeholder:"e.g. fee waived, 4 lounge passes",style:lnInp()}),
    lab("DON'T COUNT THESE CATEGORIES"),
    o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:cats.map(x=>{const on=(f.exclCats||[]).includes(x.id);return t("button",{key:x.id,onClick:()=>up({exclCats:on?f.exclCats.filter(i=>i!==x.id):[...(f.exclCats||[]),x.id]}),className:"act95 trt",style:{padding:"6px 11px",borderRadius:999,fontSize:12,background:on?c.ro+"22":c.sf2,border:`1px solid ${on?c.ro:c.brs}`,color:on?c.ro:c.tx},children:(x.emoji||"")+" "+x.label})})}),
    lab("DON'T COUNT SPENDS CONTAINING (COMMA SEPARATED)"),t("input",{value:f.exclWords,onChange:e=>up({exclWords:e.target.value}),placeholder:"fuel, rent, wallet, insurance",style:lnInp()}),
    t("div",{style:{fontSize:10.5,color:c.tm,marginTop:5,lineHeight:1.4},children:"Matches the merchant, note or sub-category. You can also exclude or include single spends later."}),
    lab("MANUAL ADJUSTMENT (+ / −, OPTIONAL)"),t("input",{value:f.adj,inputMode:"decimal",onChange:e=>up({adj:e.target.value.replace(/[^\d.-]/g,"")}),placeholder:"spends the app can't see, e.g. 12000",style:lnInp()}),
    t("div",{style:{height:6}})]})});
}
function ChMilestones({info,data,cur,onUpdateCard,onFlt}){
  const card=info.card,list=card.milestones||[],now=Date.now(),[form,sForm]=useState(null),[open,sOpen]=useState(null),[sw,sSw]=useState("counted");
  const save=m=>{const ms=m.id?list.map(x=>x.id===m.id?m:x):[...list,{...m,id:"ms_"+uid()}];onUpdateCard({id:card.id,milestones:ms});sForm(null)};
  const patch=(id,p)=>onUpdateCard({id:card.id,milestones:list.map(x=>x.id===id?{...x,...p}:x)});
  const blank=()=>{const d=new Date();const e=new Date(d.getFullYear()+1,d.getMonth(),d.getDate()-1);return{name:"",target:"",from:tsToYMD(d.getTime()),to:tsToYMD(e.getTime()),fee:"",note:"",exclCats:[],exclWords:"",adj:""}};
  const states=list.map(m=>({m,st:chMsState(card,m,data.expenses||[],now)}));
  const atRisk=states.filter(x=>x.st.status==="danger"||x.st.status==="behind").reduce((a,x)=>a+(x.m.fee||0),0);
  return o(Fragment,{children:[
    states.length>0&&atRisk>0&&t("div",{style:{marginTop:12,padding:"11px 14px",background:c.ro+"14",border:`1px solid ${c.ro}44`,borderRadius:14,fontSize:12.5,color:c.tx,lineHeight:1.45},children:"⚠️ "+fm(atRisk,cur)+" in fees are at risk on this card if you don't catch up."}),
    ...states.map(({m,st})=>{
      const col=CH_MS_ST[st.status].c(),isOpen=open===m.id,rows=sw==="counted"?st.counted:st.excluded;
      return lnCard([
        o("button",{key:"t",onClick:()=>{sOpen(isOpen?null:m.id);sSw("counted")},className:"w100 f ia act98 trt",style:{gap:14,background:"transparent",border:"none",padding:0,color:"inherit",textAlign:"left"},children:[
          t(ChRing,{pct:st.pct,col}),
          o("div",{className:"f1 minw0",children:[o("div",{className:"f ia jb",style:{gap:8},children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:m.name}),t("span",{style:{fontSize:10,fontWeight:700,letterSpacing:.5,color:col,border:`1px solid ${col}66`,borderRadius:999,padding:"2px 8px",flexShrink:0,fontFamily:'var(--nf)'},children:CH_MS_ST[st.status].l.toUpperCase()})]}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx,marginTop:4},children:fm(st.spend,cur)+" of "+fm(st.target,cur)}),
            t("div",{style:{fontSize:11.5,color:st.status==="danger"||st.status==="missed"?c.ro:c.td,marginTop:3,lineHeight:1.4},children:st.status==="achieved"?"Target met 🎉"+(st.spend>st.target?" · "+fm(st.spend-st.target,cur)+" extra":""):st.status==="missed"?"Missed by "+fm(st.remaining,cur):st.status==="upcoming"?"Starts "+lnFmtD(st.s):fm(st.remaining,cur)+" to go · "+st.daysLeft+" days left · ~"+fm(st.perDay,cur)+"/day"})]})]}),
        o("div",{key:"b",style:{marginTop:12},children:[
          o("div",{className:"f jb",style:{fontSize:10,color:c.tm,fontFamily:'var(--nf)',letterSpacing:.5,marginBottom:4},children:[t("span",{children:lnFmtD(st.s)+" → "+lnFmtD(st.e-1)}),t("span",{children:"time "+Math.round(st.timePct)+"% · spend "+Math.round(st.pct)+"%"})]}),
          o("div",{style:{position:"relative",height:7,borderRadius:4,background:c.sf2,overflow:"hidden"},children:[t("div",{style:{position:"absolute",left:0,top:0,bottom:0,width:st.timePct+"%",background:c.brs}}),t("div",{style:{position:"absolute",left:0,top:0,bottom:0,width:st.pct+"%",background:col,borderRadius:4,transition:"width .7s cubic-bezier(.2,.9,.2,1)"}})]}),
          st.status!=="achieved"&&st.status!=="missed"&&st.status!=="upcoming"&&t("div",{style:{fontSize:11,color:c.tm,marginTop:6},children:"At this pace you'll reach "+fm(st.projected,cur)+(st.projected>=st.target?" — on track.":" — "+fm(st.target-st.projected,cur)+" short.")}),
          (m.fee>0||m.note)&&t("div",{style:{fontSize:11.5,color:st.status==="missed"?c.ro:c.td,marginTop:6},children:[m.fee>0?(st.status==="achieved"?"✅ "+fm(m.fee,cur)+" fee waived":st.status==="missed"?"💸 "+fm(m.fee,cur)+" fee applies":"💸 "+fm(m.fee,cur)+" fee if missed"):"",m.fee>0&&m.note?" · ":"",m.note||""].join("")})]}),
        isOpen&&o("div",{key:"x",style:{marginTop:12,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[
          o("div",{className:"f",style:{gap:6,marginBottom:8},children:[cbChip(sw==="counted","Counted · "+st.counted.length,()=>sSw("counted"),"c"),cbChip(sw==="excluded","Not counted · "+st.excluded.length,()=>sSw("excluded"),"x")]}),
          st.adj!==0&&t("div",{style:{fontSize:11.5,color:c.td,marginBottom:6},children:"Manual adjustment "+(st.adj>0?"+":"−")+fm(Math.abs(st.adj),cur)}),
          rows.length===0?t("div",{style:{fontSize:12,color:c.tm,padding:"6px 0"},children:sw==="counted"?"No spends counted yet.":"Nothing excluded."}):rows.slice(0,40).map(({e,why},i)=>o("div",{key:e.id,className:"f ia jb",style:{padding:"8px 0",borderTop:i?`1px solid ${c.brs}`:"none",gap:8},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:12.5,color:c.tx},children:co(e.category).emoji+" "+(e.merchant||e.payee||co(e.category).label)}),t("div",{style:{fontSize:10.5,color:c.tm},children:lnFmtD(e.date)+(sw==="excluded"?" · by "+why:"")})]}),o("div",{className:"f ia",style:{gap:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:c.tx},children:fm(e.amount,cur)}),t("button",{onClick:()=>sw==="counted"?patch(m.id,{exclIds:[...(m.exclIds||[]),e.id],inclIds:(m.inclIds||[]).filter(x=>x!==e.id)}):patch(m.id,{inclIds:[...(m.inclIds||[]),e.id],exclIds:(m.exclIds||[]).filter(x=>x!==e.id)}),className:"act95 trt",style:{padding:"5px 10px",borderRadius:8,border:`1px solid ${c.brs}`,background:"transparent",color:sw==="counted"?c.ro:c.mt,fontSize:11},children:sw==="counted"?"Exclude":"Count"})]})]})),
          rows.length>40&&t("div",{style:{fontSize:11,color:c.tm,padding:"6px 0"},children:"Showing the latest 40 of "+rows.length+"."}),
          o("div",{className:"f",style:{gap:10,marginTop:12},children:[lnBtn("View spends",()=>onFlt&&onFlt({title:m.name+" · counted spends",items:st.counted.map(r=>r.e)}),false,{fontSize:13,padding:"10px 0"}),lnBtn("Edit",()=>sForm({...m,target:String(m.target),fee:m.fee?String(m.fee):"",adj:m.adj?String(m.adj):"",note:m.note||"",exclWords:m.exclWords||"",exclCats:m.exclCats||[]}),true,{fontSize:13,padding:"10px 0"})]})]})
      ],{marginTop:12,marginBottom:0})}),
    list.length===0&&lnCard([t("div",{key:"e",style:{fontSize:13,color:c.td,lineHeight:1.55},children:"Track a spend target on "+card.name+" — like “spend ₹1.5L in a year to waive the annual fee”. You'll see progress, the daily spend needed, and a warning before you'd have to pay the fee."})],{marginTop:12,marginBottom:0}),
    t("div",{className:"f",style:{marginTop:12},children:lnBtn("＋ Add milestone",()=>sForm(blank()),true)}),
    form&&t(ChMsForm,{init:form,cur,onClose:()=>sForm(null),onSave:save,onDelete:()=>{onUpdateCard({id:card.id,milestones:list.filter(x=>x.id!==form.id)});sForm(null);sOpen(null)}})]});
}
// === CARD PAYMENT HISTORY ===
function chPayStatus(e,card,expenses){
  if(!card||card.type!=="credit")return{k:"paid",l:"Paid",col:c.mt};
  const before=expenses.filter(x=>x.cardId===card.id&&x.date<e.date),cy=cc(card,before,e.date);
  if(cy.lastStmt<=0.5)return{k:"advance",l:"Advance",col:c.ac};
  if(e.amount<cy.lastStmt-0.5)return{k:"partial",l:"Partial",col:c.gd};
  return e.date>cy.dueDate+864e5-1?{k:"late",l:"Late",col:c.ro}:{k:"ontime",l:"On time",col:c.mt};
}
function chPayRows(data,filt){
  const cards=data.cards||[],exp=data.expenses||[],cm=new Map(cards.map(x=>[x.id,x])),am=new Map((data.accounts||[]).map(a=>[a.id,a]));
  let rows=exp.filter(e=>e.cardId&&(e.type==="card-payment"||e.type==="reimbursement")&&!e.archived).map(e=>({e,card:cm.get(e.cardId),acc:am.get(e.accountId),st:chPayStatus(e,cm.get(e.cardId),exp)}));
  if(filt.cards.length)rows=rows.filter(r=>filt.cards.includes(r.e.cardId));
  if(filt.status!=="all")rows=rows.filter(r=>r.st.k===filt.status);
  if(filt.month!=="all")rows=rows.filter(r=>tsToYMD(r.e.date).slice(0,7)===filt.month);
  const q=filt.q.trim().toLowerCase();if(q)rows=rows.filter(r=>[r.card&&r.card.name,r.acc&&r.acc.name,r.e.note,r.e.merchant,String(r.e.amount)].filter(Boolean).join(" ").toLowerCase().includes(q));
  rows.sort(filt.sort==="old"?(a,b)=>a.e.date-b.e.date:filt.sort==="high"?(a,b)=>b.e.amount-a.e.amount:(a,b)=>b.e.date-a.e.date);
  return rows;
}
function chExport(kind,rows,cur){
  const head=["Date","Card","Last 4","Amount","Paid from","Status","Note"];
  const body=rows.map(r=>[new Date(r.e.date).toLocaleDateString("en-CA"),r.card?r.card.name:"",r.card?r.card.last4||"":"",Number((r.e.amount||0).toFixed(2)),r.acc?r.acc.name:"",r.st.l,r.e.note||""]);
  const total=rows.reduce((a,r)=>a+(r.e.amount||0),0),name="card_payment_history";
  if(kind==="csv"){dlCSV(name+".csv",[head,...body,[],["","","Total",total.toFixed(2),"","",""]]);return}
  if(kind==="xlsx"){const X=window.XLSX;if(!X){alert("Excel library isn't loaded — check your connection and reload.");return}const wb=X.utils.book_new();X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([head,...body,[],["","","Total",total,"","",""]]),"Payments");X.writeFile(wb,name+".xlsx");return}
  const f=n=>cur+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  _printHTML(`<!doctype html><html><head><meta charset="utf-8"><title>Card payment history</title><style>body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;margin:24px;font-size:12px;color:#111}h1{font-size:18px;margin:0 0 4px}.s{color:#666;margin-bottom:12px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:6px 7px;border-bottom:1px solid #e6e6e6}th{font-size:10px;text-transform:uppercase;color:#666}.r{text-align:right}</style></head><body><h1>Card payment history</h1><div class="s">${rows.length} payments · total ${f(total)}</div><table><thead><tr><th>Date</th><th>Card</th><th class="r">Amount</th><th>Paid from</th><th>Status</th><th>Note</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${_htmlEsc(lnFmtD(r.e.date))}</td><td>${_htmlEsc((r.card?r.card.name:"")+(r.card&&r.card.last4?" ··"+r.card.last4:""))}</td><td class="r">${f(r.e.amount)}</td><td>${_htmlEsc(r.acc?r.acc.name:"")}</td><td>${_htmlEsc(r.st.l)}</td><td>${_htmlEsc(r.e.note||"")}</td></tr>`).join("")}</tbody></table></body></html>`);
}
function ChHistory({data,cur,cardId,onTx,onAddPay}){
  const cards=data.cards||[],[filt,sFilt]=useState({cards:cardId?[cardId]:[],status:"all",month:"all",q:"",sort:"new"}),[exp,sExp]=useState(false);
  useEffect(()=>{sFilt(f=>({...f,cards:cardId?[cardId]:[]}))},[cardId]);
  const all=useMemo(()=>chPayRows(data,{cards:[],status:"all",month:"all",q:"",sort:"new"}),[data.expenses,data.cards,data.accounts]);
  const rows=useMemo(()=>chPayRows(data,filt),[data.expenses,data.cards,data.accounts,filt]);
  const months=[...new Set(all.map(r=>tsToYMD(r.e.date).slice(0,7)))].sort().reverse();
  const groups=[];rows.forEach(r=>{const k=tsToYMD(r.e.date).slice(0,7);let g=groups[groups.length-1];if(!g||g.k!==k){g={k,items:[],tot:0};groups.push(g)}g.items.push(r);g.tot+=r.e.amount});
  const total=rows.reduce((a,r)=>a+r.e.amount,0),late=rows.filter(r=>r.st.k==="late").length;
  const mLabel=k=>new Date(+k.slice(0,4),+k.slice(5,7)-1,1).toLocaleDateString("en-GB",{month:"short",year:"numeric"}).toUpperCase();
  const sel=(label,val,opts,on)=>o("select",{value:val,onChange:e=>on(e.target.value),"aria-label":label,style:{flexShrink:0,background:c.sf2,border:`1px solid ${val!=="all"&&val!=="new"?c.ac:c.brs}`,borderRadius:999,padding:"7px 10px",fontSize:12,color:c.tx,outline:"none",fontFamily:"var(--tf)"},children:opts.map(([v,l])=>t("option",{key:v,value:v,children:l}))});
  return o(Fragment,{children:[
    o("div",{className:"f ia jb",style:{marginTop:12,gap:8},children:[o("div",{className:"minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.tx},children:fm(total,cur)}),t("div",{style:{fontSize:11,color:c.tm},children:rows.length+" payment"+(rows.length===1?"":"s")+(late?" · "+late+" late":"")})]}),o("div",{className:"f",style:{gap:6},children:[t("button",{onClick:onAddPay,className:"act95 trt",style:{padding:"8px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:"transparent",color:c.ac,fontSize:12.5},children:"＋ Record"}),t("button",{onClick:()=>sExp(true),disabled:!rows.length,"aria-label":"Export",className:"act95 trt",style:{padding:"8px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:"transparent",color:c.tx,fontSize:12.5,opacity:rows.length?1:.4},children:"⬇ Export"})]})]}),
    o("div",{className:"f",style:{gap:6,overflowX:"auto",margin:"10px 0 0",paddingBottom:2},children:[
      sel("Card",filt.cards.length===1?filt.cards[0]:"all",[["all","All cards"],...cards.map(x=>[x.id,x.name])],v=>sFilt(f=>({...f,cards:v==="all"?[]:[v]}))),
      sel("Status",filt.status,[["all","Any status"],["ontime","On time"],["late","Late"],["partial","Partial"],["advance","Advance"],["paid","Paid"]],v=>sFilt(f=>({...f,status:v}))),
      sel("Month",filt.month,[["all","All months"],...months.map(m=>[m,mLabel(m)])],v=>sFilt(f=>({...f,month:v}))),
      sel("Sort",filt.sort,[["new","Newest"],["old","Oldest"],["high","Highest"]],v=>sFilt(f=>({...f,sort:v})))]}),
    t("input",{value:filt.q,onChange:e=>sFilt(f=>({...f,q:e.target.value})),placeholder:"Search card, account, note or amount…",style:{...lnInp(),marginTop:8,padding:"10px 12px",fontSize:13}}),
    rows.length===0?t("div",{style:{padding:"28px 0",textAlign:"center",color:c.tm,fontSize:13},children:all.length?"No payments match these filters.":"No card payments yet. Use “Record” to add one."}):groups.map(g=>o("div",{key:g.k,style:{marginTop:14},children:[
      o("div",{className:"f jb",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:6},children:[t("span",{children:mLabel(g.k)}),t("span",{children:fm(g.tot,cur)})]}),
      t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"2px 14px"},children:g.items.map((r,i)=>o("button",{key:r.e.id,onClick:()=>onTx&&onTx(r.e),className:"w100 f ia jb act98 trt",style:{padding:"12px 0",borderTop:i?`1px solid ${c.brs}`:"none",background:"transparent",border:"none",borderTopStyle:i?"solid":"none",color:"inherit",textAlign:"left",gap:10},children:[
        o("div",{className:"f ia minw0",style:{gap:11},children:[t("span",{style:{width:34,height:34,borderRadius:10,flexShrink:0,background:r.card?`linear-gradient(135deg,${gr(r.card.gradient||"ink").from},${gr(r.card.gradient||"ink").to})`:c.sf2}}),o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:r.card?r.card.name+(r.card.last4?" ·· "+r.card.last4:""):"Card"}),o("div",{className:"f ia",style:{gap:6,marginTop:2,flexWrap:"wrap"},children:[t("span",{style:{fontSize:10.5,color:c.tm},children:lnFmtD(r.e.date)+(r.acc?" · from "+r.acc.name:"")}),t("span",{style:{fontSize:9.5,fontWeight:700,color:r.st.col,border:`1px solid ${r.st.col}55`,borderRadius:999,padding:"0 7px"},children:r.st.l.toUpperCase()})]}),r.e.note&&r.e.note!=="Credit card bill payment"&&t("div",{className:"tru",style:{fontSize:10.5,color:c.td,marginTop:2},children:r.e.note})]})]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx,flexShrink:0},children:fm(r.e.amount,cur)})]}))})]})),
    exp&&t(Sht,{onClose:()=>sExp(false),children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:"Export payment history"}),t("div",{style:{fontSize:12.5,color:c.td,margin:"4px 0 14px"},children:rows.length+" payments with the current filters."}),o("div",{className:"f",style:{gap:10},children:[lnBtn("📄 PDF",()=>{chExport("pdf",rows,cur);sExp(false)},true),lnBtn("📊 Excel",()=>{chExport("xlsx",rows,cur);sExp(false)}),lnBtn("CSV",()=>{chExport("csv",rows,cur);sExp(false)})]})]})})]});
}
function ChStatements({info,data,onAddExpenses,onMarkChecked,onTx,onUpdateCard,cur}){
  const card=info.card,rec=card.stmtRecon||[],hist=card.stmtHist||[];
  const mem=(_hubState.stm||{})[card.id]||{};
  const[view,sView]=useState(mem.view||"new"),[reopen,sReopen]=useState(()=>mem.reopenId?((card.stmtHist||[]).find(x=>x.id===mem.reopenId)||null):null);
  useEffect(()=>{_hubState={..._hubState,stm:{...(_hubState.stm||{}),[card.id]:{view,reopenId:reopen?reopen.id:null}}}},[view,reopen,card.id]);
  const latest=useRef(card),dataRef=useRef(data);latest.current=card;dataRef.current=data;
  const cardOf=id=>(dataRef.current.cards||[]).find(x=>x.id===id)||latest.current;
  // Upsert one statement check (auto-saved by the analyzer). Writes only when something really changed.
  const saveHist=useRef(null);
  saveHist.current=en=>{
    const tgt=cardOf(en.cardId||card.id),cur2=tgt.stmtHist||[],old=cur2.find(x=>x.id===en.id);
    if(old){const same=old.verified===en.verified&&old.missing===en.missing&&old.extra===en.extra&&old.stmtTotal===en.stmtTotal&&old.appTotal===en.appTotal&&JSON.stringify(old.links||{})===JSON.stringify(en.links||{})&&old.rows.length===en.rows.length;if(same)return}
    const next=old?cur2.map(x=>x.id===en.id?{...en,at:x.at,upd:Date.now(),status:x.status}:x):[{...en,upd:Date.now(),status:"checked"},...cur2].slice(0,30);
    onUpdateCard({id:tgt.id,stmtHist:next});
  };
  const onRecon=en=>{const tgt=cardOf(en.cardId||card.id),nx=(tgt.stmtHist||[]).map(x=>x.id===en.histId?{...x,status:"reconciled"}:x);onUpdateCard({id:tgt.id,stmtRecon:[en,...(tgt.stmtRecon||[])],stmtHist:nx})};
  const del=id=>onUpdateCard({id:card.id,stmtHist:hist.filter(x=>x.id!==id)});
  const histIds=new Set(hist.map(x=>x.id));
  const oldRec=rec.filter(r=>!r.histId||!histIds.has(r.histId));
  const seg=(k,l)=>t("button",{key:k,onClick:()=>sView(k),className:"tr f1",style:{padding:"8px 0",borderRadius:999,border:"none",fontSize:12,fontWeight:600,background:view===k?c.ac:"transparent",color:view===k?(c.onAc||"#0a0a0a"):c.td},children:l});
  return o(Fragment,{children:[
    o("div",{className:"f",style:{gap:4,background:c.sf2,borderRadius:999,padding:4,marginTop:12},children:[seg("new","New check"),seg("hist","History · "+(hist.length+oldRec.length))]}),
    view==="hist"&&o("div",{style:{marginTop:12},children:[
      hist.length+oldRec.length===0&&t("div",{style:{padding:"26px 0",textAlign:"center",color:c.tm,fontSize:13,lineHeight:1.5},children:"No statements checked yet. Every statement you compare is saved here automatically, so you can reopen it later without uploading it again."}),
      ...hist.map(h=>lnCard([
        o("div",{key:"a",className:"f ia jb",style:{gap:8},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:14,color:c.tx,fontWeight:600},children:lnFmtD(h.from)+" – "+lnFmtD(h.to)}),t("div",{className:"tru",style:{fontSize:11,color:c.tm,marginTop:2},children:(h.name||"Statement")+" · saved "+lnFmtD(h.at)})]}),t("span",{style:{fontSize:10,fontWeight:700,letterSpacing:.5,color:h.status==="reconciled"?c.mt:h.missing||h.extra?c.gd:c.mt,border:`1px solid ${(h.status==="reconciled"?c.mt:h.missing||h.extra?c.gd:c.mt)}66`,borderRadius:999,padding:"2px 8px",flexShrink:0,fontFamily:'var(--nf)'},children:h.status==="reconciled"?"RECONCILED":h.missing||h.extra?"NEEDS A LOOK":"ALL MATCH"})]}),
        o("div",{key:"b",className:"f",style:{gap:8,marginTop:10},children:[["STATEMENT",fm(h.stmtTotal,cur),c.tx],["VERIFIED",String(h.verified),c.mt],["NOT LOGGED",String(h.missing),h.missing?c.co:c.tx],["EXTRA",String(h.extra),h.extra?c.gd:c.tx]].map(([k,v,col])=>o("div",{key:k,className:"f1",style:{background:c.sf2,borderRadius:10,padding:"8px 9px",minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:.7},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:12.5,color:col,marginTop:2},children:v})]}))}),
        o("div",{key:"c",className:"f",style:{gap:8,marginTop:10},children:[lnBtn("Reopen",()=>{sReopen(h);sView("new")},true,{fontSize:13,padding:"10px 0"}),t("button",{key:"d",onClick:()=>del(h.id),"aria-label":"Delete from history",className:"act95 trt",style:{padding:"0 14px",borderRadius:12,border:`1px solid ${c.brs}`,background:"transparent",color:c.tm,fontSize:13},children:"Delete"})]})
      ],{marginTop:0,marginBottom:10})),
      oldRec.length>0&&lnCard([t("div",{key:"h",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:6},children:"EARLIER RECONCILED (SUMMARY ONLY)"}),...oldRec.map((r,i)=>o("div",{key:r.id,className:"f ia jb",style:{padding:"9px 0",borderTop:i?`1px solid ${c.brs}`:"none",gap:8},children:[o("div",{className:"minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:"✓ "+lnFmtD(r.from)+" – "+lnFmtD(r.to)}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:fm(r.stmtTotal,cur)+" · "+r.verified+" verified"+(r.missing?" · "+r.missing+" not logged":"")+(r.extra?" · "+r.extra+" extra":"")})]}),t("button",{onClick:()=>onUpdateCard({id:card.id,stmtRecon:rec.filter(x=>x.id!==r.id)}),"aria-label":"Remove",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16,padding:6},children:"×"})]}))],{marginBottom:0})]}),
    view==="new"&&o("div",{style:{marginTop:14},children:[
      reopen&&o("div",{className:"f ia jb",style:{gap:8,marginBottom:10,padding:"9px 12px",background:c.ac+"14",border:`1px solid ${c.ac}44`,borderRadius:12},children:[t("span",{style:{fontSize:12,color:c.tx},children:"Reopened from history · "+lnFmtD(reopen.from)+" – "+lnFmtD(reopen.to)}),t("button",{onClick:()=>sReopen(null),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12,textDecoration:"underline"},children:"Start a new check"})]}),
      t(StmtAnalyze,{key:card.id+(reopen?reopen.id:"new"),data,embedded:true,fixedCardId:card.id,onAddExpenses,onMarkChecked,onTx,onReconcile:onRecon,reconDone:(data.cards||[]).flatMap(x=>x.stmtRecon||[]),onSaveHist:en=>saveHist.current&&saveHist.current(en),initial:reopen||undefined})]})]});
}
function CardsHub({data,onClose,onAdd,onSelect,onFlt,onCashback,onPay,onEdit,onUpdateCard,onTx,onAddExpenses,onMarkChecked}){
  const{cards=[],expenses,currency:cur}=data,now=useMemo(()=>Date.now(),[]);
  const[idx,sIdx]=useState(()=>{const i=cards.findIndex(x=>x.id===_hubState.cardId);return i>=0?i:0}),[tab,sTab]=useState(_hubState.tab||"overview"),[rng,sRng]=useState(_hubState.rng||"cycle"),[payOpen,sPayOpen]=useState(false),[mSel,sMSel]=useState(null);
  const scRef=useRef(null),tick=useRef(0);
  const infos=useMemo(()=>cards.map(cr=>chCardInfo(cr,expenses,now)),[cards,expenses,now]);
  const safeIdx=Math.min(idx,Math.max(0,infos.length-1)),info=infos[safeIdx];
  const onScroll=()=>{const el=scRef.current;if(!el)return;cancelAnimationFrame(tick.current);tick.current=requestAnimationFrame(()=>{const kids=el.children;let best=0,bd=1e9;const mid=el.scrollLeft+el.clientWidth/2;for(let i=0;i<kids.length;i++){const k=kids[i],d=Math.abs(k.offsetLeft+k.offsetWidth/2-mid);if(d<bd){bd=d;best=i}}sIdx(best);sMSel(null)})};
  const goTo=i=>{const el=scRef.current;if(!el||!el.children[i])return;const k=el.children[i];el.scrollTo({left:k.offsetLeft-(el.clientWidth-k.offsetWidth)/2,behavior:"smooth"})};
  // overall strip
  const tot=useMemo(()=>{let due=0,used=0,lim=0,cb=0,soon=null;for(const x of infos){due+=x.out;if(x.lim>0){used+=x.used;lim+=x.lim}if(x.cy&&x.out>0&&(!soon||x.cy.daysUntilDue<soon.cy.daysUntilDue))soon=x;try{const r=cbRange(x.credit?"cycle":"month",x.card);cb+=cbSummary(x.card,expenses,r.s,r.e).total}catch(e){}}return{due,util:lim>0?used/lim*100:null,cb,soon}},[infos,expenses]);
  useEffect(()=>{_hubState={..._hubState,cardId:(infos[safeIdx]||{card:{}}).card.id,tab,rng}},[safeIdx,tab,rng,infos]);
  useEffect(()=>{const el=scRef.current;if(!el||idx===0)return;const k=el.children[idx];if(k)el.scrollLeft=k.offsetLeft-(el.clientWidth-k.offsetWidth)/2},[]);
  const leave=()=>{_hubState={};_stmtDraft={};onClose()};
  if(!cards.length)return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[t(SH,{title:t("em",{children:"Cards"}),onBack:leave}),t(ES,{title:t("em",{children:"No cards yet"}),subtitle:"Add a card to track dues, spends and cashback.",action:{label:"Add card",onClick:onAdd}})]});
  const range=chRanges(info,now).find(r=>r.id===rng)||chRanges(info,now)[0];
  const inRange=info.spends.filter(e=>e.date>=range.s&&e.date<range.e);
  const rangeTot=inRange.reduce((s,e)=>_ad(s,e.amount),0);
  const byCat=Object.entries(inRange.reduce((m,e)=>{m[e.category]=(m[e.category]||0)+e.amount;return m},{})).map(([id,v])=>({id,v})).sort((a,b)=>b.v-a.v).slice(0,8);
  const stat=(k,v,sub,col,onClick)=>o(onClick?"button":"div",{key:k,onClick,className:onClick?"act98 trt":"",style:{flex:1,minWidth:0,background:c.sf2,border:"none",borderRadius:12,padding:"10px 11px",textAlign:"left",color:"inherit"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.8},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14,color:col||c.tx,marginTop:3},children:v}),t("div",{className:"tru",style:{fontSize:10,color:c.tm,marginTop:1},children:sub})]});
  const section=(title,right,kids)=>lnCard([o("div",{key:"h",className:"f ia jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:title}),right||null]}),...kids],{marginTop:12,marginBottom:0});
  const action=(em,l,fn)=>t("button",{key:l,onClick:fn,className:"act95 trt",style:{display:"flex",flexDirection:"column",alignItems:"center",gap:6,padding:"12px 4px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:14,color:c.tx,fontSize:11.5},children:[t("span",{style:{fontSize:20},children:em}),l]});
  const cy=info.cy,hasDue=cy&&cy.outstanding>0;
  const utilCol=info.util==null?c.tm:info.util>=70?c.ro:info.util>=30?c.gd:c.mt;
  // six statement cycles of spend
  const trend=[5,4,3,2,1,0].map(k=>{const s=chAddM(info.lastClose,-k),e=k===0?Infinity:chAddM(info.lastClose,-k+1);const items=info.spends.filter(x=>x.date>=s&&x.date<e);return{k,s,e,items,v:items.reduce((a,x)=>_ad(a,x.amount),0),label:new Date(s).toLocaleDateString("en-GB",{month:"short"})}});
  const tmax=Math.max(1,...trend.map(x=>x.v)),tavg=trend.filter(x=>x.v>0).reduce((a,x,_,l)=>a+x.v/l.length,0);
  const merch=(()=>{const m={};inRange.forEach(e=>{const k=(e.merchant||e.payee||co(e.category).label||"Other").trim();m[k]=(m[k]||{v:0,n:0});m[k].v+=e.amount;m[k].n++});return Object.entries(m).sort((a,b)=>b[1].v-a[1].v).slice(0,5)})();
  const best=infos.filter(x=>x.credit&&x.freeDays!=null).sort((a,b)=>b.freeDays-a.freeDays);
  const cb=(()=>{try{const r=cbRange(info.credit?"cycle":"month",info.card);return{...cbSummary(info.card,expenses,r.s,r.e),r}}catch(e){return null}})();
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Cards"}),onBack:leave,right:o("div",{className:"f ia",style:{gap:6},children:[onCashback&&t("button",{onClick:onCashback,"aria-label":"Cashback",className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:"transparent",border:"none",fontSize:18},children:"💸"}),t("button",{onClick:onAdd,"aria-label":"Add card",className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:20},children:"+"})]})}),
    o("div",{className:"f",style:{gap:8,padding:"0 2px"},children:[stat("TOTAL DUE",fm(tot.due,cur),tot.soon?tot.soon.card.name+" · "+(tot.soon.cy.overdue?"overdue":tot.soon.cy.daysUntilDue+"d left"):"all clear",tot.due>0?c.co:c.mt),stat("UTILISATION",tot.util==null?"—":Math.round(tot.util)+"%",tot.util==null?"set limits":"across limits",tot.util>=70?c.ro:tot.util>=30?c.gd:c.mt),stat("CASHBACK",fm(tot.cb,cur),"this cycle",c.mt,onCashback)]}),
    t("div",{ref:scRef,onScroll,style:{display:"flex",gap:10,overflowX:"auto",scrollSnapType:"x mandatory",WebkitOverflowScrolling:"touch",padding:"18px 9% 6px",margin:"0 -"+GUT+"px",scrollbarWidth:"none",overscrollBehaviorX:"contain"},children:infos.map((x,i)=>t(ChCardFace,{key:x.card.id,info:x,cur,active:i===safeIdx,onClick:()=>i===safeIdx?onSelect(x.card):goTo(i)}))}),
    t("div",{className:"f jc",style:{gap:6,margin:"8px 0 4px"},children:infos.map((x,i)=>t("button",{key:x.card.id,onClick:()=>goTo(i),"aria-label":"Show "+x.card.name,style:{width:i===safeIdx?20:7,height:7,borderRadius:4,border:"none",padding:0,background:i===safeIdx?c.ac:c.brs,transition:"width .3s cubic-bezier(.2,.9,.2,1),background .3s"}}))}),
    o("div",{className:"f",style:{gap:4,background:c.sf2,borderRadius:999,padding:4,margin:"10px 0 0",overflowX:"auto",scrollbarWidth:"none"},children:[["overview","Overview"],["insights","Insights"],["milestones","Milestones"],["history","History"],["statements","Statements"]].map(([k,l])=>t("button",{key:k,onClick:()=>sTab(k),className:"tr",style:{flex:"1 0 auto",padding:"8px 13px",borderRadius:999,border:"none",fontSize:11.5,whiteSpace:"nowrap",fontWeight:600,background:tab===k?c.cr||c.ac:"transparent",color:tab===k?(c.onAc||"#0a0a0a"):c.td},children:l}))}),
    o("div",{key:info.card.id+tab,style:{animation:"fu .35s cubic-bezier(.2,.9,.2,1)"},children:[
    tab==="overview"&&o(Fragment,{children:[
      section(info.credit?"BILL":"THIS MONTH",null,[info.credit?o("div",{key:"b",children:[
        o("div",{className:"f ib jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:28,fontWeight:300,color:hasDue?(cy.overdue?c.ro:c.tx):c.mt,letterSpacing:-1},children:hasDue?fm(cy.outstanding,cur):"No dues"}),hasDue&&t("span",{style:{fontSize:12,color:cy.overdue?c.ro:cy.daysUntilDue<=5?c.gd:c.td},children:cy.overdue?"Overdue since "+lnFmtD(cy.dueDate):cy.daysUntilDue===0?"Due today":"Due "+lnFmtD(cy.dueDate)+" · "+cy.daysUntilDue+" days"})]}),
        o("div",{className:"f",style:{gap:8,marginTop:12},children:[stat("LAST STATEMENT",fm(cy.lastStmt,cur),"closed "+lnFmtD(cy.lastClose)),stat("PAID SINCE",fm(cy.paidSinceClose,cur),"after close"),stat("THIS CYCLE",fm(cy.currentSpend,cur),"closes "+lnFmtD(cy.nextClose))]}),(info.card.stmtRecon||[])[0]&&t("button",{key:"rc",onClick:()=>sTab("statements"),className:"act95 trt",style:{marginTop:10,background:"transparent",border:"none",padding:0,fontSize:11.5,color:c.mt,textAlign:"left"},children:"✓ Statement reconciled · "+lnFmtD(info.card.stmtRecon[0].from)+" – "+lnFmtD(info.card.stmtRecon[0].to)})]}):t("div",{key:"d",style:{fontFamily:'var(--nf)',fontSize:28,fontWeight:300,color:c.tx},children:fm(info.cycSpend,cur)})]),
      lnCard([o("div",{key:"g",style:{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8},children:[info.credit&&action("✅","Mark paid",()=>sPayOpen(true)),action("🧮","Verify",()=>sTab("statements")),action("📄","Bills",()=>onSelect(info.card)),action("🧾","Spends",()=>onFlt&&onFlt({title:info.card.name+" · spends",items:info.spends})),action("💸","Cashback",()=>onCashback&&onCashback()),action("🎯","Milestones",()=>sTab("milestones")),action("🕘","Payments",()=>sTab("history")),action("✏️","Edit",()=>onEdit&&onEdit(info.card)),action("🔍","Details",()=>onSelect(info.card))].filter(Boolean)})],{marginTop:12,marginBottom:0}),
      info.lim>0?section("CREDIT LIMIT USED",t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:utilCol},children:Math.round(info.util)+"%"}),[
        t("div",{key:"b",style:{height:9,borderRadius:5,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:Math.min(100,info.util)+"%",height:"100%",background:utilCol,borderRadius:5,transition:"width .6s cubic-bezier(.2,.9,.2,1)"}})}),
        o("div",{key:"t",className:"f jb",style:{fontSize:11.5,color:c.td,marginTop:8},children:[t("span",{children:fm(info.used,cur)+" used"}),t("span",{children:fm(Math.max(0,info.lim-info.used),cur)+" available of "+fm(info.lim,cur)})]}),
        t("div",{key:"n",style:{fontSize:11,color:info.util>=30?utilCol:c.tm,marginTop:6,lineHeight:1.45},children:info.util>=30?"Keeping use under 30% of the limit is good for your credit score. "+fm(Math.max(0,info.used-info.lim*.3),cur)+" over that.":"Healthy: under 30% of your limit."})]):section("CREDIT LIMIT",null,[t("div",{key:"n",style:{fontSize:12,color:c.td,lineHeight:1.5},children:"Add this card's limit (Edit) to see how much of it you use."})]),
      cb&&section("CASHBACK",t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.mt},children:fm(cb.total,cur)}),[o("div",{key:"c",className:"f",style:{gap:8},children:[stat("RECEIVED",fm(cb.received,cur),"credited",c.mt),stat("PENDING",fm(cb.pending,cur),"to come",c.gd),stat("RATE",cb.avgPct.toFixed(1)+"%",cb.cap?"cap "+fm(cb.cap,cur):"no cap")]}),cb.capped>0&&t("div",{key:"x",style:{fontSize:11,color:c.gd,marginTop:8},children:fm(cb.capped,cur)+" lost to the cashback cap this period."}),cb.missing.length>0&&t("div",{key:"m",style:{fontSize:11,color:c.tm,marginTop:6},children:cb.missing.length+" spend"+(cb.missing.length===1?"":"s")+" without cashback set."})]),
      best.length>1&&section("BEST CARD TO USE TODAY",null,best.map((x,i)=>o("button",{key:x.card.id,onClick:()=>goTo(infos.indexOf(x)),className:"w100 f ia jb act98 trt",style:{padding:"9px 0",borderTop:i?`1px solid ${c.brs}`:"none",background:"transparent",border:"none",borderTopStyle:i?"solid":"none",color:"inherit",textAlign:"left"},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:(i===0?"⭐ ":"")+x.card.name}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:"a spend today is billed on "+lnFmtD(x.nextClose)})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:i===0?c.mt:c.td},children:x.freeDays+" days"})]})))
    ]}),
    tab==="statements"&&t(ChStatements,{key:info.card.id,info,data,cur,onAddExpenses,onMarkChecked,onTx,onUpdateCard}),
    tab==="milestones"&&t(ChMilestones,{info,data,cur,onUpdateCard,onFlt}),
    tab==="history"&&t(ChHistory,{data,cur,cardId:info.card.id,onTx,onAddPay:()=>sPayOpen(true)}),
    tab==="insights"&&o(Fragment,{children:[
      o("div",{className:"f",style:{gap:6,overflowX:"auto",marginTop:12},children:chRanges(info,now).map(r=>cbChip(rng===r.id,r.label,()=>sRng(r.id),r.id))}),
      section("SPEND BY CATEGORY",t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(rangeTot,cur)}),byCat.length?byCat.map(x=>o("button",{key:x.id,onClick:()=>onFlt&&onFlt({title:info.card.name+" · "+co(x.id).label,items:inRange.filter(e=>e.category===x.id)}),className:"w100 act98 trt",style:{display:"block",padding:"7px 0",background:"transparent",border:"none",color:"inherit",textAlign:"left"},children:[o("div",{className:"f jb",style:{fontSize:12.5,color:c.tx},children:[t("span",{children:co(x.id).emoji+" "+co(x.id).label}),t("span",{style:{fontFamily:'var(--nf)'},children:fm(x.v,cur)+" · "+Math.round(x.v/Math.max(1,rangeTot)*100)+"%"})]}),t("div",{style:{height:5,borderRadius:3,background:c.sf2,overflow:"hidden",marginTop:5},children:t("div",{style:{width:x.v/byCat[0].v*100+"%",height:"100%",background:c.ac,borderRadius:3,transition:"width .5s cubic-bezier(.2,.9,.2,1)"}})})]})):[t("div",{key:"e",style:{fontSize:12,color:c.tm},children:"No spends in this range."})]),
      section("LAST 6 CYCLES",t("span",{style:{fontSize:11,color:c.tm},children:tavg>0?"avg "+fm(tavg,cur):""}),[o("div",{key:"b",className:"f",style:{gap:8,alignItems:"flex-end",height:110},children:trend.map(x=>o("button",{key:x.k,onClick:()=>sMSel(mSel===x.k?null:x.k),className:"f1 act95",style:{display:"flex",flexDirection:"column",justifyContent:"flex-end",alignItems:"center",height:"100%",gap:4,background:"transparent",border:"none",padding:0,color:"inherit"},children:[t("span",{style:{fontSize:9,color:c.tm,fontFamily:'var(--nf)'},children:x.v>0?fs(x.v,""):""}),t("div",{style:{width:"100%",height:Math.max(3,x.v/tmax*80),borderRadius:6,background:mSel===x.k?c.ac:x.k===0?c.ac+"cc":c.ac+"40",border:`1px solid ${mSel===x.k||x.k===0?c.ac:c.ac+"55"}`,transition:"height .5s cubic-bezier(.2,.9,.2,1),background .2s"}}),t("span",{style:{fontSize:10,color:c.td},children:x.label})]}))}),mSel!=null&&(()=>{const x=trend.find(z=>z.k===mSel);return o("div",{key:"s",className:"f ia jb",style:{marginTop:12,padding:"10px 12px",background:c.sf2,borderRadius:12,gap:8},children:[o("div",{children:[t("div",{style:{fontSize:13,color:c.tx,fontWeight:600},children:fm(x.v,cur)}),t("div",{style:{fontSize:10.5,color:c.tm},children:x.items.length+" spends · from "+lnFmtD(x.s)})]}),t("button",{onClick:()=>onFlt&&onFlt({title:info.card.name+" · "+x.label,items:x.items}),className:"act95 trt",style:{padding:"7px 14px",borderRadius:10,border:`1px solid ${c.brs}`,background:"transparent",color:c.ac,fontSize:12},children:"View"})]})})()]),
      section("TOP MERCHANTS",null,merch.length?merch.map(([k,v],i)=>o("div",{key:k,className:"f ia jb",style:{padding:"8px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:k}),t("div",{style:{fontSize:10.5,color:c.tm},children:v.n+" spend"+(v.n===1?"":"s")})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(v.v,cur)})]})):[t("div",{key:"e",style:{fontSize:12,color:c.tm},children:"No spends in this range."})]),
      section("AT A GLANCE",null,[o("div",{key:"g",className:"f",style:{gap:8},children:[stat("BIGGEST",inRange.length?fm(Math.max(...inRange.map(e=>e.amount)),cur):"—","single spend"),stat("AVERAGE",inRange.length?fm(rangeTot/inRange.length,cur):"—",inRange.length+" spends"),stat("PAYMENTS",fm(info.pays.filter(e=>e.date>=range.s&&e.date<range.e).reduce((s,e)=>_ad(s,e.amount),0),cur),"made")]})])
    ]})]}),
    payOpen&&t(ChPaySheet,{info,data,cur,onClose:()=>sPayOpen(false),onPay})
  ]});
}
function Cards({data,onClose,onAdd,onSelect,onFlt,onReorder,onCashback}){const{cards=[],expenses,currency,monthStartDay}=data;const[tab,sTab]=useState("due");const[cardQ,sCardQ]=useState("");
  const[payments,setPay]=useState({});
  const[expPay,sExpPay]=useState(null);
  const[payAmt,sPayAmt]=useState("");
  const[reorder,setReorder]=useState(false);
  const[localCards,setLocalCards]=useState(cards);
  const[cDragIdx,setCDragIdx]=useState(null);
  const[cOverIdx,setCOverIdx]=useState(null);
  const cDragRef=useRef({active:false});
  useEffect(()=>setLocalCards(cards),[cards]);
  const cPointerDrop=()=>{const{startIdx,lastOver}=cDragRef.current;cDragRef.current={active:false};if(startIdx!=null&&lastOver!=null&&startIdx!==lastOver){const lc=[...localCards];const[itm]=lc.splice(startIdx,1);lc.splice(lastOver,0,itm);setLocalCards(lc);onReorder&&onReorder(lc)}setCDragIdx(null);setCOverIdx(null)};
  const cy=useMemo(()=>cards.map(cr=>{const cycle=cr.type==="credit"?cc(cr,expenses):null;const sinceDate=cycle?cycle.lastClose:ps(new Date(),monthStartDay);const recentSpend=Math.max(0,expenses.filter(e=>e.cardId===cr.id&&e.date>=sinceDate&&e.type!=="card-payment").reduce((s,e)=>s+(e.type==="reimbursement"?-e.amount:e.amount),0));return{card:cr,cycle,sinceDate,recentSpend}}),[cards,expenses,monthStartDay]);
  const effOut=(x)=>{const paid=payments[x.card.id]||0;return x.cycle?Math.max(0,x.cycle.outstanding-paid):0};
  const getStatus=(x)=>{const out=x.cycle?.outstanding||0;const paid=payments[x.card.id]||0;if(!x.cycle||out===0)return"nodues";if(paid===0)return null;if(paid>out)return"excess";if(paid===out)return"paid";return"partial"};
  const tab1=useMemo(()=>[...cy].sort((a,b)=>{const aD=a.cycle&&a.cycle.outstanding>0,bD=b.cycle&&b.cycle.outstanding>0;if(aD&&!bD)return -1;if(!aD&&bD)return 1;if(aD&&bD)return a.cycle.daysUntilDue-b.cycle.daysUntilDue;return 0}),[cy]);
  const tDue=tab1.reduce((s,x)=>s+effOut(x),0);
  const tSp=cy.reduce((s,x)=>s+x.recentSpend,0);
  const nDue=tab1.filter(x=>x.cycle&&x.cycle.outstanding>0&&(payments[x.card.id]||0)===0).length;
  const allCardExp=useMemo(()=>expenses.filter(e=>e.cardId&&e.type!=="card-payment"),[expenses]);
  const cq=cardQ.trim().toLowerCase();const cmatch=cr=>!cq||(cr.name||"").toLowerCase().includes(cq)||String(cr.last4||"").includes(cq)||(cr.network||"").toLowerCase().includes(cq);
  const tab1F=cq?tab1.filter(x=>cmatch(x.card)):tab1;const cyF=cq?cy.filter(x=>cmatch(x.card)):cy;
  const handleTogglePay=(id,out)=>{if(expPay===id){sExpPay(null);sPayAmt("");return}sExpPay(id);sPayAmt(String(out.toFixed(2)))};
  const confirmPay=(id)=>{const amt=parseFloat(payAmt);if(!amt||amt<=0)return;setPay(prev=>({...prev,[id]:amt}));sExpPay(null);sPayAmt("")};
return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
  t(SH,{title:t("em",{children:"Cards"}),onBack:onClose,right:o("div",{className:"f ia",style:{gap:8},children:[cards.length>1&&t("button",{onClick:()=>setReorder(r=>!r),className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:reorder?c.ac+"20":"transparent",color:reorder?c.ac:c.tm,display:"flex",alignItems:"center",justifyContent:"center",border:reorder?`1px solid ${c.ac}40`:"none"},children:t(ArrowUpDown,{size:16})}),t("button",{onClick:onAdd,className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:t(Plus,{size:20,strokeWidth:2.5})})]})}),
  reorder?o("div",{style:{marginTop:16},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:12},children:"DRAG TO REORDER"}),o("div",{style:{display:"flex",flexDirection:"column",gap:8},onPointerDown:(e)=>{const g=e.target.closest('[data-grip-idx]');if(!g)return;e.currentTarget.setPointerCapture(e.pointerId);const idx=parseInt(g.getAttribute('data-grip-idx'));cDragRef.current={active:true,startIdx:idx,lastOver:idx};setCDragIdx(idx);setCOverIdx(idx)},onPointerMove:(e)=>{if(!cDragRef.current.active)return;const its=e.currentTarget.querySelectorAll('[data-item-idx]');for(let k=0;k<its.length;k++){const r=its[k].getBoundingClientRect();if(e.clientY>=r.top&&e.clientY<=r.bottom){if(cDragRef.current.lastOver!==k){cDragRef.current.lastOver=k;setCOverIdx(k)}break}}},onPointerUp:cPointerDrop,onPointerCancel:()=>{cDragRef.current={active:false};setCDragIdx(null);setCOverIdx(null)},children:localCards.map((cr,i)=>{const g=gr(cr.gradient||"ink");return o("div",{key:cr.id,className:"f ia",style:{background:cOverIdx===i&&cDragIdx!==i?c.ac+"15":c.sf,border:`1px solid ${cOverIdx===i&&cDragIdx!==i?c.ac:c.brs}`,borderRadius:14,padding:"12px 16px",gap:12,opacity:cDragIdx===i?0.45:1,transition:"all 0.15s"},"data-item-idx":i,children:[t("div",{style:{width:10,height:32,borderRadius:4,background:`linear-gradient(135deg,${g.from},${g.to})`,flexShrink:0}}),o("div",{className:"f1",children:[t("div",{style:{fontSize:13,color:c.tx,fontWeight:600},children:cr.name}),cr.last4&&t("div",{style:{fontSize:11,color:c.tm,fontFamily:'var(--nf)'},children:"····"+cr.last4})]}),t("div",{"data-grip-idx":i,style:{color:c.td,cursor:"grab",touchAction:"none"},children:t(GripV,{size:18})})]})})})]}):cards.length===0?t(ES,{title:t("em",{children:"no cards yet"}),subtitle:"Add credit & debit cards to track statements separately",cta:"+ Add first card",onCta:onAdd}):o(Fragment,{children:[
    o("div",{style:{background:`linear-gradient(180deg,${c.sf} 0%,${c.bg} 100%)`,borderRadius:20,border:`1px solid ${c.brs}`,padding:"20px 18px 24px",position:"relative",overflow:"hidden"},children:[
      o("div",{className:"f ia jb",children:[
        o("div",{className:"f",style:{gap:4,background:c.sf2,borderRadius:999,padding:4},children:[
          o("button",{onClick:()=>sTab("due"),className:"tr f ia",style:{padding:"6px 14px",gap:6,background:tab==="due"?c.cr:"transparent",color:tab==="due"?"#0a0a0a":c.td,borderRadius:999,fontSize:11,fontFamily:'var(--nf)',letterSpacing:.5,fontWeight:600,border:"none"},children:["TOTAL DUE",nDue>0&&t("span",{style:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:18,height:18,borderRadius:999,background:c.co,color:"#fff",fontSize:9},children:nDue})]}),
          t("button",{onClick:()=>sTab("spends"),className:"tr",style:{padding:"6px 14px",background:tab==="spends"?c.cr:"transparent",color:tab==="spends"?"#0a0a0a":c.td,borderRadius:999,fontSize:11,fontFamily:'var(--nf)',letterSpacing:.5,fontWeight:600,border:"none"},children:"RECENT SPENDS"}),
        ]}),
        t("div",{style:{width:36,height:36,borderRadius:10,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",color:c.gd},children:t(Wallet,{size:16})}),
      ]}),
      o("div",{style:{marginTop:20,textAlign:"center"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:tab==="due"?`TOTAL OUTSTANDING · ${cards.length} ${cards.length===1?"CARD":"CARDS"}`:`TOTAL SPENT · ${cards.length} ${cards.length===1?"CARD":"CARDS"}`}),
        o("div",{className:"f ib jc",style:{gap:6,marginTop:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:24,color:c.td},children:currency}),t("span",{style:{fontFamily:'var(--nf)',fontSize:64,fontWeight:300,letterSpacing:-2,color:tab==="due"?c.cr:c.tx,lineHeight:1},children:fs(tab==="due"?tDue:tSp,"").replace(currency,"")})]}),
        tab==="spends"&&t("button",{className:"act95 tr f ia jc",onClick:()=>onFlt&&onFlt({title:"Card transactions",items:allCardExp}),style:{marginTop:18,padding:"10px 28px",gap:6,background:c.sf2,color:c.tx,borderRadius:999,fontSize:13,fontWeight:600,border:`1px solid ${c.brs}`,display:"inline-flex",margin:"18px auto 0"}},["All transactions",t(CR,{size:14})]),
      ]}),
    ]}),
    onCashback&&(()=>{const tot=cards.reduce((a,cr)=>{const r=cbRange(cr.type==="credit"?"cycle":"month",cr);return a+cbSummary(cr,expenses,r.s,r.e).total},0);return o("button",{onClick:onCashback,className:"w100 f ia jb act98 trt",style:{marginTop:14,padding:"13px 16px",background:c.sfg,border:`1px solid ${tot>0?c.mt+"44":c.brs}`,borderRadius:14,color:"inherit",textAlign:"left",gap:10},children:[o("div",{className:"f ia",style:{gap:11},children:[t("span",{style:{fontSize:20},children:"💸"}),o("div",{className:"tl",children:[t("div",{style:{fontSize:14,color:c.tx,fontWeight:600},children:"Cashback"}),t("div",{style:{fontSize:11,color:c.tm,marginTop:1},children:tot>0?fm(tot,currency)+" earned this cycle · all cards":"Totals by cycle or any date range"})]})]}),t(CR,{size:16,color:c.tm})]})})(),
    cards.length>1&&o("div",{className:"f ia",style:{marginTop:18,gap:8,background:c.sfg,border:`1px solid ${cardQ?c.ac+"66":c.brs}`,borderRadius:12,padding:"10px 12px"},children:[t(Srch,{size:15,color:cardQ?c.ac:c.tm}),t("input",{value:cardQ,onChange:e=>sCardQ(e.target.value),placeholder:"Filter cards by name, last 4, or network…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)',minWidth:0}}),cardQ&&t("button",{onClick:()=>sCardQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex",flexShrink:0},children:t(X,{size:14})})]}),
    tab==="due"?(tab1F.length===0?t("div",{style:{padding:"32px 0",textAlign:"center",color:c.tm,fontSize:13},children:cq?`No cards match "${cardQ}"`:"No cards"}):o("div",{style:{marginTop:20,display:"flex",flexDirection:"column",gap:0},children:
      tab1F.map((x,i)=>{const status=getStatus(x);const paid=payments[x.card.id]||0;const isOpen=expPay===x.card.id;const out=x.cycle?.outstanding||0;return o("div",{key:x.card.id,style:{marginBottom:16},children:[
        t(BigCard,{card:x.card,cycle:x.cycle,currency,paid,status,effOut:effOut(x),isExpanded:isOpen,onTogglePay:out>0?()=>handleTogglePay(x.card.id,out):null,onClick:()=>onSelect(x.card)}),
        isOpen&&t(PayInline,{outstanding:out,paid:paid||0,payAmt,sPayAmt,currency,onConfirm:()=>confirmPay(x.card.id),onCancel:()=>{sExpPay(null);sPayAmt("")}}),
      ]})})
    })):o("div",{style:{marginTop:20},children:[
      o("div",{className:"f ib jb",style:{marginBottom:12},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"RECENT SPENDS"}),t(Pl,{col:c.gd,children:`${cards.length} ${cards.length===1?"CARD":"CARDS"}`})]}),
      cyF.length===0?t("div",{style:{padding:"24px 0",textAlign:"center",color:c.tm,fontSize:13},children:cq?`No cards match "${cardQ}"`:"No cards"}):t("div",{style:{display:"flex",flexDirection:"column",gap:12},children:cyF.map(x=>t(SpendCard,{key:x.card.id,card:x.card,sinceDate:x.sinceDate,recentSpend:x.recentSpend,currency,onClick:()=>onSelect(x.card)}))}),
    ]}),
  ]}),
]})}

function BigCard({card,cycle,currency,paid,status,effOut,isExpanded,onTogglePay,onClick}){
  const g=gr(card.gradient||"ink"),nw=NW.find(x=>x.id===card.network)||NW[5];
  const hasDue=cycle&&cycle.outstanding>0;const ov=hasDue&&cycle.overdue,soon=hasDue&&!ov&&cycle.daysUntilDue<=5;
  const ST={paid:{label:"PAID",col:"#22c55e"},partial:{label:"PARTIAL PAID",col:c.co},excess:{label:"EXCESS PAID",col:c.ac},nodues:{label:"NO DUES",col:c.mt}};
  const badge=status?ST[status]:null;
  let dueAmt,dueLbl,dueSubLbl;
  if(!hasDue||status==="nodues"){dueAmt=null;dueLbl="NO DUES";dueSubLbl=null}
  else if(status==="paid"){dueAmt=fm(0,currency);dueLbl="FULLY PAID";dueSubLbl=null}
  else if(status==="partial"){const rem=effOut;dueAmt=fm(rem,currency);dueLbl="REMAINING";dueSubLbl=`PAID ${fm(paid,currency)}`}
  else if(status==="excess"){dueAmt=fm(0,currency);dueLbl="EXCESS PAID";dueSubLbl=`+${fm(paid-cycle.outstanding,currency)} EXTRA`}
  else{dueAmt=fm(cycle.outstanding,currency);dueLbl=ov?"OVERDUE":cycle.daysUntilDue===0?"DUE TODAY":`DUE IN ${cycle.daysUntilDue} DAYS`;dueSubLbl=!ov?`ON ${new Date(cycle.dueDate).toLocaleDateString("en-US",{month:"short",day:"numeric"}).toUpperCase()}`:null}
  const bR=isExpanded?{borderBottomLeftRadius:0,borderBottomRightRadius:0}:{};
return o("button",{onClick,className:"w100 act98 tr",style:{background:"transparent",border:"none",padding:0,color:"inherit",display:"block",textAlign:"left"},children:o("div",{style:{borderRadius:18,...bR,padding:18,background:`linear-gradient(135deg,${g.from} 0%,${g.to} 100%)`,position:"relative",overflow:"hidden",boxShadow:isExpanded?"0 0 0 rgba(0,0,0,0)":c.dk?"8px 10px 30px rgba(0,0,0,0.55),-4px -4px 14px rgba(255,255,255,0.04)":"0 8px 28px rgba(0,0,0,0.45)"},children:[
  c.dk&&t("div",{style:{position:"absolute",inset:0,borderRadius:18,background:"linear-gradient(150deg,rgba(255,255,255,0.16) 0%,rgba(255,255,255,0) 42%)",pointerEvents:"none"}}),
  t("div",{style:{position:"absolute",top:-40,right:-40,width:160,height:160,borderRadius:"50%",background:"rgba(255,255,255,0.06)"}}),
  o("div",{className:"f ist jb",style:{position:"relative",marginBottom:18},children:[
    o("div",{children:[t("div",{style:{fontSize:11,letterSpacing:1,color:"rgba(255,255,255,0.7)",fontFamily:'var(--nf)',fontWeight:500},children:(card.bankName||"BANK").toUpperCase()}),t("div",{style:{fontSize:16,color:"#fff",fontWeight:600,marginTop:2},children:card.name})]}),
    o("div",{className:"trg",children:[
      dueAmt?t("div",{style:{fontFamily:'var(--nf)',fontSize:18,color:status==="paid"||status==="excess"?"rgba(255,255,255,0.4)":"#fff",fontWeight:700,letterSpacing:-.5,textDecoration:status==="paid"||status==="excess"?"line-through":"none"},children:status==="paid"||status==="excess"?fm(cycle?.outstanding||0,currency):dueAmt}):null,
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:status==="paid"?"rgba(100,255,150,0.95)":status==="partial"?"rgba(255,200,80,0.95)":status==="excess"?"rgba(160,220,255,0.95)":ov?"rgba(255,120,120,0.95)":soon?"rgba(255,210,100,0.95)":"rgba(255,255,255,0.8)",letterSpacing:.5,marginTop:3,fontWeight:700},children:dueLbl}),
      dueSubLbl&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:"rgba(255,255,255,0.55)",letterSpacing:.3,marginTop:1},children:dueSubLbl}),
    ]}),
  ]}),
  t("div",{style:{fontFamily:'var(--nf)',fontSize:14,letterSpacing:3,color:"rgba(255,255,255,0.85)",position:"relative",marginBottom:14},children:card.last4?`•••• •••• •••• ${card.last4}`:"•••• •••• •••• ····"}),
  o("div",{className:"f ia jb",style:{position:"relative"},children:[
    o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontSize:10,letterSpacing:1,color:"rgba(255,255,255,0.6)",fontFamily:'var(--nf)',textTransform:"uppercase"},children:card.type}),t("span",{style:{color:"rgba(255,255,255,0.4)"},children:"·"}),t("span",{style:{fontSize:10,letterSpacing:1,color:"rgba(255,255,255,0.7)",fontFamily:'var(--nf)',fontWeight:600,textTransform:"uppercase"},children:nw.label})]}),
    onTogglePay?o("div",{className:"f ia",style:{gap:8},children:[
      badge&&t("span",{style:{padding:"4px 9px",borderRadius:999,background:badge.col+"30",border:`1px solid ${badge.col}60`,fontSize:9,fontFamily:'var(--nf)',letterSpacing:.5,color:badge.col,fontWeight:700},children:badge.label}),
      t("div",{onClick:e=>{e.stopPropagation();onTogglePay()},className:(!isExpanded&&c.dk)?"neu-flat":"",style:{padding:c.dk?"7px 16px":"6px 14px",background:isExpanded?"rgba(255,255,255,0.15)":c.dk?`linear-gradient(180deg,${c.sk} 0%,${c.sk}D9 100%)`:"#fff",borderRadius:999,fontSize:12,fontWeight:600,color:isExpanded?"#fff":c.dk?"#fff":"#0a0a0a",border:isExpanded?"1px solid rgba(255,255,255,0.3)":"none"},children:isExpanded?"Cancel":c.dk?"Pay more":"Pay"}),
    ]}):badge&&t("span",{style:{padding:"4px 9px",borderRadius:999,background:badge.col+"30",border:`1px solid ${badge.col}60`,fontSize:9,fontFamily:'var(--nf)',letterSpacing:.5,color:badge.col,fontWeight:700},children:badge.label}),
  ]}),
  (ov||soon)&&!status&&t("div",{style:{position:"absolute",top:0,left:0,right:0,height:3,borderTopLeftRadius:18,borderTopRightRadius:18,background:ov?c.ro:c.co}}),
]})})}

function PayInline({outstanding,paid,payAmt,sPayAmt,currency,onConfirm,onCancel}){
  const amt=parseFloat(payAmt)||0;const valid=amt>0;
  const status=valid?(amt>outstanding?"excess":amt===outstanding?"paid":"partial"):null;
  const statusCfg={paid:{label:"Will mark PAID",col:"#22c55e"},partial:{label:`${fm(outstanding-amt,currency)} will remain`,col:c.co},excess:{label:`${fm(amt-outstanding,currency)} excess`,col:c.ac}};
  const sCfg=status?statusCfg[status]:null;
  const presets=[{l:"Min",v:(outstanding*0.05).toFixed(2)},{l:"Full",v:outstanding.toFixed(2)}];
return o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderTop:"none",borderRadius:"0 0 18px 18px",padding:"16px 16px 14px",boxShadow:"0 8px 28px rgba(0,0,0,0.35)"},children:[
  o("div",{className:"f ia",style:{gap:8,marginBottom:12},children:[
    t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"PAYMENT AMOUNT"}),
    sCfg&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:sCfg.col,letterSpacing:.5},children:sCfg.label}),
  ]}),
  o("div",{className:"f ia",style:{background:c.sf2,borderRadius:12,border:`1px solid ${sCfg?sCfg.col+"60":c.brs}`,padding:"10px 14px",marginBottom:10,gap:6},children:[
    t("span",{style:{fontFamily:'var(--nf)',fontSize:16,color:c.td},children:currency}),
    t("input",{type:"text",inputMode:"decimal",value:payAmt,onChange:e=>sPayAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:outstanding.toFixed(2),autoFocus:true,style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:22,fontFamily:'var(--nf)',fontWeight:500,caretColor:c.ac}}),
  ]}),
  o("div",{className:"f ia",style:{gap:8,marginBottom:12},children:[
    ...presets.map(p=>t("button",{key:p.l,onClick:()=>sPayAmt(p.v),className:"act95 tr",style:{padding:"6px 14px",background:payAmt===p.v?c.sf3:c.sf2,border:`1px solid ${payAmt===p.v?c.ac:c.brs}`,borderRadius:999,fontSize:11,fontFamily:'var(--nf)',color:payAmt===p.v?c.tx:c.td,letterSpacing:.5},children:p.l})),
    paid>0&&t("button",{onClick:()=>sPayAmt("0"),className:"act95 tr",style:{padding:"6px 14px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:11,fontFamily:'var(--nf)',color:c.ro,letterSpacing:.5},children:"Clear"}),
  ]}),
  o("div",{className:"g g2",style:{gap:8},children:[
    t("button",{onClick:onCancel,className:"act95 tr",style:{padding:"11px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:13},children:"Cancel"}),
    t("button",{disabled:!valid,onClick:onConfirm,className:"act98 tr",style:{padding:"11px 0",background:valid?(sCfg?sCfg.col:c.ac):c.sf2,color:valid?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:13,border:"none"},children:valid?`Confirm ${fm(amt,currency)}`:"Enter amount"}),
  ]}),
]})}

function SpendCard({card,sinceDate,recentSpend,currency,onClick}){const g=gr(card.gradient||"ink"),nw=NW.find(x=>x.id===card.network)||NW[5];const since=new Date(sinceDate).toLocaleDateString("en-US",{month:"short",day:"numeric"});return t("button",{onClick,className:"w100 act98 tr",style:{background:"transparent",border:"none",padding:0,color:"inherit",display:"block",textAlign:"left"},children:o("div",{style:{borderRadius:16,padding:16,background:`linear-gradient(135deg,${g.from} 0%,${g.to} 100%)`,position:"relative",overflow:"hidden",boxShadow:"0 4px 16px rgba(0,0,0,0.35)"},children:[
  t("div",{style:{position:"absolute",top:-30,right:-30,width:120,height:120,borderRadius:"50%",background:"rgba(255,255,255,0.05)"}}),
  o("div",{className:"f ist jb",style:{position:"relative",marginBottom:14},children:[
    o("div",{children:[t("div",{style:{fontSize:10,letterSpacing:1,color:"rgba(255,255,255,0.6)",fontFamily:'var(--nf)',fontWeight:500},children:(card.bankName||"BANK").toUpperCase()}),t("div",{style:{fontSize:14,color:"#fff",fontWeight:600,marginTop:2},children:card.name})]}),
    o("div",{className:"trg",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:16,color:"#fff",fontWeight:700,letterSpacing:-.3},children:fm(recentSpend,currency)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:"rgba(255,255,255,0.7)",letterSpacing:.5,marginTop:3},children:`SPENT SINCE ${since.toUpperCase()}`})]}),
  ]}),
  o("div",{className:"f ia jb",style:{position:"relative"},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,letterSpacing:2,color:"rgba(255,255,255,0.7)"},children:card.last4?`•••• ${card.last4}`:"•••• ····"}),
    o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{fontSize:9,letterSpacing:1,color:"rgba(255,255,255,0.5)",fontFamily:'var(--nf)',textTransform:"uppercase"},children:card.type}),t("span",{style:{fontSize:9,letterSpacing:1,color:"rgba(255,255,255,0.65)",fontFamily:'var(--nf)',fontWeight:600,textTransform:"uppercase"},children:nw.label})]}),
  ]}),
]})})}

function StackCard({card,cycle,monthSpent,currency,total,index,onClick}){const g=gr(card.gradient||"ink"),nw=NW.find(x=>x.id===card.network)||NW[5];return t("button",{onClick,className:"w100 act98 tr",style:{background:"transparent",border:"none",padding:0,color:"inherit",display:"block",textAlign:"left",marginTop:total>1&&index>0?-46:0,position:"relative",zIndex:index+1},children:o("div",{style:{borderRadius:16,padding:16,background:`linear-gradient(135deg,${g.from} 0%,${g.to} 100%)`,position:"relative",overflow:"hidden",boxShadow:"0 4px 16px rgba(0,0,0,0.35)"},children:[
  t("div",{style:{position:"absolute",top:-30,right:-30,width:120,height:120,borderRadius:"50%",background:"rgba(255,255,255,0.05)"}}),
  o("div",{className:"f ist jb",style:{position:"relative",marginBottom:14},children:[
    o("div",{children:[t("div",{style:{fontSize:10,letterSpacing:1,color:"rgba(255,255,255,0.6)",fontFamily:'var(--nf)',fontWeight:500},children:(card.bankName||"BANK").toUpperCase()}),t("div",{style:{fontSize:14,color:"#fff",fontWeight:600,marginTop:2},children:card.name})]}),
    o("div",{className:"trg",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:"#fff",fontWeight:600,letterSpacing:-.3},children:cycle?fm(0,currency):fm(monthSpent,currency)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:"rgba(255,255,255,0.6)",letterSpacing:.5,marginTop:2},children:cycle?"NO DUES":"MONTH SPENT"})]}),
  ]}),
  o("div",{className:"f ia jb",style:{position:"relative"},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,letterSpacing:2,color:"rgba(255,255,255,0.7)"},children:card.last4?`•••• ${card.last4}`:"•••• ····"}),
    o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{fontSize:9,letterSpacing:1,color:"rgba(255,255,255,0.5)",fontFamily:'var(--nf)',textTransform:"uppercase"},children:card.type}),t("span",{style:{fontSize:9,letterSpacing:1,color:"rgba(255,255,255,0.65)",fontFamily:'var(--nf)',fontWeight:600,textTransform:"uppercase"},children:nw.label})]}),
  ]}),
]})})}

function CardReconcile({card,data,onClose,onConfirm}){
  const[mode,sMode]=useState("settle");
  const[amt,sAmt]=useState("");
  const today=new Date().toISOString().slice(0,10);
  const[cycleDate,sCycleDate]=useState(today);
  const obs=(data.cardOpeningBalances||[]).filter(ob=>ob.cardId===card.id).sort((a,b)=>b.date-a.date);
  const lastRec=obs[0]||null;
  const doConfirm=()=>{
    const a=mode==="settle"?0:Math.max(0,parseFloat(amt)||0);
    const cd=new Date(cycleDate+"T00:00:00").getTime();
    onConfirm({cardId:card.id,amount:a,cycleDate:cd});
    onClose();
  };
  return t(Sht,{onClose,children:o("div",{style:{padding:"0 20px 32px"},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,letterSpacing:1.5,color:c.tm,marginBottom:4},children:"RECONCILE CARD"}),
    t("div",{style:{fontSize:22,fontWeight:700,marginBottom:4},children:card.name}),
    lastRec&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,marginBottom:20},children:"Last set: "+new Date(lastRec.date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}),
    !lastRec&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,marginBottom:20},children:"Sets the opening balance — transactions stay untouched"}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5,marginBottom:6},children:"CYCLE START DATE"}),
    t("input",{type:"date",value:cycleDate,max:today,onChange:e=>sCycleDate(e.target.value),style:{width:"100%",padding:"11px 12px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",colorScheme:"dark",boxSizing:"border-box",marginBottom:16}}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5,marginBottom:8},children:"WHAT IS THE OUTSTANDING BALANCE?"}),
    o("div",{style:{display:"flex",gap:8,marginBottom:16},children:[
      t("button",{onClick:()=>sMode("settle"),className:"act95 tr",style:{flex:1,padding:"11px 0",borderRadius:12,border:`1px solid ${mode==="settle"?c.ac:c.brs}`,background:mode==="settle"?c.ac+"18":"transparent",color:mode==="settle"?c.ac:c.td,fontSize:13,fontWeight:mode==="settle"?600:400},children:"Fully paid — ₹0"}),
      t("button",{onClick:()=>sMode("override"),className:"act95 tr",style:{flex:1,padding:"11px 0",borderRadius:12,border:`1px solid ${mode==="override"?c.ac:c.brs}`,background:mode==="override"?c.ac+"18":"transparent",color:mode==="override"?c.ac:c.td,fontSize:13,fontWeight:mode==="override"?600:400},children:"Enter balance"}),
    ]}),
    mode==="override"&&o("div",{style:{marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5,marginBottom:6},children:"OUTSTANDING AMOUNT ("+data.currency+")"}),
      t("input",{type:"number",inputMode:"decimal",placeholder:"0.00",value:amt,onChange:e=>sAmt(e.target.value),style:{width:"100%",padding:"11px 12px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:16,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"}}),
    ]}),
    t("button",{onClick:doConfirm,disabled:mode==="override"&&!parseFloat(amt),className:"w100 act98 tr",style:{padding:"15px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:14,fontWeight:700,fontSize:15,border:"none",opacity:mode==="override"&&!parseFloat(amt)?.5:1},children:"Set Opening Balance"}),
  ]})});
}

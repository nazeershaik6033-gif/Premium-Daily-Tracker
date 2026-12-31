// === RECURRING SAVINGS + SALARY SPLIT ===
// Kept apart from data.recurring on purpose: everything that reads that list counts it as spending.
// data.savingsAuto = {
//   plans: [{id,potId,accountId,amount,freq,day,nextDate,note,stopped,createdAt}],   // shown on the Recurring screen
//   split: {on, rows:[{id,potId,mode:"pct"|"fixed",value}]}                     // offered when salary is logged
// }
// Both write the same transfer rows as any other savings deposit (savBuildRows), with ids fixed per
// plan + date (svo_sp_<plan>_<YYYY-MM-DD>) or salary + row, so nothing can be added twice.
const savAutoOf=d=>{const A=(d||{}).savingsAuto||{},S=A.split||{};
  return{...A,plans:Array.isArray(A.plans)?A.plans:[],split:{on:S.on!==false,rows:Array.isArray(S.rows)?S.rows:[]}}};
const savDay0=ts=>new Date(ts).setHours(0,0,0,0);
// Month steps keep the chosen day: a plan on the 31st goes 31 Jan, 28 Feb, 31 Mar.
function savNext(ts,freq,day){
  const x=new Date(ts),add={monthly:1,quarterly:3,yearly:12}[freq];
  if(add){const y=x.getFullYear(),m=x.getMonth()+add;return new Date(y,m,Math.min(day||x.getDate(),new Date(y,m+1,0).getDate())).getTime()}
  return nrd(savDay0(ts),freq);
}
const savPlanActive=d=>savAutoOf(d).plans.filter(p=>!p.stopped);
const savPlanMonthly=d=>savPlanActive(d).reduce((s,p)=>s+(+p.amount||0)*(MX[p.freq]||1),0);
const savPotOf=(d,id)=>((d||{}).savingsPots||[]).find(p=>p.id===id)||null;
// Why a plan can't post, or null. Money can't move from an account into itself.
function savPlanIssue(d,p){
  const pot=savPotOf(d,p.potId);if(!pot)return"Choose a pot";
  if(!(d.accounts||[]).some(a=>a.id===p.accountId))return"Choose an account";
  return pot.accountId===p.accountId?"The pot is this same account":null;
}
// Due dates from `from` up to today, oldest first.
function savDueDates(from,freq,day,now){const out=[];let x=from;while(x&&x<=(now||Date.now())&&out.length<400){out.push(x);x=savNext(x,freq,day)}return out}
// Deposits that have come due. Returns a patch for persist(), or null when there is nothing to change.
function savAutoRun(d,now){
  const A=savAutoOf(d);if(!A.plans.length)return null;
  const have=new Set((d.expenses||[]).map(e=>e.id)),add=[];let goals=d.goals,changed=false;
  const plans=A.plans.map(p=>{
    if(p.stopped||!(p.amount>0)||savPlanIssue(d,p))return p;
    const due=savDueDates(p.nextDate,p.freq,p.day,now);if(!due.length)return p;
    changed=true;
    for(const ts of due){const key=`sp_${p.id}_${tsToYMD(ts)}`;if(have.has("svo_"+key))continue;
      const r=savBuildRows({...d,goals},d.savingsPots,{potId:p.potId,accountId:p.accountId,amount:p.amount,date:ts,note:p.note||null,kind:"deposit",key,extra:{savPlanId:p.id}});
      if(!r)continue;add.push(...r.rows);if(r.goals)goals=r.goals}
    return{...p,nextDate:savNext(due[due.length-1],p.freq,p.day)};
  });
  if(!changed)return null;
  return{savingsAuto:{...A,plans},...(add.length?{expenses:[...add,...(d.expenses||[])].sort((a,b)=>b.date-a.date)}:{}),...(goals!==d.goals?{goals}:{})};
}
// Save a changed plan list and post anything already due, in one write.
function savPlansPatch(d,plans){const savingsAuto={...savAutoOf(d),plans};return{savingsAuto,...(savAutoRun({...d,savingsAuto})||{})}}
// Planned deposits before `end`, for the timeline and the forecast.
function savPlanEvents(d,end){
  const ev=[];
  for(const p of savPlanActive(d)){if(savPlanIssue(d,p))continue;const pot=savPotOf(d,p.potId);let x=p.nextDate,g=0;
    while(x&&x<end&&g++<120){ev.push({ts:x,amt:-(+p.amount||0),label:"Savings · "+pot.name,emoji:pot.emoji||"🐖",toAccount:pot.accountId||null});x=savNext(x,p.freq,p.day)}}
  return ev;
}
// A deleted pot takes its plans and split rows with it; a deleted account hands its plans to another.
const savAutoDropPot=(d,potId)=>{if(!d.savingsAuto)return{};const A=savAutoOf(d);
  return{savingsAuto:{...A,plans:A.plans.filter(p=>p.potId!==potId),split:{...A.split,rows:A.split.rows.filter(r=>r.potId!==potId)}}}};
const savAutoMoveAcc=(d,mv)=>{if(!d.savingsAuto)return{};const A=savAutoOf(d);return{savingsAuto:{...A,plans:A.plans.map(mv)}}};

// --- salary split ---
const savIsPay=e=>!!e&&!e.archived&&sumIsSalary(e)&&e.amount>0&&e.subcategory!=="Reimbursement";
const savSplitDone=(d,salId)=>(d.expenses||[]).some(e=>e.savSalaryId===salId);
const savLastPay=d=>(d.expenses||[]).filter(savIsPay).reduce((m,e)=>!m||e.date>m.date?e:m,null);
// Each row's amount for one salary. A pot that is the salary's own account has nothing to move.
function savSplitRows(d,amount,accountId){
  return savAutoOf(d).split.rows.map(r=>{const pot=savPotOf(d,r.potId);if(!pot)return null;
    const same=!!pot.accountId&&pot.accountId===accountId;
    return{row:r,pot,same,amt:same?0:_r2(r.mode==="pct"?Math.round((amount||0)*(+r.value||0)/100):(+r.value||0))}}).filter(Boolean);
}
// The salary just added by this change (within the last month), when the split is on.
function savNewPay(prev,next){
  const S=savAutoOf(next).split,a=prev.expenses||[],b=next.expenses||[];if(!S.on||!S.rows.length||b.length<=a.length)return null;
  const old=new Set(a.map(e=>e.id)),now=Date.now();
  return b.filter(e=>!old.has(e.id)&&savIsPay(e)&&e.date>now-31*864e5&&e.date<now+864e5).sort((x,y)=>y.date-x.date)[0]||null;
}
// list: [{rowId,potId,amount}]. Deposits carry the salary's date and account.
function savSplitPatch(d,pay,list){
  const have=new Set((d.expenses||[]).map(e=>e.id)),add=[];let goals=d.goals;
  for(const x of list){const key=`ss_${pay.id}_${x.rowId}`;if(have.has("svo_"+key)||!(x.amount>0))continue;
    const r=savBuildRows({...d,goals},d.savingsPots,{potId:x.potId,accountId:pay.accountId||null,amount:_r2(x.amount),date:pay.date,note:null,kind:"deposit",hasTime:pay.hasTime,key,extra:{savSalaryId:pay.id}});
    if(!r)continue;add.push(...r.rows);if(r.goals)goals=r.goals}
  return add.length?{expenses:[...add,...(d.expenses||[])].sort((a,b)=>b.date-a.date),...(goals!==d.goals?{goals}:{})}:null;
}

// --- shared bits ---
const savLab=(x,extra)=>t("div",{style:{fontSize:13,fontWeight:500,color:c.td,margin:"16px 0 6px",...extra},children:x});
const savInp=()=>({width:"100%",boxSizing:"border-box",minHeight:48,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:15,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"});
const savChip=(on,label,onClick,key)=>t("button",{key:key||label,type:"button","aria-pressed":on,onClick,className:"act95 tr",style:{flexShrink:0,minHeight:44,padding:"8px 14px",borderRadius:999,
  background:on?c.ac+"26":c.sf2,border:`1px solid ${on?c.ac:c.brs}`,color:on?c.tx:c.td,fontSize:13,fontWeight:on?600:400},children:label});
const savNum=x=>x.replace(/[^\d.]/g,"").replace(/(\..*)\./g,"$1");
const savDateTxt=ts=>new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:new Date(ts).getFullYear()===new Date().getFullYear()?undefined:"numeric"});
const savIc=p=>t("span",{style:{width:40,height:40,borderRadius:999,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:19,flexShrink:0},children:p?(p.emoji||savKind(p.kind).emoji):"🐖"});
// Pot chips plus "New pot"; `val` is a pot id or "__new__".
const savPotPick=(pots,val,onPick,name,onName)=>o(Fragment,{children:[
  t("div",{className:"f fw",style:{gap:8},children:[...pots.map(p=>savChip(val===p.id,`${p.emoji||savKind(p.kind).emoji} ${p.name}`,()=>onPick(p.id),p.id)),savChip(val==="__new__","＋ New pot",()=>onPick("__new__"),"__new__")]}),
  val==="__new__"&&t("input",{value:name,"aria-label":"New pot name",placeholder:"Name, e.g. Emergency fund",onChange:e=>onName(e.target.value),style:{...savInp(),marginTop:8}})]});
const savNewPot=name=>({id:"pot_"+uid(),name:name.trim(),emoji:"🐖",kind:"other",accountId:null,opening:0,createdAt:Date.now()});
// Pots with the old monthly reminder on: the plan does that job once it exists.
const savReminderOff=(pots,potId)=>pots.map(p=>p.id===potId&&p.schedule?{...p,schedule:null}:p);

// The two rows on the Savings screen: [icon, label, detail, view].
function savAutoLinks(d){const cu=d.currency,n=savPlanActive(d).length,k=savAutoOf(d).split.rows.length;
  return[["🔁","Recurring savings",n?`${n} active · about ${fm(Math.round(savPlanMonthly(d)),cu)} a month`:"Move money into a pot by itself","recurring"],
    ["💼","Salary split",k?`${k} pot${k===1?"":"s"} get a share of each salary`:"Save a share each time salary arrives","salarySplit"]]}

const savLk=(label,onClick,col)=>t("button",{key:label,onClick,className:"act95 trt tru",style:{minHeight:40,padding:"8px 14px",borderRadius:999,background:c.sf2,border:"none",color:col||c.td,fontSize:13,fontWeight:500},children:label});
const SavPlanDel=({data,plan,persist,onClose,onDone})=>t(CSht,{title:"Delete this recurring savings?",subtitle:"Deposits it already added stay in the pot.",confirmLabel:"Delete",onClose,
  onConfirm:()=>{persist(savPlansPatch(data,savAutoOf(data).plans.filter(p=>p.id!==plan.id)));onDone()}});

// --- recurring savings: form ---
function SavPlanSht({data,editing,onClose,persist}){
  const pots=data.savingsPots||[],accs=data.accounts||[],cur=data.currency,iE=!!editing;
  const sched=id=>{const s=(pots.find(p=>p.id===id)||{}).schedule;return s&&s.amount>0?s:null};
  const first=iE?editing.potId:(pots[0]?pots[0].id:"__new__"),s0=iE?null:sched(first);
  const nextOn=day=>{const n=new Date();let x=new Date(n.getFullYear(),n.getMonth(),day).getTime();return x<savDay0(n)?savNext(x,"monthly",day):x};
  const[pot,sPot]=useState(first),[nm,sNm]=useState("");
  const accFor=id=>{const link=(pots.find(p=>p.id===id)||{}).accountId;return(accs.find(a=>a.id!==link&&a.type!=="cash")||accs.find(a=>a.id!==link)||{}).id||null};
  const[acc,sAcc]=useState(iE?editing.accountId:accFor(first));
  const[am,sAm]=useState(iE?String(editing.amount):s0?String(s0.amount):"");
  const[fq,sFq]=useState(iE?editing.freq:"monthly");
  const[dt,sDt]=useState(iE?editing.nextDate:s0?nextOn(s0.day||1):savDay0(Date.now()));
  const[nt,sNt]=useState(iE?editing.note||"":""),[tried,sTried]=useState(false),[sub,sSub]=useState(null);
  const pick=id=>{sPot(id);const link=(pots.find(p=>p.id===id)||{}).accountId;if(!acc||acc===link)sAcc(accFor(id));
    const s=!iE&&sched(id);if(s&&!am){sAm(String(s.amount));sDt(nextOn(s.day||1))}};
  const link=(pots.find(p=>p.id===pot)||{}).accountId||null;
  const cp=pots.find(p=>p.id===pot),potN=savAutoOf(data).plans.filter(p=>p.potId===pot).length;
  const amt=_r2(parseFloat(am)||0),day=iE&&dt===editing.nextDate?editing.day:new Date(dt).getDate();
  const err=pot==="__new__"&&!nm.trim()?"Name the new pot":!pots.some(p=>p.id===pot)&&pot!=="__new__"?"Choose a pot":
    !accs.some(a=>a.id===acc)?"Choose where the money comes from":acc===link?"This pot is that same account. Choose another one.":!(amt>0)?"Enter the amount":null;
  const past=savDueDates(dt,fq,day).length;
  const save=()=>{sTried(true);if(err)return;
    let P=pots,potId=pot;if(pot==="__new__"){const np=savNewPot(nm);P=[...pots,np];potId=np.id}
    const row={...(iE?editing:{id:uid(),createdAt:Date.now()}),potId,accountId:acc,amount:amt,freq:fq,day,nextDate:savDay0(dt),note:nt.trim()||null};
    P=savReminderOff(P,potId);const d2={...data,savingsPots:P},old=savAutoOf(data).plans;
    persist({savingsPots:P,...savPlansPatch(d2,iE?old.map(x=>x.id===row.id?row:x):[row,...old])});onClose()};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(iE?"Edit recurring savings":"Add recurring savings","Added by itself on each date. It counts as savings, not as spending."),
    savLab("Into pot",{marginTop:0}),savPotPick(pots,pot,pick,nm,sNm),
    cp&&o("div",{className:"f",style:{gap:8,marginTop:8},children:[savLk("Edit "+cp.name,()=>sSub("pot")),savLk("Delete "+cp.name,()=>sSub("delpot"),c.co)]}),
    savLab("From account"),t("div",{className:"f fw",style:{gap:8},children:accs.filter(a=>a.id!==link).map(a=>savChip(acc===a.id,`${a.emoji||"🏦"} ${a.name}`,()=>sAcc(a.id),a.id))}),
    accs.every(a=>a.id===link)&&t("div",{style:{fontSize:13,color:c.tm},children:"Add another account first. The money has to come from somewhere else."}),
    savLab("Amount"),t("input",{value:am,inputMode:"decimal","aria-label":"Amount",placeholder:cur+"0",onChange:e=>sAm(savNum(e.target.value)),style:savInp()}),
    o("div",{className:"f",style:{gap:10},children:[
      o("div",{className:"f1 minw0",children:[savLab("Repeats"),t("select",{value:fq,"aria-label":"Repeats",onChange:e=>sFq(e.target.value),style:savInp(),children:FQ.map(f=>t("option",{key:f.id,value:f.id,children:f.label}))})]}),
      o("div",{className:"f1 minw0",children:[savLab(iE?"Next date":"Starts"),t("input",{type:"date","aria-label":iE?"Next date":"Starts",value:tsToYMD(dt),onChange:e=>{const[y,m,d]=e.target.value.split("-").map(Number);if(y>1999)sDt(new Date(y,m-1,d).getTime())},style:savInp()})]})]}),
    savLab("Note"),t("input",{value:nt,maxLength:200,"aria-label":"Note",placeholder:"Optional, e.g. For Eid shopping",onChange:e=>sNt(e.target.value),style:savInp()}),
    !err&&past>0&&t("div",{style:{fontSize:13,color:c.gd,marginTop:12,lineHeight:1.45},children:past===1?`One deposit of ${fm(amt,cur)} is due already and will be added now.`:`${past} deposits are due already and will be added now: ${fm(amt*past,cur)} in all.`}),
    tried&&err&&t("div",{role:"alert",style:{fontSize:13,color:c.ro,marginTop:12},children:err}),
    o("div",{className:"f",style:{gap:10,marginTop:20},children:[lnBtn("Cancel",onClose),lnBtn(iE?"Save changes":"Add savings",save,true)]}),
    iE&&t("button",{onClick:()=>sSub("del"),className:"w100 act95 trt",style:{minHeight:48,marginTop:10,background:"none",border:"none",color:c.co,fontSize:15,fontWeight:600},children:"Delete recurring savings"}),
    sub==="pot"&&cp&&t(SavPotSht,{data,editing:cp,onClose:()=>sSub(null),onSave:p=>{persist({savingsPots:pots.map(x=>x.id===cp.id?{...x,...p}:x)});if(p.accountId&&p.accountId===acc)sAcc(null);sSub(null)}}),
    sub==="delpot"&&cp&&t(CSht,{title:`Delete the pot ${cp.name}?`,subtitle:potN>0?"Its recurring savings stop too. Past transfers stay in your accounts.":"Past transfers stay in your accounts.",confirmLabel:"Delete",onClose:()=>sSub(null),onConfirm:()=>{
      persist({savingsPots:pots.filter(x=>x.id!==cp.id),...savAutoDropPot(data,cp.id)});sSub(null);
      if(iE&&editing.potId===cp.id)return onClose();const n=pots.find(x=>x.id!==cp.id);if(n)pick(n.id);else sPot("__new__")}}),
    sub==="del"&&t(SavPlanDel,{data,plan:editing,persist,onClose:()=>sSub(null),onDone:onClose})]})});
}

// The savings choice above the expense templates.
const savTypePick=onSav=>o("button",{onClick:onSav,className:"w100 f ia act98 trt tl",style:{gap:12,margin:"8px 0 12px",padding:"12px 14px",borderRadius:14,background:c.mt+"14",border:`1px solid ${c.mt}45`},children:[
  t("span",{style:{fontSize:20},children:"🐖"}),o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Recurring savings"}),t("div",{style:{fontSize:13,color:c.td,marginTop:2},children:"Moves into a pot, not counted as spending"})]}),t(CR,{size:16,color:c.tm})]});

// --- recurring savings: rows on the Recurring screen ---
function SavPlanList({data,persist,stopped,onAdd}){
  const[ed,sEd]=useState(null),[del,sDel]=useState(null);
  const A=savAutoOf(data),cur=data.currency,list=A.plans.filter(p=>!!p.stopped===!!stopped).sort((a,b)=>a.nextDate-b.nextDate);
  const put=(id,patch)=>persist(savPlansPatch(data,A.plans.map(p=>p.id===id?{...p,...patch}:p)));
  // Resuming starts from today on; the dates missed while stopped are not filled in.
  const resume=p=>{let x=p.nextDate,g=0;const t0=savDay0(Date.now());while(x&&x<t0&&g++<4000)x=savNext(x,p.freq,p.day);put(p.id,{stopped:false,nextDate:x})};
  const total=useMemo(()=>{const m={};for(const e of data.expenses||[])if(e.savPlanId&&savIsLeg(e))m[e.savPlanId]=(m[e.savPlanId]||0)+(e.amount||0);return m},[data.expenses]);
  return o("div",{style:{marginBottom:12},children:[
    !stopped&&o("div",{className:"f ia jb",style:{margin:"6px 2px 10px"},children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx},children:"Savings"}),t("button",{onClick:onAdd,className:"act95",style:{background:"transparent",border:"none",color:c.ac,fontSize:13,fontWeight:600,padding:"6px 0"},children:"＋ Add savings"})]}),
    !stopped&&!list.length&&t("div",{style:cardSt({padding:16,fontSize:13,color:c.td,lineHeight:1.5}),children:"Nothing yet. Add an amount that moves into a savings pot by itself, every week or month."}),
    ...list.map(p=>{const pot=savPotOf(data,p.potId),ac=(data.accounts||[]).find(a=>a.id===p.accountId),bad=savPlanIssue(data,p);
      return o("div",{key:p.id,"data-savplan":p.id,style:cardSt({padding:"14px 16px",marginBottom:10}),children:[
        o("div",{className:"f ia",style:{gap:12},children:[savIc(pot),
          o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:500,color:c.tx},children:pot?pot.name:"Deleted pot"}),
            t("div",{style:{fontSize:13,color:bad?c.co:c.tm,marginTop:2},children:bad||`${(MFQ[p.freq]||{}).label||p.freq} · ${stopped?"stopped":"next "+savDateTxt(p.nextDate)}`})]}),
          o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontSize:17,fontWeight:600,color:c.tx},children:fm(p.amount,cur)}),t("div",{style:{marginTop:4},children:t(Pl,{col:c.mt,children:"Savings"})})]})]}),
        p.note&&t("div",{style:{fontSize:13,color:c.td,marginTop:10,lineHeight:1.4,overflowWrap:"anywhere"},children:p.note}),
        t("div",{style:{fontSize:12,color:c.tm,marginTop:10},children:(ac?"From "+ac.name:"")+(total[p.id]?` · ${fm(total[p.id],cur)} saved`:"")}),
        o("div",{className:"f",style:{gap:8,marginTop:10},children:[savLk("Edit",()=>sEd(p)),stopped?savLk("Resume",()=>resume(p),c.ac):savLk("Stop",()=>put(p.id,{stopped:true})),savLk("Delete",()=>sDel(p),c.co)]})]})}),
    ed&&t(SavPlanSht,{data,editing:ed,persist,onClose:()=>sEd(null)}),
    del&&t(SavPlanDel,{data,plan:del,persist,onClose:()=>sDel(null),onDone:()=>sDel(null)})]});
}

// --- salary split: one row ---
function SavSplitRowSht({data,editing,base,persist,onClose}){
  const S=savAutoOf(data).split,cur=data.currency,iE=!!editing;
  const pots=(data.savingsPots||[]).filter(p=>(iE&&p.id===editing.potId)||!S.rows.some(r=>r.potId===p.id));
  const[pot,sPot]=useState(iE?editing.potId:(pots[0]?pots[0].id:"__new__")),[nm,sNm]=useState("");
  const[md,sMd]=useState(iE?editing.mode:"pct"),[v,sV2]=useState(iE?String(editing.value):""),[tried,sTried]=useState(false);
  const n=_r2(parseFloat(v)||0),plan=savPlanActive(data).find(p=>p.potId===pot);
  const err=pot==="__new__"&&!nm.trim()?"Name the new pot":!(n>0)?(md==="pct"?"Enter the share":"Enter the amount"):md==="pct"&&n>100?"The share can't be more than 100%":null;
  const put=(rows,P)=>persist({savingsAuto:{...savAutoOf(data),split:{...S,rows}},...(P?{savingsPots:P}:{})});
  const save=()=>{sTried(true);if(err)return;let P=null,potId=pot;if(pot==="__new__"){const np=savNewPot(nm);P=[...(data.savingsPots||[]),np];potId=np.id}
    const row={id:iE?editing.id:uid(),potId,mode:md,value:n};put(iE?S.rows.map(r=>r.id===row.id?row:r):[...S.rows,row],P);onClose()};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(iE?"Edit share":"Add to the split"),
    savLab("Into pot",{marginTop:0}),savPotPick(pots,pot,sPot,nm,sNm),
    savLab("How much"),o("div",{className:"f",style:{gap:8},children:[savChip(md==="pct","Share of salary",()=>sMd("pct")),savChip(md==="fixed","Fixed amount",()=>sMd("fixed"))]}),
    t("input",{value:v,inputMode:"decimal","aria-label":md==="pct"?"Percent of salary":"Amount",placeholder:md==="pct"?"10%":cur+"0",onChange:e=>sV2(savNum(e.target.value)),style:{...savInp(),marginTop:10}}),
    md==="pct"&&n>0&&base>0&&t("div",{style:{fontSize:13,color:c.tm,marginTop:8},children:`${fm(Math.round(base*n/100),cur)} from a ${fm(base,cur)} salary`}),
    plan&&t("div",{style:{fontSize:13,color:c.gd,marginTop:12,lineHeight:1.45},children:`This pot also gets ${fm(plan.amount,cur)} by itself (${((MFQ[plan.freq]||{}).label||plan.freq).toLowerCase()}). Both will be saved.`}),
    tried&&err&&t("div",{role:"alert",style:{fontSize:13,color:c.ro,marginTop:12},children:err}),
    o("div",{className:"f",style:{gap:10,marginTop:20},children:[iE?lnBtn("Remove",()=>{put(S.rows.filter(r=>r.id!==editing.id));onClose()},false,{color:c.co}):lnBtn("Cancel",onClose),lnBtn("Save",save,true)]})]})});
}

// --- salary split: set-up screen ---
function SalarySplit({data,persist,onClose,onSplit}){
  const[sht,sSht]=useState(null);
  const A=savAutoOf(data),S=A.split,cur=data.currency,pay=savLastPay(data),base=pay?pay.amount:0;
  const rows=savSplitRows(data,base,pay&&pay.accountId),tot=rows.reduce((s,x)=>s+x.amt,0),over=base>0&&tot>base;
  const ready=pay&&rows.some(x=>x.amt>0)&&pay.date>Date.now()-31*864e5&&!savSplitDone(data,pay.id);
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:"Salary split",onBack:onClose,right:t("button",{onClick:()=>sSht({}),"aria-label":"Add to the split",className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,color:c.onAc||"#0a0a0a",display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:t(Plus,{size:20,strokeWidth:2.5})})}),
    o("div",{"data-hero":"salary-split",className:c.aurora?"au-hero":undefined,style:cardSt({padding:18,marginBottom:16}),children:[
      t("div",{style:{fontSize:13,color:c.tm},children:"Saved from each salary"}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,color:c.tx,margin:"4px 0"},children:fm(tot,cur)}),
      t("div",{style:{fontSize:13,color:c.tm},children:pay?`Based on ${fm(base,cur)} on ${savDateTxt(pay.date)}`:"Shares are worked out once you log a salary"})]}),
    ready&&S.on&&o("div",{className:"f ia jb",style:cardSt({padding:16,marginBottom:16,gap:12}),children:[
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:"Last salary not split yet"}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:`${fm(base,cur)} on ${savDateTxt(pay.date)}`})]}),
      t("button",{onClick:()=>onSplit(pay),className:"act95 tr",style:{flexShrink:0,minHeight:44,padding:"0 16px",borderRadius:12,background:c.mt+"1E",border:"none",color:c.mt,fontSize:13,fontWeight:600},children:"Split it now"})]}),
    t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx,margin:"6px 2px 10px"},children:"Where it goes"}),
    rows.length?t("div",{style:cardSt({padding:"4px 16px",marginBottom:12}),children:rows.map((x,i)=>o("button",{key:x.row.id,onClick:()=>sSht({editing:x.row}),className:"w100 f ia act98 trt tl",style:{gap:12,padding:"12px 0",background:"transparent",border:"none",borderBottom:i<rows.length-1?`1px solid ${c.brs}`:"none"},children:[savIc(x.pot),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:500,color:c.tx},children:x.pot.name}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:x.same?"Salary already lands in this account":x.row.mode==="pct"?`${x.row.value}% of salary`:"Fixed amount"})]}),
      t("span",{style:{fontSize:15,fontWeight:600,color:c.tx},children:x.row.mode==="pct"&&!base?x.row.value+"%":fm(x.amt,cur)})]}))})
      :t(ES,{title:"No split yet",subtitle:"Choose the pots that get a share each time your salary arrives.",cta:"+ Add a pot",onCta:()=>sSht({})}),
    over&&t("div",{role:"alert",style:{fontSize:13,color:c.co,margin:"0 2px 12px"},children:"This adds up to more than your last salary."}),
    rows.length>0&&t(TR,{label:"Ask when salary is logged",subtitle:"Shows the split so you can confirm it",active:S.on,onToggle:()=>persist({savingsAuto:{...A,split:{...S,on:!S.on}}})}),
    t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.5,margin:"12px 2px 0"},children:"Nothing moves until you confirm. If your salary changes, shares in % change with it."}),
    sht&&t(SavSplitRowSht,{data,base,persist,editing:sht.editing,onClose:()=>sSht(null)})]});
}

// --- salary split: the question after a salary is logged ---
function SavSplitAsk({data,pay,onClose,onSave}){
  const cur=data.currency,rows=savSplitRows(data,pay.amount,pay.accountId).filter(x=>!x.same);
  const[v,sV2]=useState(()=>Object.fromEntries(rows.map(x=>[x.row.id,String(x.amt)])));
  const ac=(data.accounts||[]).find(a=>a.id===pay.accountId),num=x=>_r2(parseFloat(v[x.row.id])||0);
  const tot=_r2(rows.reduce((s,x)=>s+num(x),0)),left=_r2(pay.amount-tot),ok=tot>0&&left>=0;
  const line=(l,a,col)=>o("div",{className:"f ia jb",style:{padding:"12px 14px",background:c.sf2,borderRadius:12,marginTop:8,fontSize:15,color:c.td},children:[l,t("span",{style:{fontWeight:600,color:col},children:fm(a,cur)})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Salary received 🎉",`${fm(pay.amount,cur)}${ac?" in "+ac.name:""}. Save some of it now?`),
    ...rows.map(x=>o("div",{key:x.row.id,className:"f ia",style:{gap:12,padding:"8px 0"},children:[savIc(x.pot),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:500,color:c.tx},children:x.pot.name}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:x.row.mode==="pct"?`${x.row.value}% of salary`:"Fixed amount"})]}),
      t("input",{value:v[x.row.id],inputMode:"decimal","aria-label":"Amount for "+x.pot.name,onChange:e=>{const n=savNum(e.target.value);sV2(o2=>({...o2,[x.row.id]:n}))},style:{...savInp(),width:116,textAlign:"right",fontWeight:600}})]})),
    line("To savings",tot,c.mt),line("Left from this salary",left,left<0?c.co:c.tx),
    left<0&&t("div",{role:"alert",style:{fontSize:13,color:c.co,marginTop:8},children:"That is more than the salary. Lower an amount to go on."}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Not this time",onClose),
      lnBtn(tot>0?"Save "+fm(tot,cur):"Save",()=>{if(ok)onSave(rows.map(x=>({rowId:x.row.id,potId:x.pot.id,amount:num(x)})))},true,ok?null:{opacity:.5})]})]})});
}

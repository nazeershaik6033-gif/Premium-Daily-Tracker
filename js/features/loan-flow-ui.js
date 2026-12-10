// === LOAN MONEY FLOW — building blocks ===
// Stacked split of a loan's money: one coloured segment per type, hatched for "not used yet".
function FfBar({segs,total,h=14}){
  const m=RiMounted(),tot=Math.max(total||0,segs.reduce((a,x)=>a+x.v,0))||1;
  return t("div",{role:"img","aria-label":"How the loan's money was used",className:"f",style:{height:h,borderRadius:h/2,overflow:"hidden",background:c.sf2,gap:1.5},children:segs.filter(x=>x.v>0).map(x=>t("div",{key:x.key,title:x.label,style:{width:m?(x.v/tot*100)+"%":"0%",background:x.idle?`repeating-linear-gradient(135deg,${c.sf3} 0 4px,${c.sf2} 4px 8px)`:x.col,transition:"width .9s cubic-bezier(.2,.8,.2,1)",minWidth:2}}))});
}
// One row per use, with its amount and share. Tapping a row filters the list below.
function FfLegend({segs,base,cur,sel,onSel}){
  const tot=Math.max(base||0,segs.reduce((a,x)=>a+x.v,0))||1;
  return t("div",{children:segs.map((x,i)=>o("button",{key:x.key,onClick:()=>onSel&&!x.idle&&onSel(sel===x.key?null:x.key),className:"w100 f ia jb act98 trt",style:{padding:"9px 0",background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",gap:10,textAlign:"left",opacity:sel&&sel!==x.key?.4:1,cursor:onSel&&!x.idle?"pointer":"default"},children:[
    o("span",{className:"f ia minw0",style:{gap:9},children:[t("span",{style:{width:10,height:10,borderRadius:3,background:x.idle?c.sf3:x.col,border:x.idle?`1px dashed ${c.tm}`:"none",flexShrink:0}}),t("span",{style:{fontSize:13,color:c.tx,lineHeight:1.3},children:x.e+" "+x.label})]}),
    o("span",{className:"f ia",style:{gap:10,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(x.v,cur)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm,minWidth:34,textAlign:"right"},children:Math.round(x.v/tot*100)+"%"})]})]}))});
}
// What an entry says in words: title and a line of detail.
function ffLine(r,pools,tm,showPool){
  const ty=ffTy(tm,r.type),from=(pools.find(p=>p.id===r.loanId)||{}).name||"this loan",to=(pools.find(p=>p.id===r.toId)||{}).name||r.toName||"",who=showPool?from:"this loan";
  const title=r.derived?(r.h.name||"Investment"):r.type==="own_int"?"Interest of "+who:r.type==="own_prin"?"EMI / part-payment of "+who:r.type==="other_int"?"Interest of "+(to||"another loan"):r.type==="other_emi"?"EMI / part-payment of "+(to||"another loan"):ty.l;
  const own=r.type==="own_int"||r.type==="own_prin";
  const sub=[r.derived?(r.src==="zj"?"Zerodha"+(r.zj&&r.zj.val!=null&&!r.zj.rest?" · worth "+fs(r.zj.val):""):r.src==="las"?"From the LAS tracker":"Reinvestment"):(showPool&&!own?"From "+from+"'s money":null),r.date?lnFmtD(r.date):null,r.derived?null:(r.note&&r.note!==title?r.note:null)].filter(Boolean).join(" · ");
  return{title,sub,ty};
}
function FfRowItem({r,pools,tm,cur,showPool,onOpen}){
  const{title,sub,ty}=ffLine(r,pools,tm,showPool);
  const badge=r.derived?(r.src==="zj"||r.src==="las"?"Auto":null):r.src==="ai"?"AI":r.src==="rule"?"Auto":r.src==="pay"?"From payment":r.src==="move"?"Moved":null;
  return o("button",{onClick:onOpen,className:"w100 f ia jb act98 trt",style:{padding:"11px 0",background:"transparent",border:"none",borderTop:`1px solid ${c.brs}`,color:"inherit",textAlign:"left",gap:10,opacity:r.off?.5:1},children:[
    o("div",{className:"f ia minw0",style:{gap:10},children:[
      t("span",{style:{width:36,height:36,borderRadius:10,background:ty.col+"26",display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0},children:ty.e}),
      o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13.5,color:c.tx,fontWeight:500,lineHeight:1.3},children:title}),
        o("div",{className:"f ia fw",style:{gap:"2px 6px",marginTop:2},children:[t("span",{style:{fontSize:11,color:c.tm,lineHeight:1.35},children:sub}),badge&&t("span",{style:{fontSize:9.5,color:c.td,border:`1px solid ${c.brs}`,borderRadius:999,padding:"0 6px",flexShrink:0},children:badge}),!r.derived&&r.lock&&t("span",{title:"Your choice is kept",style:{fontSize:10,flexShrink:0},children:"🔒"}),r.off&&t("span",{style:{fontSize:9.5,color:c.gd,flexShrink:0},children:"not counted"})]})]})]}),
    t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx,flexShrink:0,textDecoration:r.off?"line-through":"none"},children:fm(r.amount,cur)})]});
}
// Changes can be undone for a few seconds, like in the Reinvestment hub.
function useFfUndo(data,persist){
  const[u,sU]=useState(null),tm=useRef(0);
  useEffect(()=>()=>clearTimeout(tm.current),[]);
  const commit=(patch,label)=>{
    const prev={calculators:data.calculators||{}};if(patch.investments)prev.investments=data.investments||[];
    persist(patch);
    if(label){sU({label,prev});clearTimeout(tm.current);tm.current=setTimeout(()=>sU(null),7000)}
  };
  const snack=u?t("div",{className:"ri-in",style:{position:"fixed",left:16,right:16,bottom:"calc(env(safe-area-inset-bottom,0px) + 90px)",zIndex:60,maxWidth:AW-32,margin:"0 auto",background:c.sf3,border:`1px solid ${c.br}`,borderRadius:12,padding:"11px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,boxShadow:"0 8px 30px rgba(0,0,0,.45)"},children:[t("span",{style:{fontSize:13,color:c.tx},children:u.label}),t("button",{onClick:()=>{persist(u.prev);sU(null)},className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:13,fontWeight:600},children:"Undo"})]}):null;
  return{commit,snack};
}
const ffSel=(value,onChange,opts,extra)=>t("select",{value,onChange:e=>onChange(e.target.value),style:{...lnInp(),padding:"10px 12px",fontSize:13.5,...extra},children:opts.map(([v,l])=>t("option",{key:v,value:v,children:l}))});

// --- add or edit one entry ---
function FfEntrySheet({data,pools,tm,entry,init,fixedLoan,onSave,onDelete,onSplit,onMoveBack,onClose}){
  const e0=entry||init||{},cur=data.currency,types=[...tm.values()];
  const[f,sF]=useState({type:e0.type||"invest",loanId:e0.loanId||fixedLoan||(pools[0]||{}).id||"",amount:e0.amount!=null?String(e0.amount):"",date:lnYMD(e0.date||Date.now()),toId:e0.toId||"",note:e0.note||"",lock:true,off:!!e0.off});
  const set=(k,v)=>sF(p=>({...p,[k]:v}));
  const ty=ffTy(tm,f.type),own=f.type==="own_int"||f.type==="own_prin",other=f.type==="other_int"||f.type==="other_emi",debt=own||other||(!FF_TYPES.some(x=>x.id===f.type)&&ty.g==="debt");
  const pickType=id=>sF(p=>{const own2=id==="own_int"||id==="own_prin",oth=id==="other_int"||id==="other_emi";
    let toId=p.toId;if(own2)toId=p.loanId;else if(oth){const others=pools.filter(x=>x.id!==p.loanId);toId=others.some(x=>x.id===p.toId)?p.toId:(others.length===1?others[0].id:"")}else if(!(ffTy(tm,id).g==="debt"))toId="";
    return{...p,type:id,toId}});
  const pickLoan=id=>sF(p=>({...p,loanId:id,toId:(p.type==="own_int"||p.type==="own_prin")?id:(p.toId===id?"":p.toId)}));
  const amt=parseFloat(f.amount),ok=amt>0&&lnFromYMD(f.date)&&pools.some(p=>p.id===f.loanId);
  const toName=id=>(pools.find(p=>p.id===id)||{}).name||"";
  const save=()=>{if(!ok)return;onSave({...(entry||{}),id:entry?entry.id:"ff_"+uid(),loanId:f.loanId,type:f.type,amount:lnR2(amt),date:lnFromYMD(f.date),toId:debt&&f.toId?f.toId:null,toName:debt&&f.toId?toName(f.toId):"",note:f.note.trim(),src:entry?entry.src:"manual",lock:f.lock,off:f.off,ref:entry?entry.ref||null:null},!entry)};
  const chip=(on,l,fn,k,col)=>riChip(on,l,fn,k,col);
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(entry?"Edit entry":"Add where money went","Record the part of a loan's money that went to one thing. Enter only the amount that came from the loan's money."),
    entry&&entry.src&&entry.src!=="manual"&&t("div",{style:{fontSize:11.5,color:c.td,background:c.sf2,borderRadius:10,padding:"8px 11px",marginBottom:4,lineHeight:1.45},children:entry.src==="ai"?"✨ Suggested by AI. Your edits are kept — AI won't change them again.":entry.src==="pay"?"Recorded from a payment you made. Your edits are kept.":entry.src==="move"?"Moved out of Reinvestments.":"Found by the app's rules. Your edits are kept."}),
    !fixedLoan&&o(Fragment,{children:[lnLbl("WHOSE MONEY"),o("div",{className:"f fw",style:{gap:6},children:pools.map(p=>chip(f.loanId===p.id,p.e+" "+p.name,()=>pickLoan(p.id),p.id))})]}),
    lnLbl("WHAT DID IT GO TO"),
    o("div",{className:"f fw",style:{gap:6},children:types.map(x=>chip(f.type===x.id,x.e+" "+x.l,()=>pickType(x.id),x.id,x.col))}),
    ty.d&&t("div",{style:{fontSize:11.5,color:c.tm,marginTop:6,lineHeight:1.45},children:ty.d}),
    debt&&o(Fragment,{children:[lnLbl("WHICH LOAN WAS PAID"),
      own?t("div",{style:{fontSize:13,color:c.td,padding:"2px 0"},children:"The same loan: "+(toName(f.loanId)||"this loan")})
      :o("div",{className:"f fw",style:{gap:6},children:[...pools.filter(p=>p.id!==f.loanId).map(p=>chip(f.toId===p.id,p.e+" "+p.name,()=>set("toId",p.id),p.id)),chip(!f.toId,"Not in my app",()=>set("toId",""),"none")]})]}),
    lnLbl("AMOUNT ("+cur+")"),t("input",{value:f.amount,inputMode:"decimal",autoFocus:!entry,placeholder:"0",onChange:e=>set("amount",e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    lnLbl("DATE"),t("input",{type:"date",value:f.date,onChange:e=>set("date",e.target.value),style:riDateInp()}),
    lnLbl("NOTE (OPTIONAL)"),t("input",{value:f.note,placeholder:"e.g., June interest of Bajaj",onChange:e=>set("note",e.target.value),style:lnInp()}),
    lnToggle(f.lock,()=>set("lock",!f.lock),"🔒 Keep my choice","AI and the app's rules will never change this entry"),
    entry&&lnToggle(f.off,()=>set("off",!f.off),"Don't count this","Keeps the entry but leaves it out of every total"),
    entry&&entry.inv&&t("div",{style:{background:c.sf2,borderRadius:12,padding:"11px 13px",marginTop:14},children:[t("div",{key:"a",style:{fontSize:12,color:c.td,lineHeight:1.5,marginBottom:8},children:"This was moved out of Reinvestments because it was really a payment. Move it back if that was a mistake."}),lnBtn("↩ Move back to Reinvestments",()=>onMoveBack(entry),false,{fontSize:13,padding:"10px 0",width:"100%",flex:"none"})]}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[entry?lnBtn("Delete",()=>onDelete(entry),false,{color:c.ro}):lnBtn("Cancel",onClose),entry&&parseFloat(f.amount)>0&&lnBtn("✂️ Split",()=>onSplit(entry),false),lnBtn("Save",save,true,ok?null:{opacity:.5})]})
  ]})});
}
// --- split one entry in two: for example an EMI into its interest and its principal ---
function FfSplitSheet({entry,pools,tm,cur,onSave,onClose}){
  const guess=entry.type==="own_int"?"own_prin":entry.type==="other_int"?"other_emi":entry.type==="own_prin"?"own_int":entry.type==="other_emi"?"other_int":"other";
  const[a2,sA]=useState("");const[type,sT]=useState(guess);const[toId,sTo]=useState(entry.toId||"");
  const a=parseFloat(a2),ok=a>0&&a<entry.amount-0.004,ty=ffTy(tm,type);
  const debt=ty.g==="debt"&&!(type==="own_int"||type==="own_prin"),nm=id=>(pools.find(p=>p.id===id)||{}).name||"";
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Split this entry",`${fm(entry.amount,cur)} is one entry now. Move part of it to something else — the total stays the same.`),
    lnLbl("AMOUNT TO MOVE ("+cur+")"),t("input",{value:a2,inputMode:"decimal",autoFocus:true,placeholder:"less than "+fm(entry.amount,cur),onChange:e=>sA(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    lnLbl("MOVE IT TO"),ffSel(type,sT,[...tm.values()].map(x=>[x.id,x.e+" "+x.l])),
    debt&&o(Fragment,{children:[lnLbl("WHICH LOAN WAS PAID"),ffSel(toId,sTo,[["","Not in my app"],...pools.filter(p=>p.id!==entry.loanId).map(p=>[p.id,p.name])])]}),
    ok&&t("div",{style:{fontSize:12,color:c.td,marginTop:12,lineHeight:1.5},children:`${fm(entry.amount-a,cur)} stays as it is, and ${fm(a,cur)} becomes “${ty.l}”.`}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Split",()=>{if(!ok)return;const own=type==="own_int"||type==="own_prin",to=own?entry.loanId:(debt&&toId?toId:null);
      onSave([{id:entry.id,amount:lnR2(entry.amount-a),lock:true}],[{...entry,id:"ff_"+uid(),type,amount:lnR2(a),toId:to,toName:to?nm(to):"",lock:true,src:"manual"}])},true,ok?null:{opacity:.5})]})
  ]})});
}
// --- a reinvestment shown in the flow: open it, or say it isn't an investment ---
function FfInvSheet({r,pools,tm,cur,onClose,onOpen,onMove}){
  const h=r.h,tp=invType(h.type),s=riStats(h,0);
  const[mv,sMv]=useState(false);const[type,sT]=useState("other_int");const[toId,sTo]=useState(r.loanId);
  const own=type==="own_int"||type==="own_prin",debt=ffTy(tm,type).g==="debt";
  const opts=[...tm.values()].filter(x=>x.id!=="invest"&&x.id!=="trading");
  const nm=id=>(pools.find(p=>p.id===id)||{}).name||"";
  const kv=(k,v)=>o("div",{key:k,className:"f jb",style:{padding:"7px 0",borderBottom:`1px solid ${c.brs}`,gap:12,fontSize:13},children:[t("span",{style:{color:c.td},children:k}),t("span",{style:{color:c.tx,fontFamily:'var(--nf)',textAlign:"right"},children:v})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle((h.emoji||tp.emoji)+" "+h.name,"A reinvestment. It is counted as “Invested” in the loan's split."),
    kv("Put in",fm(s.P,cur)),kv("Date",lnFmtD(h.startDate||h.createdAt)),kv("Type",tp.label),kv("Worth now",fm(s.value,cur)),
    !mv&&o("div",{className:"f fc",style:{gap:8,marginTop:16},children:[lnBtn("Open in Reinvestments ›",onOpen,true),lnBtn("This isn't an investment…",()=>sMv(true),false)]}),
    mv&&o(Fragment,{children:[
      t("div",{style:{fontSize:12.5,color:c.td,margin:"14px 0 2px",lineHeight:1.5},children:"It will leave Reinvestments (and the returns maths) and be counted as the use you pick. You can move it back later."}),
      lnLbl("WHAT WAS IT"),ffSel(type,v=>{sT(v);if(v==="own_int"||v==="own_prin")sTo(r.loanId);else if(v==="other_int"||v==="other_emi")sTo(toId===r.loanId?"":toId)},opts.map(x=>[x.id,x.e+" "+x.l])),
      debt&&!own&&o(Fragment,{children:[lnLbl("WHICH LOAN WAS PAID"),ffSel(toId,sTo,[["","Not in my app"],...pools.filter(p=>p.id!==r.loanId).map(p=>[p.id,p.name])])]}),
      o("div",{className:"f",style:{gap:10,marginTop:16},children:[lnBtn("Back",()=>sMv(false)),lnBtn("Move out",()=>onMove({h,type,toId:own?r.loanId:(debt&&toId?toId:null),src:"manual"}),true)]})]})
  ]})});
}
// --- your own types ---
function FfTypesSheet({data,onSave,onClose}){
  const[list,sL]=useState(ffCustom(data).map(x=>({...x})));const[nn,sNn]=useState("");
  const upd=(id,p)=>sL(l=>l.map(k=>k.id===id?{...k,...p}:k));
  const add=()=>{const n=nn.trim();if(!n||list.some(k=>k.l.toLowerCase()===n.toLowerCase())||FF_TYPES.some(k=>k.l.toLowerCase()===n.toLowerCase()))return;sL(l=>[...l,{id:"ct_"+uid(),l:n,e:"🏷️",col:RI_CAT_COLORS[l.length%RI_CAT_COLORS.length],g:"spend"}]);sNn("")};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Types of use","The ready-made types cover most things. Add your own for anything else."),
    ...FF_TYPES.map(x=>o("div",{key:x.id,className:"f ia",style:{gap:10,padding:"8px 0",borderBottom:`1px solid ${c.brs}`},children:[t("span",{style:{width:30,height:30,borderRadius:9,background:x.col+"26",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0},children:x.e}),o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:x.l}),t("div",{style:{fontSize:11,color:c.tm,lineHeight:1.35},children:x.d})]})]})),
    lnLbl("YOUR OWN TYPES"),
    !list.length&&t("div",{style:{fontSize:12,color:c.tm,padding:"2px 0 6px"},children:"None yet."}),
    ...list.map(k=>o("div",{key:k.id,style:{padding:"8px 0",borderBottom:`1px solid ${c.brs}`},children:[
      o("div",{className:"f ia",style:{gap:8},children:[t("input",{value:k.e,onChange:e=>upd(k.id,{e:e.target.value.slice(0,2)}),style:{...lnInp(),width:52,padding:"10px 0",textAlign:"center",fontSize:20}}),t("input",{value:k.l,onChange:e=>upd(k.id,{l:e.target.value.slice(0,30)}),style:{...lnInp(),flex:1}}),t("button",{onClick:()=>sL(l=>l.filter(x=>x.id!==k.id)),"aria-label":"Delete type",className:"act90 trt",style:{background:"transparent",border:"none",color:c.ro,fontSize:18},children:"🗑"})]}),
      o("div",{className:"f ia",style:{gap:8,marginTop:8},children:[t("span",{style:{fontSize:11,color:c.tm,flexShrink:0},children:"Counts as"}),ffSel(k.g,v=>upd(k.id,{g:v}),FF_GROUPS.map(([id,l])=>[id,l]),{flex:1})]})]})),
    o("div",{className:"f ia",style:{gap:8,marginTop:12},children:[t("input",{value:nn,placeholder:"New type, e.g., Gold purchase",onChange:e=>sNn(e.target.value),onKeyDown:e=>{if(e.key==="Enter")add()},style:{...lnInp(),flex:1}}),lnBtn("Add",add,true,{flex:"none",padding:"0 18px",opacity:nn.trim()?1:.5})]}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>onSave(list.filter(k=>k.l.trim())),true)]})
  ]})});
}
// --- on a payment sheet: whose money paid this? ---
function FfFundedBy({data,destId,total,value,onChange}){
  const pools=ffPools(data),cur=data.currency;
  if(!pools.length)return null;
  const v=value||{from:null,amt:""},src=pools.find(p=>p.id===v.from);
  return o("div",{children:[lnLbl("WHOSE MONEY PAID THIS?"),
    o("div",{className:"f fw",style:{gap:6},children:[riChip(!v.from,"My own money",()=>onChange(null),"own"),...pools.map(p=>riChip(v.from===p.id,p.id===destId?"This loan's own money":p.e+" "+p.name,()=>onChange({from:p.id,amt:v.amt===""||!v.from?String(total||""):v.amt}),p.id))]}),
    v.from&&o("div",{children:[lnLbl("AMOUNT FROM "+(src?src.name.toUpperCase():"")+" ("+cur+")"),t("input",{value:v.amt,inputMode:"decimal",onChange:e=>onChange({...v,amt:e.target.value.replace(/[^\d.]/g,"")}),style:lnInp()}),
      t("div",{style:{fontSize:11,color:c.tm,marginTop:5,lineHeight:1.4},children:"The rest came from your own money. This is recorded in “Where it went”, split into interest and principal."})]})]});
}
// The fund choice a payment sheet hands back, limited to what was actually paid.
const ffFundOut=(v,total)=>{if(!v||!v.from)return null;const a=v.amt===""?total:parseFloat(v.amt);return a>0?{from:v.from,amt:Math.min(a,total)}:null};

// === LOAN MONEY FLOW — AI sheet: find payments, describe one in a sentence, check reinvestments ===
const ffOnByDefault=p=>!!p.from&&p.from!=="own"&&p.conf!=="low";
// One suggestion in words: whose money paid it and where it went.
function ffPropSummary(p,cd,pools,tm,cur){
  const nm=id=>(pools.find(x=>x.id===id)||{}).name||"";
  if(!p.from)return{t:"Whose money paid this? Pick below.",warn:true};
  if(p.from==="own")return{t:"Your own money — nothing to record."};
  const es=ffExpand(p,cd,pools);
  if(!es.length)return{t:"Nothing to record.",warn:true};
  const short=e=>{const to=nm(e.toId);return(e.type==="own_int"?"its own interest":e.type==="own_prin"?"its own EMI / principal":e.type==="other_int"?"interest"+(to?" of "+to:""):e.type==="other_emi"?"EMI / principal"+(to?" of "+to:""):ffTy(tm,e.type).l.toLowerCase())+" "+fs(e.amount,cur)};
  return{t:nm(p.from)+"'s money → "+es.map(short).join(" + ")};
}
function FfPropRow({p,cd,pools,tm,cur,on,onTog,onSet}){
  const[open,sOpen]=useState(false);
  const sm=ffPropSummary(p,cd,pools,tm,cur),show=!p.from||open;
  return o("div",{style:{padding:"11px 0",borderTop:`1px solid ${c.brs}`},children:o("div",{className:"f",style:{gap:10,alignItems:"flex-start"},children:[
    t("button",{onClick:onTog,"aria-label":on?"Untick":"Tick",className:"act90",style:{marginTop:2,width:20,height:20,borderRadius:6,border:`1.5px solid ${on?c.ac:c.td}`,background:on?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,padding:0},children:on&&t(Check,{size:13,color:"#0a0a0a"})}),
    o("div",{className:"f1 minw0",children:[
      o("div",{className:"f jb",style:{gap:8,alignItems:"flex-start"},children:[t("span",{style:{fontSize:13.5,color:c.tx,lineHeight:1.35,minWidth:0},children:cd.label||"Payment"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx,flexShrink:0},children:fm(cd.amount,cur)})]}),
      t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:[lnFmtD(cd.date),cd.acct].filter(Boolean).join(" · ")}),
      t("div",{style:{fontSize:12,color:sm.warn?c.gd:c.td,marginTop:5,lineHeight:1.45},children:sm.t}),
      p.why&&t("div",{style:{fontSize:10.5,color:c.tm,marginTop:2},children:(p.src==="ai"?"✨ ":"")+p.why}),
      show?o("div",{style:{marginTop:8,display:"flex",flexDirection:"column",gap:6},children:[
        ffSel(p.from||"",v=>onSet({from:v===""?null:v}),[["","Whose money paid this?"],["own","My own money"],...pools.map(x=>[x.id,x.name+"'s money"])]),
        p.from&&p.from!=="own"&&ffSel(p.kind,v=>onSet({kind:v}),Object.entries(FF_KINDS)),
        p.from&&p.from!=="own"&&p.kind==="loan"&&ffSel(p.to||"",v=>onSet({to:v||null}),[["","Which loan was paid? (not in my app)"],...pools.map(x=>[x.id,"Paid "+x.name])])
      ]}):t("button",{onClick:()=>sOpen(true),className:"act95 trt",style:{marginTop:6,background:"transparent",border:"none",color:c.ac,fontSize:12,padding:0},children:"Change"})
    ]})]})});
}
function FfAiSheet({data,scopeId,initMode,onApply,onClose}){
  const cur=data.currency,pools=ffPools(data),tm=ffTypeMap(data),hasKey=!!gAK();
  const[mode,sMode]=useState(initMode||"find");const[busy,sBusy]=useState(false);const[err,sErr]=useState("");const[ans,sAns]=useState("");
  // ---- find: payments no entry covers yet, sorted by the app's rules at once; AI can improve them ----
  const cands=useMemo(()=>ffCandidates(data,pools),[]);
  const cmap=useMemo(()=>new Map(cands.map(cd=>[cd.key,cd])),[cands]);
  const[showOwn,sShowOwn]=useState(false);
  const[P,sP]=useState(()=>{
    const rows=cands.map(cd=>ffRuleProposal(cd,pools)),scoped=scopeId?rows.filter(p=>p.to===scopeId||p.from===scopeId):rows;
    return(scoped.length?scoped:rows).map(p=>({...p,on:ffOnByDefault(p)}));
  });
  const setP=(pk,patch)=>sP(l=>l.map(p=>{if(p.pk!==pk)return p;const n={...p,...patch};if("from"in patch&&patch.from&&patch.from!=="own"&&!p.on)n.on=true;if("from"in patch&&(!patch.from||patch.from==="own"))n.on=false;return n}));
  const improve=async()=>{
    sBusy(true);sErr("");
    try{
      const r=await ffAiScan(data,P.map(p=>cmap.get(p.pk)).filter(Boolean),pools),byKey=new Map(r.items.map(x=>[x.pk,x]));
      sP(l=>l.map(p=>{const a=byKey.get(p.pk);return a?{...p,...a,on:ffOnByDefault(a)}:p}));
      sAns(r.answer||"Done — check the suggestions below.");
    }catch(e){sErr(ffAiErr(e))}
    sBusy(false);
  };
  const ready=P.filter(p=>p.from&&p.from!=="own"),need=P.filter(p=>!p.from),mine=P.filter(p=>p.from==="own"),nSeen=((data.calculators||{}).ffSeen||[]).length;
  // ---- say: type what happened ----
  const[txt,sTxt]=useState("");const[S,sS]=useState(null);
  const read=async()=>{
    if(!txt.trim()||busy)return;sBusy(true);sErr("");sS(null);sAns("");
    let items=[],a="";
    if(hasKey){try{const r=await ffAiDescribe(data,txt,pools);items=r.items;a=r.answer}catch(e){sErr(ffAiErr(e)+" Showing a basic reading instead.")}}
    if(!items.length){items=ffBasicParse(txt,pools,Date.now());if(!a)a=hasKey?"":"Read with simple rules. Add an AI key in Settings → AI Assistant for smarter results."}
    sS(items.map(p=>({...p,on:!!p.from&&p.from!=="own"})));sAns(a);sBusy(false);
  };
  const setS=(pk,patch)=>sS(l=>l.map(p=>{if(p.pk!==pk)return p;const n={...p,...patch,c:"to"in patch?{...p.c,lid:patch.to}:p.c};if("from"in patch&&patch.from&&patch.from!=="own"&&!p.on)n.on=true;return n}));
  // ---- inv: reinvestments that are really payments ----
  const[I,sI]=useState(()=>ffInvFlags(data,pools).map(x=>({...x,on:true})));const[aiDone,sAiDone]=useState(false);
  const aiInv=async()=>{sBusy(true);sErr("");try{const r=await ffAiInv(data,pools);sI(r.items.map(x=>({...x,on:true})));sAns(r.answer||(r.items.length?"":"None of your reinvestments look like payments."));sAiDone(true)}catch(e){sErr(ffAiErr(e))}sBusy(false)};
  const setI=(id,patch)=>sI(l=>l.map(x=>x.h.id===id?{...x,...patch}:x));
  const nInv=(data.investments||[]).filter(h=>h.loanId&&pools.some(p=>p.id===h.loanId)).length;
  // ---- accept ----
  const picked=mode==="find"?P.filter(p=>p.on):mode==="say"?(S||[]).filter(p=>p.on):I.filter(x=>x.on);
  const expand=()=>{const es=[],seen=[];
    if(mode==="find")for(const p of picked){const cd=cmap.get(p.pk);if(!cd)continue;if(p.from==="own"){seen.push(p.pk);continue}if(p.from)es.push(...ffExpand(p,cd,pools))}
    else for(const p of picked)if(p.from&&p.from!=="own")es.push(...ffExpand(p,p.c,pools));
    return{es,seen}};
  const accept=()=>{
    if(mode==="inv"){if(!picked.length)return;onApply(ffMoveOut(data,picked),`Moved ${picked.length} out of Reinvestments`);return}
    const{es,seen}=expand();if(!es.length&&!seen.length)return;
    onApply(ffPatch(data,{add:es,seen}),es.length?`Added ${es.length} entr${es.length===1?"y":"ies"}`:`Hidden ${seen.length} suggestion${seen.length===1?"":"s"}`);
  };
  const nAdd=mode==="inv"?picked.length:expand().es.length,nHide=mode==="find"?picked.filter(p=>p.from==="own").length:0;
  const list=(items,get,set)=>items.map(p=>t(FfPropRow,{key:p.pk,p,cd:get(p),pools,tm,cur,on:!!p.on,onTog:()=>set(p.pk,{on:!p.on}),onSet:pa=>set(p.pk,pa)}));
  const modeBtn=(k,l)=>riChip(mode===k,l,()=>{sMode(k);sErr("");sAns("")},k);
  const sub=mode==="find"?"It reads your loan payments and expenses and works out whose money paid them. Nothing is saved until you accept.":mode==="say"?"Type what happened in your own words. You review it before anything is saved.":"Checks whether anything in Reinvestments is really a payment (interest, EMI, fee) and moves it to the right place.";
  const foot=o("div",{className:"f",style:{gap:10},children:[lnBtn("Close",onClose),lnBtn(mode==="inv"?(nAdd?`Move ${nAdd} out`:"Nothing to move"):nAdd&&nHide?`Add ${nAdd} · hide ${nHide}`:nAdd?`Add ${nAdd} to Where it went`:nHide?`Hide ${nHide}`:"Tick something to add",accept,true,{opacity:(nAdd||nHide)?1:.5})]});
  return t(Sht,{onClose,footer:foot,children:o(Fragment,{children:[
    lnSheetTitle("✨ Sort loan money with AI",sub),
    o("div",{className:"f fw",style:{gap:6,marginBottom:4},children:[modeBtn("find","🔎 Find payments"),modeBtn("say","✍️ Describe it"),modeBtn("inv","🧹 Check reinvestments"+(I.length&&!aiDone?" · "+I.length:""))]}),
    err&&t("div",{style:{fontSize:12.5,color:c.ro,marginTop:10,lineHeight:1.45},children:err}),
    ans&&t("div",{style:{background:c.sf2,borderRadius:12,padding:"10px 12px",fontSize:12.5,color:c.tx,lineHeight:1.5,marginTop:10},children:ans}),
    busy&&t("div",{className:"ri-in",style:{fontSize:13,color:c.td,marginTop:14,textAlign:"center"},children:"Thinking…"}),
    // ----- find -----
    mode==="find"&&o("div",{children:[
      !P.length?t("div",{style:{textAlign:"center",color:c.tm,fontSize:13,lineHeight:1.5,padding:"26px 8px"},children:"No unsorted loan payments found. Everything that looks like a loan payment is already recorded or hidden. You can still describe a payment in your own words."})
      :o(Fragment,{children:[
        o("div",{className:"f ia jb",style:{margin:"12px 0 2px",gap:10},children:[t("span",{style:{fontSize:12,color:c.td},children:`${P.length} payment${P.length===1?"":"s"} found · ${ready.length} sorted · ${need.length} need your answer`}),
          t("button",{onClick:improve,disabled:busy||!hasKey,className:"act95 trt",style:{flexShrink:0,background:hasKey?c.ac+"26":c.sf2,border:`1px solid ${hasKey?c.ac:c.brs}`,borderRadius:999,color:hasKey?c.tx:c.tm,fontSize:12,padding:"6px 12px",opacity:busy?.6:1},children:"✨ Improve with AI"})]}),
        !hasKey&&t("div",{style:{fontSize:11,color:c.tm,lineHeight:1.45,marginBottom:2},children:"Sorted with the app's own rules. Add an AI key in Settings → AI Assistant for smarter results."}),
        ready.length>0&&lnLbl("SORTED · UNTICK TO SKIP"),...list(ready,p=>cmap.get(p.pk),setP),
        need.length>0&&o("div",{className:"f ia jb",style:{margin:"14px 0 6px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1},children:"NEED YOUR ANSWER"}),t("button",{onClick:()=>sP(l=>l.map(p=>p.from?p:{...p,from:"own",on:true})),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12,padding:0},children:"All my own money"})]}),...list(need,p=>cmap.get(p.pk),setP),
        mine.length>0&&o(Fragment,{children:[t("button",{onClick:()=>sShowOwn(v=>!v),className:"w100 act95 trt",style:{marginTop:14,padding:"9px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:10,color:c.td,fontSize:12.5},children:(showOwn?"Hide":"Show")+` ${mine.length} that look like your own money`}),
          showOwn&&o(Fragment,{children:[t("div",{style:{fontSize:11,color:c.tm,margin:"8px 0 0",lineHeight:1.45},children:"Tick these to stop suggesting them."}),...list(mine,p=>cmap.get(p.pk),setP)]})]})
      ]})]}),
    mode==="find"&&nSeen>0&&t("button",{onClick:()=>onApply({calculators:{...(data.calculators||{}),ffSeen:[]}},"Hidden suggestions are back"),className:"w100 act95 trt",style:{marginTop:12,background:"transparent",border:"none",color:c.tm,fontSize:11.5,padding:"6px 0"},children:`${nSeen} hidden suggestion${nSeen===1?"":"s"} · show again`}),
    // ----- say -----
    mode==="say"&&o("div",{children:[
      t("textarea",{value:txt,onChange:e=>sTxt(e.target.value),placeholder:"e.g., Paid ₹12,000 interest of Bajaj Flexi from HDFC Personal Loan on 5 Oct",rows:3,autoFocus:true,style:{...lnInp(),resize:"none",fontFamily:"inherit",lineHeight:1.4,marginTop:12}}),
      !S&&!busy&&o("div",{className:"f fw",style:{gap:6,marginTop:10},children:["Paid ₹12,000 interest of Bajaj from HDFC","Used 50k of LAS to pay its own interest","₹1.5 lakh of HDFC loan went into an FD","Processing fee of ₹5,000 from HDFC"].map(h=>riChip(false,h,()=>sTxt(h),h))}),
      o("div",{className:"f",style:{gap:10,marginTop:12},children:[lnBtn(busy?"Reading…":"Read it",read,true,{opacity:txt.trim()&&!busy?1:.5})]}),
      S&&(S.length?o(Fragment,{children:[lnLbl("WHAT I UNDERSTOOD · UNTICK TO SKIP"),...list(S,p=>p.c,setS)]}):t("div",{style:{fontSize:12.5,color:c.td,marginTop:12,lineHeight:1.5},children:"I couldn't find an amount in that. Try something like “paid 12000 interest of Bajaj from HDFC”."}))]}),
    // ----- inv -----
    mode==="inv"&&o("div",{children:[
      o("div",{className:"f ia jb",style:{margin:"12px 0 2px",gap:10},children:[t("span",{style:{fontSize:12,color:c.td},children:I.length?`${I.length} of your ${nInv} reinvestment${nInv===1?"":"s"} look${I.length===1?"s":""} like a payment`:`None of your ${nInv} reinvestment${nInv===1?"":"s"} look like payments.`}),
        t("button",{onClick:aiInv,disabled:busy||!hasKey||!nInv,className:"act95 trt",style:{flexShrink:0,background:hasKey?c.ac+"26":c.sf2,border:`1px solid ${hasKey?c.ac:c.brs}`,borderRadius:999,color:hasKey?c.tx:c.tm,fontSize:12,padding:"6px 12px",opacity:busy?.6:1},children:"✨ Ask AI to check all"})]}),
      !hasKey&&t("div",{style:{fontSize:11,color:c.tm,lineHeight:1.45},children:"Checked by name with the app's own rules. Add an AI key in Settings → AI Assistant to have AI read every reinvestment."}),
      ...I.map(x=>{const own=x.type==="own_int"||x.type==="own_prin",debt=ffTy(tm,x.type).g==="debt";
        return o("div",{style:{padding:"11px 0",borderTop:`1px solid ${c.brs}`},children:o("div",{className:"f",style:{gap:10,alignItems:"flex-start"},children:[
          t("button",{onClick:()=>setI(x.h.id,{on:!x.on}),"aria-label":x.on?"Untick":"Tick",className:"act90",style:{marginTop:2,width:20,height:20,borderRadius:6,border:`1.5px solid ${x.on?c.ac:c.td}`,background:x.on?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,padding:0},children:x.on&&t(Check,{size:13,color:"#0a0a0a"})}),
          o("div",{className:"f1 minw0",children:[
            o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{className:"tru",style:{fontSize:13.5,color:c.tx},children:(x.h.emoji||"")+" "+x.h.name}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx,flexShrink:0},children:fm(ffNum(x.h.invested),cur)})]}),
            t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:`${lnFmtD(x.h.startDate||x.h.createdAt)} · funded by ${(pools.find(p=>p.id===x.h.loanId)||{}).name||"a loan"}`}),
            x.why&&t("div",{style:{fontSize:10.5,color:c.tm,marginTop:3},children:(x.src==="ai"?"✨ ":"")+x.why}),
            o("div",{style:{marginTop:8,display:"flex",flexDirection:"column",gap:6},children:[
              ffSel(x.type,v=>setI(x.h.id,{type:v,toId:(v==="own_int"||v==="own_prin")?x.h.loanId:((v==="other_int"||v==="other_emi")?(x.toId&&x.toId!==x.h.loanId?x.toId:null):null)}),[...tm.values()].filter(y=>y.id!=="invest"&&y.id!=="trading").map(y=>[y.id,"Move to: "+y.e+" "+y.l])),
              debt&&!own&&ffSel(x.toId||"",v=>setI(x.h.id,{toId:v||null}),[["","Which loan was paid? (not in my app)"],...pools.filter(p=>p.id!==x.h.loanId).map(p=>[p.id,"Paid "+p.name])])]})]})]})})}),
      I.length>0&&t("div",{style:{fontSize:11,color:c.tm,marginTop:10,lineHeight:1.45},children:"Moved holdings leave Reinvestments and its returns maths. You can move one back from its entry in Where it went."})
    ]})
  ]})});
}


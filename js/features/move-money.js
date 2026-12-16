// === MOVE MONEY — every way your own money changes place ===
// Between accounts (bank ↔ cash ↔ wallet), paying a card bill, putting money into savings,
// taking it back out, and adding funds to Zerodha or an investment. None of these is spending
// or income: each is written as the transfer it really is, so totals never move and every
// balance on both sides does.
const MV_MODES=[["acc","🔁","Between accounts"],["card","💳","Pay card bill"],["save","🐖","To savings"],["withdraw","↩️","From savings"],["invest","📈","To investments"]];
function mvCardOwed(card,data){const r=cardBal(card,data.expenses||[],data.cardOpeningBalances);if(r!=null)return r;let b=0;for(const e of (data.expenses||[])){if(e.cardId!==card.id||e.archived)continue;if(e.type==="card-payment"||e.type==="reimbursement")b-=e.amount||0;else if(e.type==="expense")b+=e.amount||0}return Math.max(0,_r2(b))}
function MoveMoney({data,editing,preset,onSave,onCancel,persist}){
  const accs=data.accounts||[],cards=(data.cards||[]).filter(x=>!x.isExternal),pots=data.savingsPots||[],invs=data.investments||[],cur=data.currency||"₹";
  const eMode=editing?(editing.mode||"acc"):null;
  const[mode,sMode]=useState(eMode||(preset&&preset.mode)||"acc");
  const bank0=(accs.find(a=>a.type!=="cash")||accs[0]||{}).id;
  const[from,sFrom]=useState(editing?editing.fromId:(preset&&preset.fromId)||bank0);
  const[to,sTo]=useState(editing?editing.toId:(preset&&preset.toId)||null);
  const[am,sAm]=useState(editing?String(editing.amount):"");
  const[nt,sNt]=useState(editing&&editing.note||"");
  const[dt,sDt]=useState(editing?editing.date:Date.now());
  const[tm,sTm]=useState(()=>editing?(editing.hasTime?tmStr(editing.date):""):tmStr(Date.now()));
  const[newPot,sNewPot]=useState(null);// {name,accountId}
  const bal=id=>{const a=accs.find(x=>x.id===id);return a?ab(a,data.expenses||[],data.openingBalances):0};
  const potBal=id=>{const p=pots.find(x=>x.id===id);return p?savPotBal(p,data.expenses||[]):0};
  const amt=parseFloat(am)||0;
  // Defaults that follow the mode, so the screen is ready to fill.
  useEffect(()=>{if(editing)return;
    if(mode==="withdraw"){if(!pots.some(p=>p.id===from))sFrom(pots[0]?pots[0].id:null);if(!accs.some(a=>a.id===to))sTo(bank0)}
    else{if(!accs.some(a=>a.id===from))sFrom(bank0);
      if(mode==="acc"&&(!accs.some(a=>a.id===to)||to===from))sTo((accs.find(a=>a.id!==(accs.some(a2=>a2.id===from)?from:bank0))||{}).id||null);
      if(mode==="card"&&!cards.some(x=>x.id===to))sTo(cards[0]?cards[0].id:null);
      if(mode==="save"&&!pots.some(p=>p.id===to))sTo(pots[0]?pots[0].id:null);
      if(mode==="invest"&&to!=="zerodha"&&!invs.some(x=>x.id===to))sTo("zerodha")}},[mode]);
  const ok=amt>0&&!!from&&(newPot&&mode==="save"?!!newPot.name.trim():!!to)&&!(mode==="acc"&&from===to);
  const when=tm?tsWithTime(dt,tm):dt;
  const save=()=>{if(!ok)return;onSave({mode,fromId:from,toId:mode==="save"&&newPot?null:to,newPot:mode==="save"&&newPot?{name:newPot.name.trim(),accountId:newPot.accountId||null}:null,amount:_r2(amt),date:when,hasTime:!!tm,note:nt.trim(),rowId:editing&&editing.rowId})};
  const lbl=x=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,margin:"16px 0 8px"},children:x});
  const chip=(on,top,sub,onClick,key,col)=>o("button",{key,onClick,className:"act95 trt",style:{flexShrink:0,textAlign:"left",minWidth:118,padding:"10px 12px",borderRadius:14,background:on?(col||c.ac)+"22":c.sfg,border:`1.5px solid ${on?(col||c.ac):c.brs}`,color:c.tx,cursor:"pointer"},children:[t("div",{className:"tru",style:{fontSize:13,fontWeight:on?600:500,maxWidth:150},children:top}),sub!=null&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:on?c.td:c.tm,marginTop:3},children:sub})]});
  const row=kids=>t("div",{className:"f sx",style:{gap:8,overflowX:"auto",paddingBottom:4},children:kids});
  const accChips=(sel,set,exclude)=>row(accs.filter(a=>a.id!==exclude).map(a=>chip(sel===a.id,(a.emoji||"🏦")+" "+a.name,fm(bal(a.id),a.currency||cur),()=>set(a.id),a.id)));
  const fromAcc=accs.find(a=>a.id===from),toAcc=accs.find(a=>a.id===to);
  const ensureCash=()=>{let cash=accs.find(a=>a.type==="cash");if(cash)return cash.id;const id="acc_"+uid();persist&&persist({accounts:[...accs,{id,name:"Cash",type:"cash",emoji:"💵",currency:cur}]});return id};
  const quick=(label,fn)=>t("button",{key:label,onClick:fn,className:"act95 trt",style:{flexShrink:0,padding:"7px 12px",borderRadius:999,background:c.sf2,border:`1px solid ${c.brs}`,color:c.td,fontSize:12,whiteSpace:"nowrap",cursor:"pointer"},children:label});
  const bankId=(accs.find(a=>a.type!=="cash"&&a.type!=="wallet")||{}).id;
  // What changes where, shown before saving.
  const preview=(()=>{if(!(amt>0))return null;const L=[];
    if(mode==="withdraw"){const p=pots.find(x=>x.id===from);if(p)L.push([p.name,potBal(from),potBal(from)-amt]);if(toAcc)L.push([toAcc.name,bal(to),bal(to)+amt])}
    else{if(fromAcc)L.push([fromAcc.name,bal(from),bal(from)-amt]);
      if(mode==="acc"&&toAcc)L.push([toAcc.name,bal(to),bal(to)+amt]);
      if(mode==="card"){const cd=cards.find(x=>x.id===to);if(cd){const ow=mvCardOwed(cd,data);L.push([cd.name+" due",ow,Math.max(0,ow-amt)])}}
      if(mode==="save"&&!newPot){const p=pots.find(x=>x.id===to);if(p)L.push([p.name,potBal(to),potBal(to)+amt])}}
    return L})();
  const modeHint={acc:"Moving money between your own accounts — not income, not spending.",card:"Settles card dues. Your card purchases were already counted when you made them, so this is never counted as spending again.",save:"Money set aside stays yours: it leaves the account and shows up in Savings, never as spending.",withdraw:"Brings savings back into an account — not income.",invest:"Funds for investing leave the account and show up in Wealth Tracker — not spending."}[mode];
  return o("div",{style:{padding:"8px 0 32px"},className:"st",children:[
    t(SH,{title:t("em",{children:editing?"Edit transfer":"Move money"}),onBack:onCancel}),
    o("div",{style:{padding:"0 20px"},children:[
      !editing&&t("div",{role:"tablist",className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:4},children:MV_MODES.map(([k,e2,l])=>{const on=mode===k;return o("button",{key:k,role:"tab","aria-selected":on,onClick:()=>{sMode(k);sNewPot(null)},className:"act95 tr",style:{flexShrink:0,display:"flex",alignItems:"center",gap:6,padding:"9px 13px",borderRadius:999,background:on?c.ac:c.sfg,border:`1px solid ${on?c.ac:c.brs}`,color:on?(c.onAc||"#0a0a0a"):c.td,fontSize:13,fontWeight:on?700:500,whiteSpace:"nowrap",cursor:"pointer"},children:[t("span",{children:e2}),l]})})}),
      t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.45,margin:"10px 2px 0"},children:modeHint}),
      mode==="acc"&&!editing&&o("div",{className:"f sx",style:{gap:6,overflowX:"auto",marginTop:10},children:[
        bankId&&quick("🏧 ATM withdrawal",()=>{sFrom(bankId);sTo(ensureCash())}),
        bankId&&quick("💵 Cash deposit",()=>{sFrom(ensureCash());sTo(bankId)}),
        accs.some(a=>a.type==="wallet")&&bankId&&quick("👛 Wallet top-up",()=>{sFrom(bankId);sTo(accs.find(a=>a.type==="wallet").id)})]}),
      lbl(mode==="withdraw"?"From savings":"From"),
      mode==="withdraw"?(pots.length?row(pots.map(p=>chip(from===p.id,"🐖 "+p.name,fm(potBal(p.id),cur),()=>sFrom(p.id),p.id,c.mt))):t("div",{style:{fontSize:12.5,color:c.tm},children:"No savings pots yet — save into one first."}))
        :accChips(from,sFrom,null),
      mode==="acc"&&!editing&&from&&to&&t("button",{onClick:()=>{const f=from;sFrom(to);sTo(f)},"aria-label":"Swap from and to",className:"act90 trt",style:{display:"flex",margin:"10px auto 0",width:34,height:34,borderRadius:999,background:c.sf2,border:`1px solid ${c.brs}`,alignItems:"center",justifyContent:"center",color:c.td,cursor:"pointer"},children:t(ArrowUpDown,{size:15})}),
      lbl(mode==="card"?"Card":mode==="save"?"Into":mode==="invest"?"Into":"To"),
      (mode==="acc"||mode==="withdraw")&&accChips(to,sTo,mode==="acc"?from:null),
      mode==="card"&&(cards.length?row(cards.map(cd=>{const ow=mvCardOwed(cd,data);return chip(to===cd.id,"💳 "+cd.name+(cd.last4?" ··"+cd.last4:""),ow>0?fm(ow,cur)+" due":"Nothing due",()=>sTo(cd.id),cd.id,c.co)})):t("div",{style:{fontSize:12.5,color:c.tm},children:"No cards added yet."})),
      mode==="save"&&o(Fragment,{children:[
        row([...pots.map(p=>chip(!newPot&&to===p.id,"🐖 "+p.name,fm(potBal(p.id),cur)+(p.accountId&&accs.some(a=>a.id===p.accountId)?" · "+(accs.find(a=>a.id===p.accountId).name):""),()=>{sTo(p.id);sNewPot(null)},p.id,c.mt)),
          chip(!!newPot,"＋ New savings place","RD, FD, pot…",()=>sNewPot(n=>n||{name:"",accountId:null}),"new",c.mt)]),
        newPot&&o("div",{style:{marginTop:10,padding:"12px",background:c.sfg,border:`1px solid ${c.mt}55`,borderRadius:14},children:[
          t("input",{autoFocus:true,value:newPot.name,onChange:e=>sNewPot(n=>({...n,name:e.target.value})),placeholder:"Name, e.g. SBI RD, Emergency fund","aria-label":"Savings place name",style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'}}),
          t("div",{style:{fontSize:12,color:c.tm,margin:"10px 0 6px"},children:"Where is it kept? Pick the account it sits in so that account's balance rises too, or keep it as a pot."}),
          o("div",{className:"f fw",style:{gap:6},children:[thrChip(!newPot.accountId,"Just a pot",()=>sNewPot(n=>({...n,accountId:null})),"np0",c.mt),...accs.filter(a=>a.id!==from).map(a=>thrChip(newPot.accountId===a.id,(a.emoji||"🏦")+" "+a.name,()=>sNewPot(n=>({...n,accountId:a.id})),"np"+a.id,c.mt))]})]})]}),
      mode==="invest"&&row([chip(to==="zerodha","📊 Zerodha funds",fm(zjOf(data).funds.reduce((a,f)=>a+(f.kind==="out"?-(f.amount||0):(f.amount||0)),0),cur)+" added",()=>sTo("zerodha"),"zerodha",c.sk||c.ac),
        ...invs.map(x=>chip(to===x.id,(x.emoji||invType(x.type).emoji)+" "+x.name,fm(Number(x.invested)||0,cur)+" invested",()=>sTo(x.id),x.id,c.sk||c.ac))]),
      lbl("Amount"),
      o("div",{"data-hero":"amount",className:"f ia"+(c.aurora?" amt-hero":""),style:c.aurora?{gap:8,background:`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`,borderRadius:22,padding:"16px 18px",boxShadow:"0 14px 34px rgba(106,82,230,.30)"}:{gap:8,background:c.sfg,border:`1px solid ${amt>0?c.brs:c.ac+"66"}`,borderRadius:14,padding:"12px 14px"},children:[t("span",{style:{color:c.aurora?"rgba(255,255,255,.86)":c.td,fontFamily:'var(--nf)',fontSize:c.aurora?28:20,fontWeight:c.aurora?600:undefined},children:cur}),t("input",{type:"text",inputMode:"decimal","aria-label":"Amount",value:am,onChange:e=>sAm(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.aurora?"#FFFFFF":c.tx,caretColor:c.aurora?"#FFFFFF":undefined,fontSize:c.aurora?40:26,fontFamily:'var(--nf)',fontWeight:c.aurora?700:600}})]}),
      o("div",{className:"f sx",style:{gap:6,overflowX:"auto",marginTop:8},children:[
        mode==="card"&&to&&(()=>{const cd=cards.find(x=>x.id===to);const ow=cd?mvCardOwed(cd,data):0;return ow>0&&quick("Full due "+fs(ow,cur),()=>sAm(String(ow)))})(),
        mode==="withdraw"&&from&&potBal(from)>0&&quick("All "+fs(potBal(from),cur),()=>sAm(String(_r2(potBal(from))))),
        mode!=="withdraw"&&fromAcc&&bal(from)>0&&mode!=="card"&&quick("Half "+fs(bal(from)/2,cur),()=>sAm(String(_r2(bal(from)/2))))].filter(Boolean)}),
      o("div",{className:"f fw",style:{gap:8},children:[o("div",{className:"f1",style:{minWidth:150},children:[lbl("Date"),t("input",{type:"date","aria-label":"Date",value:thrYmd(new Date(dt)),onChange:e=>{if(!e.target.value)return;const[y,m,d2]=e.target.value.split("-").map(Number);const x=new Date(dt);x.setFullYear(y,m-1,d2);sDt(x.getTime())},style:{width:"100%",boxSizing:"border-box",height:46,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"0 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"}})]}),
        o("div",{className:"f1",style:{minWidth:200},children:[lbl("Time"),t(TimeField,{value:tm,onChange:sTm})]})]}),
      lbl("Note (optional)"),
      t("input",{value:nt,onChange:e=>sNt(e.target.value),placeholder:mode==="save"?"e.g. November RD":"e.g. rent split","aria-label":"Note",style:{width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'}}),
      preview&&preview.length>0&&o("div",{style:{marginTop:16,padding:"12px 14px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"After this"}),
        ...preview.map(([n,a,b],i)=>o("div",{key:i,className:"f ia jb",style:{padding:"4px 0",gap:8,fontSize:12.5},children:[t("span",{className:"tru",style:{color:c.td},children:n}),o("span",{style:{fontFamily:'var(--nf)',color:c.tx,flexShrink:0},children:[t("span",{style:{color:c.tm},children:fs(a,cur)+" → "}),t("b",{style:{color:b<0?c.co:c.tx},children:fs(b,cur)})]})]}))]}),
      t("button",{disabled:!ok,onClick:save,className:"w100 act98 tr",style:{marginTop:20,padding:"16px 0",background:ok?c.ac:c.sf2,color:ok?(c.onAc||"#0a0a0a"):c.tm,borderRadius:14,fontWeight:600,fontSize:15,border:"none"},children:ok?(editing?"Save changes":{acc:"Transfer",card:"Pay card bill",save:"Save",withdraw:"Withdraw",invest:"Add funds"}[mode]+" "+fm(amt,cur)):amt>0?(mode==="acc"&&from===to?"Pick two different accounts":"Pick where it goes"):"Enter an amount"})]})]});
}


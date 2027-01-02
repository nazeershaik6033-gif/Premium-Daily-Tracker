// === DEBT DESTROYER ===
// === LAS PLEDGE RECEIPTS — parsing, merging and comparing receipts read by AI ===
// A receipt = one photo: its date, what kind of document it is, and the scrips on it.
//   holding: {id,name,value,isin?,qty?,price?,haircut?,collateral?,pledgedOn?,receiptId?}
//   L.receipts: [{id,date,kind,source,rows,total,collateral,photoId|data,fileName,createdAt}]
const LAS_KINDS={pledge:"Pledge",unpledge:"Unpledge",holdings:"Holdings"};
const lasNum=x=>{const n=parseFloat(String(x==null?"":x).replace(/[^0-9.\-]/g,""));return isFinite(n)?n:null};
const lasR2=x=>Math.round((Number(x)||0)*100)/100;
// Defensive: model output is never trusted. Bad dates become null, impossible haircuts are dropped, duplicate rows merged.
function lasParseReceipt(j){
  j=j&&typeof j==="object"?j:{};
  let date=null;const m=String(j.date||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(m){const ts=new Date(+m[1],+m[2]-1,+m[3]).getTime();if(ts>new Date(2005,0,1).getTime()&&ts<=Date.now()+2*864e5)date=ts}
  const kind=LAS_KINDS[j.kind]?j.kind:"pledge",rows=[],seen=new Set();
  for(const it of Array.isArray(j.holdings)?j.holdings:[]){
    if(!it)continue;const name=String(it.name||"").trim().slice(0,60);if(!name)continue;
    const qty=lasNum(it.qty),price=lasNum(it.price);let value=lasNum(it.value),hc=lasNum(it.haircut),col=lasNum(it.collateral);
    if(hc!=null&&(hc<0||hc>100))hc=null;
    if(!(value>0)&&qty>0&&price>0)value=qty*price;
    if(!(value>0)&&col>0)value=hc!=null&&hc<100?col/(1-hc/100):col;
    if(!(value>0)&&kind!=="unpledge")continue;
    if(!(col>0)&&hc!=null&&value>0)col=value*(1-hc/100);
    const isin=String(it.isin||"").trim().toUpperCase(),nk=name.toLowerCase();
    if(seen.has(nk)||(isin&&seen.has(isin)))continue;seen.add(nk);if(isin)seen.add(isin);
    rows.push({name,isin:/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin)?isin:null,qty:qty>0?qty:null,price:price>0?price:null,value:value>0?lasR2(value):0,haircut:hc,collateral:col>0?lasR2(col):null});
  }
  return{date,kind,source:String(j.source||"").trim().slice(0,40)||null,rows,total:lasNum(j.total),note:String(j.note||"").trim().slice(0,160)||null};
}
// Applies reviewed drafts (oldest first, so the newest photo wins) to the holdings list.
// A scrip is matched by ISIN, else by name. "full" treats the receipts as the complete picture and drops the rest.
function lasMerge(holdings,drafts,full){
  let list=holdings.map(h=>({...h}));const st={added:0,updated:0,removed:0},touched=new Set();
  const find=r=>list.findIndex(h=>(r.isin&&h.isin===r.isin)||String(h.name).toLowerCase()===r.name.toLowerCase());
  for(const d of [...drafts].sort((a,b)=>a.date-b.date)){
    for(const r of d.rows.filter(x=>x.on!==false)){
      const i=find(r);
      if(d.kind==="unpledge"){if(i>=0){list.splice(i,1);st.removed++}continue}
      const patch={value:r.value,pledgedOn:d.date,receiptId:d.id};
      for(const k of["isin","qty","price","haircut","collateral"])if(r[k]!=null)patch[k]=r[k];
      if(i>=0){list[i]={...list[i],...patch};st.updated++;touched.add(list[i].id)}
      else{const id="lash_"+uid();list.push({id,name:r.name,...patch});st.added++;touched.add(id)}
    }
  }
  if(full&&drafts.some(d=>d.kind!=="unpledge")){const before=list.length;list=list.filter(h=>touched.has(h.id));st.removed+=before-list.length}
  return{holdings:list,...st};
}
const lasTotals=rows=>({total:lasR2(rows.reduce((a,r)=>a+(r.value||0),0)),collateral:lasR2(rows.reduce((a,r)=>a+(r.collateral!=null?r.collateral:(r.haircut!=null?r.value*(1-r.haircut/100):0)),0))});
// What changed since the previous pledge/holdings receipt: value moved, scrips added or dropped.
function lasDelta(prev,cur){
  if(!prev||!cur)return null;
  const k=r=>(r.isin||r.name).toLowerCase(),pm=new Map(prev.rows.map(r=>[k(r),r])),cm=new Map(cur.rows.map(r=>[k(r),r]));
  return{dv:lasR2(cur.total-prev.total),added:cur.rows.filter(r=>!pm.has(k(r))).map(r=>r.name),dropped:prev.rows.filter(r=>!cm.has(k(r))).map(r=>r.name),days:Math.round((cur.date-prev.date)/864e5)};
}
// Quick facts across the current holdings: collateral, average haircut, concentration, oldest pledge.
function lasInsights(holdings){
  const tot=holdings.reduce((a,h)=>a+(Number(h.value)||0),0);if(!(tot>0))return null;
  const colOf=h=>h.collateral!=null?h.collateral:(h.haircut!=null?h.value*(1-h.haircut/100):null);
  const withHc=holdings.filter(h=>colOf(h)!=null),colTot=withHc.reduce((a,h)=>a+colOf(h),0),valHc=withHc.reduce((a,h)=>a+h.value,0);
  const top=[...holdings].sort((a,b)=>b.value-a.value).slice(0,3).map(h=>({name:h.name,pct:h.value/tot*100}));
  const dated=holdings.filter(h=>h.pledgedOn),oldest=dated.length?dated.reduce((a,h)=>h.pledgedOn<a.pledgedOn?h:a):null;
  return{tot,n:holdings.length,collateral:withHc.length?lasR2(colTot):null,avgHaircut:valHc>0&&withHc.length?lasR2((1-colTot/valHc)*100):null,top,topPct:top.reduce((a,x)=>a+x.pct,0),oldest};
}

// --- review what the AI read from each photo before anything is saved ---
function LasReview({drafts:init,holdings,cur,onConfirm,onClose}){
  const[ds,sDs]=useState(init);const[full,sFull]=useState(false);
  const setD=(i,p)=>sDs(l=>l.map((d,j)=>j===i?{...d,...p}:d));
  const setR=(i,k,p)=>sDs(l=>l.map((d,j)=>j===i?{...d,rows:d.rows.map((r,q)=>q===k?{...r,...p}:r)}:d));
  const known=r=>holdings.find(h=>(r.isin&&h.isin===r.isin)||String(h.name).toLowerCase()===r.name.toLowerCase());
  const live=ds.filter(d=>d.rows.length);
  const m=lasMerge(holdings,live.map(d=>({...d,date:d.date||Date.now()})),full);
  const nOn=live.reduce((a,d)=>a+d.rows.filter(r=>r.on!==false).length,0);
  const inS={background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"8px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:'var(--nf)'};
  const chip=(on,l,fn,col)=>t("button",{onClick:fn,className:"act95 trt",style:{padding:"5px 10px",borderRadius:999,fontSize:12,background:on?(col||c.ac)+"26":c.sf2,border:`1px solid ${on?(col||c.ac):c.brs}`,color:on?c.tx:c.td},children:l});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Review pledge receipts",`${ds.length} photo${ds.length===1?"":"s"} read. Check the dates and scrips — nothing is saved until you confirm.`),
    ...ds.map((d,i)=>{const tt=lasTotals(d.rows.filter(r=>r.on!==false));return o("div",{key:d.id,style:{background:c.sf2,borderRadius:14,padding:12,marginBottom:12},children:[
      o("div",{className:"f",style:{gap:10},children:[
        d.thumb&&t("img",{src:d.thumb,alt:"Receipt photo "+(i+1),style:{width:54,height:70,objectFit:"cover",borderRadius:8,border:`1px solid ${c.brs}`,flexShrink:0}}),
        o("div",{className:"f1 minw0",children:[
          o("div",{className:"f ia jb",style:{gap:8},children:[t("div",{style:{fontSize:13,color:c.tx,fontWeight:600},children:"Photo "+(i+1)+(d.source?" · "+d.source:"")}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(tt.total,cur)})]}),
          o("div",{className:"f fw",style:{gap:5,margin:"7px 0"},children:Object.entries(LAS_KINDS).map(([k,l])=>chip(d.kind===k,l,()=>setD(i,{kind:k}),k==="unpledge"?c.ro:c.mt))}),
          o("div",{className:"f ia",style:{gap:8},children:[t("input",{type:"date",value:d.date?lnYMD(d.date):"",onChange:e=>setD(i,{date:lnFromYMD(e.target.value),dateGuess:false}),style:{...inS,colorScheme:c.dk?"dark":"light",flex:1,minWidth:0}}),t("span",{style:{fontSize:12,color:d.dateGuess?c.gd:c.mt,flexShrink:0},children:d.dateGuess?"not on photo · file date":"✓ read from photo"})]})]})]}),
      d.note&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.4},children:"ℹ️ "+d.note}),
      !d.rows.length&&t("div",{style:{fontSize:12,color:c.co,marginTop:8},children:d.err||"No securities found in this photo."}),
      ...d.rows.map((r,k)=>{const h=known(r),on=r.on!==false,unp=d.kind==="unpledge";return o("div",{key:k,className:"f ia",style:{gap:9,padding:"9px 0",borderTop:`1px solid ${c.brs}`,opacity:on?1:.45},children:[
        t("button",{onClick:()=>setR(i,k,{on:!on}),"aria-label":on?"Skip":"Include",style:{width:20,height:20,borderRadius:6,border:`1.5px solid ${on?c.ac:c.td}`,background:on?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,padding:0},children:on&&t(Check,{size:13,color:"#0a0a0a"})}),
        o("div",{className:"f1 minw0",children:[
          o("div",{className:"f ia",style:{gap:6},children:[t("span",{className:"tru",style:{fontSize:13,color:c.tx,fontWeight:500},children:r.name}),t("span",{style:{fontSize:12,flexShrink:0,color:unp?(h?c.ro:c.tm):h?c.gd:c.mt,border:`1px solid ${(unp?(h?c.ro:c.tm):h?c.gd:c.mt)}66`,borderRadius:999,padding:"1px 6px"},children:unp?(h?"removes":"not held"):h?"updates":"new"})]}),
          t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:2},children:[r.qty!=null&&r.price!=null?`${r.qty} × ${fm(r.price,cur)}`:r.qty!=null?`${r.qty} qty`:null,r.haircut!=null?`haircut ${r.haircut}%`:null,r.isin].filter(Boolean).join(" · ")||"—"}),
          !unp&&h&&Math.abs(h.value-r.value)>0.5&&t("div",{style:{fontSize:12,color:r.value>=h.value?c.mt:c.co,marginTop:1},children:`was ${fm(h.value,cur)} → ${r.value>=h.value?"+":"−"}${fm(Math.abs(r.value-h.value),cur)}`})]}),
        !unp&&t("input",{defaultValue:r.value,onBlur:e=>{const v=parseFloat(e.target.value.replace(/[^\d.]/g,""));if(v>0)setR(i,k,{value:v});else e.target.value=r.value},inputMode:"decimal","aria-label":"Value",style:{...inS,width:92,textAlign:"right"}})]})})]})}),
    o("div",{style:{background:c.sf2,borderRadius:12,padding:"10px 12px",marginBottom:10,fontSize:12.5,color:c.td,lineHeight:1.5},children:[t("b",{style:{color:c.tx},children:"This will: "}),[m.added&&`add ${m.added}`,m.updated&&`update ${m.updated}`,m.removed&&`remove ${m.removed}`].filter(Boolean).join(" · ")||"change nothing",` · ${nOn} scrip${nOn===1?"":"s"} ticked`]}),
    live.some(d=>d.kind!=="unpledge")&&t("button",{onClick:()=>sFull(v=>!v),className:"w100 f ia act99 trt",style:{gap:10,padding:"9px 2px",background:"transparent",border:"none",color:"inherit",textAlign:"left"},children:[t("span",{style:{width:20,height:20,borderRadius:6,border:`1.5px solid ${full?c.ac:c.td}`,background:full?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:full&&t(Check,{size:13,color:"#0a0a0a"})}),o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.tx},children:"These photos show everything pledged"}),t("div",{style:{fontSize:12,color:c.tm},children:"Scrips not on them are removed from the list."})]})]}),
    o("div",{className:"f",style:{gap:10,marginTop:12},children:[lnBtn("Cancel",onClose),lnBtn(nOn?"Save "+nOn+" scrip"+(nOn===1?"":"s"):"Save",()=>nOn&&onConfirm(live,full),true,{opacity:nOn?1:.5})]})]})});
}
// --- receipt history: every photo kept with its date, scrips and what changed since the one before ---
function LasReceipts({receipts,cur,onDelete,cardS}){
  const[open,sOpen]=useState(null);const src=usePhotoSrc(receipts.map(r=>r.photo).filter(Boolean));
  const sorted=[...receipts].sort((a,b)=>b.date-a.date);
  const holdingsR=sorted.filter(r=>r.kind!=="unpledge");
  return o("div",{style:cardS,children:[
    o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Pledge receipts · "+receipts.length}),t("div",{style:{fontSize:12,color:c.tm},children:"latest "+lnFmtD(sorted[0].date)})]}),
    ...sorted.map((r,i)=>{const prev=holdingsR.find(x=>x.date<r.date&&r.kind!=="unpledge"),dl=prev?lasDelta(prev,r):null,isOpen=open===r.id,col=r.kind==="unpledge"?c.ro:c.mt,img=r.photo?src(r.photo):null;
      return o("div",{key:r.id,style:{borderTop:i?`1px solid ${c.brs}`:"none",padding:"11px 0"},children:[
        o("button",{onClick:()=>sOpen(isOpen?null:r.id),className:"w100 f ia act98 trt",style:{gap:11,background:"transparent",border:"none",color:"inherit",textAlign:"left",padding:0},children:[
          img?t("img",{src:img,alt:"Receipt "+lnFmtD(r.date),style:{width:44,height:56,objectFit:"cover",borderRadius:8,border:`1px solid ${c.brs}`,flexShrink:0}}):t("span",{style:{width:44,height:56,borderRadius:8,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:"🧾"}),
          o("div",{className:"f1 minw0",children:[
            o("div",{className:"f ia",style:{gap:7},children:[t("span",{style:{fontSize:13.5,color:c.tx,fontWeight:600},children:lnFmtD(r.date)}),t("span",{style:{fontSize:12,color:col,border:`1px solid ${col}66`,borderRadius:999,padding:"1px 7px"},children:LAS_KINDS[r.kind]||"Pledge"})]}),
            t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:3},children:`${r.rows.length} scrip${r.rows.length===1?"":"s"}${r.source?" · "+r.source:""}`}),
            o("div",{className:"f ia jb",style:{marginTop:4,gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:c.tx},children:r.kind==="unpledge"?"− "+r.rows.length+" removed":fm(r.total,cur)}),dl&&t("span",{style:{fontSize:12,color:dl.dv>=0?c.mt:c.co},children:(dl.dv>=0?"▲ ":"▼ ")+fm(Math.abs(dl.dv),cur)+" in "+riDur(dl.days)})]})]}),
          t("span",{style:{color:c.tm,transform:isOpen?"rotate(90deg)":"none",transition:"transform .2s"},children:"›"})]}),
        isOpen&&o("div",{className:"ri-in",style:{marginTop:10},children:[
          img&&t("img",{src:img,alt:"Receipt photo, full size",style:{width:"100%",borderRadius:10,border:`1px solid ${c.brs}`,marginBottom:8}}),
          ...r.rows.map((x,k)=>o("div",{key:k,className:"f ia jb",style:{padding:"6px 0",borderTop:`1px solid ${c.brs}`,gap:8,fontSize:12},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{color:c.tx},children:x.name}),t("div",{className:"tru",style:{fontSize:12,color:c.tm},children:[x.qty!=null&&x.price!=null?`${x.qty} × ${fm(x.price,cur)}`:null,x.haircut!=null?`haircut ${x.haircut}%`:null,x.isin].filter(Boolean).join(" · ")})]}),t("span",{style:{fontFamily:'var(--nf)',color:c.tx,flexShrink:0},children:x.value?fm(x.value,cur):"—"})]})),
          r.kind!=="unpledge"&&r.collateral>0&&t("div",{className:"f jb",style:{fontSize:12,color:c.td,paddingTop:8,borderTop:`1px solid ${c.brs}`},children:[t("span",{children:"Collateral value (after haircut)"}),t("span",{style:{fontFamily:'var(--nf)'},children:fm(r.collateral,cur)})]}),
          dl&&(dl.added.length>0||dl.dropped.length>0)&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.5},children:[dl.added.length?"＋ New since last: "+dl.added.join(", "):null,dl.dropped.length?"－ Not on this one: "+dl.dropped.join(", "):null].filter(Boolean).join("  ·  ")}),
          o("div",{className:"f jb",style:{marginTop:10},children:[r.fileName?t("span",{style:{fontSize:12,color:c.tm},children:"📎 "+r.fileName}):t("span"),t("button",{onClick:()=>onDelete(r.id),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ro,fontSize:12},children:"Delete receipt"})]})]})]})}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.45},children:"Deleting a receipt removes the photo and record only — your scrips list stays as it is."})]});
}
function LasInsights({holdings,receipts,cur,cardS}){
  const ins=lasInsights(holdings);if(!ins)return null;
  const latest=[...receipts].filter(r=>r.kind!=="unpledge").sort((a,b)=>b.date-a.date)[0],age=latest?riDays(latest.date,Date.now()):null,UP=[c.mt,"#7FB8FF","#C9A6FF"];
  return o("div",{style:cardS,children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Pledge insights"}),
    o("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12},children:[["SCRIPS PLEDGED",String(ins.n),c.tx],["COLLATERAL VALUE",ins.collateral!=null?fm(ins.collateral,cur):"—",c.mt],["AVG HAIRCUT",ins.avgHaircut!=null?ins.avgHaircut.toFixed(1)+"%":"—",c.gd],["OLDEST PLEDGE",ins.oldest?lnFmtD(ins.oldest.pledgedOn):"—",c.td]].map(([k,v,col])=>o("div",{key:k,style:{background:c.sf2,borderRadius:10,padding:"9px 11px",minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14,color:col,marginTop:3},children:v})]}))}),
    ins.n>1&&o("div",{children:[t("div",{style:{fontSize:12,color:c.td,marginBottom:6},children:`Top ${ins.top.length} scrips make up ${Math.round(ins.topPct)}% of the pledge`+(ins.top[0].pct>40?" — concentrated, so one stock's fall moves your LTV a lot.":"")}),
      t("div",{className:"f",style:{height:8,borderRadius:4,overflow:"hidden",background:c.sf2},children:ins.top.map((x,i)=>t("div",{key:x.name,title:x.name,style:{width:x.pct+"%",background:UP[i%3]}}))}),
      o("div",{className:"f fw",style:{gap:10,marginTop:6},children:ins.top.map((x,i)=>t("span",{key:x.name,style:{fontSize:12,color:c.td},children:[t("span",{style:{color:UP[i%3]},children:"● "}),x.name+" "+Math.round(x.pct)+"%"]}))})]}),
    age!=null&&age>=7&&t("div",{style:{fontSize:12,color:c.gd,marginTop:10,lineHeight:1.45},children:`⏱ Values are from ${age} days ago — snap a fresh photo so LTV reflects today's prices.`})]});
}

function LASView({data,persist,onClose,onView}){
  const currency=data.currency||"₹";
  const base={loan:0,rate:10.5,ltv:45,fee:32,holdings:[],txns:[]};
  const L={...base,...(data.las||{})};
  const up=(p)=>persist&&persist({las:{...L,...p}});
  const holdings=L.holdings||[],txns=L.txns||[];
  const loan=Number(L.loan)||0,rate=Number(L.rate)||0,ltvPct=Number(L.ltv)||45,scripFee=Number(L.fee)||0;
  const pledged=holdings.reduce((s,h)=>s+(Number(h.value)||0),0);
  const ltvNow=pledged>0?loan/pledged*100:0;
  const maxLoan=pledged*ltvPct/100;
  const availDraw=Math.max(0,maxLoan-loan);
  const maxUnpledge=ltvPct>0?Math.max(0,pledged-loan/(ltvPct/100)):0;
  const dailyInt=loan*rate/36500;
  const monthInt=dailyInt*30;
  const zone=loan<=0?0:pledged<=0?3:ltvNow>=60?3:ltvNow>=50?2:ltvNow>ltvPct?1:0;
  const zc=[c.mt,c.gd,c.co,c.ro][zone];
  const zoneLabel=["SAFE","Watch","Danger","CRITICAL"][zone];
  const zoneMsg=[
    "Below the "+ltvPct+"% drawdown LTV — you can draw more or unpledge freely.",
    "Above the "+ltvPct+"% drawdown ceiling — no fresh drawdown, and unpledging needs a repayment first.",
    "Above the 50% maintenance LTV — if it stays there 6 days in a row, pledged securities can be liquidated.",
    "At 60%+ LTV Zerodha Capital can act immediately. Repay or pledge more securities now.",
  ][zone];
  const inS={background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"9px 11px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--nf)',width:"100%"};
  const lbS={fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:5};
  const cardS={background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:14,marginBottom:14};
  const[showSet,sShowSet]=useState(!data.las);
  const[fLoan,sFLoan]=useState(loan?String(loan):"");
  const[fRate,sFRate]=useState(String(L.rate));
  const[fLtv,sFLtv]=useState(String(L.ltv));
  const[fFee,sFFee]=useState(String(L.fee));
  const[fDate,sFDate]=useState(L.loanDate?new Date(L.loanDate).toISOString().slice(0,10):"");
  const[fProc,sFProc]=useState(L.procFee?String(L.procFee):"");
  const[fGst,sFGst]=useState(L.gstPct?String(L.gstPct):"");
  const saveSet=()=>{up({loan:parseFloat(fLoan)||0,rate:parseFloat(fRate)||0,ltv:parseFloat(fLtv)||45,fee:parseFloat(fFee)||0,loanDate:fDate?new Date(fDate+"T00:00:00").getTime():null,procFee:parseFloat(fProc)||0,gstPct:parseFloat(fGst)||0});sShowSet(false)};
  const[hName,sHName]=useState("");const[hVal,sHVal]=useState("");
  const addH=()=>{if(!hName.trim()||!(parseFloat(hVal)>0))return;up({holdings:[...holdings,{id:"lash_"+uid(),name:hName.trim(),value:parseFloat(hVal)}]});sHName("");sHVal("")};
  const setHVal2=(id,v2)=>{const n2=parseFloat(v2);up({holdings:holdings.map(h=>h.id===id?{...h,value:n2>0?n2:0}:h)})};
  const delH=(id)=>up({holdings:holdings.filter(h=>h.id!==id)});
  const[scanBusy,sScanBusy]=useState(false);const[scanErr,sScanErr]=useState(null);const[scanMsg,sScanMsg]=useState(null);const scanRef=useRef(null);
  const[drafts,sDrafts]=useState(null);
  const LAS_PROMPT='Read this pledge receipt / statement photo (e.g. Zerodha Console collateral list, CDSL/NSDL pledge or unpledge confirmation, broker holdings screen). Return JSON only: {"date":"YYYY-MM-DD or null","source":"broker or depository name or null","kind":"pledge | unpledge | holdings","holdings":[{"name":"Reliance","isin":"INE002A01018 or null","qty":10,"price":2900,"value":29000,"haircut":20,"collateral":23200}],"total":number or null,"note":"one short remark or null"}. "date" is the date PRINTED on the document (pledge, request or statement date) — null if none is visible, never guess. Use kind "unpledge" only if the document confirms securities being released. value = current market value in rupees; if only a collateral value is shown put it in collateral and leave value null. haircut is a percent. Use plain numbers with no symbols or commas, and null for anything not shown. Include every row visible.';
  const[pr,sPr]=useState(null);
  const scanHoldings=async(files,byAI)=>{
    const arr=Array.from(files||[]).filter(Boolean);if(!arr.length)return;
    sScanErr(null);sScanMsg(null);sPr(null);
    if(!byAI){
      // Read on the phone; lines whose quantity, price and value agree are kept.
      sScanBusy(true);const got=[];
      for(let i=0;i<arr.length;i++){sScanMsg(`Reading photo ${i+1} of ${arr.length} on your phone…`);
        try{const L=(await prLines(arr[i])).lines,rows=prHoldings(L),txt=L.map(l=>l.t).join("\n"),w=txnWhen(txt).date;if(!rows.length)continue;
          const p2=lasParseReceipt({date:prIso(w),source:null,kind:/un-?pledge/i.test(txt)?"unpledge":/pledge/i.test(txt)?"pledge":"holdings",holdings:rows,total:null,note:null});
          got.push({id:"lasr_"+uid(),thumb:await resizeImg(arr[i],1600,0.8),fileName:arr[i].name||null,date:p2.date||lnDay(arr[i].lastModified||Date.now()),dateGuess:!p2.date,kind:p2.kind,source:p2.source,note:p2.note,rows:p2.rows.map(x=>({...x,on:true})),err:null})}catch(e2){}}
      sScanBusy(false);sScanMsg(null);sPr({files:arr,miss:arr.length-got.length});if(got.length)sDrafts(got);return}
    if(!gAK()){sScanErr("Add an AI API key in Settings first.");return}
    const pv=AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic;
    if(!pv.vision){sScanErr(`${pv.name} can't read photos — switch to Anthropic, DeepSeek, OpenAI, or Gemini in Settings.`);return}
    const tooBig=arr.find(f=>f.size>15e6);if(tooBig){sScanErr(`Each image must be under 15MB — "${tooBig.name||"one photo"}" is too large.`);return}
    sScanBusy(true);
    const sys="You read photos of pledged-securities receipts and statements and extract the date and every pledged security exactly as printed. Be accurate; never invent values or dates.";
    const out=[];let firstErr=null;
    for(let i=0;i<arr.length;i++){
      const f=arr[i];sScanMsg(`Reading photo ${i+1} of ${arr.length}…`);
      try{
        const img=await resizeImg(f,1600,0.8);
        const u=[{type:"image",source:{type:"base64",media_type:"image/jpeg",data:img.split(",")[1]}},{type:"text",text:LAS_PROMPT}];
        const r=await cAPI({max_tokens:3000,system:sys,messages:[{role:"user",content:u}]});
        const p2=lasParseReceipt(extractJSON(r.content?.map(x=>x.text||"").join("")||""));
        out.push({id:"lasr_"+uid(),thumb:img,fileName:f.name||null,date:p2.date||lnDay(f.lastModified||Date.now()),dateGuess:!p2.date,kind:p2.kind,source:p2.source,note:p2.note,rows:p2.rows.map(x=>({...x,on:true})),err:null});
      }catch(e2){if(!firstErr)firstErr=friendlyAPIError(e2)}
    }
    sScanBusy(false);sScanMsg(null);
    if(!out.length){sScanErr(firstErr?("Scan failed: "+firstErr):"Couldn't read any photo.");return}
    if(!out.some(x=>x.rows.length)){sScanErr("No pledged securities were found. Try a clearer, straight-on photo.");return}
    if(out.length<arr.length)sScanErr(`${arr.length-out.length} of ${arr.length} photos couldn't be read${firstErr?" ("+firstErr+")":""}.`);
    sDrafts(out);
  };
  const confirmScan=async(live,full)=>{
    const m=lasMerge(holdings,live,full),recs=[];
    for(const d2 of live){
      const on=d2.rows.filter(r=>r.on!==false),tt=lasTotals(on);let photo=null;
      if(d2.thumb){try{await idbPutFile(d2.id,_dataUrlToBlob(d2.thumb));photo={id:d2.id}}catch(e){photo={id:d2.id,data:d2.thumb}}}
      recs.push({id:d2.id,date:d2.date,kind:d2.kind,source:d2.source,note:d2.note,rows:on.map(({on:_o,...r})=>r),total:tt.total,collateral:tt.collateral,photo,fileName:d2.fileName,createdAt:Date.now()});
    }
    up({holdings:m.holdings,receipts:[...recs,...(L.receipts||[])]});
    sDrafts(null);sScanErr(null);
    sScanMsg(`Saved ${recs.length} receipt${recs.length===1?"":"s"}: ${[m.added&&m.added+" added",m.updated&&m.updated+" updated",m.removed&&m.removed+" removed"].filter(Boolean).join(" · ")||"no changes to the list"}.`);
  };
  const delReceipt=(id)=>{try{idbDelFile(String(id))}catch(e){}up({receipts:(L.receipts||[]).filter(x=>x.id!==id)})};
  const[txType,sTxType]=useState("repay");const[txAmt,sTxAmt]=useState("");const[txNote,sTxNote]=useState("");
  const logTx=(type,amt,note)=>{const a=parseFloat(amt);if(!(a>0))return;const nl=type==="repay"?Math.max(0,loan-a):type==="draw"?loan+a:loan;up({loan:nl,txns:[{id:"lastx_"+uid(),type,amount:a,date:Date.now(),note:note||null},...txns]})};
  const delTx=(x)=>{const nl=x.type==="repay"?loan+x.amount:x.type==="draw"?Math.max(0,loan-x.amount):loan;up({loan:nl,txns:txns.filter(y=>y.id!==x.id)})};
  const now=new Date();const dom=now.getDate();
  const sameMonth=(ts)=>{const d2=new Date(ts);return d2.getFullYear()===now.getFullYear()&&d2.getMonth()===now.getMonth()};
  const intPaidThisMonth=txns.some(x=>x.type==="interest"&&sameMonth(x.date));
  const[pU,sPU]=useState("");const[pN,sPN]=useState("1");
  const uAmt=parseFloat(pU)||0;const nScrips=Math.max(1,parseInt(pN)||1);
  let pl=null;
  if(uAmt>0){const over=uAmt>pledged;const newPledged=Math.max(0,pledged-uAmt);const allowed=newPledged*ltvPct/100;const pay=Math.max(0,loan-allowed);const fees=nScrips*scripFee;const newLoan=loan-pay;pl={over,newPledged,allowed,pay,fees,newLoan,newLtv:newPledged>0?newLoan/newPledged*100:0,net:uAmt-pay-fees}}
  const txMeta={repay:{e:"💸",l:"Loan repayment",cl:c.mt},draw:{e:"🏦",l:"Drawdown",cl:c.co},interest:{e:"⏱️",l:"Interest paid",cl:c.gd}};
  const SCALE=70;const pct=x=>Math.min(100,x/SCALE*100)+"%";
  // Usage / notes / charges / docs
  const usage=L.usage||[],lasNotes=L.notes||[],docs=L.docs||[];
  const loanDate=L.loanDate||null;
  const procFee=Number(L.procFee)||0,gstPct=Number(L.gstPct)||0;
  const deployed=usage.reduce((s,u)=>s+(Number(u.amount)||0),0);
  const remaining=Math.max(0,loan-deployed);
  const investedCost=usage.filter(u=>u.invested).reduce((s,u)=>s+(Number(u.amount)||0),0);
  const investedNow=usage.filter(u=>u.invested).reduce((s,u)=>s+(Number(u.currentValue)||0),0);
  const investGain=investedNow-investedCost;
  const pledgeFees=scripFee*holdings.length;
  const interestPaid=txns.filter(x=>x.type==="interest").reduce((s,x)=>_ad(s,x.amount),0);
  const gstAmt=(procFee+pledgeFees)*gstPct/100;
  const totalCharges=procFee+pledgeFees+gstAmt+interestPaid;
  const daysSinceLoan=loanDate!=null?Math.max(0,Math.floor((Date.now()-loanDate)/864e5)):null;
  const accruedInt=daysSinceLoan!=null?dailyInt*daysSinceLoan:null;
  const UPAL=[c.mt,"#7FB8FF","#C9A6FF",c.gd,"#FF9F6B","#5EC8C8",c.co,"#F49BD0"];
  const usageDonut=[...usage.map((u,i)=>({value:Number(u.amount)||0,color:UPAL[i%UPAL.length],label:u.label})).filter(d=>d.value>0),...(remaining>0?[{value:remaining,color:c.sf2,label:"Unallocated"}]:[])];
  const[chargesOpen,sChargesOpen]=useState(()=>gSec("lasCharges",false));
  const[uOpen,sUOpen]=useState(false);
  const[uLabel,sULabel]=useState(""),[uAmt2,sUAmt]=useState(""),[uInv,sUInv]=useState(false),[uCur,sUCur]=useState(""),[uNote,sUNote]=useState("");
  const[noteTxt,sNoteTxt]=useState("");
  const docRef=useRef(null);const docSrc=usePhotoSrc(docs);
  const addUsage=()=>{if(!uLabel.trim()||!(parseFloat(uAmt2)>0))return;up({usage:[{id:"lasu_"+uid(),label:uLabel.trim(),amount:parseFloat(uAmt2),invested:uInv,currentValue:uInv?(parseFloat(uCur)||parseFloat(uAmt2)):null,note:uNote.trim()||null,date:Date.now()},...usage]});sULabel("");sUAmt("");sUInv(false);sUCur("");sUNote("");sUOpen(false)};
  const delUsage=(id)=>up({usage:usage.filter(u=>u.id!==id)});
  const updUsageCur=(id,v)=>{const n=parseFloat(v);up({usage:usage.map(u=>u.id===id?{...u,currentValue:n>=0?n:0}:u)})};
  const addNote=()=>{const v=noteTxt.trim();if(!v)return;up({notes:[{id:"n_"+uid(),text:v,createdAt:Date.now()},...lasNotes]});sNoteTxt("")};
  const delNote=(id)=>up({notes:lasNotes.filter(n=>n.id!==id)});
  const addDocs=async(files)=>{const arr=Array.from(files||[]).filter(f=>f&&f.type&&f.type.startsWith("image/"));if(!arr.length)return;const add=[];for(const f of arr){const d2=await resizeImg(f,1400,0.75);const pid="lasd_"+uid();let stored=false;try{await idbPutFile(pid,_dataUrlToBlob(d2));stored=true}catch(e){}add.push(stored?{id:pid,name:f.name||null}:{id:pid,name:f.name||null,data:d2})}up({docs:[...docs,...add]})};
  const delDoc=(id)=>{try{idbDelFile(String(id))}catch(e){}up({docs:docs.filter(x=>x.id!==id)})};
  const uPal=(i)=>UPAL[i%UPAL.length];
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    drafts&&t(LasReview,{drafts,holdings,cur:currency,onClose:()=>sDrafts(null),onConfirm:confirmScan}),
    t(SH,{title:t("em",{children:"LAS Tracker"}),onBack:onClose,right:t("button",{onClick:()=>sShowSet(s=>!s),className:"act90 tr",style:{width:38,height:38,borderRadius:12,background:showSet?c.sf3:c.sf,border:`1px solid ${showSet?c.ac:c.brs}`,fontSize:16},children:"⚙️"})}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:16,lineHeight:1.5},children:"Track your Zerodha Capital loan against securities — LTV zones, interest, and a planner that tells you how much to repay before unpledging."}),
    onView&&t(FfLasLink,{data,onTap:()=>{_ffFocus="las";onView("loanFlow")}}),
    t(ZjLoanCard,{data,loanId:"las",onItem:onView&&(it=>ffGoAuto({src:"zj",zj:{sym:it.sym||null}},onView))}),
    showSet&&o("div",{style:cardS,children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Loan & terms"}),
      o("div",{className:"g g2",style:{gap:8,marginBottom:10},children:[
        o("div",{children:[t("label",{style:lbS,children:"Loan outstanding"}),t("input",{value:fLoan,onChange:e=>sFLoan(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",inputMode:"decimal",style:inS})]}),
        o("div",{children:[t("label",{style:lbS,children:"Interest % p.a."}),t("input",{value:fRate,onChange:e=>sFRate(e.target.value.replace(/[^\d.]/g,"")),placeholder:"10.5",inputMode:"decimal",style:inS})]}),
        o("div",{children:[t("label",{style:lbS,children:"Drawdown LTV %"}),t("input",{value:fLtv,onChange:e=>sFLtv(e.target.value.replace(/[^\d.]/g,"")),placeholder:"45",inputMode:"decimal",style:inS})]}),
        o("div",{children:[t("label",{style:lbS,children:"Fee per scrip"}),t("input",{value:fFee,onChange:e=>sFFee(e.target.value.replace(/[^\d.]/g,"")),placeholder:"32",inputMode:"decimal",style:inS})]}),
      ]}),
      o("div",{style:{marginBottom:10},children:[t("label",{style:lbS,children:"Loan date · used for accrued interest"}),t("input",{type:"date",value:fDate,onChange:e=>sFDate(e.target.value),style:{...inS,colorScheme:c.dk?"dark":"light"}})]}),
      o("div",{className:"g g2",style:{gap:8,marginBottom:10},children:[
        o("div",{children:[t("label",{style:lbS,children:"Processing / doc fee"}),t("input",{value:fProc,onChange:e=>sFProc(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",inputMode:"decimal",style:inS})]}),
        o("div",{children:[t("label",{style:lbS,children:"GST %"}),t("input",{value:fGst,onChange:e=>sFGst(e.target.value.replace(/[^\d.]/g,"")),placeholder:"18",inputMode:"decimal",style:inS})]}),
      ]}),
      t("button",{onClick:saveSet,className:"w100 act95 tr",style:{padding:"10px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:10,fontSize:13,fontWeight:600},children:"Save"}),
    ]}),
    o("div",{"data-hero":"las",className:c.aurora?"au-hero":undefined,style:{...cardS,padding:"16px 16px 14px"},children:[
      o("div",{className:"f ib jb",children:[
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Outstanding loan"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:600,color:c.tx},children:fm(loan,currency)}),loanDate&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:4},children:"📅 "+new Date(loanDate).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})+(accruedInt!=null&&loan>0?" · accrued "+fm(Math.round(accruedInt),currency)+" ("+daysSinceLoan+"d)":"")})]}),
        o("div",{style:{textAlign:"right"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Pledged value"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:15,color:c.td},children:fm(pledged,currency)})]}),
      ]}),
      o("div",{className:"f ia jb",style:{marginTop:12,marginBottom:6},children:[
        o("div",{className:"f ia",style:{gap:8},children:[
          t("span",{style:{fontFamily:'var(--nf)',fontSize:20,fontWeight:600,color:zc},children:(pledged>0?ltvNow.toFixed(1):"—")+"%"}),
          t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:zc,background:zc+"22",border:`1px solid ${zc}55`,padding:"3px 8px",borderRadius:999},children:zoneLabel}),
        ]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"LTV now"}),
      ]}),
      o("div",{className:"r",style:{marginTop:6,marginBottom:18},children:[
        o("div",{className:"f",style:{height:10,borderRadius:6,overflow:"hidden"},children:[
          t("div",{style:{width:pct(ltvPct),background:c.mt+"50"}}),
          t("div",{style:{width:pct(50-ltvPct),background:c.gd+"55"}}),
          t("div",{style:{width:pct(10),background:c.co+"55"}}),
          t("div",{style:{flex:1,background:c.ro+"55"}}),
        ]}),
        pledged>0&&t("div",{className:"a",style:{left:pct(ltvNow),top:-4,width:3,height:18,borderRadius:2,background:zc,transform:"translateX(-1px)",boxShadow:"0 0 6px "+zc}}),
        o(Fragment,{children:[[0,"0"],[ltvPct,String(ltvPct)],[50,"50"],[60,"60"],[SCALE,SCALE+"+"]].map(([p2,l2])=>t("div",{key:l2,className:"a",style:{left:pct(p2),top:14,transform:p2===0?"none":p2===SCALE?"translateX(-100%)":"translateX(-50%)",fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:l2}))}),
      ]}),
      t("div",{style:{fontSize:12,color:zone>0?zc:c.tm,lineHeight:1.5,marginTop:14},children:zoneMsg}),
    ]}),
    loan>0&&dom<=7&&(intPaidThisMonth?
      t("div",{style:{background:c.mt+"14",border:`1px solid ${c.mt}40`,borderRadius:12,padding:"10px 14px",marginBottom:14,fontSize:12,color:c.mt},children:"✓ This month's interest is logged as paid."}):
      o("div",{style:{background:c.gd+"14",border:`1px solid ${c.gd}50`,borderRadius:12,padding:"12px 14px",marginBottom:14},children:[
        t("div",{style:{fontSize:12.5,color:c.gd,lineHeight:1.5,marginBottom:8},children:`Interest window open (1st–7th): pay ~${fm(Math.round(monthInt),currency)} this month on the Zerodha Capital dashboard.`}),
        t("button",{onClick:()=>logTx("interest",Math.round(monthInt),"Monthly interest"),className:"act95 tr",style:{padding:"7px 14px",background:c.gd,color:"#0a0a0a",border:"none",borderRadius:9,fontSize:12,fontWeight:600},children:"Log as paid"}),
      ]})),
    o("div",{className:"g g2",style:{gap:10,marginBottom:14},children:[
      [["AVAILABLE TO DRAW",availDraw,c.sk],["MAX UNPLEDGE NOW",maxUnpledge,c.mt],["INTEREST / DAY",dailyInt,c.gd],["INTEREST / MONTH (EST)",monthInt,c.co]].map(([l2,v2,cl])=>o("div",{key:l2,style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"12px 13px"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:l2}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:600,color:cl},children:fm(Math.round(v2),currency)}),
      ]}))
    ]}),
    o("div",{style:cardS,children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Unpledge planner"}),
      t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5,marginBottom:10},children:"How much do you want to unpledge? I'll compute the repayment needed to unlock it."}),
      o("div",{className:"g g2",style:{gap:8,marginBottom:10},children:[
        o("div",{children:[t("label",{style:lbS,children:"Unpledge amount"}),t("input",{value:pU,onChange:e=>sPU(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",inputMode:"decimal",style:inS})]}),
        o("div",{children:[t("label",{style:lbS,children:"# Of scrips"}),t("input",{value:pN,onChange:e=>sPN(e.target.value.replace(/[^\d]/g,"")),placeholder:"1",inputMode:"numeric",style:inS})]}),
      ]}),
      pl&&(pl.over?
        t("div",{style:{fontSize:12,color:c.ro,lineHeight:1.5},children:"That's more than your total pledged value — reduce the amount."}):
        o(Fragment,{children:[
          pl.pay>0?o("div",{style:{background:c.sf2,borderRadius:12,padding:"11px 13px",marginBottom:8},children:[
            t("div",{style:{fontSize:12,color:c.td,lineHeight:1.6},children:"Loan exceeds the post-unpledge limit, so repay first:"}),
            o("div",{style:{fontSize:12.5,color:c.tx,lineHeight:1.8,marginTop:4},children:[
              o("div",{children:["1. Pay ",t("b",{style:{fontFamily:'var(--nf)',color:c.mt},children:fm(Math.ceil(pl.pay),currency)})," toward the loan → loan drops to ",t("b",{style:{fontFamily:'var(--nf)'},children:fm(Math.round(pl.newLoan),currency)})]}),
              o("div",{children:["2. Unpledge ",t("b",{style:{fontFamily:'var(--nf)'},children:fm(uAmt,currency)})," across ",nScrips," scrip"+(nScrips>1?"s":"")," (fees ~",t("b",{style:{fontFamily:'var(--nf)'},children:fm(pl.fees,currency)}),")"]}),
            ]}),
          ]}):t("div",{style:{background:c.mt+"14",border:`1px solid ${c.mt}40`,borderRadius:12,padding:"11px 13px",marginBottom:8,fontSize:12.5,color:c.mt,lineHeight:1.6},children:`No repayment needed — this fits inside your current unpledge room. Just unpledge (fees ~${fm(pl.fees,currency)}).`}),
          o("div",{className:"g g2",style:{gap:8},children:[
            [["LTV AFTER",pl.newLtv>0?pl.newLtv.toFixed(1)+"%":"—"],["NET CASH FREED",fm(Math.round(pl.net),currency)]].map(([l2,v2])=>o("div",{key:l2,style:{background:c.sf2,borderRadius:10,padding:"9px 12px"},children:[
              t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:3},children:l2}),
              t("div",{style:{fontFamily:'var(--nf)',fontSize:13.5,fontWeight:600,color:c.tx},children:v2}),
            ]}))
          ]}),
          pl.pay>0&&t("button",{onClick:()=>{logTx("repay",Math.ceil(pl.pay),"Pre-unpledge repayment");sPU("")},className:"w100 act95 tr",style:{marginTop:10,padding:"10px 0",background:c.sf3,color:c.tx,border:`1px solid ${c.ac}`,borderRadius:10,fontSize:12.5,fontWeight:600},children:`Log the ${fm(Math.ceil(pl.pay),currency)} repayment`}),
        ]})),
    ]}),
    o("div",{style:{...cardS,padding:0,overflow:"hidden"},children:[
      o("div",{className:"f ia jb",style:{padding:"13px 14px 11px"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Pledged securities"}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(pledged,currency)}),
      ]}),
      holdings.length===0&&t("div",{style:{padding:"4px 14px 14px",fontSize:12,color:c.tm,lineHeight:1.5},children:"Add each pledged scrip with its current market value. Update values anytime — LTV recalculates instantly."}),
      holdings.map((h,i)=>o("div",{key:h.id,className:"f ia jb",style:{padding:"10px 14px",borderTop:`1px solid ${c.brs}`},children:[
        o("div",{className:"f1 minw0",style:{marginRight:10},children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx,fontWeight:500},children:h.name}),(h.qty!=null||h.pledgedOn||h.haircut!=null)&&t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:2},children:[h.qty!=null&&h.price!=null?`${h.qty} × ${fm(h.price,currency)}`:h.qty!=null?h.qty+" qty":null,h.haircut!=null?h.haircut+"% haircut":null,h.pledgedOn?"pledged "+lnFmtD(h.pledgedOn):null].filter(Boolean).join(" · ")})]}),
        o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[
          t("input",{key:h.id+"_v",defaultValue:h.value,onBlur:e=>{const v2=e.target.value.replace(/[^\d.]/g,"");if(v2!==""&&parseFloat(v2)!==h.value)setHVal2(h.id,v2);else e.target.value=h.value},inputMode:"decimal",style:{...inS,width:96,textAlign:"right",padding:"6px 9px",fontSize:12.5}}),
          t("button",{onClick:()=>delH(h.id),style:{background:"transparent",border:"none",color:c.tm,padding:0,display:"flex"},children:t(X,{size:14})}),
        ]}),
      ]})),
      o("div",{style:{padding:"12px 14px 14px",borderTop:`1px solid ${c.brs}`},children:[
        t("button",{onClick:()=>{if(!scanBusy)scanRef.current?.click()},disabled:scanBusy,className:"w100 act95 tr f ia jc",style:{gap:8,padding:"10px 0",marginBottom:8,background:scanBusy?c.sf2:c.ac,color:scanBusy?c.tm:(c.onAc||"#0a0a0a"),border:"none",borderRadius:10,fontSize:12.5,fontWeight:600},children:scanBusy?"Reading photos…":"📷 Scan pledge receipts"}),
        t("input",{ref:scanRef,type:"file",accept:"image/*",multiple:true,style:{display:"none"},onChange:e=>{scanHoldings(e.target.files);e.target.value=""}}),
        pr&&!scanBusy&&t(PrNote,{whole:true,msg:pr.miss?`${pr.miss} photo${pr.miss===1?"":"s"} could not be read on your phone`:"Read on your phone. Missing some?",onAI:()=>scanHoldings(pr.files,true)}),
        scanErr&&t("div",{style:{background:c.co+"20",border:`1px solid ${c.co}40`,borderRadius:10,padding:"8px 12px",marginBottom:8,fontSize:12,color:c.co,lineHeight:1.5},children:scanErr}),
        scanMsg&&t("div",{style:{background:c.mt+"18",border:`1px solid ${c.mt}45`,borderRadius:10,padding:"8px 12px",marginBottom:8,fontSize:12,color:c.mt,lineHeight:1.5},children:scanMsg}),
        t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",marginBottom:10,lineHeight:1.4},children:"Pick one or many photos of your pledge receipts or holdings screens. AI reads the date and every scrip, you review, then it's saved with the photo — or add one manually below."}),
        o("div",{className:"g",style:{gridTemplateColumns:"1fr 96px",gap:8,marginBottom:8},children:[
          t("input",{value:hName,onChange:e=>sHName(e.target.value),placeholder:"Scrip name",style:{...inS,fontFamily:"inherit"}}),
          t("input",{value:hVal,onChange:e=>sHVal(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Value",inputMode:"decimal",style:inS}),
        ]}),
        t("button",{onClick:addH,className:"w100 act95 tr",style:{padding:"9px 0",background:c.sf3,color:c.tx,border:`1px solid ${c.brs}`,borderRadius:10,fontSize:12.5,fontWeight:600},children:"+ Add pledged scrip"}),
      ]}),
    ]}),
    holdings.length>0&&t(LasInsights,{holdings,receipts:L.receipts||[],cur:currency,cardS}),
    (L.receipts||[]).length>0&&o(Fragment,{children:[t("style",{children:RI_CSS}),t(LasReceipts,{receipts:L.receipts,cur:currency,onDelete:delReceipt,cardS})]}),
    o("div",{style:cardS,children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Record activity"}),
      t("div",{className:"f",style:{gap:6,marginBottom:8},children:[["repay","Repayment"],["draw","Drawdown"],["interest","Interest"]].map(([id,l2])=>t("button",{key:id,onClick:()=>sTxType(id),className:"act95 tr f1",style:{padding:"8px 0",borderRadius:9,fontSize:12,fontWeight:600,background:txType===id?c.sf3:c.sf2,border:`1px solid ${txType===id?c.ac:c.brs}`,color:txType===id?c.tx:c.td},children:l2}))}),
      o("div",{className:"g",style:{gridTemplateColumns:"110px 1fr",gap:8,marginBottom:8},children:[
        t("input",{value:txAmt,onChange:e=>sTxAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Amount",inputMode:"decimal",style:inS}),
        t("input",{value:txNote,onChange:e=>sTxNote(e.target.value),placeholder:"Note (optional)",style:{...inS,fontFamily:"inherit"}}),
      ]}),
      t("button",{onClick:()=>{logTx(txType,txAmt,txNote.trim());sTxAmt("");sTxNote("")},className:"w100 act95 tr",style:{padding:"10px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:10,fontSize:13,fontWeight:600},children:txType==="repay"?"Log repayment":txType==="draw"?"Log drawdown":"Log interest payment"}),
      txType==="draw"&&parseFloat(txAmt)>availDraw&&t("div",{style:{fontSize:12,color:c.co,marginTop:8,lineHeight:1.4},children:`Heads up: that's ${fm(Math.round(parseFloat(txAmt)-availDraw),currency)} over your available drawdown at ${ltvPct}% LTV.`}),
    ]}),
    txns.length>0&&o("div",{style:{...cardS,padding:0,overflow:"hidden"},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,padding:"13px 14px 3px"},children:"History"}),
      txns.map(x=>{const m=txMeta[x.type]||txMeta.repay;return o("div",{key:x.id,className:"f ia jb",style:{padding:"10px 14px",borderTop:`1px solid ${c.brs}`},children:[
        o("div",{className:"f ia minw0",style:{gap:10},children:[
          t("span",{style:{fontSize:15},children:m.e}),
          o("div",{className:"minw0",children:[
            t("div",{className:"tru",style:{fontSize:12.5,color:c.tx},children:x.note||m.l}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:1},children:m.l+" · "+new Date(x.date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}),
          ]}),
        ]}),
        o("div",{className:"f ia",style:{gap:10,flexShrink:0},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:600,color:m.cl},children:(x.type==="draw"?"+":"−")+fm(x.amount,currency)}),
          t("button",{onClick:()=>delTx(x),style:{background:"transparent",border:"none",color:c.tm,padding:0,display:"flex"},children:t(X,{size:13})}),
        ]}),
      ]})}),
    ]}),
    o("div",{style:cardS,children:[
      o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Where the money went"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"deployed "+fm(deployed,currency)})]}),
      usageDonut.length>0?o("div",{className:"f ia",style:{gap:16},children:[
        t("div",{style:{width:120,flexShrink:0},children:t(SvgDonut,{data:usageDonut,size:120,innerR:34,outerR:54})}),
        o("div",{className:"f1 minw0",style:{display:"flex",flexDirection:"column",gap:8},children:usageDonut.map((d,i)=>{const tot=deployed+remaining;const p=tot>0?d.value/tot*100:0;return o("div",{key:i,className:"f ia jb",children:[o("span",{className:"f ia",style:{gap:6,minWidth:0},children:[t("span",{style:{width:9,height:9,borderRadius:3,background:d.color,flexShrink:0}}),t("span",{className:"tru",style:{fontSize:12,color:c.td},children:d.label})]}),o("span",{style:{flexShrink:0,whiteSpace:"nowrap"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:c.tx},children:fm(d.value,currency)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginLeft:6},children:p.toFixed(0)+"%"})]})]})})}),
      ]}):t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",padding:"10px 0"},children:"Add a usage entry to see how your loan is deployed."}),
      o("div",{className:"g g2",style:{gap:8,marginTop:12},children:[
        o("div",{style:{background:c.sf2,borderRadius:10,padding:"9px 11px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Remaining in hand"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.mt,marginTop:4},children:fm(remaining,currency)})]}),
        o("div",{style:{background:c.sf2,borderRadius:10,padding:"9px 11px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Invested now"}),o("div",{className:"f ia",style:{gap:6,marginTop:4},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx},children:fm(investedNow,currency)}),investedCost>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:investGain>=0?c.mt:c.co},children:(investGain>=0?"▲+":"▼−")+fm(Math.abs(investGain),currency)})]})]}),
      ]}),
    ]}),
    o("div",{style:cardS,children:[
      o("div",{className:"f ia jb",style:{marginBottom:usage.length?10:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Usage entries"}),t("button",{onClick:()=>sUOpen(v=>!v),className:"act95 tr",style:{padding:"5px 10px",background:uOpen?c.ac:c.sf2,border:`1px solid ${uOpen?c.ac:c.brs}`,borderRadius:8,fontSize:12,fontFamily:'var(--nf)',color:uOpen?"#0a0a0a":c.td,fontWeight:600},children:uOpen?"Close":"+ Add"})]}),
      uOpen&&o("div",{style:{background:c.sf2,borderRadius:12,padding:12,marginBottom:usage.length?12:0,display:"flex",flexDirection:"column",gap:8},children:[
        t("input",{value:uLabel,onChange:e=>sULabel(e.target.value),placeholder:"What for? e.g. Home renovation",style:inS}),
        t("input",{value:uAmt2,onChange:e=>sUAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Amount deployed",inputMode:"decimal",style:inS}),
        o("button",{onClick:()=>sUInv(v=>!v),className:"f ia",style:{gap:8,background:"transparent",border:"none",padding:0,cursor:"pointer"},children:[t("span",{style:{width:18,height:18,borderRadius:5,border:`1px solid ${uInv?c.ac:c.brs}`,background:uInv?c.ac:"transparent",color:(c.onAc||"#0a0a0a"),fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:uInv?"✓":""}),t("span",{style:{fontSize:12.5,color:c.td},children:"This was invested — track present value"})]}),
        uInv&&t("input",{value:uCur,onChange:e=>sUCur(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Present value now (default = amount)",inputMode:"decimal",style:inS}),
        t("input",{value:uNote,onChange:e=>sUNote(e.target.value),placeholder:"Note (optional)",style:inS}),
        t("button",{onClick:addUsage,className:"w100 act95 tr",style:{padding:"9px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:9,fontSize:12.5,fontWeight:600},children:"Add usage"}),
      ]}),
      usage.length>0&&o("div",{style:{display:"flex",flexDirection:"column",gap:8},children:usage.map((u,i)=>{const g=u.invested?((Number(u.currentValue)||0)-(Number(u.amount)||0)):0;return o("div",{key:u.id,style:{background:c.sf2,borderRadius:12,padding:"10px 12px"},children:[
        o("div",{className:"f ia jb",children:[o("span",{className:"f ia",style:{gap:8,minWidth:0},children:[t("span",{style:{width:9,height:9,borderRadius:3,background:uPal(i),flexShrink:0}}),o("span",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,fontWeight:600,color:c.tx},children:u.label}),u.invested&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:g>=0?c.mt:c.co,marginTop:2},children:"now "+fm(Number(u.currentValue)||0,currency)+" ("+(g>=0?"+":"−")+fm(Math.abs(g),currency)+")"})]})]}),o("span",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx},children:fm(u.amount,currency)}),t("button",{onClick:()=>delUsage(u.id),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:0},children:t(X,{size:13})})]})]}),
        u.note&&t("div",{style:{fontSize:12,color:c.tm,marginTop:5},children:u.note}),
        u.invested&&o("div",{className:"f ia",style:{gap:6,marginTop:7},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Update value"}),t("input",{defaultValue:u.currentValue!=null?String(u.currentValue):"",onBlur:e=>updUsageCur(u.id,e.target.value.replace(/[^\d.]/g,"")),inputMode:"decimal",placeholder:"₹",style:{...inS,width:130,padding:"6px 9px",fontSize:12}})]}),
      ]})})}),
    ]}),
    (totalCharges>0||procFee>0||gstPct>0)&&o("div",{style:cardS,children:[
      t("button",{onClick:()=>sChargesOpen(v=>{const nv=!v;sSec("lasCharges",nv);return nv}),className:"w100 tl act98 trt",style:{display:"block",background:"transparent",border:"none",padding:0,cursor:"pointer"},children:o("div",{className:"f ia jb",children:[o("span",{className:"f ia",style:{gap:8},children:[t("span",{children:"💳"}),t("span",{style:{fontSize:13,fontWeight:600,color:c.tx},children:"Total charges to date"})]}),o("span",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:c.gd},children:fm(totalCharges,currency)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:chargesOpen?"▾":"▸"})]})]})}),
      chargesOpen&&o("div",{style:{marginTop:11,paddingTop:11,borderTop:`1px solid ${c.brs}`,display:"flex",flexDirection:"column",gap:8},children:[
        o("div",{className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Processing / documentation"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(procFee,currency)})]}),
        o("div",{className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Pledge fees · "+holdings.length+"×"+fm(scripFee,currency)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(pledgeFees,currency)})]}),
        o("div",{className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"GST ("+gstPct+"%)"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(gstAmt,currency)})]}),
        o("div",{className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Interest paid to date"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(interestPaid,currency)})]}),
        o("div",{className:"f ia jb",style:{borderTop:`1px solid ${c.brs}`,paddingTop:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:"Total"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:700,color:c.gd},children:fm(totalCharges,currency)})]}),
      ]}),
    ]}),
    o("div",{style:cardS,children:[
      o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Loan documents"}),docs.length>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:docs.length+" file"+(docs.length===1?"":"s")})]}),
      t("input",{ref:docRef,type:"file",accept:"image/*",multiple:true,style:{display:"none"},onChange:e=>{addDocs(e.target.files);e.target.value=""}}),
      docs.length===0?o("button",{onClick:()=>docRef.current&&docRef.current.click(),className:"w100 act95 tr f fc ia jc",style:{gap:6,padding:"18px 0",background:"transparent",border:`1px dashed ${c.brs}`,borderRadius:12,color:c.td,fontSize:12.5},children:[t("span",{style:{fontSize:22},children:"📎"}),"Upload sanction letter / pledge receipt"]}):o("div",{className:"f sx",style:{gap:8,overflowX:"auto"},children:[...docs.map(p=>o("div",{key:p.id,style:{position:"relative",width:80,height:80,flexShrink:0,borderRadius:10,overflow:"hidden",border:`1px solid ${c.brs}`,background:c.sf2},children:[docSrc(p)?t("img",{src:docSrc(p),style:{width:"100%",height:"100%",objectFit:"cover"}}):t("div",{style:{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22},children:"📄"}),t("button",{onClick:()=>delDoc(p.id),style:{position:"absolute",top:3,right:3,width:20,height:20,borderRadius:6,background:"rgba(0,0,0,.6)",border:"none",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center"},children:t(X,{size:11})})]})),t("button",{onClick:()=>docRef.current&&docRef.current.click(),style:{width:80,height:80,flexShrink:0,borderRadius:10,border:`1px dashed ${c.brs}`,background:"transparent",color:c.td,fontSize:22},children:"+"})]}),
    ]}),
    o("div",{style:cardS,children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Notes"}),
      o("div",{className:"f ia",style:{gap:8,marginBottom:lasNotes.length?12:0},children:[t("input",{value:noteTxt,onChange:e=>sNoteTxt(e.target.value),onKeyDown:e=>{if(e.key==="Enter")addNote()},placeholder:"Jot a note about this loan…",style:inS}),t("button",{onClick:addNote,disabled:!noteTxt.trim(),className:"act95 tr",style:{padding:"9px 14px",background:noteTxt.trim()?c.ac:c.sf2,color:noteTxt.trim()?(c.onAc||"#0a0a0a"):c.tm,border:"none",borderRadius:10,fontSize:12,fontWeight:600,flexShrink:0},children:"Add"})]}),
      lasNotes.length>0&&o("div",{style:{display:"flex",flexDirection:"column",gap:6},children:lasNotes.map(n=>o("div",{key:n.id,className:"f ia jb",style:{gap:8,background:c.sf2,borderRadius:10,padding:"9px 12px"},children:[o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:12.5,color:c.tx,lineHeight:1.4,wordBreak:"break-word"},children:n.text}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:agoStr(n.createdAt)})]}),t("button",{onClick:()=>delNote(n.id),style:{background:"transparent",border:"none",color:c.tm,display:"flex",flexShrink:0,padding:2},children:t(X,{size:14})})]}))}),
    ]}),
    o("div",{style:{...cardS,marginBottom:0},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Zerodha capital LAS rules"}),
      o("div",{style:{fontSize:12,color:c.td,lineHeight:1.7},children:[
        "• You can borrow up to 45% of the value of approved pledged securities (drawdown LTV).",t("br"),
        "• If LTV stays above 50% for 6 consecutive days, pledged securities can be liquidated; at 60%+ action can be immediate.",t("br"),
        "• Interest accrues daily on the outstanding amount, is charged monthly, and is payable on the dashboard between the 1st and 7th.",t("br"),
        "• Tenure is 3 years, interest-only monthly — principal can be repaid anytime with no prepayment penalty.",t("br"),
        "• Pledging or unpledging costs ₹32 + GST per scrip per request.",t("br"),
        "• The approved-securities list changes periodically — a dropped scrip can cut your limit overnight.",
      ]}),
    ]}),
  ]});
}


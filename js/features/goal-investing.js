// === GOAL INVESTING (Calculators) ===
// Fully manual: you set each goal's target and log every amount you put in (or take out).
// Progress = sum of the log; nothing here reads or writes your expenses or accounts.
// data.goalInvest = [{id,name,emoji,target,targetDate,note,createdAt,entries:[{id,date,amount,kind:"in"|"out",note}]}]
const GI_EMOJI=["🎯","🏠","🚗","🎓","💍","✈️","👶","🏖️","🩺","💼","🪙","📈"];
// Whole rupees without ".00" so big targets fit the tiles; paise kept when there are any.
const giM=(n,cu="₹")=>{const v=_r2(n);return(v<0?"−":"")+cu+Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2})};
const giPct=x=>{const v=Math.round((+x||0)*10)/10;return(Number.isInteger(v)?String(v):v.toFixed(1))+"%"};
function giSum(g){
  const target=Math.max(0,+g.target||0);
  let inn=0,out=0;for(const e of g.entries||[]){const a=Math.abs(+e.amount||0);if(e.kind==="out")out+=a;else inn+=a}
  const invested=_r2(inn-out),left=_r2(Math.max(0,target-invested));
  const pct=target>0?Math.max(0,(invested/target)*100):0,pctLeft=Math.max(0,100-pct);
  let perMonth=null,monthsLeft=null;
  if(g.targetDate&&left>0){const now=new Date(),d=new Date(g.targetDate);const m=(d.getFullYear()-now.getFullYear())*12+(d.getMonth()-now.getMonth())+(d.getDate()>=now.getDate()?0:-1);monthsLeft=m;if(m>=1)perMonth=_r2(left/m)}
  return{target,invested,inn:_r2(inn),out:_r2(out),left,pct,pctLeft,done:target>0&&invested>=target,perMonth,monthsLeft,over:_r2(Math.max(0,invested-target))};
}
function giTotals(goals){
  let target=0,invested=0,left=0,done=0;for(const g of goals){const s=giSum(g);target+=s.target;invested+=Math.min(s.invested,s.target)>0?Math.min(s.invested,s.target):0;left+=s.left;if(s.done)done++}
  const raw=goals.reduce((a,g)=>a+giSum(g).invested,0);
  const pct=target>0?(invested/target)*100:0;
  return{target:_r2(target),invested:_r2(raw),counted:_r2(invested),left:_r2(left),pct,pctLeft:Math.max(0,100-pct),done,n:goals.length};
}
// Progress ring with the % in the middle.
const giRing=(pct,size,col,sub)=>{const p=Math.min(100,Math.max(0,pct));return o("svg",{width:size,height:size,viewBox:"0 0 36 36",role:"img","aria-label":giPct(pct)+" done",style:{flexShrink:0,display:"block"},children:[
  t("circle",{cx:18,cy:18,r:15.9,fill:"none",stroke:c.sf3,strokeWidth:2.8}),
  p>0&&t("circle",{cx:18,cy:18,r:15.9,fill:"none",stroke:col,strokeWidth:2.8,strokeLinecap:"round",strokeDasharray:`${Math.max(.5,p)} ${100-Math.max(.5,p)}`,strokeDashoffset:25,style:{transition:"stroke-dasharray .6s"}}),
  t("text",{x:18,y:sub?18.6:20.4,textAnchor:"middle",style:{fontFamily:'var(--nf)',fontSize:sub?6.6:7.2,fill:c.tx},children:giPct(pct)}),
  sub&&t("text",{x:18,y:23.6,textAnchor:"middle",style:{fontFamily:'var(--tf)',fontSize:3.1,fill:c.tm},children:sub})]})};
// Ahead or behind a straight line from when the goal was made to its date.
function giPace(g,s){
  if(!g.targetDate||s.done||!(s.target>0))return null;
  const t0=g.createdAt||((g.entries||[])[0]||{}).date||null;if(!t0||g.targetDate<=t0)return null;
  const share=Math.min(1,Math.max(0,(Date.now()-t0)/(g.targetDate-t0))),diff=_r2(s.invested-s.target*share);
  return Math.abs(diff)<s.target*.01?{ok:true,diff:0}:{ok:diff>=0,diff};
}
const giBar=(pct,done,h=8)=>t("div",{style:{height:h,borderRadius:999,background:c.sf3,overflow:"hidden"},children:t("div",{style:{width:Math.min(100,Math.max(0,pct))+"%",height:"100%",borderRadius:999,background:done?c.mt:c.ac,transition:"width .4s"}})});
const giStat=(lbl,val,col)=>o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:lbl}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14.5,color:col||c.tx,marginTop:3},children:val})]});
function GoalInvestCard({data,onView}){
  const goals=data.goalInvest||[],cur=data.currency,T=giTotals(goals);
  return t("button",{onClick:()=>onView&&onView("goalInvest"),className:"w100 act98 trt",style:{display:"block",textAlign:"left",marginTop:14,padding:18,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18,color:"inherit"},children:[
    o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{width:42,height:42,borderRadius:12,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:21},children:"🎯"}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx},children:"Goal Investing"}),t("div",{style:{fontSize:11.5,color:c.tm,marginTop:2},children:T.n?`${T.n} goal${T.n===1?"":"s"} · ${giPct(T.pct)} done${T.done?` · ${T.done} reached`:""}`:"Set a target, log what you invest, watch it fill up"})]})]}),t("span",{style:{color:c.tm,fontSize:20},children:"›"})]}),
    T.n>0&&o("div",{style:{marginTop:14,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[
      o("div",{className:"f",style:{gap:10,marginBottom:10},children:[giStat("INVESTED",giM(T.invested,cur)),giStat("TARGET",giM(T.target,cur)),giStat("LEFT",giM(T.left,cur),T.left>0?c.co:c.mt)]}),
      giBar(T.pct,T.left===0)]})
  ]});
}
// Months from today to a target date, the same way giSum counts them.
const giMonthsTo=ts=>{if(!ts)return null;const now=new Date(),d=new Date(ts);return(d.getFullYear()-now.getFullYear())*12+(d.getMonth()-now.getMonth())+(d.getDate()>=now.getDate()?0:-1)};
const giYrs=n=>{const d=new Date();d.setFullYear(d.getFullYear()+n);return lnYMD(d.getTime())};
// A labelled field in a soft box; the whole box lights up while you type in it.
const giFld=(label,input,extra)=>o("label",{className:"gi-fld",style:{display:"block",padding:"10px 14px 11px",borderRadius:16,background:c.sf2,border:`1px solid ${c.brs}`,cursor:"text",...extra},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1.2},children:label}),input]});
const giIn=(extra)=>({width:"100%",boxSizing:"border-box",background:"transparent",border:"none",outline:"none",padding:"4px 0 0",color:c.tx,fontSize:18,fontWeight:500,fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light",...extra});
const giChip=(on,label,onClick,key)=>t("button",{key:key||label,type:"button",onClick,className:"act95 tr",style:{padding:"8px 14px",borderRadius:999,fontSize:13,fontWeight:on?600:500,background:on?c.mt+"1f":c.sf2,border:`1.5px solid ${on?c.mt:c.brs}`,color:on?c.mt:c.td,whiteSpace:"nowrap"},children:label});
function GiGoalSheet({data,goal,onClose,onSave,onDelete}){
  const iE=!!goal,cur=data.currency;
  const[f,sF]=useState({name:iE?goal.name:"",emoji:iE?(goal.emoji||"🎯"):"🎯",target:iE?String(goal.target):"",date:iE&&goal.targetDate?lnYMD(goal.targetDate):"",start:"",note:iE?(goal.note||""):""});
  const set=(k,v)=>sF(p=>({...p,[k]:v}));const[del,sDel]=useState(false);
  const[when,sWhen]=useState(()=>iE&&goal.targetDate?"pick":"none");
  const pickYrs=n=>{sWhen("y"+n);set("date",giYrs(n))};
  const money=(k,ph,auto)=>t("input",{value:f[k],inputMode:"decimal",autoFocus:auto,placeholder:ph||"0",onChange:e=>set(k,e.target.value.replace(/[^\d.]/g,"")),style:giIn({fontFamily:'var(--nf)'})});
  const ok=!!(f.name.trim()&&parseFloat(f.target)>0);
  const save=()=>{if(!ok)return;onSave({name:f.name.trim(),emoji:f.emoji,target:_r2(parseFloat(f.target)),targetDate:f.date?lnFromYMD(f.date):null,note:f.note.trim(),start:!iE&&parseFloat(f.start)>0?_r2(parseFloat(f.start)):0})};
  // The live plan: what is left and what a month of saving has to be.
  const tg=parseFloat(f.target)||0,have=iE?giSum(goal).invested:(parseFloat(f.start)||0),left=Math.max(0,tg-have),ts=f.date?lnFromYMD(f.date):null,m=giMonthsTo(ts);
  const plan=!(tg>0)?null:left<=0?"🎉 You already have enough for this goal.":ts&&m>=1?o(Fragment,{children:[t("b",{style:{fontFamily:'var(--nf)',fontWeight:600},children:giM(_r2(left/m),cur)})," a month for ",m," month"+(m===1?"":"s"),t("span",{style:{color:c.tm},children:" · "+giM(left,cur)+" to go"})]}):ts?"That date is too close — pick a later one.":"Add a date to see what to put in each month.";
  if(del)return t(CSht,{title:"Delete this goal?",subtitle:`“${goal.name}” and its ${(goal.entries||[]).length} logged entr${(goal.entries||[]).length===1?"y":"ies"} will be removed. Your expenses and accounts are not touched.`,confirmLabel:"Delete goal",onClose:()=>sDel(false),onConfirm:onDelete});
  return t(Sht,{onClose,footer:o("div",{className:"f",style:{gap:10},children:[lnBtn("Cancel",onClose,false,{flex:"0 0 34%"}),lnBtn(iE?"Save":"Create goal",save,true,ok?undefined:{opacity:.45,boxShadow:"none"})]}),children:o(Fragment,{children:[
    o("div",{className:"f ia jb",style:{marginBottom:14},children:[t("div",{style:{fontFamily:c.hf,fontSize:28,fontStyle:c.flat?"normal":"italic",fontWeight:c.flat?700:400,color:c.tx,lineHeight:1.1},children:iE?"Edit goal":"New goal"}),t("button",{type:"button",onClick:onClose,"aria-label":"Close",className:"act90 tr",style:{width:34,height:34,borderRadius:17,background:c.sf2,border:`1px solid ${c.brs}`,color:c.td,fontSize:14,flexShrink:0},children:"✕"})]}),
    t("div",{className:"f gi-ics",style:{gap:8,overflowX:"auto",margin:"0 -24px 14px",padding:"2px 24px 4px"},children:GI_EMOJI.map(x=>t("button",{key:x,type:"button",onClick:()=>set("emoji",x),"aria-label":"Icon "+x,className:"act95 tr",style:{flexShrink:0,width:46,height:46,borderRadius:15,fontSize:21,background:f.emoji===x?c.mt+"1f":c.sf2,border:`1.5px solid ${f.emoji===x?c.mt:"transparent"}`},children:x}))}),
    giFld("GOAL NAME",t("input",{value:f.name,autoFocus:!iE,placeholder:"e.g. House down payment",onChange:e=>set("name",e.target.value),style:giIn()})),
    t("div",{style:{display:"grid",gridTemplateColumns:iE?"1fr":"1.15fr 1fr",gap:10,marginTop:10},children:[giFld("TARGET ("+cur+")",money("target","0")),!iE&&giFld("HAVE NOW",money("start","0"))]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1.2,margin:"16px 0 8px"},children:"BY WHEN"}),
    o("div",{className:"f fw",style:{gap:6},children:[giChip(when==="y1","1 yr",()=>pickYrs(1)),giChip(when==="y3","3 yrs",()=>pickYrs(3)),giChip(when==="y5","5 yrs",()=>pickYrs(5)),giChip(when==="pick","Pick date",()=>sWhen("pick")),giChip(when==="none","No date",()=>{sWhen("none");set("date","")})]}),
    when==="pick"&&giFld("TARGET DATE",t("input",{type:"date",value:f.date,onChange:e=>set("date",e.target.value),style:giIn({fontSize:16,minHeight:30,WebkitAppearance:"none",appearance:"none",display:"block"})}),{marginTop:10}),
    plan&&t("div",{style:{marginTop:14,padding:"12px 14px",borderRadius:14,background:c.mt+"14",border:`1px solid ${c.mt}30`,fontSize:13.5,color:c.tx,lineHeight:1.45},children:plan}),
    t("div",{style:{marginTop:12},children:giFld("NOTE (OPTIONAL)",t("input",{value:f.note,placeholder:"e.g. Nifty index SIP + RD",onChange:e=>set("note",e.target.value),style:giIn({fontSize:16,fontWeight:400})}))}),
    !iE&&t("div",{style:{fontSize:11,color:c.tm,marginTop:10,lineHeight:1.45},children:"You enter everything yourself; nothing is pulled from your expenses. “Have now” is logged as a first entry dated today."}),
    iE&&t("button",{type:"button",onClick:()=>sDel(true),className:"w100 act98 tr",style:{marginTop:16,padding:"12px 0",background:"transparent",border:`1px solid ${c.ro}55`,borderRadius:14,color:c.ro,fontSize:13.5},children:"Delete goal"})
  ]})});
}
// Where a goal's money is kept: goal.places=[{id,name,accountId?,potId?}], entry.placeId.
// Places come from your accounts and savings pots, or are typed (e.g. "SBI RD #2", "Post office").
function giPlaces(goal){return Array.isArray(goal&&goal.places)?goal.places:[]}
function giPlaceOpts(goal,data){const pl=giPlaces(goal);const used=new Set(pl.map(x=>x.accountId?"a:"+x.accountId:x.potId?"s:"+x.potId:null).filter(Boolean));
  return[...pl.map(x=>({key:"p:"+x.id,label:x.name,emoji:x.accountId?(((data.accounts||[]).find(a=>a.id===x.accountId)||{}).emoji||"🏦"):x.potId?"🐖":"📍"})),
    ...(data.accounts||[]).filter(a=>!used.has("a:"+a.id)).map(a=>({key:"a:"+a.id,label:a.name,emoji:a.emoji||"🏦"})),
    ...(data.savingsPots||[]).filter(p2=>!used.has("s:"+p2.id)).map(p2=>({key:"s:"+p2.id,label:p2.name,emoji:"🐖"}))]}
// Balance per place, plus money with no place (logged before places existed).
function giByPlace(goal){const m=new Map();for(const e of (goal.entries||[])){const k=e.placeId&&giPlaces(goal).some(x=>x.id===e.placeId)?e.placeId:"_none";const v=(e.kind==="out"?-1:1)*Math.abs(e.amount||0);m.set(k,_r2((m.get(k)||0)+v))}return m}
function GiEntrySheet({data,goal,entry,kind0,onClose,onSave,onDelete}){
  const iE=!!entry;
  const[f,sF]=useState({kind:iE?(entry.kind||"in"):(kind0||"in"),amount:iE?String(Math.abs(entry.amount)):"",date:lnYMD(iE?entry.date:Date.now()),note:iE?(entry.note||""):"",place:iE?(entry.placeId?"p:"+entry.placeId:""):(goal.lastPlaceId&&giPlaces(goal).some(x=>x.id===goal.lastPlaceId)?"p:"+goal.lastPlaceId:""),newPlace:""});
  const placeOpts=giPlaceOpts(goal,data);
  const set=(k,v)=>sF(p=>({...p,[k]:v}));
  const ok=parseFloat(f.amount)>0&&!!lnFromYMD(f.date);
  const s=giSum(goal),a=parseFloat(f.amount)||0;
  const base=iE?(entry.kind==="out"?s.invested+Math.abs(entry.amount):s.invested-Math.abs(entry.amount)):s.invested;
  const after=_r2(f.kind==="out"?base-a:base+a),pAfter=s.target>0?(after/s.target)*100:0;
  const save=()=>{if(!ok)return;onSave({kind:f.kind,amount:_r2(a),date:lnFromYMD(f.date),note:f.note.trim(),placeKey:f.place==="new"?(f.newPlace.trim()?"new":""):f.place,newPlace:f.newPlace.trim()})};
  const tg=(k,l)=>t("button",{onClick:()=>set("kind",k),className:"act95 tr",style:{flex:1,padding:"10px 0",borderRadius:11,fontSize:13.5,fontWeight:600,border:"none",background:f.kind===k?c.sfg:"transparent",boxShadow:f.kind===k?"0 1px 4px rgba(0,0,0,.12)":"none",color:f.kind===k?(k==="out"?c.co:c.mt):c.td},children:l});
  return t(Sht,{onClose,footer:o("div",{className:"f",style:{gap:10},children:[lnBtn("Cancel",onClose,false,{flex:"0 0 34%"}),lnBtn("Save",save,true,ok?undefined:{opacity:.45,boxShadow:"none"})]}),children:o(Fragment,{children:[
    lnSheetTitle(iE?"Edit entry":(f.kind==="out"?"Take money out":"Add money"),goal.emoji+" "+goal.name),
    o("div",{className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:14,border:`1px solid ${c.brs}`,marginBottom:12},children:[tg("in","＋ Invested"),tg("out","− Withdrawn")]}),
    giFld("AMOUNT ("+data.currency+")",t("input",{value:f.amount,autoFocus:true,inputMode:"decimal",placeholder:"0",onChange:e=>set("amount",e.target.value.replace(/[^\d.]/g,"")),style:giIn({fontFamily:'var(--nf)',fontSize:26,fontWeight:400})})),
    t("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:10},children:[giFld("DATE",t("input",{type:"date",value:f.date,onChange:e=>set("date",e.target.value),style:giIn({fontSize:15,minHeight:28,WebkitAppearance:"none",appearance:"none",display:"block"})})),giFld("NOTE",t("input",{value:f.note,placeholder:"e.g. Nov SIP",onChange:e=>set("note",e.target.value),style:giIn({fontSize:16,fontWeight:400})}))]}),
    o("div",{style:{marginTop:12},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:8},children:f.kind==="out"?"TAKEN FROM":"KEPT IN"}),
      t("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:4},children:[...placeOpts.map(x=>thrChip(f.place===x.key,x.emoji+" "+x.label,()=>set("place",f.place===x.key?"":x.key),x.key,c.mt)),thrChip(f.place==="new","＋ Other place",()=>set("place","new"),"new",c.mt,{border:`1px dashed ${c.brs}`})]}),
      f.place==="new"&&t("input",{value:f.newPlace,autoFocus:true,onChange:e=>set("newPlace",e.target.value),placeholder:"e.g. SBI RD #2, Post office, LIC","aria-label":"Place name",style:giIn({fontSize:15,marginTop:8})})]}),
    a>0&&o("div",{style:{marginTop:14,padding:"12px 14px",background:c.mt+"14",border:`1px solid ${c.mt}30`,borderRadius:14},children:[o("div",{className:"f jb",style:{fontSize:12.5,color:c.td,marginBottom:8},children:[t("span",{children:"After this: "+giM(after,data.currency)+" of "+giM(s.target,data.currency)}),t("b",{style:{color:c.tx},children:giPct(pAfter)})]}),giBar(pAfter,pAfter>=100,6),t("div",{style:{fontSize:11.5,color:c.tm,marginTop:6},children:giPct(Math.max(0,100-pAfter))+" left"})]}),
    iE&&t("button",{onClick:onDelete,className:"w100 act98 tr",style:{marginTop:14,padding:"12px 0",background:"transparent",border:`1px solid ${c.ro}55`,borderRadius:14,color:c.ro,fontSize:13.5},children:"Delete entry"})
  ]})});
}
function GiDetail({g,data,onBack,onEdit,onEntry}){
  const cur=data.currency,s=giSum(g);
  const[pf,sPf]=useState(null);const[gridOpen,sGridOpen]=useState(true);
  const places=giPlaces(g),byPlace=giByPlace(g);
  const placeName=id=>id==="_none"?"No place set":((places.find(x=>x.id===id)||{}).name||"Place");
  const placeRows=[...byPlace.entries()].map(([id,bal])=>({id,bal,n:(g.entries||[]).filter(e=>(id==="_none"?!(e.placeId&&places.some(x=>x.id===e.placeId)):e.placeId===id)).length})).filter(r=>r.n>0).sort((a,b)=>b.bal-a.bal);
  const allEnts=[...(g.entries||[])].sort((a,b)=>b.date-a.date||((b.at||0)-(a.at||0)));
  const ents=pf?allEnts.filter(e=>pf==="_none"?!(e.placeId&&places.some(x=>x.id===e.placeId)):e.placeId===pf):allEnts;
  // Month × place grid of what went where.
  const grid=(()=>{const cols=placeRows.map(r=>r.id);const m=new Map();for(const e of allEnts){const d0=new Date(e.date),k=d0.getFullYear()*12+d0.getMonth();const pid=e.placeId&&places.some(x=>x.id===e.placeId)?e.placeId:"_none";const row=m.get(k)||{k,label:d0.toLocaleDateString("en-IN",{month:"short",year:"2-digit"}),cells:{},tot:0};const v=(e.kind==="out"?-1:1)*Math.abs(e.amount||0);row.cells[pid]=_r2((row.cells[pid]||0)+v);row.tot=_r2(row.tot+v);m.set(k,row)}return{cols,rows:[...m.values()].sort((a,b)=>b.k-a.k)}})();
  const big=(lbl,val,col,sub)=>o("div",{style:{flex:"1 1 46%",minWidth:0,padding:"13px 15px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:lbl}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:18,color:col||c.tx,marginTop:4},children:val}),sub&&t("div",{style:{fontSize:11,color:c.tm,marginTop:3},children:sub})]});
  return o("div",{style:{padding:"8px 20px 150px"},children:[
    o("div",{className:"f ia jb",style:{marginBottom:14,gap:10},children:[t(BB,{onClick:onBack}),t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:23,flex:1,textAlign:"center"},children:t("em",{children:g.emoji+" "+g.name})}),t("button",{onClick:onEdit,"aria-label":"Edit goal",className:"act90 trt",style:{width:38,height:38,borderRadius:19,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:15},children:"✎"})]}),
    o("div",{style:{padding:20,background:`linear-gradient(140deg,${c.mt}1f 0%,${c.sfg} 70%)`,border:`1px solid ${s.done?c.mt+"66":c.brs}`,borderRadius:22,marginBottom:12,display:"flex",gap:18,alignItems:"center"},children:[
      giRing(s.pct,92,s.done?c.mt:c.ac),
      o("div",{className:"minw0",style:{flex:1},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.4},children:"INVESTED"}),
        t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:24,color:c.tx,margin:"4px 0 2px"},children:giM(s.invested,cur)}),
        t("div",{style:{fontSize:12.5,color:c.tm},children:"of "+giM(s.target,cur)}),
        t("div",{style:{fontSize:12.5,color:s.done?c.mt:c.td,marginTop:8,fontWeight:500},children:s.done?(s.over>0?"🎉 Reached · "+giM(s.over,cur)+" over":"🎉 Goal reached"):giPct(s.pctLeft)+" left"})]})]}),
    o("div",{className:"f fw",style:{gap:10,marginBottom:12},children:[
      big("INVESTED",giM(s.invested,cur),null,s.out>0?giM(s.inn,cur)+" in − "+giM(s.out,cur)+" out":giPct(s.pct)+" done"),
      big("TARGET",giM(s.target,cur),null,g.targetDate?"by "+new Date(g.targetDate).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"no date set"),
      big("LEFT TO GO",giM(s.left,cur),s.left>0?c.co:c.mt,giPct(s.pctLeft)+" left"),
      big("PER MONTH",s.perMonth!=null?giM(s.perMonth,cur):"—",null,s.perMonth!=null?s.monthsLeft+" month"+(s.monthsLeft===1?"":"s")+" to go":s.done?"nothing more needed":g.targetDate?(s.monthsLeft!=null&&s.monthsLeft<1?"target date is here":"—"):"set a target date")]}),
    g.note&&t("div",{style:{fontSize:12.5,color:c.td,marginBottom:12,padding:"10px 12px",background:c.sf2,borderRadius:11},children:g.note}),
    o("div",{className:"f",style:{gap:10,marginBottom:18},children:[lnBtn("＋ Add money",()=>onEntry(null,"in"),true),lnBtn("− Withdraw",()=>onEntry(null,"out"))]}),
    placeRows.length>0&&o("div",{style:{marginBottom:18},children:[
      o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"WHERE IT'S KEPT · "+placeRows.length}),pf&&t("button",{onClick:()=>sPf(null),style:{background:"transparent",border:"none",color:c.ac,fontSize:12},children:"Show all"})]}),
      t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflow:"hidden"},children:placeRows.map((r,i)=>{const pct=s.invested>0?Math.max(0,r.bal)/s.invested*100:0,on=pf===r.id;return o("button",{key:r.id,onClick:()=>sPf(on?null:r.id),"aria-label":"Filter by "+placeName(r.id),className:"w100 act98 trt",style:{display:"block",padding:"11px 14px",background:on?c.mt+"14":"transparent",border:"none",borderBottom:i<placeRows.length-1?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},children:[
        o("div",{className:"f ia jb",style:{gap:8,marginBottom:6},children:[t("span",{className:"tru",style:{fontSize:13.5,color:r.id==="_none"?c.tm:c.tx,fontStyle:r.id==="_none"?"italic":"normal"},children:placeName(r.id)}),o("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx,flexShrink:0},children:[giM(r.bal,cur),t("span",{style:{fontSize:10.5,color:c.tm},children:" · "+r.n+"×"})]})]}),
        giBar(pct,false,5)]})})})]}),
    grid.rows.length>1&&grid.cols.length>1&&o("div",{style:{marginBottom:18},children:[
      t("button",{onClick:()=>sGridOpen(x=>!x),className:"w100 f ia jb",style:{background:"transparent",border:"none",padding:0,marginBottom:8,color:"inherit"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"MONTH BY MONTH"}),t("span",{style:{fontSize:11,color:c.tm},children:gridOpen?"▲":"▼"})]}),
      gridOpen&&t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflowX:"auto"},children:t("table",{style:{borderCollapse:"collapse",width:"100%",fontFamily:'var(--nf)',fontSize:11.5},children:[
        t("thead",{children:t("tr",{children:[t("th",{style:{textAlign:"left",padding:"8px 10px",color:c.tm,fontWeight:500,position:"sticky",left:0,background:c.sfg},children:"Month"}),...grid.cols.map(id=>t("th",{key:id,style:{textAlign:"right",padding:"8px 10px",color:c.tm,fontWeight:500,whiteSpace:"nowrap"},children:placeName(id)})),t("th",{style:{textAlign:"right",padding:"8px 10px",color:c.td,fontWeight:600},children:"Total"})]})}),
        t("tbody",{children:grid.rows.map(r=>t("tr",{key:r.k,style:{borderTop:`1px solid ${c.brs}`},children:[t("td",{style:{padding:"8px 10px",color:c.td,whiteSpace:"nowrap",position:"sticky",left:0,background:c.sfg},children:r.label}),...grid.cols.map(id=>t("td",{key:id,style:{textAlign:"right",padding:"8px 10px",whiteSpace:"nowrap",color:r.cells[id]?(r.cells[id]<0?c.co:c.tx):c.tm},children:r.cells[id]?fs(r.cells[id],cur):"·"})),t("td",{style:{textAlign:"right",padding:"8px 10px",color:c.tx,fontWeight:600,whiteSpace:"nowrap"},children:fs(r.tot,cur)})]}))})]})})]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:8},children:(pf?"LOG · "+placeName(pf).toUpperCase()+" · ":"LOG · ")+ents.length}),
    ents.length===0?t("div",{style:{padding:"22px 0",textAlign:"center",color:c.tm,fontSize:13},children:"Nothing logged yet. Tap Add money each time you invest for this goal."}):
    t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflow:"hidden"},children:ents.map((e,i)=>t("button",{key:e.id,onClick:()=>onEntry(e),className:"w100 f ia jb act98 trt",style:{gap:10,padding:"12px 14px",background:"transparent",border:"none",borderBottom:i<ents.length-1?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},children:[
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:e.note||(e.kind==="out"?"Withdrawn":"Invested")}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:new Date(e.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+(e.placeId&&places.some(x=>x.id===e.placeId)?" · "+placeName(e.placeId):"")})]}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:e.kind==="out"?c.co:c.mt,whiteSpace:"nowrap"},children:(e.kind==="out"?"− ":"+ ")+giM(Math.abs(e.amount),cur)})]}))})
  ]});
}
function GoalInvest({data,persist,onClose}){
  const goals=data.goalInvest||[],cur=data.currency;
  const[openId,sOpenId]=useState(null);const[sh,sSh]=useState(null);
  const g=openId?goals.find(x=>x.id===openId):null;
  useNavAction(!g?"New goal":"Add money",()=>g?sSh({k:"entry",kind:"in"}):sSh({k:"goal"}));
  const put=list=>persist({goalInvest:list});
  const upd=(id,fn)=>put(goals.map(x=>x.id===id?fn(x):x));
  const saveGoal=p=>{if(sh.goal){upd(sh.goal.id,x=>({...x,name:p.name,emoji:p.emoji,target:p.target,targetDate:p.targetDate,note:p.note}))}else{const id="gi_"+uid(),now=Date.now();put([...goals,{id,name:p.name,emoji:p.emoji,target:p.target,targetDate:p.targetDate,note:p.note,createdAt:now,entries:p.start>0?[{id:"gie_"+uid(),date:lnDay(now),amount:p.start,kind:"in",note:"Already invested",at:now}]:[]}]);sOpenId(id)}sSh(null)};
  const saveEntry=p0=>{const e0=sh.entry;const{placeKey,newPlace,...p}=p0;
    upd(g.id,x=>{let places=giPlaces(x),placeId=null;
      if(placeKey&&placeKey.startsWith("p:"))placeId=placeKey.slice(2);
      else if(placeKey&&(placeKey.startsWith("a:")||placeKey.startsWith("s:"))){const isA=placeKey[0]==="a",rid=placeKey.slice(2);const ex=places.find(pl=>isA?pl.accountId===rid:pl.potId===rid);
        if(ex)placeId=ex.id;else{const src=isA?(data.accounts||[]).find(a=>a.id===rid):(data.savingsPots||[]).find(a=>a.id===rid);placeId="gp_"+uid();places=[...places,{id:placeId,name:(src&&src.name)||"Place",...(isA?{accountId:rid}:{potId:rid})}]}}
      else if(placeKey==="new"&&newPlace){const ex=places.find(pl=>String(pl.name).toLowerCase()===newPlace.toLowerCase());if(ex)placeId=ex.id;else{placeId="gp_"+uid();places=[...places,{id:placeId,name:newPlace}]}}
      const pp={...p,placeId};
      return{...x,places,lastPlaceId:placeId||x.lastPlaceId||null,entries:e0?(x.entries||[]).map(e=>e.id===e0.id?{...e,...pp}:e):[...(x.entries||[]),{id:"gie_"+uid(),...pp,at:Date.now()}]}});sSh(null)};
  const sheet=sh&&(sh.k==="goal"?t(GiGoalSheet,{data,goal:sh.goal||null,onClose:()=>sSh(null),onSave:saveGoal,onDelete:()=>{put(goals.filter(x=>x.id!==sh.goal.id));sSh(null);sOpenId(null)}})
    :g?t(GiEntrySheet,{data,goal:g,entry:sh.entry||null,kind0:sh.kind,onClose:()=>sSh(null),onSave:saveEntry,onDelete:()=>{upd(g.id,x=>({...x,entries:(x.entries||[]).filter(e=>e.id!==sh.entry.id)}));sSh(null)}}):null);
  if(g)return o(Fragment,{children:[t(GiDetail,{g,data,onBack:()=>sOpenId(null),onEdit:()=>sSh({k:"goal",goal:g}),onEntry:(e,kind)=>sSh({k:"entry",entry:e,kind})}),sheet]});
  const T=giTotals(goals),monthly=_r2(goals.reduce((a,x)=>a+(giSum(x).perMonth||0),0));
  return o("div",{style:{padding:"8px 20px 150px"},children:[
    t("style",{children:RI_CSS}),
    o("div",{className:"f ia jb",style:{marginBottom:16},children:[t(BB,{onClick:onClose}),t("div",{style:{fontFamily:c.hf,fontSize:26},children:t("em",{children:"Goal Investing"})}),t("button",{onClick:()=>sSh({k:"goal"}),"aria-label":"New goal",className:"act90 trt",style:{width:38,height:38,borderRadius:19,background:c.ac,border:"none",color:fgOn(c.ac),fontSize:20,lineHeight:1,boxShadow:`0 6px 14px ${c.ac}40`},children:"+"})]}),
    goals.length>0&&o("div",{className:"ri-in",style:{padding:20,background:`linear-gradient(140deg,${c.mt}1f 0%,${c.sfg} 70%)`,border:`1px solid ${c.brs}`,borderRadius:22,marginBottom:14,display:"flex",gap:18,alignItems:"center"},children:[
      giRing(T.pct,96,T.left===0?c.mt:c.ac,"of all goals"),
      o("div",{className:"minw0",style:{flex:1},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.4},children:"INVESTED"}),
        t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:26,color:c.tx,margin:"4px 0 2px"},children:fs(T.invested,cur)}),
        t("div",{style:{fontSize:12.5,color:c.tm},children:"of "+fs(T.target,cur)+" · "+T.n+" goal"+(T.n===1?"":"s")+(T.done?" · "+T.done+" reached":"")}),
        t("div",{style:{fontSize:12.5,color:T.left===0?c.mt:c.td,marginTop:8,fontWeight:500},children:T.left===0?"🎉 Every goal is funded":monthly>0?[t("b",{style:{color:c.mt},children:fs(monthly,cur)+" / month"})," keeps you on track"]:giPct(T.pctLeft)+" left · "+fs(T.left,cur)+" to go"})]})]}),
    T.counted<T.invested&&t("div",{style:{fontSize:11,color:c.tm,margin:"-6px 4px 12px",lineHeight:1.4},children:"Money above a goal's target isn't counted toward the others in the overall %."}),
    goals.length===0?o("div",{style:{padding:"36px 20px",textAlign:"center",background:`linear-gradient(160deg,${c.mt}17 0%,${c.sfg} 65%)`,border:`1px solid ${c.brs}`,borderRadius:22},children:[
      t("div",{style:{width:64,height:64,borderRadius:20,background:c.sf2,margin:"0 auto 12px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:30},children:"🎯"}),t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx,marginBottom:6},children:"Start your first goal"}),
      t("div",{style:{fontSize:13,color:c.td,lineHeight:1.55,marginBottom:18},children:"Pick a target and a date. You'll see what to put in each month, and how far along you are."}),
      lnBtn("＋ New goal",()=>sSh({k:"goal"}),true,{flex:"none",padding:"13px 26px"})]}):
    o(Fragment,{children:[
      ...goals.map((x,i)=>{const s2=giSum(x),pace=giPace(x,s2);return t("button",{key:x.id,onClick:()=>sOpenId(x.id),className:"w100 act98 trt ri-in",style:{display:"block",textAlign:"left",marginBottom:10,padding:16,background:c.sfg,border:`1px solid ${s2.done?c.mt+"55":c.brs}`,borderRadius:20,color:"inherit",animation:RI_ANIM,animationDelay:(40+i*40)+"ms"},children:[
        o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{width:46,height:46,borderRadius:15,background:s2.done?c.mt+"1f":c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:23,flexShrink:0},children:x.emoji||"🎯"}),
          o("div",{className:"minw0",style:{flex:1},children:[o("div",{className:"f jb",style:{gap:8},children:[t("span",{className:"tru",style:{fontSize:15.5,fontWeight:600,color:c.tx},children:x.name}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:s2.done?c.mt:c.tx,flexShrink:0},children:s2.done?"✓":giPct(s2.pct)})]}),
            t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:2},children:fs(s2.invested,cur)+" of "+fs(s2.target,cur)+(x.targetDate?" · "+new Date(x.targetDate).toLocaleDateString("en-IN",{month:"short",year:"numeric"}):"")})]})]}),
        t("div",{style:{margin:"12px 0 9px"},children:giBar(s2.pct,s2.done,6)}),
        o("div",{className:"f jb",style:{fontSize:12,gap:8},children:[t("span",{style:{color:c.td},children:s2.done?(s2.over>0?"🎉 Reached · "+fs(s2.over,cur)+" over":"🎉 Reached"):s2.perMonth!=null?["Put in ",t("b",{style:{color:c.tx},children:fs(s2.perMonth,cur)}),"/mo"]:giPct(s2.pctLeft)+" left · "+giM(s2.left,cur)+" to go"}),
          pace&&t("span",{style:{color:pace.ok?c.mt:c.gd,flexShrink:0},children:pace.ok?(pace.diff>0?fs(pace.diff,cur)+" ahead":"on track"):fs(-pace.diff,cur)+" behind"})]})]})}),
      t("button",{onClick:()=>sSh({k:"goal"}),className:"w100 act98 tr",style:{marginTop:4,padding:"14px 0",background:"transparent",border:`1.5px dashed ${c.br}`,borderRadius:18,color:c.td,fontSize:13.5,fontWeight:500},children:"＋ New goal"})]}),
    sheet
  ]});
}

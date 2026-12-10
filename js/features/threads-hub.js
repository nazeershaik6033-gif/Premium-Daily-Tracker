// === THREADS HUB — the full-screen home for every thread ===
// Opened from 🧵 in the header. Threads carry three optional fields on top of the
// original {id,name,emoji,budget,notes}: pinned, archived, groupId, and color (an
// accent that overrides the group's). Groups live in data.threadGroups [{id,name,color}].
const THR_COLORS=["#7FB8FF","#C9A6FF","#5EC8C8","#FFB86B","#FF7A90","#9BE38B","#F49BD0","#E8D26B"];
const THR_HUB_KEY="etp-thr-hub";
const THR_HUB_F0={status:"active",group:"all",kind:"any",budget:"any",act:"any",amin:"",amax:"",sort:"recent"};
const THR_SORTS=[["recent","Recent activity"],["month","This month's spend"],["amount","Total amount"],["budget","Budget used"],["entries","Most entries"],["name","Name A–Z"],["created","Newest created"]];
function thrGroups(data){return Array.isArray(data&&data.threadGroups)?data.threadGroups:[]}
function thrGroupOf(th,data){return (th&&th.groupId&&thrGroups(data).find(g=>g.id===th.groupId))||null}
function thrColor(th,data){if(th&&th.color)return th.color;const g=thrGroupOf(th,data);return (g&&g.color)||c.ac}
function thrIndex(expenses){const m=new Map();for(const e of expenses||[]){if(!e||!e.threadId)continue;let a=m.get(e.threadId);if(!a){a=[];m.set(e.threadId,a)}a.push(e)}return m}
const thrIsEmpty=st=>!st.exp.length&&!st.inc.length;
// Everything the list, the filters and the sort need for one thread, worked out once.
function thrRow(th,ents,monStart){
  const st=thrStats(ents),notes=th.notes||[];
  const amt=st.kind==="income"?st.earned:st.kind==="mixed"?st.net:st.gross;
  let lastE=null;for(const e of ents)if(!lastE||e.date>lastE.date)lastE=e;
  let lastN=null;for(const n of notes)if(!lastN||(n.createdAt||0)>(lastN.createdAt||0))lastN=n;
  const eTs=lastE?lastE.date:0,nTs=lastN?(lastN.createdAt||0):0,lastTs=Math.max(eTs,nTs)||null;
  const preview=nTs>eTs&&lastN?((lastN.snap?lastN.snap.label+" snapshot":String(lastN.text||"").split("\n")[0])||"📎 Attachment"):lastE?(lastE.note||lastE.merchant||lastE.payee||co(lastE.category).label):"";
  let mon=0;for(const e of ents)if(e.date>=monStart){if(e.type==="expense")mon+=netAmt(e)}
  const gauge=st.kind==="income"?st.earned:st.spent;
  const pct=th.budget>0?gauge/th.budget*100:null;
  return{th,ents,notes,st,amt,lastTs,preview,mon,pct,gauge,over:th.budget>0&&st.kind!=="income"&&gauge>th.budget,count:ents.length+notes.length};
}
// Where a search term turns up inside a thread: its name, its notes, its entries.
function thrHits(r,q){
  const nm=String(r.th.name||"").toLowerCase().includes(q);
  let nn=0;for(const n of r.notes)if(String(n.text||"").toLowerCase().includes(q))nn++;
  let ne=0;for(const e of r.ents)if([e.merchant,e.payee,e.note,e.subcategory,co(e.category).label].join(" ").toLowerCase().includes(q))ne++;
  return{nm,nn,ne,any:nm||nn>0||ne>0};
}
const thrHubActive=f=>(f.status!=="active"?1:0)+(f.kind!=="any"?1:0)+(f.budget!=="any"?1:0)+(f.act!=="any"?1:0)+((f.amin!==""||f.amax!=="")?1:0);
function thrHubPass(r,f,gSel,groups,now){
  const th=r.th;
  if(f.status==="active"&&th.archived)return false;
  if(f.status==="archived"&&!th.archived)return false;
  if(gSel==="pinned"&&!th.pinned)return false;
  if(gSel==="none"&&th.groupId&&groups.some(g=>g.id===th.groupId))return false;
  if(gSel!=="all"&&gSel!=="pinned"&&gSel!=="none"&&th.groupId!==gSel)return false;
  if(f.kind!=="any"){const k=thrIsEmpty(r.st)?"empty":r.st.kind;if(k!==f.kind)return false}
  if(f.budget==="has"&&!(th.budget>0))return false;
  if(f.budget==="none"&&th.budget>0)return false;
  if(f.budget==="over"&&!r.over)return false;
  if(f.budget==="near"&&!(r.pct!=null&&r.pct>=80&&!r.over&&r.st.kind!=="income"))return false;
  if(f.act!=="any"){const age=r.lastTs?now-r.lastTs:Infinity;if(f.act==="stale"){if(age<60*864e5)return false}else if(age>Number(f.act)*864e5)return false}
  const a=Math.abs(r.amt);
  if(f.amin!==""&&a<parseFloat(f.amin))return false;
  if(f.amax!==""&&a>parseFloat(f.amax))return false;
  return true;
}
function thrHubSort(list,sort){
  const k={recent:r=>r.lastTs||r.th.createdAt||0,month:r=>r.mon,amount:r=>Math.abs(r.amt),budget:r=>r.pct==null?-1:r.pct,entries:r=>r.count,created:r=>r.th.createdAt||0}[sort];
  const by=sort==="name"?((a,b)=>String(a.th.name||"").localeCompare(String(b.th.name||""))):((a,b)=>k(b)-k(a));
  return [...list].sort((a,b)=>((b.th.pinned?1:0)-(a.th.pinned?1:0))||by(a,b));
}
// Small pieces shared by the hub, its sheets and the thread screen.
const thrChip=(on,label,onClick,key,col,extra)=>t("button",{key,onClick,className:"act95 trt",style:{flexShrink:0,display:"inline-flex",alignItems:"center",gap:6,padding:"7px 13px",borderRadius:999,fontSize:12.5,whiteSpace:"nowrap",background:on?(col||c.ac)+"26":c.sfg,border:`1px solid ${on?(col||c.ac):c.brs}`,color:on?c.tx:c.td,fontWeight:on?600:400,cursor:"pointer",...(extra||{})},children:label});
const thrLbl=(x,first)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1.2,margin:first?"0 0 8px":"18px 0 8px"},children:x});
const thrDot=(col,sz)=>t("span",{style:{display:"inline-block",width:sz||8,height:sz||8,borderRadius:999,background:col,flexShrink:0}});
function ThrSwatches({value,onChange,autoCol,autoLabel}){
  const sw=(col,on,label,key)=>t("button",{key,onClick:()=>onChange(col),"aria-label":label,title:label,className:"act90 trt",style:{width:30,height:30,borderRadius:999,background:col||autoCol||c.ac,border:on?`2px solid ${c.tx}`:`2px solid transparent`,boxShadow:on?`0 0 0 2px ${c.bg} inset`:"none",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0},children:!col&&t("span",{style:{fontSize:9,fontFamily:'var(--nf)',color:fgOn(autoCol||c.ac),fontWeight:700},children:"A"})});
  return o("div",{className:"f fw",style:{gap:8},children:[sw(null,!value,autoLabel||"Automatic","auto"),...THR_COLORS.map(col=>sw(col,value===col,col,col))]});
}
// Group chooser with inline "new group". Creating a group writes it straight away.
function ThrGroupPick({data,persist,value,onChange}){
  const groups=thrGroups(data);const[adding,sAdding]=useState(false);const[nm,sNm]=useState("");
  const add=()=>{const n=nm.trim();if(!n)return;const ex=groups.find(g=>String(g.name).toLowerCase()===n.toLowerCase());if(ex){onChange(ex.id);sAdding(false);sNm("");return}
    const g={id:"tg_"+uid(),name:n,color:THR_COLORS[groups.length%THR_COLORS.length]};persist({threadGroups:[...groups,g]});onChange(g.id);sAdding(false);sNm("")};
  return o("div",{children:[
    o("div",{className:"f fw",style:{gap:6},children:[
      thrChip(!value,"No group",()=>onChange(null),"none"),
      ...groups.map(g=>thrChip(value===g.id,[thrDot(g.color),g.name],()=>onChange(g.id),g.id,g.color)),
      !adding&&thrChip(false,"＋ New group",()=>sAdding(true),"add",null,{border:`1px dashed ${c.brs}`,background:"transparent"})]}),
    adding&&o("div",{className:"f ia",style:{gap:8,marginTop:10},children:[
      t("input",{autoFocus:true,value:nm,onChange:e=>sNm(e.target.value),onKeyDown:e=>{if(e.key==="Enter")add();if(e.key==="Escape")sAdding(false)},placeholder:"Group name, e.g. Family",style:{flex:1,minWidth:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:13.5,outline:"none",fontFamily:'var(--tf)'}}),
      t("button",{onClick:add,disabled:!nm.trim(),className:"act95 tr",style:{padding:"10px 14px",borderRadius:10,border:"none",background:nm.trim()?c.ac:c.sf2,color:nm.trim()?(c.onAc||"#0a0a0a"):c.tm,fontSize:13,fontWeight:600},children:"Add"}),
      t("button",{onClick:()=>{sAdding(false);sNm("")},"aria-label":"Cancel",className:"act95 tr",style:{padding:8,borderRadius:10,border:"none",background:"transparent",color:c.tm,display:"flex"},children:t(X,{size:15})})]})
  ]});
}
// Everything you can do to a thread without opening it: pin, archive, group, colour, edit, export, delete.
function ThreadActionsSht({threadId,data,persist,onClose,onOpen,onEdit,onDelete}){
  const th=(data.threads||[]).find(x=>x.id===threadId);if(!th)return null;
  const up=patch=>persist({threads:(data.threads||[]).map(x=>x.id===threadId?{...x,...patch}:x)});
  const g=thrGroupOf(th,data),col=thrColor(th,data);
  const exportCsv=()=>{const ents=(data.expenses||[]).filter(e=>e.threadId===threadId).sort((a,b)=>b.date-a.date);
    const rows=[["Date","Type","Merchant / payee","Category","Subcategory","Amount","Currency","Note"],...ents.map(e=>[new Date(e.date).toLocaleDateString("en-CA"),e.type,e.merchant||e.payee||"",co(e.category).label||e.category||"",e.subcategory||"",e.amount||0,e.currency||data.currency||"",e.note||""])];
    dlCSV(_safeName("Thread "+th.name)+".csv",rows)};
  const row=(icon,label,sub,onClick,danger)=>o("button",{key:label,onClick,className:"w100 f ia act99 trt",style:{gap:12,padding:"13px 4px",background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,color:"inherit",textAlign:"left",cursor:"pointer"},children:[
    t("span",{style:{width:34,height:34,borderRadius:10,background:danger?c.ro+"18":c.sf2,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,color:danger?c.ro:c.td},children:icon}),
    o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:14,color:danger?c.ro:c.tx,fontWeight:500},children:label}),sub&&t("div",{style:{fontSize:11,color:c.tm,marginTop:1},children:sub})]})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:14},children:[
      t("div",{style:{width:46,height:46,borderRadius:14,background:col+"22",border:`1px solid ${col}55`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:th.emoji||"🧵"}),
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:20,fontWeight:600,color:c.tx},children:th.name}),t("div",{style:{fontSize:11.5,color:c.tm,marginTop:2},children:[th.pinned?"Pinned":"",th.archived?"Archived":"",g?g.name:"No group"].filter(Boolean).join(" · ")})]})]}),
    onOpen&&row(t(CR,{size:16}),"Open thread",null,()=>{onClose();onOpen(threadId)}),
    row(t(PinI,{size:16}),th.pinned?"Unpin":"Pin to top",th.pinned?"Stop keeping it above the rest":"Always listed first",()=>up({pinned:!th.pinned})),
    row(t(ArchI,{size:16}),th.archived?"Restore from archive":"Archive",th.archived?"Back into your active threads":"Hide it from the list — nothing is deleted",()=>{up({archived:!th.archived,pinned:th.archived?th.pinned:false});onClose()}),
    onEdit&&row(t(Pencil,{size:15}),"Edit name, icon & budget",null,()=>{onClose();onEdit(th)}),
    row(t(Dl,{size:15}),"Export entries (CSV)",null,exportCsv),
    thrLbl("GROUP"),
    t(ThrGroupPick,{data,persist,value:th.groupId&&thrGroups(data).some(x=>x.id===th.groupId)?th.groupId:null,onChange:id=>up({groupId:id})}),
    thrLbl("COLOUR"),
    t(ThrSwatches,{value:th.color||null,autoCol:(g&&g.color)||c.ac,autoLabel:g?"Group colour":"Automatic",onChange:v=>up({color:v})}),
    onDelete&&t("div",{style:{marginTop:18},children:row(t(Trash2,{size:15}),"Delete thread","Entries stay in your expenses",()=>{onClose();onDelete(threadId)},true)}),
  ]})});
}
function ThrGroupMgr({data,persist,onClose}){
  const groups=thrGroups(data);const[edit,sEdit]=useState(null);const[delG,sDelG]=useState(null);
  const[nn,sNn]=useState("");
  const addG=()=>{const n=nn.trim();if(!n)return;persist({threadGroups:[...groups,{id:"tg_"+uid(),name:n,color:THR_COLORS[groups.length%THR_COLORS.length]}]});sNn("")};
  const count=id=>(data.threads||[]).filter(x=>x.groupId===id).length;
  const upG=(id,patch)=>persist({threadGroups:groups.map(g=>g.id===id?{...g,...patch}:g)});
  const move=(i,d)=>{const j=i+d;if(j<0||j>=groups.length)return;const a=[...groups];[a[i],a[j]]=[a[j],a[i]];persist({threadGroups:a})};
  const doDel=()=>{persist({threadGroups:groups.filter(g=>g.id!==delG.id),threads:(data.threads||[]).map(x=>x.groupId===delG.id?{...x,groupId:null}:x)});sDelG(null)};
  if(delG)return t(CSht,{onClose:()=>sDelG(null),title:"Delete “"+delG.name+"”?",subtitle:count(delG.id)?count(delG.id)+" thread"+(count(delG.id)===1?"":"s")+" in it become ungrouped. Nothing else changes.":"No threads are in it.",onConfirm:doDel,confirmLabel:"Delete group"});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Thread groups","Group threads (Family, Car, Work…) and give each a colour. Tap a group to rename it or change its colour."),
    groups.length===0&&t("div",{style:{fontSize:12.5,color:c.tm,textAlign:"center",padding:"10px 0 16px"},children:"No groups yet."}),
    ...groups.map((g,i)=>o("div",{key:g.id,style:{background:c.sfg,border:`1px solid ${edit===g.id?g.color:c.brs}`,borderRadius:14,padding:"10px 12px",marginBottom:8},children:[
      o("div",{className:"f ia",style:{gap:10},children:[
        thrDot(g.color,12),
        edit===g.id?t("input",{autoFocus:true,value:g.name,onChange:e=>upG(g.id,{name:e.target.value}),onBlur:()=>{if(!String(g.name).trim())upG(g.id,{name:"Group"})},style:{flex:1,minWidth:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"8px 10px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'}})
          :o("button",{onClick:()=>sEdit(g.id),className:"f1 minw0 tl",style:{background:"transparent",border:"none",padding:0,color:"inherit",cursor:"pointer"},children:[t("div",{className:"tru",style:{fontSize:14,color:c.tx,fontWeight:500},children:g.name}),t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,marginTop:1},children:count(g.id)+" thread"+(count(g.id)===1?"":"s")})]}),
        t("button",{onClick:()=>move(i,-1),disabled:i===0,"aria-label":"Move up",style:{width:28,height:28,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,color:c.td,opacity:i===0?.35:1,fontSize:12},children:"↑"}),
        t("button",{onClick:()=>move(i,1),disabled:i===groups.length-1,"aria-label":"Move down",style:{width:28,height:28,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,color:c.td,opacity:i===groups.length-1?.35:1,fontSize:12},children:"↓"}),
        t("button",{onClick:()=>sEdit(edit===g.id?null:g.id),"aria-label":edit===g.id?"Done":"Edit group",style:{width:28,height:28,borderRadius:8,background:edit===g.id?c.ac+"22":c.sf2,border:`1px solid ${edit===g.id?c.ac:c.brs}`,color:edit===g.id?c.ac:c.td,display:"flex",alignItems:"center",justifyContent:"center"},children:edit===g.id?t(Check,{size:13}):t(Pencil,{size:12})}),
        t("button",{onClick:()=>sDelG(g),"aria-label":"Delete group",style:{width:28,height:28,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tm,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Trash2,{size:12})})]}),
      edit===g.id&&t("div",{style:{marginTop:10},children:o("div",{className:"f fw",style:{gap:8},children:THR_COLORS.map(col=>t("button",{key:col,onClick:()=>upG(g.id,{color:col}),"aria-label":col,style:{width:28,height:28,borderRadius:999,background:col,border:g.color===col?`2px solid ${c.tx}`:"2px solid transparent"}}))})})]})),
    o("div",{className:"f ia",style:{gap:8,marginTop:8},children:[
      t("input",{value:nn,onChange:e=>sNn(e.target.value),onKeyDown:e=>{if(e.key==="Enter")addG()},placeholder:"New group name","aria-label":"New group name",style:{flex:1,minWidth:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"11px 12px",color:c.tx,fontSize:13.5,outline:"none",fontFamily:'var(--tf)'}}),
      t("button",{onClick:addG,disabled:!nn.trim(),className:"act95 tr",style:{padding:"11px 16px",borderRadius:10,border:"none",background:nn.trim()?c.ac:c.sf2,color:nn.trim()?(c.onAc||"#0a0a0a"):c.tm,fontSize:13,fontWeight:600},children:"Add group"})]}),
  ]})});
}
function ThrHubFilterSht({f,setF,onClose,counts}){
  const inp={width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'};
  const set=(k,v)=>setF(p=>({...p,[k]:v}));
  const grp=(k,opts)=>o("div",{className:"f fw",style:{gap:6},children:opts.map(([v,l])=>thrChip(f[k]===v,l,()=>set(k,v),k+v))});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Filter & sort",null),
    thrLbl("SORT BY",true),grp("sort",THR_SORTS),
    thrLbl("SHOW"),grp("status",[["active","Active"],["archived","Archived"+(counts.archived?" · "+counts.archived:"")],["all","Everything"]]),
    thrLbl("KIND"),grp("kind",[["any","Any"],["expense","Spending"],["income","Income"],["mixed","Mixed"],["empty","Empty"]]),
    thrLbl("BUDGET"),grp("budget",[["any","Any"],["has","Has a budget"],["near","Near limit (80%+)"],["over","Over budget"],["none","No budget"]]),
    thrLbl("LAST ACTIVITY"),grp("act",[["any","Any time"],["7","7 days"],["30","30 days"],["90","90 days"],["stale","Quiet 60+ days"]]),
    thrLbl("TOTAL AMOUNT"),
    o("div",{className:"f ia",style:{gap:8},children:[t("input",{value:f.amin,inputMode:"decimal",placeholder:"Min",onChange:e=>set("amin",e.target.value.replace(/[^\d.]/g,"")),style:inp}),t("span",{style:{color:c.tm},children:"–"}),t("input",{value:f.amax,inputMode:"decimal",placeholder:"Max",onChange:e=>set("amax",e.target.value.replace(/[^\d.]/g,"")),style:inp})]}),
    o("div",{className:"f",style:{gap:10,marginTop:22},children:[lnBtn("Reset",()=>setF(p=>({...THR_HUB_F0,group:p.group}))),lnBtn("Done",onClose,true)]}),
  ]})});
}
function ThreadsHub({data,persist,onClose,onOpen,onNew,onEdit,onDelete}){
  const cur=data.currency;
  const[f,sF0]=useState(()=>{try{const s=JSON.parse(localStorage.getItem(THR_HUB_KEY)||"null");if(s&&typeof s==="object")return{...THR_HUB_F0,sort:THR_SORTS.some(x=>x[0]===s.sort)?s.sort:"recent",group:typeof s.group==="string"?s.group:"all"}}catch(e){}return THR_HUB_F0});
  const sF=fn=>sF0(p=>{const n=typeof fn==="function"?fn(p):fn;try{localStorage.setItem(THR_HUB_KEY,JSON.stringify({sort:n.sort,group:n.group}))}catch(e){}return n});
  const[q,sQ]=useState("");
  const[fOpen,sFOpen]=useState(false),[act,sAct]=useState(null),[grpMgr,sGrpMgr]=useState(false);
  const groups=thrGroups(data);
  const monStart=ps(new Date(),data.monthStartDay||1);
  const idx=useMemo(()=>thrIndex(data.expenses),[data.expenses]);
  const rows=useMemo(()=>(data.threads||[]).map(th=>thrRow(th,idx.get(th.id)||[],monStart)),[data.threads,idx,monStart]);
  const gSel=["all","pinned","none"].includes(f.group)||groups.some(g=>g.id===f.group)?f.group:"all";
  const ql=q.trim().toLowerCase();
  const now=Date.now();
  const hits=useMemo(()=>{const m=new Map();if(ql)for(const r of rows)m.set(r.th.id,thrHits(r,ql));return m},[rows,ql]);
  const shown=useMemo(()=>thrHubSort(rows.filter(r=>thrHubPass(r,f,gSel,groups,now)&&(!ql||hits.get(r.th.id).any)),f.sort),[rows,f,gSel,groups,ql,hits]);
  const live=rows.filter(r=>!r.th.archived);
  const counts={all:rows.length,active:live.length,pinned:live.filter(r=>r.th.pinned).length,over:live.filter(r=>r.over).length,archived:rows.length-live.length,mon:live.reduce((a,r)=>a+r.mon,0)};
  const nAct=thrHubActive(f);
  const clearAll=()=>{sQ("");sF(p=>({...THR_HUB_F0,sort:p.sort}))};
  const tag=(x,col)=>t("span",{style:{fontFamily:'var(--nf)',fontSize:8.5,letterSpacing:.6,color:col||c.tm,border:`1px solid ${(col||c.tm)}55`,borderRadius:5,padding:"1px 5px",flexShrink:0},children:x});
  const card=r=>{const th=r.th,col=thrColor(th,data),g=thrGroupOf(th,data),st=r.st,empty=thrIsEmpty(st),h=ql?hits.get(th.id):null;
    const amtTxt=empty?null:st.kind==="mixed"?thrSigned(r.amt,cur):(st.kind==="income"?"+":"")+fm(r.amt,cur);
    const amtCol=st.kind==="income"||(st.kind==="mixed"&&r.amt>=0)?c.mt:st.kind==="mixed"?c.ro:c.tx;
    const pw=r.pct==null?0:Math.max(0,Math.min(100,r.pct));
    const hitIncome=st.kind==="income"&&r.pct!=null&&r.pct>=100;
    const barCol=r.over?c.ro:hitIncome?c.mt:(r.pct>=80&&st.kind!=="income")?c.gd:col;
    const hitTxt=h&&(h.ne||h.nn)?"🔎 "+[h.ne?h.ne+" entr"+(h.ne===1?"y":"ies"):"",h.nn?h.nn+" note"+(h.nn===1?"":"s"):""].filter(Boolean).join(" · ")+" match “"+q.trim()+"”":null;
    const meta=r.count?[r.ents.length?r.ents.length+" entr"+(r.ents.length===1?"y":"ies"):"",r.notes.length?r.notes.length+" note"+(r.notes.length===1?"":"s"):"",r.lastTs?agoStr(r.lastTs):""].filter(Boolean).join(" · "):"Nothing yet";
    return o("div",{key:th.id,"data-thread":th.id,style:{position:"relative",background:`linear-gradient(135deg,${col}1c 0%,${c.sfg} 52%)`,border:`1px solid ${th.pinned?col+"55":c.brs}`,borderRadius:18,overflow:"hidden",boxShadow:cardSh(),opacity:th.archived?.7:1},children:[
      t("div",{style:{position:"absolute",left:0,top:14,bottom:14,width:3,borderRadius:"0 3px 3px 0",background:col}}),
      o("button",{onClick:()=>onOpen(th.id),"aria-label":"Open "+th.name,className:"w100 act99 trt",style:{display:"block",background:"transparent",border:"none",padding:"14px 46px 14px 16px",textAlign:"left",color:"inherit",cursor:"pointer"},children:[
        o("div",{className:"f ia",style:{gap:12},children:[
          t("div",{style:{width:46,height:46,borderRadius:14,background:col+"24",border:`1px solid ${col}48`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:th.emoji||"🧵"}),
          o("div",{className:"f1 minw0",children:[
            o("div",{className:"f ia",style:{gap:6,minWidth:0},children:[th.pinned&&t(PinI,{size:12,color:col}),t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx,minWidth:0,letterSpacing:-.1},children:th.name}),th.archived&&tag("ARCHIVED"),th.system===MSNAP_SYS&&tag("AUTO")]}),
            o("div",{className:"f ia",style:{gap:6,marginTop:3,minWidth:0},children:[g&&o("span",{className:"f ia",style:{gap:4,fontSize:10.5,color:c.td,flexShrink:0},children:[thrDot(g.color,6),g.name]}),g&&t("span",{style:{color:c.tm,fontSize:10},children:"·"}),t("span",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm,minWidth:0},children:meta})]})]}),
          amtTxt&&o("div",{style:{textAlign:"right",flexShrink:0,maxWidth:"40%"},children:[t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:600,color:amtCol,letterSpacing:-.3},children:amtTxt}),r.mon>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,marginTop:2,whiteSpace:"nowrap"},children:fs(r.mon,cur)+" this mo"})]})]}),
        (hitTxt||r.preview)&&t("div",{className:"tru",style:{fontSize:12,color:hitTxt?c.ac:c.td,marginTop:9,paddingLeft:58},children:hitTxt||r.preview}),
        r.pct!=null&&!empty&&o("div",{style:{marginTop:10,paddingLeft:58},children:[
          t("div",{style:{height:5,borderRadius:999,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:pw+"%",height:"100%",background:barCol,borderRadius:999,transition:"width .5s"}})}),
          o("div",{className:"f jb",style:{marginTop:5,fontFamily:'var(--nf)',fontSize:9.5,color:r.over?c.ro:c.tm},children:[t("span",{children:st.kind==="income"?(hitIncome?"TARGET REACHED":fm(Math.max(0,th.budget-r.gauge),cur)+" TO TARGET"):r.over?fm(r.gauge-th.budget,cur)+" OVER":fm(th.budget-r.gauge,cur)+" LEFT"}),t("span",{children:Math.round(r.pct)+"% of "+fs(th.budget,cur)})]})]})]}),
      t("button",{onClick:()=>sAct(th.id),"aria-label":"Thread actions",className:"act90 trt",style:{position:"absolute",top:8,right:6,width:34,height:34,borderRadius:10,background:"transparent",border:"none",color:c.tm,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"},children:t(MoreH,{size:18})})]})};
  const stat=(label,val,on,onClick,col)=>o("button",{key:label,onClick,className:"f1 minw0 act95 trt tl",style:{background:on?(col||c.ac)+"1f":c.sfg,border:`1px solid ${on?(col||c.ac):c.brs}`,borderRadius:14,padding:"9px 11px",cursor:"pointer",color:"inherit"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1},children:label}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:600,color:col&&val!=="0"?col:c.tx,marginTop:2},children:val})]});
  const pinned=shown.filter(r=>r.th.pinned),rest=shown.filter(r=>!r.th.pinned);
  const sec=(label,list,right)=>list.length>0&&o("div",{key:label,style:{marginBottom:16},children:[
    o("div",{className:"f ia jb",style:{margin:"0 4px 8px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1.4},children:label+" · "+list.length}),right]}),
    o("div",{className:"f fc",style:{gap:10},children:list.map(card)})]});
  const selGroup=groups.find(g=>g.id===gSel)||null;
  const sortLbl=(THR_SORTS.find(x=>x[0]===f.sort)||THR_SORTS[0])[1];
  const sortBtn=t("button",{onClick:()=>sFOpen(true),className:"act95 trt",style:{background:"transparent",border:"none",color:c.td,fontSize:11,padding:"2px 0",cursor:"pointer"},children:"⇅ "+sortLbl});
  const actChips=[
    f.status!=="active"&&thrChip(true,[f.status==="archived"?"Archived":"Everything"," ✕"],()=>sF(p=>({...p,status:"active"})),"c-st"),
    f.kind!=="any"&&thrChip(true,[{expense:"Spending",income:"Income",mixed:"Mixed",empty:"Empty"}[f.kind]," ✕"],()=>sF(p=>({...p,kind:"any"})),"c-k"),
    f.budget!=="any"&&thrChip(true,[{has:"Has budget",near:"Near limit",over:"Over budget",none:"No budget"}[f.budget]," ✕"],()=>sF(p=>({...p,budget:"any"})),"c-b"),
    f.act!=="any"&&thrChip(true,[f.act==="stale"?"Quiet 60+ days":"Active in "+f.act+" days"," ✕"],()=>sF(p=>({...p,act:"any"})),"c-a"),
    (f.amin!==""||f.amax!=="")&&thrChip(true,[(f.amin||"0")+" – "+(f.amax||"∞")," ✕"],()=>sF(p=>({...p,amin:"",amax:""})),"c-amt"),
  ].filter(Boolean);
  const hasAny=(data.threads||[]).length>0;
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Threads"}),onBack:onClose,right:t("button",{onClick:onNew,"aria-label":"New thread",className:"act90 f ia jc",style:{width:38,height:38,borderRadius:999,background:c.ac,border:"none",cursor:"pointer"},children:t(Plus,{size:19,color:c.onAc||"#0a0a0a"})})}),
    hasAny&&o("div",{className:"f",style:{gap:8,marginBottom:12},children:[
      stat("ACTIVE",String(counts.active),f.status==="active"&&gSel==="all"&&!nAct,()=>sF(p=>({...p,status:"active",group:"all",budget:"any"}))),
      stat("PINNED",String(counts.pinned),gSel==="pinned",()=>sF(p=>({...p,group:p.group==="pinned"?"all":"pinned"})),c.ac),
      stat("OVER BUDGET",String(counts.over),f.budget==="over",()=>sF(p=>({...p,budget:p.budget==="over"?"any":"over",status:"active"})),c.ro),
      stat("THIS MONTH",fs(counts.mon,cur),f.sort==="month",()=>sF(p=>({...p,sort:"month"})))]}),
    hasAny&&o("div",{className:"f ia",style:{gap:8,marginBottom:10},children:[
      o("div",{className:"f1 f ia",style:{gap:8,minWidth:0,background:c.sfg,border:`1px solid ${q?c.ac+"88":c.brs}`,borderRadius:14,padding:"11px 13px",boxShadow:cardSh()},children:[
        t(Srch,{size:16,color:q?c.ac:c.tm}),
        t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search threads, notes, entries…","aria-label":"Search threads",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)'}}),
        q&&t("button",{onClick:()=>sQ(""),"aria-label":"Clear search",style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:0},children:t(X,{size:15})})]}),
      o("button",{onClick:()=>sFOpen(true),"aria-label":"Filter and sort",className:"act90 trt",style:{position:"relative",width:46,height:46,borderRadius:14,background:nAct?c.ac+"22":c.sfg,border:`1px solid ${nAct?c.ac:c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,cursor:"pointer",boxShadow:cardSh()},children:[t(FunnelI,{size:17,color:nAct?c.ac:c.tx}),nAct>0&&t("span",{style:{position:"absolute",top:-5,right:-5,minWidth:18,height:18,borderRadius:999,background:c.ac,color:c.onAc||"#0a0a0a",fontFamily:'var(--nf)',fontSize:10,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 4px"},children:nAct})]})]}),
    hasAny&&o("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:4,marginBottom:actChips.length?8:14},children:[
      thrChip(gSel==="all","All",()=>sF(p=>({...p,group:"all"})),"g-all"),
      thrChip(gSel==="pinned",[t(PinI,{size:12}),"Pinned"],()=>sF(p=>({...p,group:"pinned"})),"g-pin"),
      ...groups.map(g=>thrChip(gSel===g.id,[thrDot(g.color),g.name],()=>sF(p=>({...p,group:g.id})),"g-"+g.id,g.color)),
      groups.length>0&&thrChip(gSel==="none","Ungrouped",()=>sF(p=>({...p,group:"none"})),"g-none"),
      thrChip(false,groups.length?"✎ Groups":"＋ Group",()=>sGrpMgr(true),"g-mgr",null,{border:`1px dashed ${c.brs}`,background:"transparent",color:c.tm})]}),
    actChips.length>0&&o("div",{className:"f sx ia",style:{gap:6,overflowX:"auto",marginBottom:14},children:[...actChips,t("button",{key:"clr",onClick:clearAll,style:{flexShrink:0,background:"transparent",border:"none",color:c.ac,fontSize:12,cursor:"pointer"},children:"Clear all"})]}),
    !hasAny?t(ES,{title:t("em",{children:"Start your first thread"}),subtitle:"A thread gathers entries and notes about one thing — a trip, a pregnancy, a car, a side gig — so you can see the whole story and its total in one place.",cta:"New thread",onCta:onNew})
    :shown.length===0?o("div",{className:"tc",style:{padding:"40px 16px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18},children:[
        t("div",{style:{fontSize:34,marginBottom:8},children:"🧵"}),
        t("div",{style:{fontSize:14,color:c.td,fontWeight:600,marginBottom:4},children:"No threads match"}),
        t("div",{style:{fontSize:12,color:c.tm,marginBottom:14},children:ql?"Nothing in names, notes or entries matches “"+q.trim()+"”.":"Try a different group or filter."}),
        t("button",{onClick:()=>{clearAll();sF(p=>({...p,group:"all"}))},className:"act95 tr",style:{padding:"10px 18px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13},children:"Show all threads"})]})
    :o(Fragment,{children:[
        pinned.length>0&&gSel!=="pinned"?sec("PINNED",pinned,sortBtn):null,
        sec(gSel==="pinned"?"PINNED":f.status==="archived"?"ARCHIVED":selGroup?String(selGroup.name).toUpperCase():gSel==="none"?"UNGROUPED":"THREADS",gSel==="pinned"?pinned:rest,(pinned.length>0&&gSel!=="pinned")?null:sortBtn)]}),
    hasAny&&f.status==="active"&&counts.archived>0&&t("button",{onClick:()=>sF(p=>({...p,status:"archived"})),className:"w100 act95 trt f ia jc",style:{gap:8,marginTop:4,padding:"11px 0",background:"transparent",border:"none",color:c.tm,fontSize:12.5,cursor:"pointer"},children:[t(ArchI,{size:14}),counts.archived+" archived thread"+(counts.archived===1?"":"s")]}),
    hasAny&&t("button",{onClick:onNew,className:"w100 act95 trt f ia jc",style:{gap:8,marginTop:10,padding:"13px 0",background:"transparent",border:`1px dashed ${c.brs}`,borderRadius:14,color:c.ac,fontSize:13.5,fontWeight:600,cursor:"pointer"},children:[t(Plus,{size:15,color:c.ac}),"New thread"]}),
    fOpen&&t(ThrHubFilterSht,{f,setF:sF,onClose:()=>sFOpen(false),counts}),
    act&&t(ThreadActionsSht,{threadId:act,data,persist,onClose:()=>sAct(null),onOpen,onEdit,onDelete}),
    grpMgr&&t(ThrGroupMgr,{data,persist,onClose:()=>sGrpMgr(false)}),
  ]});
}
const thrYmd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
// Sort, grouping and every entry filter for one thread, in one sheet.
function ThreadFilterSht({f,setF,data,entries,sortE,setSort,grpBy,setGrp,col,onClose}){
  const inp={width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",color:c.tx,fontSize:13.5,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"};
  const accOpts=[...(data.accounts||[]).map(a=>["acc:"+a.id,(a.emoji||"")+" "+a.name]),...(data.cards||[]).map(cd=>["card:"+cd.id,"💳 "+cd.name])];
  const catIds=[...new Set(entries.map(e=>e.category).filter(Boolean))];
  const hasInc=entries.some(e=>e.type==="income"),hasExp=entries.some(e=>e.type==="expense");
  const toggleCat=id=>setF(p=>({...p,cats:p.cats.includes(id)?p.cats.filter(x=>x!==id):[...p.cats,id]}));
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Filter & sort entries",null),
    thrLbl("SORT",true),
    o("div",{className:"f fw",style:{gap:6},children:[["new","Newest first"],["old","Oldest first"],["high","Highest amount"],["low","Lowest amount"]].map(([k,l])=>thrChip(sortE===k,l,()=>setSort(k),"s"+k,col))}),
    sortE!=="high"&&sortE!=="low"&&o(Fragment,{children:[thrLbl("GROUP BY"),o("div",{className:"f fw",style:{gap:6},children:[["day","Day"],["month","Month"]].map(([k,l])=>thrChip(grpBy===k,l,()=>setGrp(k),"g"+k,col))})]}),
    thrLbl("PERIOD"),
    o("div",{className:"f fw",style:{gap:6},children:[["all","All time"],["month","This month"],["30d","Last 30 days"],["custom","Custom"]].map(([k,l])=>thrChip(f.range===k,l,()=>setF(p=>({...p,range:k})),"r"+k,col))}),
    f.range==="custom"&&o("div",{className:"f ia",style:{gap:8,marginTop:8},children:[t("input",{type:"date","aria-label":"From",value:f.from,onChange:e=>setF(p=>({...p,from:e.target.value})),style:inp}),t("input",{type:"date","aria-label":"To",value:f.to,onChange:e=>setF(p=>({...p,to:e.target.value})),style:inp})]}),
    hasInc&&hasExp&&o(Fragment,{children:[thrLbl("TYPE"),o("div",{className:"f fw",style:{gap:6},children:[["all","Everything"],["expense","Expenses"],["income","Income"]].map(([k,l])=>thrChip((f.kind||"all")===k,l,()=>setF(p=>({...p,kind:k})),"k"+k,col))})]}),
    catIds.length>1&&o(Fragment,{children:[thrLbl("CATEGORY"),o("div",{className:"f fw",style:{gap:6},children:catIds.map(id=>{const k=co(id);return thrChip(f.cats.includes(id),(k.emoji||"")+" "+(k.label||id),()=>toggleCat(id),"c"+id,col)})})]}),
    thrLbl("ONLY ENTRIES"),
    o("div",{className:"f fw",style:{gap:6},children:[["","Any"],["photo","📷 With a photo / bill"],["reimb","↩️ Reimbursable"],["note","📝 With a note"],["lent","🤝 Lent / split"]].map(([k,l])=>thrChip((f.flag||"")===k,l,()=>setF(p=>({...p,flag:k})),"f"+k,col))}),
    thrLbl("PAID WITH"),
    o("select",{value:f.acct,onChange:e=>setF(p=>({...p,acct:e.target.value})),"aria-label":"Paid with",style:inp,children:[t("option",{key:"",value:"",children:"All accounts & cards"}),...accOpts.map(([v,l])=>t("option",{key:v,value:v,children:l}))]}),
    thrLbl("AMOUNT"),
    o("div",{className:"f ia",style:{gap:8},children:[t("input",{value:f.amin,inputMode:"decimal",placeholder:"Min",onChange:e=>setF(p=>({...p,amin:e.target.value.replace(/[^\d.]/g,"")})),style:inp}),t("input",{value:f.amax,inputMode:"decimal",placeholder:"Max",onChange:e=>setF(p=>({...p,amax:e.target.value.replace(/[^\d.]/g,"")})),style:inp})]}),
    thrLbl("TIME OF DAY"),
    o("div",{className:"f ia",style:{gap:8},children:[t("div",{className:"f1",children:t(TimeField,{value:f.tFrom,onChange:v=>setF(p=>({...p,tFrom:v}))})}),t("span",{style:{color:c.tm,fontSize:12},children:"to"}),t("div",{className:"f1",children:t(TimeField,{value:f.tTo,onChange:v=>setF(p=>({...p,tTo:v}))})})]}),
    (f.tFrom||f.tTo)&&t("div",{style:{fontSize:11,color:c.tm,marginTop:6},children:"Only entries that have a time are matched."}),
    o("div",{className:"f",style:{gap:10,marginTop:22},children:[lnBtn("Reset",()=>{setF(THREAD_F0);setSort("new");setGrp("day")}),lnBtn("Done",onClose,true)]}),
  ]})});
}
// Month-by-month trend, top merchants and how it was paid, for the entries on screen.
function ThreadInsights({entries,kind,cur,col,data,onMonth}){
  const val=e=>e.type==="expense"?netAmt(e):e.type==="income"?(e.amount||0):0;
  const months=useMemo(()=>{const m=new Map();for(const e of entries){if(e.type!=="expense"&&e.type!=="income")continue;const d=new Date(e.date),k=d.getFullYear()*12+d.getMonth();const x=m.get(k)||{k,y:d.getFullYear(),mo:d.getMonth(),out:0,inc:0,n:0};if(e.type==="expense")x.out+=netAmt(e);else x.inc+=(e.amount||0);x.n++;m.set(k,x)}
    if(!m.size)return[];const ks=[...m.keys()],lo=Math.min(...ks),hi=Math.max(...ks),out=[];for(let k=Math.max(lo,hi-11);k<=hi;k++)out.push(m.get(k)||{k,y:Math.floor(k/12),mo:k%12,out:0,inc:0,n:0});return out},[entries]);
  const showInc=kind!=="expense",showOut=kind!=="income";
  const peak=Math.max(1,...months.map(x=>Math.max(showOut?x.out:0,showInc?x.inc:0)));
  const active=months.filter(x=>x.n>0);
  const avg=active.length?active.reduce((a,x)=>a+(kind==="income"?x.inc:kind==="mixed"?x.inc-x.out:x.out),0)/active.length:0;
  const best=active.reduce((a,x)=>{const v=kind==="income"?x.inc:x.out;return !a||v>a.v?{x,v}:a},null);
  const mer=useMemo(()=>{const m={};for(const e of entries){if(e.type!=="expense"&&e.type!=="income")continue;const k=(e.merchant||e.payee||"").trim()||co(e.category).label;const x=m[k]||(m[k]={name:k,v:0,n:0,inc:e.type==="income"});x.v+=val(e);x.n++}return Object.values(m).sort((a,b)=>b.v-a.v).slice(0,6)},[entries]);
  const pay=useMemo(()=>{const m={};for(const e of entries){if(e.type!=="expense")continue;let k,lbl;if(e.cardId){const cd=(data.cards||[]).find(x=>x.id===e.cardId);k="c"+e.cardId;lbl="💳 "+(cd?cd.name:"Card")}else{const a=(data.accounts||[]).find(x=>x.id===e.accountId);k="a"+(e.accountId||"");lbl=a?((a.emoji||"🏦")+" "+a.name):"—"}const x=m[k]||(m[k]={lbl,v:0,n:0});x.v+=netAmt(e);x.n++}return Object.values(m).sort((a,b)=>b.v-a.v).slice(0,5)},[entries,data.cards,data.accounts]);
  const card=(title,sub,children)=>o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:16,marginBottom:14,boxShadow:cardSh()},children:[o("div",{className:"f ib jb",style:{marginBottom:12,gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:title}),sub&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.td},children:sub})]}),...children]});
  const barRow=(lbl,v,max,n,key,barC)=>o("div",{key,style:{marginTop:key?10:0},children:[o("div",{className:"f ia jb",style:{gap:8,marginBottom:5},children:[t("span",{className:"tru",style:{fontSize:12.5,color:c.td,minWidth:0},children:lbl}),o("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:c.tx,fontWeight:600,flexShrink:0},children:[fm(v,cur),t("span",{style:{color:c.tm,fontWeight:400,fontSize:10.5},children:" · "+n+"×"})]})]}),t("div",{style:{height:6,borderRadius:999,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:Math.max(2,Math.round(Math.abs(v)/Math.max(1,max)*100))+"%",height:"100%",borderRadius:999,background:barC||col}})})]});
  if(!months.length)return null;
  return o(Fragment,{children:[
    card("MONTH BY MONTH",(kind==="income"?"Avg received ":kind==="mixed"?"Avg net ":"Avg spent ")+(kind==="mixed"?thrSigned(avg,cur):fm(avg,cur))+" / mo",[
      o("div",{className:"f",style:{gap:4,alignItems:"flex-end",height:120},children:months.map(x=>{const h1=Math.round((x.out/peak)*92),h2=Math.round((x.inc/peak)*92);const isBest=best&&best.x.k===x.k;
        return o("button",{key:x.k,onClick:()=>x.n&&onMonth(x.y,x.mo),"aria-label":new Date(x.y,x.mo,1).toLocaleDateString("en-US",{month:"long",year:"numeric"}),className:"f1 f fc ia act95",style:{gap:4,justifyContent:"flex-end",height:"100%",background:"transparent",border:"none",padding:0,cursor:x.n?"pointer":"default",minWidth:0},children:[
          x.n>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:7.5,color:isBest?c.tx:c.tm,whiteSpace:"nowrap"},children:fs(kind==="income"?x.inc:x.out||x.inc,cur)}),
          o("div",{className:"f",style:{gap:2,alignItems:"flex-end",width:"100%",justifyContent:"center"},children:[
            showOut&&t("div",{style:{width:showInc?"42%":"70%",maxWidth:18,height:Math.max(2,h1),borderRadius:4,background:x.out>0?(isBest&&kind!=="income"?col:col+"99"):c.sf2}}),
            showInc&&t("div",{style:{width:showOut?"42%":"70%",maxWidth:18,height:Math.max(2,h2),borderRadius:4,background:x.inc>0?c.mt:c.sf2}})]}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm},children:new Date(x.y,x.mo,1).toLocaleDateString("en-US",{month:"short"})})]})})}),
      kind==="mixed"&&o("div",{className:"f ia",style:{gap:14,marginTop:10,fontSize:11,color:c.tm},children:[o("span",{className:"f ia",style:{gap:5},children:[thrDot(col),"Spent"]}),o("span",{className:"f ia",style:{gap:5},children:[thrDot(c.mt),"Received"]})]}),
      t("div",{style:{fontSize:11,color:c.tm,marginTop:10},children:(best?"Biggest month: "+new Date(best.x.y,best.x.mo,1).toLocaleDateString("en-US",{month:"long"})+" · "+fm(best.v,cur)+". ":"")+"Tap a month to see its entries."})]),
    mer.length>0&&card(kind==="income"?"TOP SOURCES":"TOP MERCHANTS",null,mer.map((x,i)=>barRow(x.name,x.v,mer[0].v,x.n,i,x.inc?c.mt:col))),
    pay.length>1&&card("PAID WITH",null,pay.map((x,i)=>barRow(x.lbl,x.v,pay[0].v,x.n,i))),
  ]});
}
function ThreadDetail({data,persist,threadId,onClose,onEdit,onDelete,onSelectExpense,onAddNote,onUpdateNote,onDeleteNote,onSetNotes,onSnapshotNow,onBulkEdit}){
  const th=(data.threads||[]).find(x=>x.id===threadId);
  const[delConfirm,sDelConfirm]=useState(false);
  const[editId,sEditId]=useState(null);
  const[replyTo,sReplyTo]=useState(null);
  const[delNote,sDelNote]=useState(null);
  const[reorder,sReorder]=useState(false);
  const[gallery,sGallery]=useState(null);
  const[tf,sTf]=useState(THREAD_F0);
  const[notesOpen,sNotesOpen]=useState(false);
  const[sel,sSel]=useState(()=>new Set());
  const[bulk,sBulk]=useState(null),[askOpen,sAskOpen]=useState(false);
  const lpRef=useRef({timer:null,fired:false});
  useEffect(()=>{if(!sel.size)return;document.body.classList.add("sel-open");return()=>document.body.classList.remove("sel-open")},[sel.size>0]);
  const[dragId,sDragId]=useState(null),[overIdx,sOverIdx]=useState(null);
  const dragRef=useRef({active:false});
  const editorRef=useRef(null);
  const[tab,sTab]=useState(()=>{const t0=(data.threads||[]).find(x=>x.id===threadId);const hasE=(data.expenses||[]).some(e=>e.threadId===threadId);return t0&&!hasE&&((t0.notes||[]).length||t0.system===MSNAP_SYS)?"notes":"entries"});
  const[sortE,sSortE]=useState("new"),[grpBy,sGrpBy]=useState("day");
  const[fSheet,sFSheet]=useState(false),[moreOpen,sMoreOpen]=useState(false);
  if(!th)return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[t(SH,{title:t("em",{children:"Thread"}),onBack:onClose}),t(ES,{title:t("em",{children:"Thread not found"}),subtitle:"It may have been deleted."})]});
  const currency=data.currency;
  const entries=(data.expenses||[]).filter(e=>e.threadId===threadId).sort((a,b)=>b.date-a.date);
  const shownEntries=entries.filter(e=>thrMatch(e,tf,false,data));
  const notes=th.notes||[];
  const isSnapThread=th.system===MSNAP_SYS;
  const col=thrColor(th,data),grp=thrGroupOf(th,data);
  const ts=thrStats(entries),kind=ts.kind;
  // Headline: spent / received / net. The budget measures spending, except in an income-only thread where it is a target.
  const total=kind==="income"?ts.earned:kind==="mixed"?ts.net:ts.gross;  // expense-only: the sum of the entries; the budget below still measures what you bear (ts.spent)
  const gauge=kind==="income"?ts.earned:ts.spent;
  const selRows=entries.filter(e=>sel.has(e.id)),selExp=selRows.filter(e=>e.type==="expense"),selInc=selRows.filter(e=>e.type==="income"),selSpent=selExp.reduce((a,e)=>a+(e.amount||0),0),selEarned=selInc.reduce((a,e)=>a+(e.amount||0),0);
  const pct=th.budget?Math.max(0,Math.min(100,(gauge/th.budget)*100)):null;
  const over=th.budget&&kind!=="income"&&gauge>th.budget;
  const hit=th.budget&&kind==="income"&&gauge>=th.budget;
  const barCol=over?c.ro:hit?c.mt:col;
  // Thread colours are soft pastels, so the headline stays in text colour unless it is over budget.
  const headCol=kind==="income"?c.mt:kind==="mixed"?(ts.net<0?c.ro:c.mt):over?c.ro:c.tx;
  const totalCount=entries.length+notes.length;
  const rows=thnFlat(notes);
  const openPhoto=(photos,idx)=>sGallery({photos,idx});
  const dropAt=()=>{const{id,list,lastOver}=dragRef.current;dragRef.current={active:false};sDragId(null);sOverIdx(null);
    if(!id||lastOver==null||!list)return;
    const prev=lastOver>0?list[lastOver-1]:null;
    if(prev&&prev.n.id===id)return;
    onSetNotes(threadId,thnMove(notes,id,prev?(prev.n.parentId||null):null,prev?prev.n.id:null))};
  // In reorder mode the dragged node's own subtree is excluded, so it can never be
  // dropped inside itself.
  const reorderList=(()=>{if(!dragId)return rows;const sub=new Set(thnSubtreeIds(notes,dragId));return rows.filter(r=>!sub.has(r.n.id))})();
  const noteRow=({n,depth})=>{
    const kids=thnKids(notes,n.id);
    const editing=editId===n.id;
    return o("div",{key:n.id,style:{paddingLeft:depth*16,borderTop:`1px solid ${c.brs}`},children:[
      o("div",{className:"f",style:{gap:n.snap&&!kids.length?4:8,padding:"11px 13px 11px "+(depth?10:13)+"px",borderLeft:depth?`1px solid ${c.brs}`:"none"},children:[
        (n.snap&&!kids.length)?null:t("button",{onClick:()=>kids.length&&onUpdateNote(threadId,n.id,{collapsed:!n.collapsed}),"aria-label":kids.length?(n.collapsed?"Expand":"Collapse"):"",
          style:{width:18,height:18,marginTop:1,flexShrink:0,background:"transparent",border:"none",padding:0,display:"flex",alignItems:"center",justifyContent:"center",color:kids.length?c.td:c.tm,cursor:kids.length?"pointer":"default"},
          children:kids.length?t(CR,{size:13,style:{transform:n.collapsed?"none":"rotate(90deg)",transition:"transform 150ms"}}):t("span",{style:{fontSize:16,lineHeight:1,opacity:.5},children:"·"})}),
        editing
          ?t("div",{className:"f1 minw0",children:t(ThnEditor,{ref:editorRef,initText:n.text||"",initPhotos:n.photos||[],initFiles:n.files||[],submitLabel:"Save",autoFocus:true,placeholder:"Edit this note…",hideSaveRow:true,
              onSubmit:v=>{onUpdateNote(threadId,n.id,{text:v.text,photos:v.photos,files:v.files,updatedAt:Date.now()});sEditId(null)},onCancel:()=>sEditId(null)})})
          :o("div",{className:"f1 minw0",children:[
              n.snap?t(ThnSnapCard,{snap:n.snap})
                :n.text?t("div",{style:{fontSize:13,color:c.tx,lineHeight:1.5,whiteSpace:"pre-wrap",wordBreak:"break-word"},children:thnInline(n.text)})
                :t("div",{style:{fontSize:12.5,color:c.tm,fontStyle:"italic"},children:"(attachment only)"}),
              t(ThnAtts,{photos:n.photos,files:n.files,onOpenPhoto:openPhoto}),
              o("div",{className:"f ia fw",style:{gap:10,marginTop:6},children:[
                o("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm},children:[agoStr(n.createdAt),n.updatedAt?" · edited":""]}),
                n.collapsed&&kids.length>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.ac},children:kids.length+(kids.length===1?" reply hidden":" replies hidden")}),
              ]}),
              replyTo===n.id&&t("div",{style:{marginTop:9},children:t(ThnEditor,{placeholder:"Add a note under this one…",submitLabel:"Add",autoFocus:true,
                onSubmit:v=>{onAddNote(threadId,{...v,parentId:n.id});if(n.collapsed)onUpdateNote(threadId,n.id,{collapsed:false});sReplyTo(null)},onCancel:()=>sReplyTo(null)})}),
            ]}),
        editing
          ?o("div",{className:"f",style:{gap:1,flexShrink:0,alignSelf:"flex-start"},children:[
              t("button",{onClick:()=>editorRef.current&&editorRef.current.submit(),title:"Save","aria-label":"Save note",className:"act90 trt",style:{padding:5,background:"transparent",border:"none",color:c.ac,cursor:"pointer"},children:t(Check,{size:14})}),
              t("button",{onClick:()=>sEditId(null),title:"Cancel","aria-label":"Cancel edit",className:"act90 trt",style:{padding:5,background:"transparent",border:"none",color:c.tm,cursor:"pointer"},children:t(X,{size:14})}),
            ]})
          :o("div",{className:"f",style:{gap:1,flexShrink:0,alignSelf:"flex-start"},children:[
          depth<THN_MAX_DEPTH-1&&t("button",{onClick:()=>{sReplyTo(x=>x===n.id?null:n.id);sEditId(null)},title:"Add a note under this one","aria-label":"Add a sub-note",className:"act90 trt",style:{padding:5,background:"transparent",border:"none",color:replyTo===n.id?c.ac:c.tm,cursor:"pointer"},children:t(Plus,{size:14})}),
          t("button",{onClick:()=>{sEditId(n.id);sReplyTo(null)},title:"Edit","aria-label":"Edit note",className:"act90 trt",style:{padding:5,background:"transparent",border:"none",color:c.tm,cursor:"pointer"},children:t(Pencil,{size:13})}),
          t("button",{onClick:()=>sDelNote(n),title:"Delete","aria-label":"Delete note",className:"act90 trt",style:{padding:5,background:"transparent",border:"none",color:c.tm,cursor:"pointer"},children:t(X,{size:14})}),
        ]}),
      ]}),
    ]})};
  const selMode=sel.size>0;
  const sortedShown=sortE==="old"?[...shownEntries].sort((a,b)=>a.date-b.date):sortE==="high"?[...shownEntries].sort((a,b)=>(b.amount||0)-(a.amount||0)):sortE==="low"?[...shownEntries].sort((a,b)=>(a.amount||0)-(b.amount||0)):shownEntries;
  const dayGroups=(()=>{const add=(g,e)=>{g.items.push(e);if(e.type==="expense")g.total-=(e.amount||0);else if(e.type==="income")g.total+=e.amount};
    if(sortE==="high"||sortE==="low"){const g={key:"amt",label:sortE==="high"?"HIGHEST FIRST":"LOWEST FIRST",items:[],total:0};sortedShown.forEach(e=>add(g,e));return g.items.length?[g]:[]}
    const m=new Map();sortedShown.forEach(e=>{const d=new Date(e.date),k=grpBy==="month"?d.getFullYear()+"-"+d.getMonth():d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate();if(!m.has(k))m.set(k,{key:k,label:grpBy==="month"?d.toLocaleDateString("en-US",{month:"long",year:"numeric"}).toUpperCase():rd(e.date),items:[],total:0});add(m.get(k),e)});return[...m.values()]})();
  const monStart=ps(new Date(),data.monthStartDay||1);
  const monEnts=entries.filter(e=>e.date>=monStart);
  const monVal=kind==="income"?monEnts.filter(e=>e.type==="income").reduce((a,e)=>a+(e.amount||0),0):kind==="mixed"?monEnts.reduce((a,e)=>a+(e.type==="income"?(e.amount||0):e.type==="expense"?-netAmt(e):0),0):monEnts.filter(e=>e.type==="expense").reduce((a,e)=>a+(e.amount||0),0);
  const firstTs=entries.length?entries[entries.length-1].date:null;
  const spanMonths=firstTs?Math.max(1,(new Date().getFullYear()-new Date(firstTs).getFullYear())*12+new Date().getMonth()-new Date(firstTs).getMonth()+1):1;
  const lastTs=Math.max(entries.length?entries[0].date:0,...notes.map(n=>n.createdAt||0),0)||null;
  const mini=(k,v,col2)=>o("div",{key:k,className:"f1 minw0",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"8px 10px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.9},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:col2||c.tx,marginTop:3},children:v})]});
  const tabBtn=(k,l,n)=>{const on=tab===k;return o("button",{key:k,role:"tab","aria-selected":on,onClick:()=>sTab(k),className:"f1 act95 tr",style:{padding:"9px 0",borderRadius:10,border:"none",background:on?c.sfg:"transparent",boxShadow:on?cardSh():"none",color:on?c.tx:c.tm,fontSize:13,fontWeight:on?600:500,cursor:"pointer"},children:[l,n>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:on?col:c.tm,marginLeft:5},children:n})]})};
  const nF=thrActive(tf);
  const sortLbl={new:"⇅ Newest",old:"⇅ Oldest",high:"⇅ Highest",low:"⇅ Lowest"}[sortE];
  // Day totals are signed (income − expenses); an expense-only thread shows them as plain positive spending.
  const dayTot=g=>kind==="expense"?fm(-g.total,currency):kind==="income"?fm(g.total,currency):thrSigned(g.total,currency);
  const toggleMany=(ids,on)=>sSel(prev=>{const n=new Set(prev);ids.forEach(id=>on?n.add(id):n.delete(id));return n});
  const rowDown=e=>{lpRef.current.fired=false;clearTimeout(lpRef.current.timer);if(selMode)return;lpRef.current.timer=setTimeout(()=>{lpRef.current.fired=true;try{navigator.vibrate&&navigator.vibrate(12)}catch{}toggleMany([e.id],true)},450)};
  const rowCancel=()=>clearTimeout(lpRef.current.timer);
  const rowClick=e=>{if(lpRef.current.fired){lpRef.current.fired=false;return}if(selMode)toggleMany([e.id],!sel.has(e.id));else onSelectExpense(e)};
  return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Thread"}),onBack:onClose,right:o("div",{className:"f",style:{gap:2},children:[
      persist&&t("button",{onClick:()=>persist({threads:(data.threads||[]).map(x=>x.id===threadId?{...x,pinned:!x.pinned}:x)}),"aria-label":th.pinned?"Unpin thread":"Pin thread",title:th.pinned?"Unpin":"Pin to top",className:"act90 trt",style:{padding:8,background:"transparent",border:"none",color:th.pinned?col:c.tm,display:"flex"},children:t(PinI,{size:17,color:th.pinned?col:c.tm})}),
      t("button",{onClick:()=>onEdit(th),"aria-label":"Edit thread",className:"act90 trt",style:{padding:8,background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(Pencil,{size:16})}),
      t("button",{onClick:()=>persist?sMoreOpen(true):sDelConfirm(true),"aria-label":"More thread actions",className:"act90 trt",style:{padding:8,background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(MoreH,{size:18})})]})}),
    selMode&&o("div",{key:"seltot",style:{position:"sticky",top:0,zIndex:20,margin:"0 0 10px",padding:"10px 14px",background:c.sfg,border:`1px solid ${c.ac}`,borderRadius:14,boxShadow:"0 6px 18px rgba(0,0,0,.18)"},children:[
      o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{style:{fontSize:12,color:c.td},children:"Selected · "+sel.size}),t("span",{style:{fontFamily:'var(--nf)',fontSize:20,fontWeight:600,color:selInc.length&&selExp.length?(selEarned-selSpent<0?c.ro:c.mt):selInc.length?c.mt:c.tx},children:selInc.length&&selExp.length?thrSigned(selEarned-selSpent,currency):fm(selInc.length?selEarned:selSpent,currency)})]}),
      selInc.length>0&&selExp.length>0&&o("div",{className:"f",style:{gap:16,marginTop:4,fontSize:11.5},children:[o("span",{style:{color:c.mt},children:["Income ",fm(selEarned,currency)]}),o("span",{style:{color:c.td},children:["Spent ",fm(selSpent,currency)]})]})]}),
    o("div",{style:{position:"relative",overflow:"hidden",background:`linear-gradient(145deg,${col}2e 0%,${c.sfg} 60%)`,borderRadius:22,border:`1px solid ${col}44`,padding:18,marginBottom:14,boxShadow:cardSh()},children:[
      t("div",{"aria-hidden":true,style:{position:"absolute",right:-50,top:-60,width:170,height:170,borderRadius:999,background:col,opacity:.09,pointerEvents:"none"}}),
      o("div",{className:"f",style:{gap:12,marginBottom:16,position:"relative",alignItems:"flex-start"},children:[
        t("div",{style:{width:52,height:52,borderRadius:16,background:col+"26",border:`1px solid ${col}55`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0},children:th.emoji||"🧵"}),
        o("div",{className:"minw0 f1",children:[
          t("div",{style:{fontFamily:c.hf,fontSize:21,fontWeight:600,color:c.tx,letterSpacing:-.2,lineHeight:1.2,wordBreak:"break-word"},children:th.name}),
          o("div",{className:"f ia fw",style:{gap:6,marginTop:6},children:[
            grp&&o("span",{className:"f ia",style:{gap:5,fontSize:11,color:c.td,padding:"2px 9px",borderRadius:999,background:grp.color+"1f",border:`1px solid ${grp.color}44`},children:[thrDot(grp.color,6),grp.name]}),
            th.pinned&&o("span",{className:"f ia",style:{gap:4,fontSize:11,color:c.td},children:[t(PinI,{size:11,color:col}),"Pinned"]}),
            th.archived&&t("span",{style:{fontSize:11,color:c.tm},children:"Archived"}),
            t("span",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm},children:`${entries.length} entr${entries.length===1?"y":"ies"} · ${notes.length} note${notes.length===1?"":"s"}`})]})]}),
        t("button",{onClick:()=>sAskOpen(true),"aria-label":"Ask about this thread",className:"act95 trt",style:{flexShrink:0,display:"flex",alignItems:"center",gap:6,padding:"7px 12px",background:c.sfg,border:`1px solid ${col}55`,borderRadius:999,color:c.tx,fontSize:12,cursor:"pointer"},children:"✨ Ask"})]}),
      !(isSnapThread&&!entries.length)&&kind!=="expense"&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:2},children:kind==="income"?"TOTAL RECEIVED":"NET · INCOME − EXPENSES"}),
      !(isSnapThread&&!entries.length)&&o("div",{className:"f ib jb",style:{marginBottom:th.budget?6:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:28,fontWeight:300,color:headCol,letterSpacing:-1},children:kind==="mixed"?thrSigned(total,currency):fm(total,currency)}),th.budget&&t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:over?c.ro:hit?c.mt:c.td},children:pct.toFixed(0)+"%"})]}),
      kind==="expense"&&ts.back>0&&t("div",{style:{fontSize:12,color:c.mt,marginBottom:th.budget?10:0,marginTop:2},children:"Reimbursed / lent back −"+fm(ts.back,currency)+" · you bear "+fm(ts.spent,currency)}),
      ts.other>0&&t("div",{style:{fontSize:11,color:c.tm,marginBottom:6,marginTop:2},children:ts.other+" transfer / savings entr"+(ts.other===1?"y":"ies")+" tagged here, not counted in the total"}),
      kind==="mixed"&&o("div",{className:"f",style:{gap:16,marginBottom:th.budget?10:0,fontSize:12},children:[o("span",{style:{color:c.mt},children:["Income ",t("b",{style:{fontFamily:'var(--nf)',fontWeight:600},children:fm(ts.earned,currency)})]}),o("span",{style:{color:c.td},children:["Spent ",t("b",{style:{fontFamily:'var(--nf)',fontWeight:600},children:fm(ts.spent,currency)})]})]}),
      th.budget&&t("div",{style:{height:8,background:c.sf2,borderRadius:999,overflow:"hidden",marginBottom:8},children:t("div",{style:{width:pct+"%",height:"100%",background:`linear-gradient(90deg,${barCol} 0%,${barCol}cc 100%)`,transition:"width 600ms cubic-bezier(0.2,0.9,0.2,1)"}})}),
      th.budget&&t("div",{style:{fontSize:11,color:c.tm,fontFamily:'var(--nf)',letterSpacing:.3},children:kind==="income"?(gauge>th.budget?`${fm(gauge-th.budget,currency)} ABOVE TARGET OF ${fm(th.budget,currency)}`:hit?`TARGET OF ${fm(th.budget,currency)} REACHED`:`${fm(th.budget-gauge,currency)} TO GO OF ${fm(th.budget,currency)} TARGET`):over?`${fm(gauge-th.budget,currency)} OVER BUDGET`:`${fm(th.budget-gauge,currency)} LEFT OF ${fm(th.budget,currency)}`+(kind==="mixed"?" · SPENDING":"")}),
      entries.length>0&&o("div",{className:"f",style:{gap:8,marginTop:14},children:[
        mini("THIS MONTH",kind==="mixed"?thrSigned(monVal,currency):fm(monVal,currency),kind==="income"&&monVal>0?c.mt:null),
        mini("AVG / MONTH",kind==="mixed"?thrSigned(total/spanMonths,currency):fm(total/spanMonths,currency)),
        mini("LAST ACTIVITY",lastTs?agoStr(lastTs):"—")]}),
    ]}),
    o("div",{role:"tablist",className:"f",style:{position:"sticky",top:selMode?62:0,zIndex:15,gap:4,padding:4,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:14,marginBottom:14},children:[tabBtn("entries","Entries",entries.length),tabBtn("notes","Notes",notes.length),tabBtn("insights","Insights",0)]}),
    tab==="notes"&&o(Fragment,{children:[
    o("div",{className:"f ia jb",style:{marginBottom:10,gap:8},children:[
      o("div",{className:"f ia",style:{gap:7,minWidth:0},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"NOTES"}),
        notes.length>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:"· "+notes.length})]}),
      o("div",{className:"f ia",style:{gap:6,flexShrink:0},children:[
        isSnapThread&&onSnapshotNow&&!reorder&&t("button",{onClick:()=>{const r=onSnapshotNow(threadId);if(r&&r.msg)alert(r.msg)},title:"Capture this month now",className:"act90 trt",style:{padding:"5px 10px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,color:c.td,fontSize:11,cursor:"pointer"},children:"📸 Snapshot now"}),
        notes.length>1&&t("button",{onClick:()=>{sReorder(r=>!r);sEditId(null);sReplyTo(null)},title:reorder?"Done reordering":"Reorder notes","aria-label":"Reorder notes",className:"act90 trt",style:{width:32,height:32,borderRadius:9,background:reorder?c.ac+"20":"transparent",color:reorder?c.ac:c.tm,border:reorder?`1px solid ${c.ac}40`:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"},children:t(ArrowUpDown,{size:14})}),
      ]}),
    ]}),
    reorder
      ?o("div",{style:{marginBottom:20},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.ac,letterSpacing:.5,marginBottom:10,padding:"8px 11px",background:c.ac+"12",borderRadius:10,border:`1px solid ${c.ac}30`},children:"Drag the grip to move a note (it lands under the note above it). Use ⇤ and ⇥ to change its level."}),
          t("div",{style:{display:"flex",flexDirection:"column",gap:6},
            onPointerDown:ev=>{const g=ev.target.closest("[data-grip-id]");if(!g)return;ev.currentTarget.setPointerCapture(ev.pointerId);const id=g.getAttribute("data-grip-id");const sub=new Set(thnSubtreeIds(notes,id));const list=rows.filter(r=>!sub.has(r.n.id));const at=rows.findIndex(r=>r.n.id===id);dragRef.current={active:true,id,list,lastOver:Math.max(0,Math.min(at,list.length))};sDragId(id);sOverIdx(dragRef.current.lastOver)},
            onPointerMove:ev=>{if(!dragRef.current.active)return;const its=ev.currentTarget.querySelectorAll("[data-row-idx]");let k=its.length;for(let j=0;j<its.length;j++){const r=its[j].getBoundingClientRect();if(ev.clientY<r.top+r.height/2){k=j;break}}
              if(dragRef.current.lastOver!==k){dragRef.current.lastOver=k;sOverIdx(k)}},
            onPointerUp:dropAt,onPointerCancel:()=>{dragRef.current={active:false};sDragId(null);sOverIdx(null)},
            children:reorderList.map((r,i)=>o("div",{key:r.n.id,"data-row-idx":i,style:{marginLeft:r.depth*16},children:[
              overIdx===i&&t("div",{style:{height:2,background:c.ac,borderRadius:2,marginBottom:4}}),
              o("div",{className:"f ia",style:{gap:8,background:dragId===r.n.id?c.ac+"14":c.sfg,border:`1px solid ${dragId===r.n.id?c.ac:c.brs}`,borderRadius:11,padding:"9px 10px",opacity:dragId===r.n.id?.6:1,transition:"background .15s,border-color .15s"},children:[
                t("div",{"data-grip-id":r.n.id,style:{color:c.td,cursor:"grab",touchAction:"none",padding:"2px 3px",flexShrink:0},children:t(GripV,{size:16})}),
                t("div",{className:"f1 minw0 tru",style:{fontSize:12.5,color:c.tx},children:(r.n.snap?r.n.snap.label+" snapshot":(r.n.text||"").split("\n")[0])||"(attachment only)"}),
                thnAtt(r.n).length>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,flexShrink:0},children:"📎"+thnAtt(r.n).length}),
                t("button",{onClick:()=>onSetNotes(threadId,thnOutdent(notes,r.n.id)),disabled:!r.n.parentId,title:"Move out one level","aria-label":"Outdent",style:{width:28,height:28,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,color:r.n.parentId?c.td:c.tm,opacity:r.n.parentId?1:.4,flexShrink:0,cursor:r.n.parentId?"pointer":"default",fontSize:13},children:"⇤"}),
                t("button",{onClick:()=>onSetNotes(threadId,thnIndent(notes,r.n.id)),title:"Make it a sub-note","aria-label":"Indent",style:{width:28,height:28,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,color:c.td,flexShrink:0,cursor:"pointer",fontSize:13},children:"⇥"}),
              ]}),
              i===reorderList.length-1&&overIdx===reorderList.length&&t("div",{style:{height:2,background:c.ac,borderRadius:2,marginTop:4}}),
            ]}))}),
        ]})
      :o(Fragment,{children:[
          t("div",{style:{marginBottom:12},children:t(ThnEditor,{placeholder:"Jot something down…  (Enter for a new line)",submitLabel:"Add",onSubmit:v=>onAddNote(threadId,{...v,parentId:null})})}),
          notes.length===0
            ?t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",padding:"8px 0 20px",lineHeight:1.5},children:"No notes yet — jot down appointments, reminders, or anything worth remembering. Attach photos or files, and use + on a note to nest sub-notes under it."})
            :t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden",marginBottom:20},children:rows.map(noteRow)}),
        ]}),
    ]}),
    tab==="insights"&&(entries.length===0?t(ES,{title:t("em",{children:"No insights yet"}),subtitle:"Add entries to this thread to see where the money goes, month by month."}):o(Fragment,{children:[
      nF>0&&o("div",{className:"f ia jb",style:{gap:8,marginBottom:12,padding:"9px 12px",background:col+"14",border:`1px solid ${col}44`,borderRadius:12},children:[t("span",{style:{fontSize:12,color:c.td},children:"Filtered · "+shownEntries.length+" of "+entries.length+" entries"}),t("button",{onClick:()=>sTf(THREAD_F0),style:{background:"transparent",border:"none",color:c.ac,fontSize:12,cursor:"pointer"},children:"Clear"})]}),
      t(ThreadSummary,{entries,f:tf,setF:sTf,data}),
      t(ThreadInsights,{entries:shownEntries,kind,cur:currency,col,data,onMonth:(y,m)=>{sTf(p=>({...p,range:"custom",from:thrYmd(new Date(y,m,1)),to:thrYmd(new Date(y,m+1,0))}));sSortE("new");sTab("entries")}})]})),
    tab==="entries"&&o(Fragment,{children:[
      entries.length>0&&o("div",{className:"f ia",style:{gap:8,marginBottom:10},children:[
        o("div",{className:"f1 f ia",style:{gap:8,minWidth:0,background:c.sfg,border:`1px solid ${tf.q?col+"99":c.brs}`,borderRadius:13,padding:"10px 12px"},children:[t(Srch,{size:15,color:tf.q?col:c.tm}),t("input",{value:tf.q,onChange:e=>sTf(p=>({...p,q:e.target.value})),placeholder:"Search merchant, note, category…","aria-label":"Search entries",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13.5,fontFamily:'var(--tf)'}}),tf.q&&t("button",{onClick:()=>sTf(p=>({...p,q:""})),"aria-label":"Clear search",style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:0},children:t(X,{size:14})})]}),
        o("button",{onClick:()=>sFSheet(true),"aria-label":"Filter entries",className:"act90 trt",style:{position:"relative",width:44,height:44,borderRadius:13,background:nF?col+"22":c.sfg,border:`1px solid ${nF?col:c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,cursor:"pointer"},children:[t(FunnelI,{size:16,color:nF?col:c.tx}),nF>0&&t("span",{style:{position:"absolute",top:-5,right:-5,minWidth:18,height:18,borderRadius:999,background:col,color:fgOn(col),fontFamily:'var(--nf)',fontSize:10,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 4px"},children:nF})]})]}),
      entries.length>0&&o("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:2,marginBottom:12},children:[
        ...[["all","All time"],["month","This month"],["30d","30 days"],["custom","Custom…"]].map(([k,l])=>thrChip(tf.range===k,l,()=>{sTf(p=>({...p,range:k}));if(k==="custom")sFSheet(true)},"r"+k,col)),
        t("span",{key:"sep",style:{width:1,alignSelf:"stretch",background:c.brs,flexShrink:0,margin:"4px 2px"}}),
        thrChip(sortE!=="new",sortLbl,()=>sFSheet(true),"sort",col),
        sortE!=="high"&&sortE!=="low"&&thrChip(grpBy==="month",grpBy==="month"?"▦ By month":"▦ By day",()=>sGrpBy(g=>g==="day"?"month":"day"),"grp",col)]}),
    t("div",{className:"f ia jb",style:{marginBottom:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:(kind==="income"?"INCOME":kind==="mixed"?"ENTRIES":"EXPENSES")+(nF?` · ${shownEntries.length} of ${entries.length}`:"")}),shownEntries.length>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td},children:(()=>{const s=shownEntries.reduce((a,e)=>a+(e.type==="income"?(e.amount||0):e.type==="expense"?-(e.amount||0):0),0);return kind==="expense"?fm(-s,currency):kind==="income"?fm(s,currency):thrSigned(s,currency)})()})]}),
    entries.length===0?t(ES,{title:t("em",{children:"No entries yet"}),subtitle:"Tag an expense or an income entry to this thread from its detail view, or use Add entries."}):shownEntries.length===0?t("div",{style:{padding:"24px 0",textAlign:"center",color:c.tm,fontSize:13},children:"No entries match these filters"}):o("div",{style:{display:"flex",flexDirection:"column",gap:12},children:dayGroups.map(g=>{const ids=g.items.map(e=>e.id),allOn=ids.every(id=>sel.has(id));return o("div",{key:g.key,style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:[
      o("div",{className:"f ia jb",style:{padding:"9px 14px",borderBottom:`1px solid ${c.brs}`,background:c.sf2},children:[
        o("button",{onClick:()=>toggleMany(ids,!allOn),className:"f ia act95 trt",style:{gap:8,background:"transparent",border:"none",color:"inherit",padding:0,cursor:"pointer"},children:[t("span",{style:{width:16,height:16,borderRadius:5,border:`1.5px solid ${allOn?c.ac:c.td}`,background:allOn?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:allOn&&t(Check,{size:11,color:"#0a0a0a"})}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td,letterSpacing:.5},children:g.label})]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm},children:dayTot(g)})]}),
      ...g.items.map((e,i)=>{const cat=co(e.category),on=sel.has(e.id);return o("button",{key:e.id,onClick:()=>rowClick(e),onPointerDown:()=>rowDown(e),onPointerUp:rowCancel,onPointerLeave:rowCancel,onPointerCancel:rowCancel,onContextMenu:ev=>ev.preventDefault(),className:"w100 f ia act99 trt",style:{padding:"12px 14px",borderBottom:i===g.items.length-1?"none":`1px solid ${c.brs}`,background:on?c.ac+"1a":"transparent",border:"none",color:"inherit",gap:12,textAlign:"left",WebkitUserSelect:"none",userSelect:"none",WebkitTouchCallout:"none"},children:[
        selMode?t("span",{style:{width:20,height:20,borderRadius:6,border:`1.5px solid ${on?c.ac:c.td}`,background:on?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:on&&t(Check,{size:13,color:"#0a0a0a"})}):t("span",{style:{fontSize:18,flexShrink:0},children:cat.emoji}),
        o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:13,fontWeight:500,color:c.tx},children:e.merchant||e.payee||e.note||cat.label}),t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm},children:rdt(e)})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,flexShrink:0,color:e.type==="income"?c.mt:c.tx},children:(e.type==="income"?"+":kind==="mixed"&&e.type==="expense"?"−":"")+fm(e.amount,e.currency||currency)})]})})]})})}),
    t("button",{onClick:()=>sBulk({k:"add"}),className:"w100 act95 trt",style:{marginTop:14,padding:"12px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13},children:"+ Add entries to this thread"}),
    ]}),
    selMode&&t("div",{style:{height:84}}),
    selMode&&createPortal(t("div",{style:{position:"fixed",left:0,right:0,bottom:0,zIndex:45,display:"flex",justifyContent:"center",zoom:"var(--fz)"},children:o("div",{style:{width:"100%",maxWidth:AW,background:c.sfg,borderTop:`1px solid ${c.br}`,boxShadow:"0 -8px 30px rgba(0,0,0,.45)",padding:"10px 12px calc(env(safe-area-inset-bottom,0px) + 10px)"},children:[
      o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontSize:13,color:c.tx,fontWeight:600},children:sel.size+" selected"}),o("div",{className:"f ia",style:{gap:12},children:[t("button",{onClick:()=>toggleMany(shownEntries.map(e=>e.id),sel.size<shownEntries.length),style:{background:"transparent",border:"none",color:c.ac,fontSize:12,cursor:"pointer"},children:sel.size<shownEntries.length?"Select all":"Clear"}),t("button",{onClick:()=>sSel(new Set()),style:{background:"transparent",border:"none",color:c.tm,fontSize:12,cursor:"pointer"},children:"Done"})]})]}),
      t("div",{style:{display:"flex",gap:8,overflowX:"auto"},children:[["category","🏷️ Category"],["pay","💳 Paid with"],["thread","🧵 Thread"],["date","📅 Date"],["merchant","🏪 Merchant"],["reimb","↩️ Reimbursable"],["nw","⚖️ Need/Want"],["cashback","💸 Cashback"],["note","📝 Note"],["amount","💰 Amount"],["type","↔ Type"],["currency","💱 Currency"]].map(([k,l])=>t("button",{key:k,onClick:()=>sBulk({k}),className:"act95 trt",style:{flexShrink:0,padding:"9px 13px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.tx,fontSize:12.5,whiteSpace:"nowrap",cursor:"pointer"},children:l}))})]})}),document.body),
    askOpen&&t(ThreadAssistant,{th,entries,cur:currency,onClose:()=>sAskOpen(false)}),
    bulk&&t(ThreadBulkSheet,{kind:bulk.k,data,threadId,ids:[...sel],onClose:()=>sBulk(null),onApply:(ids,patch)=>{onBulkEdit(ids,patch);const k=bulk.k;sBulk(null);if(k!=="add")sSel(new Set())}}),
    gallery&&t(GalleryViewer,{photos:gallery.photos,idx:gallery.idx,onClose:()=>sGallery(null),onNav:i=>sGallery(g=>g&&({...g,idx:i}))}),
    delNote&&(()=>{const kidCount=thnDesc(notes,delNote.id).length,attCount=thnSubtreeIds(notes,delNote.id).reduce((s,id)=>s+thnAtt(notes.find(x=>x.id===id)).length,0);
      return t(CSht,{onClose:()=>sDelNote(null),title:"Delete this note?",
        subtitle:[kidCount?`${kidCount} sub-note${kidCount===1?"":"s"} under it will go too`:"",attCount?`${attCount} attachment${attCount===1?"":"s"} will be removed`:""].filter(Boolean).join(" · ")||"This can't be undone.",
        onConfirm:()=>{onDeleteNote(threadId,delNote.id);sDelNote(null)},confirmLabel:"Delete"})})(),
    fSheet&&t(ThreadFilterSht,{f:tf,setF:sTf,data,entries,sortE,setSort:sSortE,grpBy,setGrp:sGrpBy,col,onClose:()=>sFSheet(false)}),
    moreOpen&&persist&&t(ThreadActionsSht,{threadId,data,persist,onClose:()=>sMoreOpen(false),onEdit,onDelete:()=>sDelConfirm(true)}),
    delConfirm&&t(CSht,{onClose:()=>sDelConfirm(false),title:"Delete this thread?",subtitle:"Entries stay in your expenses — they just won't be grouped under this thread anymore. Notes and their attachments are deleted.",onConfirm:()=>{onDelete(threadId);sDelConfirm(false)},confirmLabel:"Delete"}),
  ]})}
function BulkBar({data,onApply}){
  const sel=useBsel();const[sheet,sSheet]=useState(null);
  useEffect(()=>{if(!sel.size)return;document.body.classList.add("sel-open");return()=>document.body.classList.remove("sel-open")},[sel.size>0]);
  if(!sel.size)return null;
  return o(Fragment,{children:[
    createPortal(t("div",{style:{position:"fixed",left:0,right:0,bottom:0,zIndex:45,display:"flex",justifyContent:"center",zoom:"var(--fz)"},children:o("div",{style:{width:"100%",maxWidth:AW,background:c.sfg,borderTop:`1px solid ${c.br}`,boxShadow:"0 -8px 30px rgba(0,0,0,.45)",padding:"10px 12px calc(env(safe-area-inset-bottom,0px) + 10px)"},children:[
      o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontSize:13,color:c.tx,fontWeight:600},children:sel.size+" selected"}),t("button",{onClick:()=>bselSet([]),style:{background:"transparent",border:"none",color:c.ac,fontSize:12,cursor:"pointer"},children:"Done"})]}),
      t("div",{style:{display:"flex",gap:8,overflowX:"auto"},children:[["category","🏷️ Category"],["pay","💳 Paid with"],["thread","🧵 Thread"],["date","📅 Date"],["merchant","🏪 Merchant"],["reimb","↩️ Reimbursable"],["nw","⚖️ Need/Want"],["cashback","💸 Cashback"],["note","📝 Note"],["amount","💰 Amount"],["type","↔ Type"],["currency","💱 Currency"]].map(([k,l])=>t("button",{key:k,onClick:()=>sSheet(k),className:"act95 trt",style:{flexShrink:0,padding:"9px 13px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.tx,fontSize:12.5,whiteSpace:"nowrap",cursor:"pointer"},children:l}))})]})}),document.body),
    sheet&&t(ThreadBulkSheet,{kind:sheet,data,threadId:null,ids:[...sel],onClose:()=>sSheet(null),onApply:(ids,patch)=>{onApply(ids,patch);sSheet(null);bselSet([])}})
  ]});
}
function ThreadBulkSheet({kind,data,threadId,ids,onClose,onApply}){
  const[q,sQ]=useState(""),[cat,sCat]=useState(null),[date,sDate]=useState(lnYMD(Date.now())),[pick,sPick]=useState(()=>new Set()),[cbS,sCbS]=useState("pending"),[cbOnly,sCbOnly]=useState(false);
  const accs=data.accounts||[],cards=data.cards||[],threads=(data.threads||[]).filter(x=>x.id!==threadId&&x.system!==MSNAP_SYS);
  const row=(key,left,label,onClick,on)=>t("button",{key,onClick,className:"w100 f ia act99 trt",style:{padding:"12px 4px",gap:12,background:on?c.ac+"1a":"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,color:"inherit",textAlign:"left"},children:[t("span",{style:{fontSize:18,width:26,textAlign:"center"},children:left}),t("span",{className:"f1",style:{fontSize:14,color:c.tx},children:label}),on&&t(Check,{size:15,color:c.ac})]});
  const allInc=ids.length>0&&ids.every(i=>((data.expenses||[]).find(e=>e.id===i)||{}).type==='income');
  const n=ids.length,ttl=lnSheetTitle,cnt=`${n} entr${n===1?"y":"ies"}`;
  if(kind==="category"){
    const cc=cat?co(cat):null;
    return t(Sht,{onClose,children:o(Fragment,{children:[ttl(cc?cc.emoji+" "+cc.label:"Change category",cc?"Pick a subcategory (optional)":"Applies to "+cnt),
      !cc&&t("input",{key:"cq",autoFocus:true,value:q,onChange:e=>sQ(e.target.value),placeholder:"Search category or sub-category…",style:{...lnInp(),margin:"4px 0 8px",padding:"11px 13px",fontSize:14}}),
      ...(!cc?(allInc?ciAll():ceAll()).filter(x=>{const k=q.trim().toLowerCase();return!k||(x.label||"").toLowerCase().includes(k)||(co(x.id).subs||[]).some(sb=>String(sb).toLowerCase().includes(k))}).map(x=>row(x.id,x.emoji,x.label,()=>sCat(x.id),false)):[]),
      cc&&o(Fragment,{children:[row("_all","✅","Just the category",()=>onApply(ids,{category:cat,subcategory:null}),false),...(cc.subs||[]).map(sb=>row(sb,"·",sb,()=>onApply(ids,{category:cat,subcategory:sb}),false)),lnBtn("Back",()=>sCat(null),false,{marginTop:14,flex:"none",width:"100%"})]})]})});
  }
  if(kind==="pay")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Paid with","Applies to "+cnt),
    ...accs.map(a=>row("a"+a.id,a.emoji||"🏦",a.name,()=>onApply(ids,{accountId:a.id,cardId:null,payMode:"account"}),false)),
    ...cards.map(cd=>row("c"+cd.id,"💳",cd.name,()=>onApply(ids,{accountId:null,cardId:cd.id,payMode:"card"}),false)),
    !accs.length&&!cards.length&&t("div",{style:{color:c.tm,fontSize:13,padding:"10px 0"},children:"No accounts or cards yet."})]})});
  if(kind==="thread")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Move to thread","Moves "+cnt),
    row("none","🚫","No thread",()=>onApply(ids,{threadId:null}),false),...threads.map(x=>row(x.id,x.emoji||"🧵",x.name,()=>onApply(ids,{threadId:x.id}),false))]})});
  if(kind==="date")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Change date","Applies to "+cnt+" (time of day is kept)"),
    t("input",{type:"date",value:date,onChange:e=>sDate(e.target.value),style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Apply",()=>{const ts=lnFromYMD(date);if(!ts)return;onApply(ids,{__date:ts})},true)]})]})});
  if(kind==="merchant")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Change merchant","Applies to "+cnt),
    t("input",{value:q,autoFocus:true,onChange:e=>sQ(e.target.value),placeholder:"Merchant name",style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Apply",()=>{if(q.trim())onApply(ids,{merchant:q.trim()})},!!q.trim())]})]})});
  if(kind==="reimb"){
    const led=data.ledger||[],nm=q.trim(),hit=led.find(p=>(p.name||"").trim().toLowerCase()===nm.toLowerCase());
    return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Reimbursable","Applies to expenses only (income is skipped)"),
      row("flag","↩️","Mark reimbursable (no person)",()=>onApply(ids,{reimbursable:true}),false),
      row("clear","🚫","Not reimbursable",()=>onApply(ids,{reimbursable:false}),false),
      lnLbl("OR: SOMEONE WILL PAY ME BACK — ADDS A DIARY ENTRY PER EXPENSE"),
      t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Person's name",style:lnInp()}),
      led.length>0&&t("div",{className:"f",style:{gap:6,flexWrap:"wrap",marginTop:10},children:led.slice(0,24).map(p=>t("button",{key:p.id,onClick:()=>sQ(p.name),className:"act95 trt",style:{padding:"6px 12px",background:hit&&hit.id===p.id?c.ac+"26":c.sf2,border:`1px solid ${hit&&hit.id===p.id?c.ac:c.brs}`,borderRadius:999,color:c.tx,fontSize:12.5,cursor:"pointer"},children:p.name}))}),
      nm&&t("div",{style:{fontSize:11.5,color:c.tm,marginTop:8},children:hit?"Adds to "+hit.name+"'s existing diary page.":"Creates a new diary page for "+nm+"."}),
      o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Apply",()=>{if(!nm)return;onApply(ids,{reimbursable:true,__lend:hit?{personId:hit.id}:{newName:nm}})},!!nm,{opacity:nm?1:.5})]})]})});
  }
  if(kind==="cashback"){
    const exps=ids.map(i=>(data.expenses||[]).find(e=>e.id===i)).filter(Boolean),elig=exps.filter(e=>e.type==="expense"&&e.cardId),skipped=exps.length-elig.length,have=elig.filter(cbOn).length;
    const p=parseFloat(q),use=cbOnly?elig.filter(e=>!cbOn(e)):elig,total=p>0?use.reduce((a,e)=>a+cbAmt(e.amount,p),0):0;
    return t(Sht,{onClose,children:o(Fragment,{children:[ttl("💸 Cashback","Sets a % on card expenses — each rupee amount is worked out from its own amount"),
      lnLbl("CASHBACK %"),t("input",{value:q,autoFocus:true,inputMode:"decimal",placeholder:"e.g., 5",onChange:e=>sQ(cbPctClean(e.target.value)),style:lnInp()}),
      o("div",{className:"f fw",style:{gap:6,marginTop:10},children:[1,2,5,10].map(v=>cbChip(parseFloat(q)===v,v+"%",()=>sQ(String(v)),"q"+v))}),
      lnLbl("STATUS"),o("div",{className:"f",style:{gap:8},children:[cbChip(cbS==="pending","⏳ Pending",()=>sCbS("pending"),"p",c.gd),cbChip(cbS==="received","✓ Received",()=>sCbS("received"),"r",c.mt)]}),
      have>0&&o("div",{style:{marginTop:12},children:cbChip(cbOnly,"Only those without cashback",()=>sCbOnly(v=>!v),"o")}),
      o("div",{style:{background:c.sf2,borderRadius:12,padding:"11px 13px",marginTop:14,fontSize:12.5,color:c.td,lineHeight:1.55},children:[t("b",{style:{color:c.tx},children:use.length+" card expense"+(use.length===1?"":"s")}),p>0&&[" → ",t("b",{key:"t",style:{color:c.mt,fontFamily:'var(--nf)'},children:fm(total,data.currency)}),t("span",{key:"s",children:" cashback"})],skipped>0&&t("div",{style:{fontSize:11.5,color:c.gd,marginTop:4},children:skipped+" skipped — not paid by card"}),!cbOnly&&have>0&&p>0&&t("div",{style:{fontSize:11.5,color:c.gd,marginTop:4},children:have+" existing cashback figure"+(have===1?"":"s")+" will be replaced"})]}),
      o("div",{className:"f",style:{gap:10,marginTop:16},children:[lnBtn("Cancel",onClose),lnBtn("Apply",()=>{if(p>0&&use.length)onApply(ids,{__cashback:{pct:p,status:cbS,onlyMissing:cbOnly}})},true,{opacity:p>0&&use.length?1:.5})]}),
      have>0&&t("button",{onClick:()=>onApply(ids,{__cashback:{pct:null}}),className:"w100 act95 trt",style:{marginTop:10,padding:"10px 0",background:"transparent",border:"none",color:c.ro,fontSize:12.5},children:"Remove cashback from these"})]})});
  }
  if(kind==="nw")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Need or Want","Applies to "+cnt),
    row("need","🧱","Need",()=>onApply(ids,{needWant:"need"}),false),row("want","🎈","Want",()=>onApply(ids,{needWant:"want"}),false),row("auto","✨","Automatic (from category)",()=>onApply(ids,{needWant:null}),false)]})});
  if(kind==="note")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Note","Applies to "+cnt),
    t("input",{value:q,autoFocus:true,onChange:e=>sQ(e.target.value),placeholder:"Note text",style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Replace",()=>onApply(ids,{__note:{text:q,mode:"replace"}}),false),lnBtn("Append",()=>{if(q.trim())onApply(ids,{__note:{text:q,mode:"append"}})},true)]})]})});
  if(kind==="amount")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Amount","Sets the SAME amount on "+cnt),
    t("input",{value:q,autoFocus:true,inputMode:"decimal",onChange:e=>sQ(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0.00",style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Apply",()=>{const a=parseFloat(q);if(a>0)onApply(ids,{amount:a})},parseFloat(q)>0)]})]})});
  if(kind==="type")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Entry type","Applies to "+cnt+". Categories that don't fit become Other."),
    row("expense","🔴","Expense",()=>onApply(ids,{__type:"expense"}),false),row("income","💚","Income",()=>onApply(ids,{__type:"income"}),false)]})});
  if(kind==="currency")return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Currency","Applies to "+cnt+" (label only, no conversion)"),
    ...["INR","USD","EUR","GBP","AED","SGD","AUD","CAD"].map(cu=>row(cu,"💱",cu,()=>onApply(ids,{currency:cu}),false))]})});
  const cand=(data.expenses||[]).filter(e=>e.threadId!==threadId&&(e.type==="expense"||e.type==="income")).sort((a,b)=>b.date-a.date).filter(e=>{const s=q.trim().toLowerCase();return !s||((e.merchant||"")+" "+(e.note||"")+" "+co(e.category).label).toLowerCase().includes(s)}).slice(0,200);
  const groups=[];cand.forEach(e=>{const l=rd(e.date),g=groups[groups.length-1];if(g&&g.label===l)g.items.push(e);else groups.push({label:l,items:[e]})});
  const tog=ids2=>sPick(p=>{const m=new Set(p),all=ids2.every(i=>m.has(i));ids2.forEach(i=>all?m.delete(i):m.add(i));return m});
  return t(Sht,{onClose,children:o(Fragment,{children:[ttl("Add entries to thread","Tick any entries, or a whole day, then add them at once"),
    t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search merchant, note, category",style:lnInp()}),
    ...groups.map(g=>{const gi=g.items.map(e=>e.id),allOn=gi.every(i=>pick.has(i));return o("div",{key:g.label,children:[
      t("button",{onClick:()=>tog(gi),className:"w100 f ia act95 trt",style:{marginTop:12,padding:"6px 2px",gap:8,background:"transparent",border:"none",color:c.td,fontFamily:'var(--nf)',fontSize:11,letterSpacing:.5,textAlign:"left"},children:[t("span",{style:{width:16,height:16,borderRadius:5,border:`1.5px solid ${allOn?c.ac:c.td}`,background:allOn?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center"},children:allOn&&t(Check,{size:11,color:"#0a0a0a"})}),g.label]}),
      ...g.items.map(e=>row(e.id,co(e.category).emoji,(e.merchant||e.note||co(e.category).label)+" · "+fm(e.amount,e.currency||data.currency),()=>tog([e.id]),pick.has(e.id)))]})}),
    !groups.length&&t("div",{style:{color:c.tm,fontSize:13,padding:"14px 0"},children:"No other entries found."}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn(pick.size?"Add "+pick.size:"Add",()=>{if(pick.size)onApply([...pick],{threadId})},pick.size>0,{opacity:pick.size?1:.5})]})]})});
}
function NewThread({data,persist,editing,onSave,onCancel}){const iE=!!editing;const[gid,sGid]=useState(iE?(editing.groupId||null):null);const[tcol,sTcol]=useState(iE?(editing.color||null):null);const gObj=gid?thrGroups(data).find(g=>g.id===gid):null;const[n,sN]=useState(iE?editing.name:"");const[em,sEm]=useState(iE?(editing.emoji||"🧵"):"🧵");const[bg,sBg]=useState(iE&&editing.budget?String(editing.budget):"");const va=n.trim().length>0;
return o("div",{style:{padding:"8px 0 32px"},className:"st",children:[
  t(SH,{title:t("em",{children:iE?"Edit thread":"New thread"}),onBack:onCancel}),
  o("div",{style:{padding:"0 24px"},children:[
    o("div",{className:"f",style:{gap:12,marginBottom:16},children:[
      o("div",{style:{flexShrink:0},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"ICON"}),t("input",{value:em,onChange:e=>sEm(e.target.value.slice(0,2)),style:{width:56,height:56,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:0,color:c.tx,fontSize:26,outline:"none",fontFamily:'var(--tf)',textAlign:"center"}})]}),
      o("div",{style:{flex:1},children:[t(FI,{label:"Thread name",value:n,onChange:sN,placeholder:"e.g., Pregnancy, Car loan EMI, Freelance"})]}),
    ]}),
    o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"BUDGET / TARGET (OPTIONAL)"}),o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:18},children:data?.currency||"₹"}),t("input",{type:"text",inputMode:"decimal",value:bg,onChange:e=>sBg(e.target.value.replace(/[^\d.]/g,"")),placeholder:"No limit — just track",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:18,fontFamily:'var(--nf)',fontWeight:500}})]}),t("div",{style:{fontSize:11,color:c.tm,marginTop:6},children:"Caps spending for a spending thread. For an income-only thread it becomes a target to reach. Leave blank to just track."})]}),
    persist&&o("div",{style:{marginTop:20},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:8},children:"GROUP (OPTIONAL)"}),t(ThrGroupPick,{data,persist,value:gObj?gid:null,onChange:sGid})]}),
    o("div",{style:{marginTop:20},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:8},children:"COLOUR"}),t(ThrSwatches,{value:tcol,autoCol:(gObj&&gObj.color)||c.ac,autoLabel:gObj?"Group colour":"Automatic",onChange:sTcol})]}),
    t("button",{disabled:!va,onClick:()=>onSave({name:n.trim(),emoji:em||"🧵",budget:bg?parseFloat(bg):null,groupId:gObj?gid:null,color:tcol||null}),className:"w100 act98 tr",style:{marginTop:24,padding:"16px 0",background:va?c.ac:c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:va?(iE?"Save changes":"Create thread"):"Give it a name"}),
  ]}),
]})}


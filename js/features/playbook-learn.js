// === MONEY PLAYBOOK: chapters, money words and the fund notebook (screens) ===
const mgSmall=(x,more)=>t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.45,...more},children:x});
// A calculator with its live answer, as one row inside a lesson.
function MgToolRow({id,data,U,act,label}){
  const T=id&&MG_T[id],R=T?sumTry(()=>mgRun(id,data),null):null;
  return o("button",{"data-go":id||"act",onClick:()=>U.act(act||{tool:id}),className:"w100 f ia act98 tl",style:{gap:11,minHeight:52,marginTop:10,padding:"9px 12px",borderRadius:14,background:c.sf2,border:"none",color:c.tx},children:[
    t("span",{"aria-hidden":true,style:{fontSize:19,flexShrink:0},children:T?T.e:"🎯"}),o("span",{className:"f1 minw0",children:[t("span",{style:{display:"block",fontSize:15,fontWeight:600},children:T?T.l:label}),
      R&&t("span",{style:{display:"block",fontSize:13,color:c.td,marginTop:1,lineHeight:1.35},children:`${R.ex?"Example · ":""}${R.lab}: ${R.val}`})]}),t("span",{"aria-hidden":true,style:{color:c.tm,fontSize:17},children:"›"})]});
}
// "Why it matters" under a calculator: the lessons that lead here.
function MgLesson({id,data,U}){
  const L=mgLesOf(id).slice(0,2);if(!L.length)return null;
  return o(Fragment,{children:[plnHead("The lesson behind it"),plnCard(L.map(({ch,l},i)=>{const r=MG_PG[ch.id].l[ch.les.indexOf(l)];return o("div",{key:i,style:{padding:"12px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
    t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:l[0]}),t("div",{style:{fontSize:15,lineHeight:1.5,color:c.td,margin:"3px 0 10px"},children:l[1]}),
    o("div",{className:"f fw ia",style:{gap:8},children:[mgPgBtn(r,()=>U.act({read:{r,l:l[0],ch:ch.id}})),
      t("button",{"data-lesson":ch.id,onClick:()=>U.act({ch:ch.id}),className:"act95",style:{background:"none",border:"none",padding:"0 6px",minHeight:40,color:c.ac,fontSize:13,fontWeight:600},children:`Chapter: ${ch.l}`})]})]})}))]});
}
function MgLearn({data,U}){
  const size=mgBookSize(data),n=MG_CH.filter(x=>mgChDone(data,x).read).length,nx=mgNextCh(data),[q,sQ]=useState(""),[all,sAll]=useState(false),s=q.trim().toLowerCase();
  const W=useMemo(()=>MG_CH.flatMap(x=>x.words.map(w=>[...w,x])).sort((a,b)=>a[0].localeCompare(b[0])),[]),F=W.filter(w=>!s||(w[0]+" "+w[1]).toLowerCase().includes(s)),show=s||all?F:F.slice(0,6);
  return o(Fragment,{children:[
    mgH("learn","Chapters read",`${n} of ${MG_CH.length}`,nx?`Next: ${nx.l}. Two minutes, on your own numbers.`:"All read. Open any of them again.",o("div",{children:[
      t("div",{className:"f",style:{gap:3,margin:"14px 0 16px"},children:MG_CH.map(x=>t("i",{key:x.id,style:{flex:1,height:8,borderRadius:99,background:mgChDone(data,x).read?(c.aurora?"#7CF0B0":c.mt):c.aurora?"rgba(255,255,255,.3)":c.sf3}}))}),
      mgHBtn(nx?n?"Read the next one":"Start reading":"Start again",()=>U.act({ch:(nx||MG_CH[0]).id}))]})),
    plnHead("Your book",size>0&&t("span",{style:{fontSize:13,color:c.tm},children:`${size} of 400 pages`})),plnCard([t("div",{key:"t",style:{fontSize:15,lineHeight:1.5,color:c.td},
      children:size?"Every chapter and lesson opens at its own pages.":"Add your PDF of The Money Guide once. Then every chapter and lesson opens at its own pages, even with no internet."}),
      t("div",{key:"b",style:{marginTop:12},children:plnBtn(size?"Change the files":"Add the PDF",()=>U.act({book:1}),!size,{minHeight:44,padding:"10px 18px",fontSize:15})})],{padding:16},{"data-mg":"book-card"}),
    plnHead("Chapters"),plnCard(MG_CH.map((x,i)=>{const D=mgChDone(data,x);return o("button",{key:x.id,"data-ch":x.id,onClick:()=>U.act({ch:x.id}),className:"w100 f ia act98 tl",
      style:{gap:12,minHeight:66,padding:"11px 0",background:"none",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:c.tx},children:[t("span",{"aria-hidden":true,style:{fontSize:23,width:30,textAlign:"center",flexShrink:0},children:x.e}),
      o("span",{className:"f1 minw0",children:[t("span",{style:{display:"block",fontSize:15,fontWeight:600},children:`${i+1}. ${x.l}`}),t("span",{style:{display:"block",fontSize:13,color:c.tm,marginTop:2},children:`${x.les.length} lessons · ${D.n} of ${D.of} steps done`})]}),
      D.read?mgMark(true):t("span",{"aria-hidden":true,style:{color:c.tm,fontSize:19},children:"›"})]})})),
    plnHead("Money words",t("span",{style:{fontSize:13,color:c.tm},children:s?`${F.length} found`:W.length})),
    t("input",{"aria-label":"Find a word",value:q,placeholder:"Find a word, such as NAV",onChange:e=>sQ(e.target.value),style:{...savInp(),marginBottom:10}}),
    F.length?plnCard(show.map((w,i)=>o("button",{key:w[0],"data-word":w[0],onClick:()=>U.act({ch:w[2].id}),className:"w100 act98 tl",style:{display:"block",minHeight:48,padding:"10px 0",background:"none",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:c.tx},
      children:[t("span",{style:{display:"block",fontSize:15,fontWeight:600},children:w[0]}),t("span",{style:{display:"block",fontSize:13,color:c.td,marginTop:2,lineHeight:1.4},children:w[1]})]}))):mgSmall("No such word here. Try a shorter one."),
    !s&&!all&&t("div",{style:{marginTop:10},children:plnBtn("Show all words",()=>sAll(true))})]});
}
function MgChapter({id,data,persist,U}){
  const x=mgCh(id),i=MG_CH.indexOf(x),G=mgOf(data),D=mgChDone(data,x),say=mgChSay(data,x),key="ch_"+id,S=G.chk[key]||{},PG=MG_PG[id],at=mgBook(data).at[id]||0,nx=MG_CH[i+1];
  const read=()=>{if(!D.read)persist(mgPatch(data,{chk:{...G.chk,read:{...(G.chk.read||{}),[id]:1}}}));U.act(nx?{ch:nx.id,swap:true}:{tab:"learn"})};
  return o("div",{"data-mg":"chapter","data-chapter":id,children:[
    mgH("ch-hero",`Chapter ${i+1} of ${MG_CH.length}`,t("span",{style:{display:"block",fontSize:22,lineHeight:1.3,fontFamily:c.hf,letterSpacing:-.2},children:x.big}),null,null),
    say&&o("div",{"data-mg":"ch-you",className:"f",style:{gap:10,marginTop:12,padding:14,borderRadius:16,background:c.mt+"18",color:c.tx,fontSize:15,lineHeight:1.5},children:[t("span",{"aria-hidden":true,children:"📍"}),o("span",{children:[t("b",{children:"You: "}),say]})]}),
    o("div",{className:"f fw",style:{gap:8,marginTop:12},children:[mgPgBtn(PG.r,()=>U.act({read:{r:PG.r,l:x.l,ch:id}})),at>PG.r[0]&&mgPgBtn([at,at],()=>U.act({read:{r:PG.r,l:x.l,ch:id,at}}))]}),
    PG.old&&mgSmall("The book is from 2024, so some rates and rules on its pages are older. The calculators here use today's.",{marginTop:8}),
    plnHead("Summary"),plnCard(MG_SUM[id].map((s,k)=>t("p",{key:k,style:{margin:k?"12px 0 0":0,fontSize:15,lineHeight:1.6,color:c.tx},children:s})),{padding:16},{"data-mg":"ch-sum"}),
    plnHead("Lessons"),...x.les.map((l,k)=>plnCard([o("div",{key:"t",className:"f",style:{gap:11},children:[t("span",{className:"f ia jc",style:{width:26,height:26,borderRadius:99,flexShrink:0,background:c.sf2,color:c.td,fontSize:13,fontWeight:700},children:k+1}),
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:17,fontWeight:600,lineHeight:1.3,color:c.tx},children:l[0]}),t("div",{style:{fontSize:15,lineHeight:1.5,color:c.td,marginTop:4},children:l[1]})]})]}),
      (l[2]||l[3])&&t(MgToolRow,{key:"g",id:l[2],act:l[3],label:"Your goals",data,U}),t("div",{key:"p",style:{marginTop:10},children:mgPgBtn(PG.l[k],()=>U.act({read:{r:PG.l[k],l:l[0],ch:id}}))})],{padding:14,marginBottom:10},{key:k,"data-les":k})),
    plnHead("Mistakes to avoid"),plnCard(x.no.map((n,k)=>o("div",{key:k,className:"f ia",style:{gap:12,padding:"11px 0",borderTop:k?`1px solid ${c.brs}`:"none",fontSize:15,lineHeight:1.4,color:c.tx},children:[t("span",{"aria-hidden":true,className:"f ia jc",
      style:{width:22,height:22,borderRadius:99,flexShrink:0,fontSize:13,fontWeight:700,background:c.ro+"22",color:c.ro},children:"✕"}),t("span",{children:n})]}))),
    plnHead("Do this",t("span",{style:{fontSize:13,color:c.tm},children:`${D.n} of ${D.of}`})),plnCard(x.do.map(([l,a],k)=>o("div",{key:k,className:"f ia",style:{gap:8,borderTop:k?`1px solid ${c.brs}`:"none"},children:[
      t("div",{className:"f1 minw0",children:mgTick(!!S[k],l,()=>persist(mgPatch(data,{chk:{...G.chk,[key]:{...S,[k]:S[k]?0:1}}})))}),a&&plnBtn("Open",()=>U.act(a))]}))),
    plnHead("Words in this chapter"),plnCard(mgRows(x.words.map(w=>[w[0],"",w[1]]))),
    t("div",{style:{marginTop:20},children:mgShBtn(nx?`Done. Next: ${nx.l}`:"Done. Back to chapters",true,read)})]});
}

// ---- the yearly fund notebook ----
const MG_FR=[["aum","Size, in crore","n",""],["cost","Cost a year","%"],["ret","Return, 1 year","%"],["ben","Its benchmark, 1 year","%"],["turn","Turnover","%"],["top","Top 10 holdings","%"]];
function MgFundLog({data,persist}){
  const L=mgFunds(data),[sh,sSh]=useState(null),used=new Set(L.map(f=>f.name.toLowerCase())),put=funds=>persist(mgPatch(data,{funds}));
  const sug=(data.investments||[]).filter(i=>i.type==="mf"&&i.name&&!used.has(i.name.toLowerCase())).slice(0,6),add=name=>put([...L,{id:"fn_"+uid(),name,rows:[]}]);
  return o("div",{"data-mg":"fundlog",children:[
    plnHead("Your funds",plnBtn("+ Add",()=>sSh({add:true}))),sug.length>0&&t("div",{className:"f fw",style:{gap:8,marginBottom:12},children:sug.map(i=>t("button",{key:i.id,"data-fsug":i.id,onClick:()=>add(i.name),className:"act95 tr",
      style:{minHeight:44,padding:"8px 14px",borderRadius:999,border:`1px dashed ${c.ac}`,background:"none",color:c.ac,fontSize:13,fontWeight:600,maxWidth:"100%"},children:"+ "+i.name}))}),
    !L.length&&!sug.length&&mgSmall("You find all the numbers in the fund's monthly factsheet, on its website."),
    ...L.map(f=>{const S=mgFundSig(f),R=[...f.rows].sort((a,b)=>b.y-a.y).slice(0,5),st=MG_ST[S.st];return plnCard([
      o("div",{key:"h",className:"f ia jb",style:{gap:10},children:[t("button",
        {onClick:()=>sSh({edit:f}),className:"act98 tl minw0",style:{background:"none",border:"none",padding:0,minHeight:36,fontSize:17,fontWeight:600,color:c.tx,lineHeight:1.3},children:f.name}),
        f.rows.length>0&&plnTag(st[0],c[st[1]])]}),
      t("div",{key:"s",children:S.out.map(x=>t("div",{key:x,style:{fontSize:13,lineHeight:1.45,color:c.td,marginTop:2},children:x}))}),
      R.length>0&&t("div",{key:"t",className:"hsc",style:{overflowX:"auto"},children:o("table",{"data-mg":"fundtable",style:{width:"100%",borderCollapse:"collapse",fontSize:13,marginTop:8},children:[
        t("thead",{children:o("tr",{children:[t("th",{key:"y",style:{textAlign:"left",padding:"6px 0",color:c.td,fontWeight:600},children:"Year"}),
          ...["Return","Index","Top 10","Turnover"].map(h=>t("th",{key:h,style:{textAlign:"right",padding:"6px 0 6px 8px",color:c.td,fontWeight:600},children:h}))]})}),
        t("tbody",{children:R.map(r=>o("tr",{key:r.y,children:[t("td",
          {key:"y",style:{borderTop:`1px solid ${c.brs}`},children:t("button",
          {"aria-label":`Edit ${r.y}`,onClick:()=>sSh({f,row:r}),style:{background:"none",border:"none",padding:0,minHeight:40,color:c.ac,fontSize:15,fontWeight:600},children:r.y})}),
          ...["ret","ben","top","turn"].map(k=>t("td",{key:k,style:{...plnNf(15),textAlign:"right",paddingLeft:8,borderTop:`1px solid ${c.brs}`,color:k==="ret"&&r.ret!=null&&r.ben!=null?r.ret>=r.ben?c.mt:c.ro:c.tx},children:r[k]==null?"—":mgPc(r[k])}))]}))})]})}),
      t("div",{key:"a",style:{marginTop:10},children:plnBtn(R.length?"Add a year":"Add the first year",()=>sSh({f,row:null}),!R.length)})],{padding:14,marginBottom:12},{key:f.id,"data-fund":f.id})}),
    sh&&(sh.f?t(MgFundRow,{f:sh.f,row:sh.row,cur:data.currency||"₹",onClose:()=>sSh(null),onSave:(r,old)=>put(L.map(x=>x.id===sh.f.id?{...x,rows:[...x.rows.filter(q=>q.y!==r.y&&q.y!==old),r]}:x)),onDel:y=>put(L.map(x=>x.id===sh.f.id?{...x,rows:x.rows.filter(q=>q.y!==y)}:x))})
      :t(MgFundName,{f:sh.edit,onClose:()=>sSh(null),onSave:n=>sh.edit?put(L.map(x=>x.id===sh.edit.id?{...x,name:n}:x)):add(n),onDel:()=>put(L.filter(x=>x.id!==sh.edit.id))}))]});
}
const mgDelBtn=(x,f)=>t("button",{onClick:f,className:"w100 act98",style:{marginTop:14,minHeight:48,background:"none",border:`1px solid ${c.ro}55`,borderRadius:14,color:c.ro,fontSize:15},children:x});
function MgFundName({f,onClose,onSave,onDel}){
  const[n,sN]=useState(f?f.name:""),[del,sDel]=useState(false),ok=!!n.trim();
  if(del)return t(CSht,{title:"Delete this fund?",subtitle:"Its years go too. Your investments stay as they are.",confirmLabel:"Delete fund",onClose:()=>sDel(false),onConfirm:()=>{onDel();onClose()}});
  return t(Sht,{onClose,footer:mgShBtn(f?"Save fund":"Add fund",ok,()=>{onSave(n.trim());onClose()}),children:o("div",{"data-mg":"fund-sheet",children:[lnSheetTitle(f?"Edit fund":"Follow a fund"),mgTxt("Fund name",n,sN,"Nifty 50 index fund"),f&&mgDelBtn("Delete fund",()=>sDel(true))]})});
}
function MgFundRow({f,row,cur,onClose,onSave,onDel}){
  const ny=new Date().getFullYear(),last=[...f.rows].sort((a,b)=>b.y-a.y)[0],free=(()=>{let y=ny-1;while(f.rows.some(r=>r.y===y))y--;return y})();
  const[v,sV]=useState(()=>row?Object.fromEntries(Object.entries(row).map(([k,x])=>[k,x==null?"":String(x)])):{y:String(free),mgr:last?last.mgr||"":""}),up=(k,x)=>sV(p=>({...p,[k]:x})),y=Math.round(mgN(v.y)),ok=y>=1990&&y<=ny+1&&MG_FR.some(([k])=>v[k]!=null&&v[k]!=="");
  const save=()=>{const r={y,mgr:(v.mgr||"").trim()};for(const[k]of MG_FR)r[k]=v[k]==null||v[k]===""?null:mgN(v[k]);onSave(r,row?row.y:null);onClose()};
  return t(Sht,{onClose,footer:mgShBtn("Save year",ok,save),children:o("div",{"data-mg":"fundrow-sheet",children:[lnSheetTitle(f.name,"Copy these from the factsheet. Leave out what you can't find."),mgTxt("Year",v.y,x=>up("y",x.replace(/\D/g,"").slice(0,4)),String(ny)),
    t("div",{className:"g",style:{gridTemplateColumns:"1fr 1fr",gap:10,marginTop:16},children:MG_FR.map(([k,l,ty])=>t(MgNum,{key:k,id:"f-"+k,label:l,ty,cur,val:v[k]==null?"":v[k],on:x=>up(k,x)}))}),
      mgTxt("Fund manager",v.mgr||"",x=>up("mgr",x),"Name"),row&&mgDelBtn("Delete this year",()=>{onDel(row.y);onClose()})]})});
}

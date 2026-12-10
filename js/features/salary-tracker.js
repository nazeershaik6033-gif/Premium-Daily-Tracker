// Salary components carry a `kind`: "earning" adds, "deduction" subtracts (values
// are stored signed-negative), "net" is derived and never typed.
const SALARY_COLS_DEFAULT=[{id:"basic",label:"Basic",kind:"earning"},{id:"hra",label:"HRA",kind:"earning"},{id:"special",label:"Special Allowance",kind:"earning"},{id:"bonus",label:"Bonus",kind:"earning"},{id:"other_allow",label:"Other Allowances",kind:"earning"},{id:"deductions",label:"Deductions",kind:"deduction"},{id:"net",label:"Net Pay",kind:"net"}];
// Columns saved before kinds existed are inferred from their id, then written back
// on the next save so the migration is one-way and self-healing.
const salKind=(x)=>x.kind||(x.id==="net"?"net":x.id==="deductions"?"deduction":"earning");
const SAL_KINDS=[["earning","Earning","＋"],["deduction","Deduction","−"],["net","Net (auto)","="]];
function SalaryTracker({data,persist,basis,ps,pe,pKey,label,subLabel,cur}){
  const IT=data.incomeTracker||{};
  const columns=useMemo(()=>((IT.columns&&IT.columns.length)?IT.columns:SALARY_COLS_DEFAULT).map(x=>({...x,kind:salKind(x)})),[IT.columns]);
  const cells=IT.cells||{};const notes=IT.notes||{};const orient=IT.orient==="mr"?"mr":"mc";
  const saveIT=(patch)=>persist({incomeTracker:{...IT,columns,cells,notes,orient,...patch}});
  const[manage,sManage]=useState(false);const[newCol,sNewCol]=useState("");const[noteText,sNoteText]=useState("");const[delCol,sDelCol]=useState(null);const[showAll,sShowAll]=useState(false);const[mSht,sMSht]=useState(null);const[cfm,sCfm]=useState(null);
  const allMonths=useMemo(()=>{const arr=[];let s=ps;while(s<pe){const d=new Date(s);arr.push({key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`,label:d.toLocaleDateString("en-US",{month:"short",year:"2-digit"}),short:d.toLocaleDateString("en-US",{month:"short"})});s=new Date(d.getFullYear(),d.getMonth()+1,1).getTime()}return arr},[ps,pe]);
  const inputCols=useMemo(()=>columns.filter(x=>x.kind!=="net"),[columns]);
  const cellVal=(mk,cid)=>{const r=cells[mk];return r&&r[cid]!=null?r[cid]:null};
  const hasData=(mk)=>{const r=cells[mk];return !!r&&inputCols.some(x=>r[x.id]!=null)};
  // Net is derived: deduction cells are already stored negative, so this is a plain sum.
  const netOf=(mk)=>hasData(mk)?inputCols.reduce((s,x)=>s+(cellVal(mk,x.id)||0),0):null;
  const valOf=(mk,col)=>col.kind==="net"?netOf(mk):cellVal(mk,col.id);
  // Rows run to the last month that actually has entries — which may be ahead of
  // today when future months are pre-filled — never stopping short of the current
  // month so there is always somewhere to type.
  const{months,hidden}=useMemo(()=>{
    if(showAll)return{months:allMonths,hidden:0};
    let last=-1;for(let i=0;i<allMonths.length;i++)if(hasData(allMonths[i].key))last=i;
    const now=new Date();const nk=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
    const cur=allMonths.findIndex(m=>m.key===nk);
    if(last<0&&cur<0)return{months:allMonths,hidden:0};
    const end=Math.max(last,cur,0);
    return{months:allMonths.slice(0,end+1),hidden:allMonths.length-(end+1)};
  },[allMonths,cells,inputCols,showAll]);
  const filledCount=useMemo(()=>allMonths.filter(m=>hasData(m.key)).length,[allMonths,cells,inputCols]);
  const setCell=(mk,col,n)=>{
    if(col.kind==="net")return;
    const v=n==null?null:(col.kind==="deduction"?-Math.abs(n):n);
    const row={...(cells[mk]||{})};if(v==null)delete row[col.id];else row[col.id]=v;
    const nc={...cells};if(Object.keys(row).length)nc[mk]=row;else delete nc[mk];saveIT({cells:nc});
  };
  // Pay repeats verbatim until a hike, so a month can be copied across the rest of
  // the year in one action. Filled months are left alone unless overwrite is asked
  // for, which keeps a re-fill after a raise from silently eating earlier edits.
  const rowOf=(mk)=>{const r=cells[mk]||{};const out={};for(const col of inputCols)if(r[col.id]!=null)out[col.id]=r[col.id];return out};
  const applyRows=(ups)=>{const nc={...cells};for(const[k,v]of Object.entries(ups)){if(v&&Object.keys(v).length)nc[k]=v;else delete nc[k]}saveIT({cells:nc})};
  const copyPrev=(idx)=>{const p=allMonths[idx-1];if(!p)return;applyRows({[allMonths[idx].key]:rowOf(p.key)})};
  const fillFwd=(idx,overwrite)=>{const src=rowOf(allMonths[idx].key);if(!Object.keys(src).length)return;const ups={};for(let i=idx+1;i<allMonths.length;i++){const k=allMonths[i].key;if(!overwrite&&hasData(k))continue;ups[k]={...src}}applyRows(ups)};
  const clearMonth=(mk)=>applyRows({[mk]:null});
  const laterCounts=(idx)=>{let empty=0,filled=0;for(let i=idx+1;i<allMonths.length;i++){if(hasData(allMonths[i].key))filled++;else empty++}return{empty,filled}};
  const colTotal=(col)=>col.kind==="net"?allMonths.reduce((s,m)=>s+(netOf(m.key)||0),0):allMonths.reduce((s,m)=>s+(cellVal(m.key,col.id)||0),0);
  const addCol=()=>{const l=newCol.trim();if(!l)return;saveIT({columns:[...columns,{id:"col_"+uid(),label:l,kind:"earning"}]});sNewCol("")};
  const renameCol=(id,lbl)=>saveIT({columns:columns.map(x=>x.id===id?{...x,label:lbl}:x)});
  // Switching a component to/from "deduction" re-signs the values already entered
  // for it, so the sign always matches the component's role.
  const setKind=(id,kind)=>{
    const nc={};for(const[mk,row]of Object.entries(cells)){const cp={...row};if(cp[id]!=null){if(kind==="deduction")cp[id]=-Math.abs(cp[id]);else if(kind==="net")delete cp[id];else cp[id]=Math.abs(cp[id])}if(Object.keys(cp).length)nc[mk]=cp}
    saveIT({columns:columns.map(x=>x.id===id?{...x,kind}:x),cells:nc});
  };
  const removeCol=(id)=>{const nc={};for(const[mk,row]of Object.entries(cells)){const cp={...row};delete cp[id];if(Object.keys(cp).length)nc[mk]=cp}saveIT({columns:columns.filter(x=>x.id!==id),cells:nc});sDelCol(null)};
  const moveCol=(idx,dir)=>{const ni=idx+dir;if(ni<0||ni>=columns.length)return;const arr=[...columns];[arr[idx],arr[ni]]=[arr[ni],arr[idx]];saveIT({columns:arr})};
  const changes=useMemo(()=>{const out=[];for(let i=1;i<allMonths.length;i++){const prev=allMonths[i-1],cm=allMonths[i];if(!hasData(prev.key)||!hasData(cm.key))continue;const diffs=[];for(const col of columns){const a=valOf(prev.key,col)||0,b=valOf(cm.key,col)||0;if(a!==b)diffs.push({label:col.label,from:a,to:b,delta:b-a})}if(diffs.length)out.push({month:cm.label,prev:prev.label,diffs})}return out.reverse()},[allMonths,columns,cells]);
  const noteList=notes[pKey]||[];
  const addNote=()=>{const v=noteText.trim();if(!v)return;saveIT({notes:{...notes,[pKey]:[{id:"n_"+uid(),text:v,createdAt:Date.now()},...noteList]}});sNoteText("")};
  const delNote=(id)=>saveIT({notes:{...notes,[pKey]:noteList.filter(n=>n.id!==id)}});
  const exportCSV=()=>{
    const cell=(m,col)=>{const v=valOf(m.key,col);return v==null?"":v};
    const rows=orient==="mc"
      ?[["Component",...months.map(m=>m.label),"Total"],...columns.map(col=>[col.label,...months.map(m=>cell(m,col)),colTotal(col)])]
      :[["Month",...columns.map(x=>x.label)],...months.map(m=>[m.label,...columns.map(col=>cell(m,col))]),["Total",...columns.map(col=>colTotal(col))]];
    dlCSV("salary-"+String(label).replace(/\s+/g,"_")+".csv",rows);
  };
  const sticky={position:"sticky",left:0,zIndex:2,background:c.sfg};
  // Salary figures are whole rupees, so the ".00" from fm() is noise that pushes
  // totals past the column width. Negatives read as -₹1,234 rather than ₹-1,234.
  const fmS=(n)=>{const v=Math.round(n||0);return (v<0?"-":"")+cur+Math.abs(v).toLocaleString("en-US",{maximumFractionDigits:0})};
  const hCell=(txt,extra)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.3,padding:"9px 8px",textAlign:"right",whiteSpace:"nowrap",...extra},children:txt});
  const kindColor=(k)=>k==="deduction"?c.co:k==="net"?c.ac:c.tx;
  // `months` is always a head-slice of `allMonths`, so the two share indices.
  const mBtn=(m,idx,extra)=>t("button",{key:m.key,onClick:()=>sMSht(idx),className:"act95 tr",style:{fontFamily:'var(--nf)',fontSize:9.5,color:hasData(m.key)?c.td:c.tm,letterSpacing:.3,padding:"9px 8px",textAlign:"right",whiteSpace:"nowrap",background:"transparent",border:"none",width:"100%",...extra},children:m.label+" ▾"});
  const numCell=(mk,col)=>{
    if(col.kind==="net"){const v=netOf(mk);return t("div",{style:{padding:"8px 10px",textAlign:"right",fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:v==null?c.tm:c.ac,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:v==null?"—":fmS(v)})}
    return t(ASNum,{value:cellVal(mk,col.id),onSave:n=>setCell(mk,col,n),width:"100%",placeholder:"—",neg:true,color:col.kind==="deduction"?c.co:c.tx});
  };
  const totCell=(col)=>{const v=colTotal(col);return t("div",{style:{padding:"9px 8px",textAlign:"right",fontFamily:'var(--nf)',fontSize:11.5,fontWeight:600,color:v<0?c.co:c.tx,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:fmS(v)})};
  // Months-as-columns: components down the frozen left edge, months scrolling across.
  const gridMC=`126px repeat(${months.length},minmax(104px,1fr)) 112px`;
  const tableMC=o("div",{style:{minWidth:"fit-content"},children:[
    o("div",{style:{display:"grid",gridTemplateColumns:gridMC,borderBottom:`1px solid ${c.brs}`},children:[hCell("COMPONENT",{...sticky,textAlign:"left",color:c.td}),...months.map((m,i)=>mBtn(m,i)),hCell("TOTAL",{color:c.td})]}),
    ...columns.map((col,ri)=>o("div",{key:col.id,style:{display:"grid",gridTemplateColumns:gridMC,borderBottom:ri===columns.length-1?"none":`1px solid ${c.brs}`,background:col.kind==="net"?c.sf2:"transparent"},children:[
      o("div",{style:{...sticky,background:col.kind==="net"?c.sf2:c.sfg,padding:"6px 8px",display:"flex",alignItems:"center",gap:5,borderRight:`1px solid ${c.brs}`,minWidth:0},children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:kindColor(col.kind),flexShrink:0},children:col.kind==="deduction"?"−":col.kind==="net"?"=":"＋"}),
        t("span",{className:"tru",style:{fontSize:11.5,color:col.kind==="net"?c.tx:c.td,fontWeight:col.kind==="net"?700:500},children:col.label}),
      ]}),
      ...months.map(m=>t("div",{key:m.key,style:{padding:"4px 5px",display:"flex",alignItems:"center",justifyContent:"flex-end"},children:numCell(m.key,col)})),
      totCell(col),
    ]})),
  ]});
  // Months-as-rows: the original orientation, kept behind the swap toggle.
  const gridMR=`84px repeat(${columns.length},minmax(94px,1fr))`;
  const tableMR=o("div",{style:{minWidth:"fit-content"},children:[
    o("div",{style:{display:"grid",gridTemplateColumns:gridMR,borderBottom:`1px solid ${c.brs}`},children:[hCell("MONTH",{...sticky,textAlign:"left",color:c.td}),...columns.map(col=>hCell((col.kind==="deduction"?"− ":col.kind==="net"?"= ":"")+col.label,{key:col.id,color:col.kind==="net"?c.ac:c.tm}))]}),
    ...months.map((m,ri)=>o("div",{key:m.key,style:{display:"grid",gridTemplateColumns:gridMR,borderBottom:ri===months.length-1?"none":`1px solid ${c.brs}`},children:[
      t("button",{onClick:()=>sMSht(ri),className:"act95 tr",style:{...sticky,fontFamily:'var(--nf)',fontSize:11.5,color:hasData(m.key)?c.td:c.tm,padding:"6px 8px",display:"flex",alignItems:"center",borderRight:`1px solid ${c.brs}`,border:"none",borderRightWidth:1,borderRightStyle:"solid",borderRightColor:c.brs,textAlign:"left",width:"100%"},children:m.label+" ▾"}),
      ...columns.map(col=>t("div",{key:col.id,style:{padding:"4px 5px",display:"flex",alignItems:"center",justifyContent:"flex-end"},children:numCell(m.key,col)})),
    ]})),
    o("div",{style:{display:"grid",gridTemplateColumns:gridMR,borderTop:`2px solid ${c.brs}`,background:c.sf2},children:[t("div",{style:{...sticky,background:c.sf2,fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.5,padding:"9px 8px",display:"flex",alignItems:"center"},children:"TOTAL"}),...columns.map(col=>t("div",{key:col.id,children:totCell(col)}))]}),
  ]});
  return o("div",{style:{marginTop:14},children:[
    o("div",{className:"f ia jb",style:{marginBottom:4},children:[
      o("div",{className:"minw0",children:[t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:20,color:c.tx},children:"Salary tracker"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,marginTop:1},children:label+" · "+subLabel})]}),
      o("div",{className:"f ia",style:{gap:6,flexShrink:0},children:[
        t("button",{onClick:()=>saveIT({orient:orient==="mc"?"mr":"mc"}),title:orient==="mc"?"Switch to months as rows":"Switch to months as columns",className:"act95 tr",style:{padding:"6px 9px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,fontSize:10.5,fontFamily:'var(--nf)',color:c.td},children:"⇄"}),
        t("button",{onClick:exportCSV,className:"act95 tr",style:{padding:"6px 10px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,fontSize:10.5,fontFamily:'var(--nf)',color:c.td},children:"⤓ CSV"}),
        t("button",{onClick:()=>sManage(v=>!v),className:"act95 tr",style:{padding:"6px 10px",background:manage?c.ac:c.sf2,border:`1px solid ${manage?c.ac:c.brs}`,borderRadius:9,fontSize:10.5,fontFamily:'var(--nf)',color:manage?"#0a0a0a":c.td,fontWeight:600},children:manage?"Done":"Columns"}),
      ]}),
    ]}),
    t("div",{style:{fontSize:11.5,color:c.tm,lineHeight:1.5,marginBottom:10},children:"Track each salary component month by month. Pay repeats, so fill one month then tap its ▾ to copy it across the rest of the year. Mark a component as a deduction and it is stored negative and subtracted; Net Pay is worked out for you. Use ⇄ to flip months between columns and rows."}),
    o("div",{className:"f ia",style:{gap:10,flexWrap:"wrap",marginBottom:12,fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.3},children:[
      t("span",{children:"＋ EARNING"}),t("span",{style:{color:c.co},children:"− DEDUCTION"}),t("span",{style:{color:c.ac},children:"= NET · AUTO"}),
      t("span",{children:filledCount+" / "+allMonths.length+" MONTHS FILLED"}),
    ]}),
    manage&&o("div",{style:{marginBottom:12,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:12},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:8},children:"COMPONENTS"}),
      ...columns.map((col,idx)=>o("div",{key:col.id,style:{marginBottom:8},children:[
        o("div",{className:"f ia",style:{gap:6},children:[
          t("input",{value:col.label,onChange:e=>renameCol(col.id,e.target.value),style:{flex:1,minWidth:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"7px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:"var(--tf)"}}),
          t("button",{onClick:()=>moveCol(idx,-1),disabled:idx===0,style:{width:30,height:30,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,color:idx===0?c.tm:c.td,fontSize:13,flexShrink:0},children:"↑"}),
          t("button",{onClick:()=>moveCol(idx,1),disabled:idx===columns.length-1,style:{width:30,height:30,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,color:idx===columns.length-1?c.tm:c.td,fontSize:13,flexShrink:0},children:"↓"}),
          t("button",{onClick:()=>sDelCol(col),style:{width:30,height:30,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,color:c.co,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(X,{size:13})}),
        ]}),
        t("div",{className:"f",style:{gap:4,marginTop:5,padding:3,background:c.sf2,borderRadius:9,border:`1px solid ${c.brs}`},children:SAL_KINDS.map(([k,lbl,sym])=>{const on=col.kind===k;return t("button",{key:k,onClick:()=>setKind(col.id,k),className:"f1 tr",style:{padding:"6px 2px",background:on?(k==="deduction"?c.co:k==="net"?c.ac:c.tx):"transparent",color:on?(c.onAc||"#0a0a0a"):c.td,borderRadius:7,fontSize:10.5,fontFamily:'var(--nf)',fontWeight:on?700:500,border:"none",whiteSpace:"nowrap"},children:sym+" "+lbl})})}),
      ]})),
      o("div",{className:"f ia",style:{gap:6,marginTop:8},children:[
        t("input",{value:newCol,onChange:e=>sNewCol(e.target.value),onKeyDown:e=>{if(e.key==="Enter")addCol()},placeholder:"Add component…",style:{flex:1,minWidth:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"7px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:"var(--tf)"}}),
        t("button",{onClick:addCol,className:"act95 tr",style:{padding:"7px 14px",background:c.ac,border:"none",borderRadius:8,fontSize:12,fontFamily:'var(--nf)',color:(c.onAc||"#0a0a0a"),fontWeight:600},children:"Add"}),
      ]}),
    ]}),
    columns.length===0?t("div",{style:{textAlign:"center",padding:"32px 0",color:c.tm,fontSize:12.5},children:"Add a salary component to start — tap “Columns”."}):o(Fragment,{children:[
      t("div",{style:{overflowX:"auto",WebkitOverflowScrolling:"touch",border:`1px solid ${c.brs}`,borderRadius:12,background:c.sfg},children:orient==="mc"?tableMC:tableMR}),
      (hidden>0||showAll)&&t("button",{onClick:()=>sShowAll(v=>!v),className:"act95 tr",style:{width:"100%",marginTop:8,padding:"9px 0",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,fontFamily:'var(--nf)',fontSize:10.5,color:c.td},children:showAll?"Hide empty months ahead":"Show all "+allMonths.length+" months ("+hidden+" empty ahead)"}),
    ]}),
    o("div",{style:{marginTop:18},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:8},children:"WHAT CHANGED · MONTH ON MONTH"}),
      changes.length===0?t("div",{style:{fontSize:12,color:c.tm,padding:"8px 0"},children:"No month-on-month changes yet. Enter values across consecutive months to see what moved."}):o("div",{style:{display:"flex",flexDirection:"column",gap:8},children:changes.map((ch,i)=>o("div",{key:i,style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.td,marginBottom:6},children:ch.prev+" → "+ch.month}),
        o("div",{style:{display:"flex",flexDirection:"column",gap:4},children:ch.diffs.map((d,j)=>{const up=d.delta>0;return o("div",{key:j,className:"f ia jb",style:{fontSize:11.5},children:[t("span",{style:{color:c.tm},children:d.label}),o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm},children:fmS(d.from)+" → "+fmS(d.to)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,fontWeight:600,color:up?c.mt:c.co},children:(up?"▲ +":"▼ −")+fmS(Math.abs(d.delta))})]})]})})}),
      ]}))}),
    ]}),
    o("div",{style:{marginTop:18},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:8},children:"NOTES · "+label}),
      o("div",{className:"f ia",style:{gap:8,marginBottom:noteList.length?12:0},children:[
        t("input",{value:noteText,onChange:e=>sNoteText(e.target.value),onKeyDown:e=>{if(e.key==="Enter")addNote()},placeholder:"Jot a note for "+label+"…",style:{flex:1,minWidth:0,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:13,outline:"none",fontFamily:"var(--tf)"}}),
        t("button",{onClick:addNote,disabled:!noteText.trim(),className:"act95 tr",style:{padding:"10px 14px",background:noteText.trim()?c.ac:c.sf2,color:noteText.trim()?(c.onAc||"#0a0a0a"):c.tm,border:"none",borderRadius:10,fontSize:12.5,fontWeight:600},children:"Add"}),
      ]}),
      o("div",{style:{display:"flex",flexDirection:"column",gap:6},children:noteList.map(n=>o("div",{key:n.id,className:"f ia jb",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 12px"},children:[
        o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:12.5,color:c.tx,lineHeight:1.4,wordBreak:"break-word"},children:n.text}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,marginTop:2},children:agoStr(n.createdAt)})]}),
        t("button",{onClick:()=>delNote(n.id),style:{background:"transparent",border:"none",color:c.tm,display:"flex",flexShrink:0,padding:2},children:t(X,{size:14})}),
      ]}))}),
    ]}),
    delCol&&t(CSht,{title:"Remove “"+delCol.label+"”?",subtitle:"This deletes the component and its values across every month. This can't be undone.",confirmLabel:"Remove",danger:true,onConfirm:()=>removeCol(delCol.id),onClose:()=>sDelCol(null)}),
    mSht!=null&&(()=>{
      const idx=mSht,m=allMonths[idx];if(!m)return null;
      const prev=idx>0?allMonths[idx-1]:null;const last=allMonths[allMonths.length-1];
      const{empty,filled}=laterCounts(idx);const filledHere=hasData(m.key);const net=netOf(m.key);
      const close=()=>sMSht(null);const run=(fn)=>{fn();close()};
      const act=(icon,title,sub,onClick,danger)=>t("button",{onClick:onClick||null,disabled:!onClick,className:"w100 f ia act98 tr",style:{gap:12,textAlign:"left",padding:"13px 14px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:"inherit",opacity:onClick?1:.4,marginBottom:8},children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:15,color:danger?c.co:c.ac,flexShrink:0,width:18,textAlign:"center"},children:icon}),
        o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:13.5,color:danger?c.co:c.tx,fontWeight:500},children:title}),sub&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,marginTop:2},children:sub})]}),
      ]});
      return t(Sht,{onClose:close,children:o(Fragment,{children:[
        t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:m.label}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm,marginTop:4,marginBottom:18,letterSpacing:.3},children:filledHere?("NET "+fmS(net)):"NO ENTRIES YET"}),
        act("⇧","Copy from "+(prev?prev.label:"previous month"),prev&&hasData(prev.key)?"Pulls every component from "+prev.label:"Nothing to copy",prev&&hasData(prev.key)?()=>run(()=>copyPrev(idx)):null),
        act("⇩","Fill forward through "+last.label,!filledHere?"Enter values here first":empty+filled===0?"This is the last month":empty===0?("All "+filled+" later month"+(filled===1?"":"s")+" already have values"):filled>0?("Fills "+empty+" empty · skips "+filled+" already filled"):("Fills "+empty+" month"+(empty===1?"":"s")),filledHere&&empty>0?()=>run(()=>fillFwd(idx,false)):null),
        filled>0&&filledHere&&act("⇩","Fill forward & overwrite",("Replaces all "+filled+" filled month"+(filled===1?"":"s")+" after "+m.label),()=>{close();sCfm({title:"Overwrite "+filled+" month"+(filled===1?"":"s")+"?",subtitle:m.label+" will replace every month after it through "+last.label+", including the "+filled+" that already have values. This can't be undone.",confirmLabel:"Overwrite",onConfirm:()=>{fillFwd(idx,true);sCfm(null)}})},true),
        act("✕","Clear "+m.label,filledHere?"Removes every value in this month":"Already empty",filledHere?()=>{close();sCfm({title:"Clear "+m.label+"?",subtitle:"This removes every component value for this month. This can't be undone.",confirmLabel:"Clear",onConfirm:()=>{clearMonth(m.key);sCfm(null)}})}:null,true),
        t("button",{onClick:close,className:"w100 act98 tr",style:{padding:"13px 0",marginTop:4,background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:13},children:"Cancel"}),
      ]})});
    })(),
    cfm&&t(CSht,{title:cfm.title,subtitle:cfm.subtitle,confirmLabel:cfm.confirmLabel,danger:true,onConfirm:cfm.onConfirm,onClose:()=>sCfm(null)}),
  ]});
}


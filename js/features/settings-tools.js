function UserMgr({users,activeUser,onSwitch,onAdd,onDelete,onUpdate,onClose}){
  const[nm,sNm]=useState("");
  const[em,sEm]=useState("👤");
  const[editId,sEditId]=useState(null);
  const[editNm,sEditNm]=useState("");
  const[editEm,sEditEm]=useState("👤");
  const UE=["👤","👩","👨","🧑","👩‍💼","👨‍💼","🧑‍💻","🏠","🌟","🎯","💼","🏋️","🎮","📚","🧑‍🎓","👨‍🎓","👩‍🍳","👨‍🍳","🧑‍🦱","🧑‍🦲"];
  const startEdit=(u)=>{sEditId(u.id);sEditNm(u.name);sEditEm(u.emoji)};
  const saveEdit=(u)=>{if(!editNm.trim())return;onUpdate&&onUpdate({...u,name:editNm.trim(),emoji:editEm});sEditId(null)};
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:t("em",{children:"Users"}),onBack:onClose}),
    t("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,overflow:"hidden",marginBottom:16},children:users.map((u,i)=>o("div",{key:u.id,className:"f fc",style:{borderBottom:i===users.length-1?"none":`1px solid ${c.brs}`,background:u.id===activeUser?.id?c.ac+"08":"transparent"},children:[
      o("div",{className:"f ia jb",style:{padding:"14px 16px"},children:[
        o("div",{className:"f ia",style:{gap:12},children:[
          t("div",{style:{width:40,height:40,borderRadius:12,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20},children:u.emoji}),
          o("div",{children:[t("div",{style:{fontSize:14,fontWeight:u.id===activeUser?.id?600:400,color:u.id===activeUser?.id?c.ac:c.tx},children:u.name}),u.id===activeUser?.id&&t("div",{style:{fontSize:9,color:c.ac,fontFamily:'var(--nf)',letterSpacing:.5},children:"ACTIVE"})]}),
        ]}),
        o("div",{className:"f ia",style:{gap:8},children:[
          t("button",{onClick:()=>editId===u.id?sEditId(null):startEdit(u),style:{padding:6,background:editId===u.id?c.ac+"20":"transparent",border:"none",color:editId===u.id?c.ac:c.tm,display:"flex",borderRadius:8},children:t(Pencil,{size:14})}),
          u.id!==activeUser?.id&&t("button",{onClick:()=>onSwitch(u),className:"act90 trt",style:{padding:"6px 12px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:8,fontSize:11,fontWeight:600,border:"none"},children:"SWITCH"}),
          users.length>1&&u.id!==activeUser?.id&&t("button",{onClick:()=>{if(window.confirm("Delete user \""+u.name+"\"? All their data will be permanently lost."))onDelete(u.id)},style:{padding:4,background:"transparent",border:"none",color:c.tm},children:t(X,{size:14})}),
        ]}),
      ]}),
      editId===u.id&&o("div",{style:{padding:"0 16px 14px"},children:[
        t("div",{style:{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10},children:UE.map(e=>t("button",{key:e,onClick:()=>sEditEm(e),className:"act90 trt",style:{width:34,height:34,borderRadius:8,background:editEm===e?c.ac+"25":"transparent",border:editEm===e?`1px solid ${c.ac}`:`1px solid ${c.brs}`,fontSize:16},children:e}))}),
        t("input",{value:editNm,onChange:e=>sEditNm(e.target.value),placeholder:"Name",style:{width:"100%",padding:"9px 12px",borderRadius:9,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--tf)',boxSizing:"border-box",marginBottom:10,outline:"none"}}),
        o("div",{className:"f",style:{gap:8},children:[
          t("button",{onClick:()=>saveEdit(u),className:"act90 trt f1",style:{padding:"10px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:9,fontSize:13,fontWeight:600,border:"none"},children:"Save"}),
          t("button",{onClick:()=>sEditId(null),className:"act90 trt",style:{padding:"10px 16px",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:9,fontSize:13,color:c.tm},children:"Cancel"}),
        ]}),
      ]}),
    ]}))})  ,
    t("div",{style:{fontFamily:c.hf,fontSize:16,color:c.tx,marginBottom:10,marginTop:4},children:"Add new user"}),
    o("div",{style:{background:c.sfg,borderRadius:14,padding:16,border:`1px solid ${c.brs}`},children:[
      t("div",{style:{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12},children:UE.map(e=>t("button",{key:e,onClick:()=>sEm(e),className:"act90 trt",style:{width:36,height:36,borderRadius:9,background:em===e?c.ac+"25":"transparent",border:em===e?`1px solid ${c.ac}`:`1px solid ${c.brs}`,fontSize:18},children:e}))}),
      t("input",{value:nm,onChange:e=>sNm(e.target.value),placeholder:"User name",style:{width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--tf)',boxSizing:"border-box",marginBottom:12,outline:"none"}}),
      t("button",{onClick:()=>{if(!nm.trim())return;onAdd({name:nm.trim(),emoji:em});sNm("");sEm("👤")},className:"act90 trt",style:{width:"100%",padding:"12px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:14,fontWeight:600,border:"none"},children:"Create User"}),
    ]}),
  ]});
}
function UpcomingExp({data,onAdd,onDelete,onUpdate,onClose}){
  const{upcomingExpenses=[],currency,alertThreshold,accounts=[]}=data;
  const[showForm,sShowForm]=useState(false);
  const[title,sTitle]=useState("");
  const[amt,sAmt]=useState("");
  const[dt,sDt]=useState(()=>new Date(Date.now()+30*864e5).toISOString().slice(0,10));
  const[note,sNote]=useState("");
  const[openId,sOpenId]=useState(null);
  const[eTitle,sETitle]=useState("");
  const[eAmt,sEAmt]=useState("");
  const[eDt,sEDt]=useState("");
  const[eNote,sENote]=useState("");
  const[eSaved,sESaved]=useState("0");
  const[eAccId,sEAccId]=useState("");
  const[eCat,sECat]=useState("");
  const now=Date.now();
  const threshold=alertThreshold||0;
  const sorted=[...upcomingExpenses].sort((a,b)=>a.date-b.date);
  const doAdd=()=>{if(!title.trim()||!amt)return;onAdd({title:title.trim(),amount:parseFloat(amt),date:new Date(dt+"T00:00:00").getTime(),note:note.trim()||null});sTitle("");sAmt("");sDt(new Date(Date.now()+30*864e5).toISOString().slice(0,10));sNote("");sShowForm(false)};
  const openItem=(e)=>{if(openId===e.id){sOpenId(null);return}sOpenId(e.id);sETitle(e.title||"");sEAmt(String(e.amount||""));sEDt(new Date(e.date).toISOString().slice(0,10));sENote(e.note||"");sESaved(String(e.savedAmount||0));sEAccId(e.accountId||"");sECat(e.category||"")};
  const doUpdate=()=>{const item=upcomingExpenses.find(x=>x.id===openId);if(!item)return;onUpdate({...item,title:eTitle.trim()||item.title,amount:parseFloat(eAmt)||item.amount,date:new Date(eDt+"T00:00:00").getTime(),note:eNote.trim()||null,savedAmount:parseFloat(eSaved)||0,accountId:eAccId||null,category:eCat||null});sOpenId(null)};
  const inpSt=(mono)=>({width:"100%",padding:"8px 12px",borderRadius:8,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:mono?'var(--nf)':'var(--tf)',boxSizing:"border-box",outline:"none"});
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:t("em",{children:"Upcoming Expenses"}),onBack:onClose,right:t("button",{onClick:()=>sShowForm(x=>!x),className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:showForm?t(X,{size:18}):t(Plus,{size:20,strokeWidth:2.5})})}),
    o("div",{style:{background:threshold>0?c.ro+"10":c.sf,borderRadius:10,padding:"10px 14px",marginBottom:12,border:`1px solid ${threshold>0?c.ro+"30":c.brs}`,display:"flex",alignItems:"center",justifyContent:"space-between"},children:[
      o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:2},children:"ALERT THRESHOLD"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:threshold>0?c.ro:c.td},children:threshold>0?fm(threshold,currency):"Not set"})]}),
      t("div",{style:{fontSize:10,color:c.tm,fontFamily:'var(--nf)',letterSpacing:.3},children:threshold>0?"Expenses ≥ this amount are flagged BIG":"Set in Settings → Big Expense Alert"}),
    ]}),
    showForm&&o("div",{style:{background:c.sfg,borderRadius:14,padding:16,border:`1px solid ${c.brs}`,marginBottom:16},children:[
      t("div",{style:{fontFamily:c.hf,fontSize:15,marginBottom:12},children:"Plan a future expense"}),
      t("input",{value:title,onChange:e=>sTitle(e.target.value),placeholder:"What is it? (e.g. MacBook, Vacation)",style:{width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--tf)',boxSizing:"border-box",marginBottom:8,outline:"none"}}),
      o("div",{className:"g g2",style:{gap:8,marginBottom:8},children:[
        t("input",{value:amt,onChange:e=>sAmt(e.target.value),placeholder:"Amount",type:"number",style:{padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",width:"100%",boxSizing:"border-box"}}),
        t("input",{value:dt,onChange:e=>sDt(e.target.value),type:"date",style:{padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:13,fontFamily:'var(--nf)',outline:"none",width:"100%",boxSizing:"border-box"}}),
      ]}),
      t("input",{value:note,onChange:e=>sNote(e.target.value),placeholder:"Note (optional)",style:{width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--tf)',boxSizing:"border-box",marginBottom:12,outline:"none"}}),
      t("button",{onClick:doAdd,className:"act90 trt",style:{width:"100%",padding:"12px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:14,fontWeight:600,border:"none"},children:"Add Planned Expense"}),
    ]}),
    sorted.length===0&&!showForm?t(ES,{title:t("em",{children:"no upcoming expenses"}),subtitle:"Plan future big purchases to get alerts on the home screen",cta:"+ Plan expense",onCta:()=>sShowForm(true)}):
    o("div",{style:{display:"flex",flexDirection:"column",gap:10},children:sorted.map(e=>{
      const isBig=threshold>0&&e.amount>=threshold;
      const isPast=e.date<now;
      const daysLeft=Math.max(0,Math.round((e.date-now)/864e5));
      const isOpen=openId===e.id;
      const savedDisp=isOpen?(parseFloat(eSaved)||0):(e.savedAmount||0);
      const remaining=Math.max(0,e.amount-savedDisp);
      const pct=e.amount>0?Math.min(1,savedDisp/e.amount):0;
      const perDay=daysLeft>0&&remaining>0?remaining/daysLeft:0;
      const perMonth=daysLeft>0&&remaining>0?remaining/(daysLeft/30.44):0;
      const monthsLeft=(daysLeft/30.44).toFixed(1);
      return o("div",{key:e.id,style:{background:c.sfg,borderRadius:14,border:`1px solid ${isOpen?c.ac:isBig&&!isPast?c.ro+"40":c.brs}`,overflow:"hidden",transition:"border-color 0.2s"},children:[
        o("button",{onClick:()=>openItem(e),className:"w100 act99",style:{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 16px",background:isBig&&!isPast?c.ro+"08":"transparent",border:"none",cursor:"pointer",width:"100%",textAlign:"left"},children:[
          o("div",{className:"f ia",style:{gap:10,flex:1,minWidth:0},children:[
            t("div",{style:{width:38,height:38,borderRadius:10,background:isBig&&!isPast?c.ro+"20":c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0},children:isPast?"✅":"📅"}),
            o("div",{style:{flex:1,minWidth:0},children:[
              o("div",{className:"f ia",style:{gap:6},children:[t("div",{style:{fontSize:14,fontWeight:500,color:isPast?c.td:c.tx},children:e.title}),isBig&&!isPast&&t("span",{style:{fontSize:9,background:c.ro+"25",color:c.ro,borderRadius:4,padding:"1px 5px",fontFamily:'var(--nf)',letterSpacing:.5,fontWeight:600},children:"BIG"})]}),
              t("div",{style:{fontSize:11,color:c.tm,marginTop:1,fontFamily:'var(--nf)'},children:isPast?"Past · "+new Date(e.date).toLocaleDateString("en-US",{month:"short",day:"numeric"}):daysLeft===0?"Today":daysLeft===1?"Tomorrow · "+new Date(e.date).toLocaleDateString("en-US",{month:"short",day:"numeric"}):"In "+daysLeft+"d · "+new Date(e.date).toLocaleDateString("en-US",{month:"short",day:"numeric"})}),
              (e.savedAmount||0)>0&&!isOpen&&t("div",{style:{fontSize:10,color:c.mt,fontFamily:'var(--nf)',marginTop:2},children:"Saved "+fm(e.savedAmount,currency)+" · "+Math.round(pct*100)+"%"}),
            ]}),
          ]}),
          o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:isPast?c.tm:isBig?c.ro:c.tx},children:fm(e.amount,currency)}),
            t("button",{onClick:ev=>{ev.stopPropagation();onDelete(e.id)},style:{padding:4,background:"transparent",border:"none",color:c.tm,cursor:"pointer"},children:t(X,{size:13})}),
          ]}),
        ]}),
        !isOpen&&(e.savedAmount||0)>0&&e.amount>0&&t("div",{style:{height:3,background:c.sf2},children:t("div",{style:{height:3,width:Math.round(pct*100)+"%",background:pct>=1?c.mt:c.ac,borderRadius:99}})}),
        isOpen&&o("div",{style:{borderTop:`1px solid ${c.brs}`,padding:16},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.ac,letterSpacing:1,marginBottom:10},children:"SAVINGS PLAN"}),
          o("div",{style:{marginBottom:10},children:[
            o("div",{className:"f ia jb",style:{marginBottom:5},children:[
              t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.mt},children:Math.round(pct*100)+"% saved"}),
              t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:remaining>0?fm(remaining,currency)+" left":"Fully saved ✓"}),
            ]}),
            t("div",{style:{height:7,background:c.sf2,borderRadius:99},children:t("div",{style:{height:7,width:Math.round(pct*100)+"%",background:pct>=1?c.mt:c.ac,borderRadius:99,transition:"width 0.3s"}})}),
          ]}),
          o("div",{style:{marginBottom:12},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"SAVED SO FAR"}),
            t("input",{value:eSaved,onChange:ev=>sESaved(ev.target.value),type:"number",placeholder:"0",style:inpSt(true)}),
          ]}),
          o("div",{className:"g g2",style:{gap:8,marginBottom:16},children:[
            o("div",{style:{background:c.sf2,borderRadius:10,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1,marginBottom:3},children:"SAVE / DAY"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:perDay>0?c.tx:c.mt},children:perDay>0?fm(Math.ceil(perDay),currency):remaining<=0?"Done ✓":"—"})]}),
            o("div",{style:{background:c.sf2,borderRadius:10,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1,marginBottom:3},children:"SAVE / MONTH"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:perMonth>0?c.tx:c.mt},children:perMonth>0?fm(Math.ceil(perMonth),currency):remaining<=0?"Done ✓":"—"})]}),
            o("div",{style:{background:c.sf2,borderRadius:10,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1,marginBottom:3},children:"TIME LEFT"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:isPast?c.ro:c.tx},children:isPast?"Overdue":daysLeft===0?"Today":daysLeft+"d / "+monthsLeft+"mo"})]}),
            o("div",{style:{background:c.sf2,borderRadius:10,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1,marginBottom:3},children:"REMAINING"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:remaining>0?c.co:c.mt},children:remaining>0?fm(remaining,currency):"✓ Done"})]}),
          ]}),
          t(Hr,{}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.ac,letterSpacing:1,margin:"12px 0 10px"},children:"EDIT DETAILS"}),
          t("input",{value:eTitle,onChange:ev=>sETitle(ev.target.value),placeholder:"Name",style:{...inpSt(false),marginBottom:8}}),
          o("div",{className:"g g2",style:{gap:8,marginBottom:8},children:[
            t("input",{value:eAmt,onChange:ev=>sEAmt(ev.target.value),placeholder:"Amount",type:"number",style:inpSt(true)}),
            t("input",{value:eDt,onChange:ev=>sEDt(ev.target.value),type:"date",style:{...inpSt(true),fontSize:13}}),
          ]}),
          accounts.length>0&&o("div",{style:{marginBottom:8},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"LINKED ACCOUNT (OPTIONAL)"}),
            t("div",{className:"f sx",style:{gap:6},children:[t("button",{onClick:()=>sEAccId(""),className:"act95 tr",style:{padding:"6px 12px",background:eAccId===""?c.sf3:c.sf2,border:`1px solid ${eAccId===""?c.ac:c.brs}`,borderRadius:999,fontSize:12,color:eAccId===""?c.tx:c.td,flexShrink:0},children:"None"}),...accounts.map(a=>t("button",{key:a.id,onClick:()=>sEAccId(a.id),className:"act95 tr",style:{padding:"6px 12px",background:eAccId===a.id?c.sf3:c.sf2,border:`1px solid ${eAccId===a.id?c.ac:c.brs}`,borderRadius:999,fontSize:12,color:eAccId===a.id?c.tx:c.td,flexShrink:0},children:a.emoji+" "+a.name}))]})
          ]}),
          t("input",{value:eCat,onChange:ev=>sECat(ev.target.value),placeholder:"Category (optional)",style:{...inpSt(false),marginBottom:8}}),
          t("input",{value:eNote,onChange:ev=>sENote(ev.target.value),placeholder:"Note (optional)",style:{...inpSt(false),marginBottom:12}}),
          o("div",{className:"f ia",style:{gap:8},children:[
            t("button",{onClick:doUpdate,className:"act90 trt",style:{flex:1,padding:"10px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:8,fontSize:13,fontWeight:600,border:"none"},children:"Save Changes"}),
            t("button",{onClick:()=>{onDelete(e.id);sOpenId(null)},className:"act90 trt",style:{padding:"10px 16px",background:c.ro+"20",color:c.ro,borderRadius:8,fontSize:13,fontWeight:600,border:`1px solid ${c.ro}30`},children:"Delete"}),
          ]}),
        ]}),
      ]});
    })})
  ]});
}
function InvCalc({data,onSave,onDelete,onClose}){
  const{currency,investmentPlans=[]}=data;
  const[mode,setMode]=useState("endAmt");
  const[label,setLabel]=useState("");
  const[startAmt,setStartAmt]=useState("100000");
  const[contrib,setContrib]=useState("5000");
  const[contribFreq,setContribFreq]=useState("monthly");
  const[compFreq,setCompFreq]=useState("monthly");
  const[rate,setRate]=useState("12");
  const[years,setYears]=useState("10");
  const[targetAmt,setTargetAmt]=useState("1000000");
  const[result,setResult]=useState(null);
  const[showTable,setShowTable]=useState(false);

  const simulate=(P,mSIP,yrC,annRate,numYears,cf)=>{
    const ppy=cf==="quarterly"?4:cf==="halfyearly"?2:cf==="yearly"?1:12;
    const moPerP=12/ppy;
    let bal=P,invested=P;const rp=annRate/100/ppy;const rows=[];
    for(let yr=1;yr<=Math.round(numYears);yr++){
      for(let p=1;p<=ppy;p++){
        const sipForPeriod=mSIP*moPerP;
        bal+=sipForPeriod;invested+=sipForPeriod;
        bal*=(1+rp);
      }
      bal+=yrC;invested+=yrC;
      rows.push({year:yr,balance:Math.round(bal),invested:Math.round(invested),interest:Math.round(bal-invested)});
    }
    return rows;
  };
  const getFV=(P,mSIP,yrC,annRate,numYears,cf)=>{const rows=simulate(P,mSIP,yrC,annRate,numYears,cf);return rows.length?rows[rows.length-1].balance:P};
  const solveP=(target,mSIP,yrC,annRate,numYears,cf)=>{let lo=0,hi=target*10;for(let i=0;i<60;i++){const mid=(lo+hi)/2;getFV(mid,mSIP,yrC,annRate,numYears,cf)>target?hi=mid:lo=mid}return(lo+hi)/2};
  const solveRate=(P,mSIP,yrC,target,numYears,cf)=>{let lo=0,hi=100;for(let i=0;i<60;i++){const mid=(lo+hi)/2;getFV(P,mSIP,yrC,mid,numYears,cf)>target?hi=mid:lo=mid}return(lo+hi)/2};
  const solveYears=(P,mSIP,yrC,annRate,target,cf)=>{let lo=0,hi=100;for(let i=0;i<60;i++){const mid=(lo+hi)/2;getFV(P,mSIP,yrC,annRate,mid,cf)>target?hi=mid:lo=mid}return(lo+hi)/2};

  const calculate=()=>{
    const P=parseFloat(startAmt)||0,C=parseFloat(contrib)||0,R=parseFloat(rate)||0;
    const Y=parseFloat(years)||0,T=parseFloat(targetAmt)||0;
    const mSIP=contribFreq==="monthly"?C:0,yrC=contribFreq==="annual"?C:0;
    let solvedP=P,solvedR=R,solvedY=Y;
    if(mode==="startAmt")solvedP=solveP(T,mSIP,yrC,R,Y,compFreq);
    else if(mode==="rate")solvedR=solveRate(P,mSIP,yrC,T,Y,compFreq);
    else if(mode==="years")solvedY=solveYears(P,mSIP,yrC,R,T,compFreq);
    const rows=simulate(solvedP,mSIP,yrC,solvedR,solvedY,compFreq);
    if(!rows.length)return;
    const last=rows[rows.length-1];
    const cagr=solvedP>0?((last.balance/solvedP)**(1/solvedY)-1)*100:0;
    setResult({mode,compFreq,P:solvedP,mSIP,yrC,rate:solvedR,years:solvedY,finalAmount:last.balance,totalInvested:last.invested,totalInterest:last.interest,cagr,rows});
  };

  const MODES=[{id:"endAmt",l:"End Amount"},{id:"startAmt",l:"Start Amount"},{id:"rate",l:"Return Rate"},{id:"years",l:"Duration"}];
  const FREQ=[{id:"monthly",l:"Monthly"},{id:"annual",l:"Annual"},{id:"none",l:"None"}];
  const COMP=[{id:"monthly",l:"Monthly"},{id:"quarterly",l:"Quarterly"},{id:"halfyearly",l:"Half-Yearly"},{id:"yearly",l:"Yearly"}];
  const inpS={width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"};

  const SvgInvChart=({rows,height=160})=>{
    if(!rows||rows.length<2)return null;
    const W=300,padB=24,padT=6,padL=0,H=height-padB-padT;
    const maxV=Math.max(...rows.map(r=>r.balance),1);
    const scX=i=>padL+(i/(rows.length-1))*(W-padL);
    const scY=v=>padT+H-v/maxV*H;
    const balPts=rows.map((r,i)=>`${scX(i)},${scY(r.balance)}`).join(" ");
    const invPts=rows.map((r,i)=>`${scX(i)},${scY(r.invested)}`).join(" ");
    const step=Math.max(1,Math.floor(rows.length/5));
    const lbls=rows.filter((_,i)=>i===0||i===rows.length-1||i%step===0);
    return ce("svg",{width:"100%",height,viewBox:`0 0 ${W} ${height}`,preserveAspectRatio:"none",style:{display:"block"}},
      ce("defs",{},
        ce("linearGradient",{id:"icg1",x1:"0",y1:"0",x2:"0",y2:"1"},ce("stop",{offset:"0%",stopColor:c.mt,stopOpacity:.45}),ce("stop",{offset:"100%",stopColor:c.mt,stopOpacity:.05})),
        ce("linearGradient",{id:"icg2",x1:"0",y1:"0",x2:"0",y2:"1"},ce("stop",{offset:"0%",stopColor:c.ac,stopOpacity:.35}),ce("stop",{offset:"100%",stopColor:c.ac,stopOpacity:.05}))
      ),
      ce("polygon",{points:`${scX(0)},${padT+H} ${balPts} ${scX(rows.length-1)},${padT+H}`,fill:"url(#icg1)"}),
      ce("polygon",{points:`${scX(0)},${padT+H} ${invPts} ${scX(rows.length-1)},${padT+H}`,fill:"url(#icg2)"}),
      ce("polyline",{points:balPts,fill:"none",stroke:c.mt,strokeWidth:1.8,strokeLinejoin:"round",strokeLinecap:"round"}),
      ce("polyline",{points:invPts,fill:"none",stroke:c.ac,strokeWidth:1.5,strokeLinejoin:"round",strokeLinecap:"round",strokeDasharray:"4 3"}),
      ...lbls.map(r=>{const i=rows.indexOf(r);return ce("text",{key:r.year,x:scX(i),y:height-5,textAnchor:"middle",fontSize:8,fill:c.tm,fontFamily:'var(--nf)'},r.year+"y")})
    );
  };

  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:t("em",{children:"Investment Calculator"}),onBack:onClose}),
    o("div",{style:{display:"flex",gap:4,background:c.sf2,borderRadius:999,padding:4,marginBottom:16},children:MODES.map(m=>t("button",{key:m.id,onClick:()=>{setMode(m.id);setResult(null)},className:"act95 tr f1",style:{padding:"7px 0",background:mode===m.id?c.sf3:"transparent",color:mode===m.id?c.tx:c.td,borderRadius:999,fontSize:10,fontFamily:'var(--nf)',letterSpacing:.4,fontWeight:mode===m.id?600:400,border:mode===m.id?`1px solid ${c.brs}`:"none"},children:m.l}))}),
    o("div",{style:{background:c.sfg,borderRadius:14,padding:16,border:`1px solid ${c.brs}`,marginBottom:16},children:[
      mode!=="startAmt"&&o("div",{style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"STARTING AMOUNT"}),
        t("input",{value:startAmt,onChange:e=>setStartAmt(e.target.value),type:"number",placeholder:"100000",style:inpS}),
      ]}),
      o("div",{style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"CONTRIBUTION"}),
        t("input",{value:contrib,onChange:e=>setContrib(e.target.value),type:"number",placeholder:"5000",style:{...inpS,marginBottom:8}}),
        o("div",{className:"f ia",style:{gap:6},children:FREQ.map(f=>t("button",{key:f.id,onClick:()=>setContribFreq(f.id),className:"act95 tr",style:{padding:"5px 14px",background:contribFreq===f.id?c.ac:c.sf2,color:contribFreq===f.id?(c.onAc||"#0a0a0a"):c.td,borderRadius:999,fontSize:11,fontFamily:'var(--nf)',fontWeight:600,border:"none"},children:f.l}))}),
      ]}),
      o("div",{style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"COMPOUNDING"}),
        o("div",{className:"f ia",style:{gap:6,flexWrap:"wrap"},children:COMP.map(f=>t("button",{key:f.id,onClick:()=>{setCompFreq(f.id);setResult(null)},className:"act95 tr",style:{padding:"5px 12px",background:compFreq===f.id?c.sf3:c.sf2,color:compFreq===f.id?c.tx:c.td,borderRadius:999,fontSize:11,fontFamily:'var(--nf)',fontWeight:compFreq===f.id?600:400,border:`1px solid ${compFreq===f.id?c.ac:c.brs}`},children:f.l}))}),
      ]}),
      mode!=="rate"&&o("div",{style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"ANNUAL RETURN (%)"}),
        t("input",{value:rate,onChange:e=>setRate(e.target.value),type:"number",placeholder:"12",style:inpS}),
      ]}),
      mode!=="years"&&o("div",{style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"DURATION (YEARS)"}),
        t("input",{value:years,onChange:e=>setYears(e.target.value),type:"number",placeholder:"10",style:inpS}),
      ]}),
      mode!=="endAmt"&&o("div",{style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:mode==="startAmt"?"TARGET CORPUS":mode==="rate"?"TARGET AMOUNT":"TARGET AMOUNT"}),
        t("input",{value:targetAmt,onChange:e=>setTargetAmt(e.target.value),type:"number",placeholder:"1000000",style:inpS}),
      ]}),
      t("button",{onClick:calculate,className:"act90 trt w100",style:{padding:"12px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:14,fontWeight:600,border:"none",marginTop:4},children:"Calculate"}),
    ]}),
    result&&o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:16,marginBottom:16},children:[
      o("div",{className:"g g3",style:{gap:8,marginBottom:16},children:[
        o("div",{style:{background:c.sf2,borderRadius:10,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1,marginBottom:3},children:mode==="rate"?"RETURN RATE":mode==="years"?"DURATION":mode==="startAmt"?"START NEEDED":"FINAL VALUE"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:700,color:c.mt},children:mode==="rate"?result.rate.toFixed(2)+"%":mode==="years"?Math.round(result.years)+"y":fs(result.finalAmount,currency)})]}),
        o("div",{style:{background:c.sf2,borderRadius:10,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1,marginBottom:3},children:"TOTAL INVESTED"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx},children:fs(result.totalInvested,currency)})]}),
        o("div",{style:{background:c.sf2,borderRadius:10,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1,marginBottom:3},children:"INTEREST EARNED"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.co},children:fs(result.totalInterest,currency)})]}),
      ]}),
      o("div",{className:"f ia jb",style:{marginBottom:12},children:[
        o("div",{className:"f ia",style:{gap:8},children:[
          t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"CAGR"}),
          t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:700,color:c.ac}},result.cagr.toFixed(2)+"%"),
        ]}),
        o("div",{className:"f ia",style:{gap:8},children:[
          t("span",{style:{width:12,height:3,borderRadius:99,background:c.mt,display:"inline-block"}}),t("span",{style:{fontSize:10,color:c.td,fontFamily:'var(--nf)'},children:"Balance"}),
          t("span",{style:{width:12,height:2,borderRadius:99,background:c.ac,display:"inline-block",marginLeft:6}}),t("span",{style:{fontSize:10,color:c.td,fontFamily:'var(--nf)'},children:"Invested"}),
        ]}),
      ]}),
      t(SvgInvChart,{rows:result.rows,height:160}),
      t("button",{onClick:()=>setShowTable(s=>!s),className:"act95 tr",style:{width:"100%",marginTop:12,padding:"8px",background:c.sf2,color:c.td,borderRadius:8,fontSize:11,fontFamily:'var(--nf)',letterSpacing:.5,border:"none"},children:showTable?"HIDE YEAR TABLE ▲":"SHOW YEAR TABLE ▼"}),
      showTable&&o("div",{style:{marginTop:8,overflowX:"auto"},children:[
        o("div",{style:{display:"grid",gridTemplateColumns:"40px 1fr 1fr 1fr 1fr",gap:"1px 0",minWidth:300},children:[
          ...["YR","BALANCE","INVESTED","INTEREST","GROWTH"].map((h,i)=>t("div",{key:i,style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:.8,padding:"4px 6px",background:c.sf2,textAlign:i>0?"right":"center"}},h)),
          ...result.rows.flatMap((r,i)=>[
            t("div",{key:"y"+i,style:{fontFamily:'var(--nf)',fontSize:11,color:c.td,padding:"5px 6px",background:i%2?c.sf2+"80":"transparent",textAlign:"center",borderTop:`1px solid ${c.brs}`}},r.year),
            t("div",{key:"b"+i,style:{fontFamily:'var(--nf)',fontSize:11,color:c.tx,padding:"5px 6px",background:i%2?c.sf2+"80":"transparent",textAlign:"right",borderTop:`1px solid ${c.brs}`}},fs(r.balance,currency)),
            t("div",{key:"i"+i,style:{fontFamily:'var(--nf)',fontSize:11,color:c.td,padding:"5px 6px",background:i%2?c.sf2+"80":"transparent",textAlign:"right",borderTop:`1px solid ${c.brs}`}},fs(r.invested,currency)),
            t("div",{key:"int"+i,style:{fontFamily:'var(--nf)',fontSize:11,color:c.co,padding:"5px 6px",background:i%2?c.sf2+"80":"transparent",textAlign:"right",borderTop:`1px solid ${c.brs}`}},fs(r.interest,currency)),
            t("div",{key:"g"+i,style:{fontFamily:'var(--nf)',fontSize:11,color:c.mt,padding:"5px 6px",background:i%2?c.sf2+"80":"transparent",textAlign:"right",borderTop:`1px solid ${c.brs}`}},r.invested>0?"+"+Math.round((r.balance/r.invested-1)*100)+"%":"—"),
          ]),
        ]}),
      ]}),
    ]}),
    result&&o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:16,marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:8},children:"SAVE SCENARIO"}),
      t("input",{value:label,onChange:e=>setLabel(e.target.value),placeholder:"Scenario name (e.g. NIFTY SIP 10yr)",style:{width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--tf)',outline:"none",boxSizing:"border-box",marginBottom:10}}),
      t("button",{onClick:()=>{if(!label.trim())return;onSave({...result,label:label.trim()});setLabel("")},className:"act90 trt w100",style:{padding:"11px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:13,fontWeight:600,border:"none"},children:"Save Scenario"}),
    ]}),
    investmentPlans.length>0&&o("div",{style:{marginTop:8},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:10},children:"SAVED SCENARIOS"}),
      o("div",{style:{display:"flex",flexDirection:"column",gap:8},children:investmentPlans.map(p=>o("div",{key:p.id,style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[
        o("div",{className:"f ia jb",children:[
          o("button",{onClick:()=>{setMode(p.mode||"endAmt");setResult(p);setShowTable(false)},className:"f1 tl act99",style:{background:"transparent",border:"none",textAlign:"left"},children:[
            t("div",{style:{fontSize:13,color:c.tx,fontWeight:500,marginBottom:3},children:p.label}),
            o("div",{className:"f ia",style:{gap:10,flexWrap:"wrap"},children:[
              o("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.mt},children:[fs(p.finalAmount,currency)," final"]}),
              o("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.td},children:[p.rate.toFixed(1),"% · ",Math.round(p.years),"y"]}),
              o("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.ac},children:[p.cagr.toFixed(1),"% CAGR"]}),
            ]}),
          ]}),
          t("button",{onClick:()=>onDelete(p.id),style:{padding:4,background:"transparent",border:"none",color:c.tm},children:t(X,{size:13})}),
        ]}),
      ]}))}),
    ]}),
  ]});
}
function ExpPlanner({data,onSave,onDelete,onClose}){
  const{currency,expenses=[],financeProfile,budget,monthStartDay=1,expensePlans=[]}=data;const recurring=(data.recurring||[]).filter(r=>!r.stopped);
  const[name,sName]=useState("");
  const[cost,sCost]=useState("");
  const[tenure,setTenure]=useState(12);
  const[rate,sRate]=useState("12");
  const[result,sResult]=useState(null);
  const[editDet,sEditDet]=useState(false);
  const[manIncome,sManIncome]=useState("");
  const[manRec,sManRec]=useState("");
  const msd=monthStartDay;
  const TENURES=[{v:0,l:"Full payment"},{v:3,l:"3 months"},{v:6,l:"6 months"},{v:12,l:"12 months"},{v:24,l:"24 months"}];
  const monthlyRecurring=useMemo(()=>recurring.reduce((s,r)=>s+r.amount*(MX[r.frequency]||1),0),[recurring]);
  const monthlyIncome=useMemo(()=>{const fp=financeProfile||{};if(fp.monthlyIncome)return fp.monthlyIncome;const mst=ps(new Date(),msd);return expenses.filter(e=>e.type==="income"&&e.date>=mst).reduce((s,e)=>_ad(s,e.amount),0)||0},[financeProfile,expenses,msd]);
  const effIncome=manIncome!=""?parseFloat(manIncome)||0:monthlyIncome;
  const effRecurring=manRec!=""?parseFloat(manRec)||0:monthlyRecurring;
  const calcEMI=(principal,months,annualRate)=>{if(months===0)return 0;const r=annualRate/12/100;if(r===0)return principal/months;return principal*r*Math.pow(1+r,months)/(Math.pow(1+r,months)-1)};
  const analyse=()=>{
    const p=parseFloat(cost),r=parseFloat(rate)||0;
    if(!name.trim()||!p)return;
    const emi=tenure===0?p:calcEMI(p,tenure,r);
    const totalPayable=tenure===0?p:emi*tenure;
    const interest=totalPayable-p;
    const surplus=effIncome-effRecurring;
    const afterEMI=surplus-emi;
    const incomeRatio=effIncome>0?afterEMI/effIncome:0;
    const verdict=afterEMI>=effIncome*0.2?"green":afterEMI>=0?"yellow":"red";
    const breakEven=tenure===0?null:new Date(Date.now()+tenure*30*864e5);
    const safeRec=TENURES.slice(1).find(t2=>{const e=calcEMI(p,t2.v,r);return (surplus-e)>=effIncome*0.15})||null;
    sResult({name:name.trim(),cost:p,tenure,rate:r,emi,totalPayable,interest,surplus,afterEMI,incomeRatio,verdict,breakEven,safeRec,monthlyIncome:effIncome,monthlyRecurring:effRecurring});
  };
  const VerdictColors={green:c.mt,yellow:c.gd,red:c.ro};
  const VerdictLabels={green:"✓ Comfortable",yellow:"⚠ Tight but possible",red:"✗ Unaffordable"};
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:t("em",{children:"Expense Planner"}),onBack:onClose}),
    o("div",{style:{background:c.sfg,borderRadius:14,padding:16,border:`1px solid ${c.brs}`,marginBottom:16},children:[
      t("div",{style:{fontFamily:c.hf,fontSize:15,marginBottom:12},children:"Can I afford this?"}),
      t("input",{value:name,onChange:e=>sName(e.target.value),placeholder:"Product name (e.g. MacBook, TV, Bike)",style:{width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--tf)',boxSizing:"border-box",marginBottom:8,outline:"none"}}),
      o("div",{className:"g g2",style:{gap:8,marginBottom:8},children:[
        t("input",{value:cost,onChange:e=>sCost(e.target.value),placeholder:`Total cost (${currency})`,type:"number",style:{padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",width:"100%",boxSizing:"border-box"}}),
        t("input",{value:rate,onChange:e=>sRate(e.target.value),placeholder:"Interest % p.a.",type:"number",style:{padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",width:"100%",boxSizing:"border-box"}}),
      ]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:"EMI TENURE"}),
      t("div",{style:{display:"flex",gap:6,flexWrap:"wrap",marginBottom:14},children:TENURES.map(t2=>t("button",{key:t2.v,onClick:()=>setTenure(t2.v),className:"act90 trt",style:{padding:"6px 12px",borderRadius:8,background:tenure===t2.v?c.ac:"transparent",color:tenure===t2.v?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${tenure===t2.v?c.ac:c.brs}`,fontSize:12,fontFamily:'var(--nf)'},children:t2.l}))}),
      o("div",{style:{background:c.sf2,borderRadius:10,padding:"10px 12px",marginBottom:14},children:[
        o("div",{className:"f ia jb",style:{marginBottom:8},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:editDet?"EDIT VALUES":"AUTO-DETECTED FROM YOUR DATA"}),
          t("button",{onClick:()=>{if(editDet){sManIncome("");sManRec("")}else{sManIncome(String(monthlyIncome||""));sManRec(String(Math.round(monthlyRecurring)||""))}sEditDet(e=>!e)},style:{background:"transparent",border:"none",color:editDet?c.ac:c.tm,padding:"2px 4px"},children:editDet?t(X,{size:13}):t(Pencil,{size:13})}),
        ]}),
        editDet?o("div",{className:"g g2",style:{gap:8},children:[
          o("div",{children:[t("div",{style:{fontSize:10,color:c.td,marginBottom:4},children:"Monthly income"}),t("input",{type:"number",value:manIncome,onChange:e=>sManIncome(e.target.value),placeholder:String(monthlyIncome||"0"),style:{width:"100%",padding:"8px 10px",borderRadius:8,border:`1px solid ${c.brs}`,background:c.sfg,color:c.tx,fontSize:13,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"}})]}),
          o("div",{children:[t("div",{style:{fontSize:10,color:c.td,marginBottom:4},children:"Recurring/mo"}),t("input",{type:"number",value:manRec,onChange:e=>sManRec(e.target.value),placeholder:String(Math.round(monthlyRecurring)||"0"),style:{width:"100%",padding:"8px 10px",borderRadius:8,border:`1px solid ${c.brs}`,background:c.sfg,color:c.tx,fontSize:13,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"}})]}),
        ]}):o("div",{className:"g g2",style:{gap:8},children:[
          o("div",{children:[t("div",{style:{fontSize:10,color:c.td,marginBottom:2},children:"Monthly income"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.mt},children:monthlyIncome>0?fm(monthlyIncome,currency):"Not set"})]}),
          o("div",{children:[t("div",{style:{fontSize:10,color:c.td,marginBottom:2},children:"Recurring/mo"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.co},children:fm(monthlyRecurring,currency)})]}),
        ]}),
      ]}),
      t("button",{onClick:analyse,className:"act90 trt",style:{width:"100%",padding:"12px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:14,fontWeight:600,border:"none"},children:"Analyse Affordability"}),
    ]}),
    result&&o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${VerdictColors[result.verdict]}50`,overflow:"hidden",marginBottom:16},children:[
      o("div",{style:{padding:"14px 16px",background:`linear-gradient(135deg,${VerdictColors[result.verdict]}15 0%,transparent 70%)`,borderBottom:`1px solid ${c.brs}`},children:[
        o("div",{className:"f ia jb",children:[
          o("div",{children:[t("div",{style:{fontFamily:c.hf,fontSize:17},children:result.name}),t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:VerdictColors[result.verdict],fontWeight:700,marginTop:3,letterSpacing:.5},children:VerdictLabels[result.verdict]})]}),
          o("div",{className:"trc",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:22,fontWeight:600,color:VerdictColors[result.verdict]},children:fm(result.cost,currency)}),t("div",{style:{fontSize:10,color:c.tm,fontFamily:'var(--nf)'},children:result.tenure===0?"Full payment":result.tenure+"mo EMI"})]}),
        ]}),
      ]}),
      o("div",{style:{padding:"14px 16px"},children:[
        o("div",{className:"g g3",style:{gap:0,marginBottom:12},children:[
          o("div",{style:{padding:"10px 0",borderRight:`1px solid ${c.brs}`,paddingRight:12,marginRight:12},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"EMI / MONTH"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:700,color:c.tx},children:result.tenure===0?"One-time":fm(result.emi,currency)})]}),
          o("div",{style:{padding:"10px 0",borderRight:`1px solid ${c.brs}`,paddingRight:12,marginRight:12},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"SURPLUS AFTER"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:700,color:result.afterEMI>=0?c.mt:c.ro},children:(result.afterEMI>=0?"+":"")+fm(result.afterEMI,currency)})]}),
          o("div",{style:{padding:"10px 0"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:4},children:"INTEREST PAID"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:700,color:c.td},children:result.tenure===0?"Nil":fm(result.interest,currency)})]}),
        ]}),
        result.breakEven&&o("div",{style:{background:c.sf2,borderRadius:8,padding:"10px 12px",marginBottom:10},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:3},children:"BREAK-EVEN — EMI ENDS"}),
          t("div",{style:{fontSize:14,fontWeight:500,color:c.tx},children:result.breakEven.toLocaleDateString("en-US",{month:"long",year:"numeric"})+" ("+result.tenure+" payments)"}),
        ]}),
        result.verdict!=="green"&&result.safeRec&&o("div",{style:{background:c.mt+"10",borderRadius:8,padding:"10px 12px",border:`1px solid ${c.mt}30`,marginBottom:10},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.mt,letterSpacing:1,marginBottom:3},children:"RECOMMENDED TENURE"}),
          t("div",{style:{fontSize:13,color:c.tx},children:`Try ${result.safeRec.l} — keeps you comfortably in the green`}),
        ]}),
        result.verdict==="red"&&!result.safeRec&&o("div",{style:{background:c.ro+"10",borderRadius:8,padding:"10px 12px",border:`1px solid ${c.ro}30`,marginBottom:10},children:t("div",{style:{fontSize:13,color:c.tx},children:"No EMI tenure works within your current income. Consider saving up first or increasing income."})}),
        t("button",{onClick:()=>onSave({name:result.name,cost:result.cost,tenure:result.tenure,rate:result.rate,emi:result.emi,verdict:result.verdict,breakEven:result.breakEven?.getTime()||null,surplus:result.surplus,afterEMI:result.afterEMI}),className:"act90 trt",style:{width:"100%",padding:"10px",background:c.sf2,color:c.tx,borderRadius:8,fontSize:13,fontWeight:500,border:`1px solid ${c.brs}`,marginTop:4},children:"💾  Save this plan"}),
      ]}),
    ]}),
    expensePlans.length>0&&o("div",{children:[
      t("div",{style:{fontFamily:c.hf,fontSize:16,color:c.tx,marginBottom:10},children:"Saved plans"}),
      t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflow:"hidden"},children:expensePlans.map((p,i)=>{const vc=VerdictColors[p.verdict]||c.td;return o("div",{key:p.id,className:"f ia jb",style:{padding:"13px 16px",borderBottom:i===expensePlans.length-1?"none":`1px solid ${c.brs}`},children:[
        o("div",{className:"f1",children:[
          o("div",{className:"f ia",style:{gap:8},children:[t("div",{style:{fontSize:14,fontWeight:500,color:c.tx},children:p.name}),t("span",{style:{fontSize:9,background:vc+"20",color:vc,borderRadius:4,padding:"1px 6px",fontFamily:'var(--nf)',fontWeight:600},children:p.verdict?.toUpperCase()})]}),
          o("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm,marginTop:3},children:[fm(p.cost,currency),p.tenure>0?" · "+p.tenure+"mo EMI · "+fm(p.emi,currency)+"/mo":" · Full payment"," · ",new Date(p.savedAt).toLocaleDateString("en-US",{month:"short",day:"numeric"})]}),
        ]}),
        t("button",{onClick:()=>onDelete(p.id),style:{padding:4,background:"transparent",border:"none",color:c.tm,cursor:"pointer",flexShrink:0},children:t(X,{size:13})}),
      ]})})}),
    ]}),
  ]});
}
function ResetCurrencies({data,persist,onClose}){
const[replaced,sReplaced]=useState(new Set());
const nrE=data.expenses.filter(e=>e.currency&&e.currency!=="₹"&&!replaced.has(e.id));
const nrA=data.accounts.filter(a=>a.currency&&a.currency!=="₹"&&!replaced.has(a.id));
const nrR=(data.recurring||[]).filter(r=>r.currency&&r.currency!=="₹"&&!replaced.has(r.id));
const total=nrE.length+nrA.length+nrR.length;
const replaceOne=(type,id)=>{
  sReplaced(prev=>new Set([...prev,id]));
  if(type==="expense")persist({expenses:data.expenses.map(e=>e.id===id?{...e,currency:"₹"}:e)});
  else if(type==="account")persist({accounts:data.accounts.map(a=>a.id===id?{...a,currency:"₹"}:a)});
  else if(type==="recurring")persist({recurring:(data.recurring||[]).map(r=>r.id===id?{...r,currency:"₹"}:r)});
};
const replaceAll=()=>{persist({expenses:data.expenses.map(e=>({...e,currency:"₹"})),accounts:data.accounts.map(a=>({...a,currency:"₹"})),recurring:(data.recurring||[]).map(r=>({...r,currency:"₹"}))});onClose();};
const mkRow=(type,id,label,sub,sym)=>o("div",{key:id,style:{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${c.brs}`},children:[
  t("span",{style:{background:c.sf2,color:c.tm,fontFamily:'var(--nf)',fontSize:9,letterSpacing:.5,padding:"2px 6px",borderRadius:4,flexShrink:0},children:type.toUpperCase()}),
  o("div",{style:{flex:1,overflow:"hidden"},children:[
    t("div",{style:{fontSize:13,color:c.tx,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:label}),
    sub?t("div",{style:{fontSize:11,color:c.tm,marginTop:1},children:sub}):null,
  ]}),
  t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.co,marginRight:4},children:sym}),
  t("button",{onClick:()=>replaceOne(type,id),className:"act90 trt",style:{padding:"5px 10px",background:c.sf3,border:`1px solid ${c.brs}`,borderRadius:8,color:c.tx,fontFamily:'var(--nf)',fontSize:11,flexShrink:0},children:"→₹"}),
]});
return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
  t(SH,{title:t("em",{children:"Reset Currencies"}),onBack:onClose}),
  total===0
    ?t("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:24,textAlign:"center",marginTop:16},children:[
        t("div",{style:{fontSize:28,marginBottom:8},children:"✓"}),
        t("div",{style:{fontSize:14,color:c.tx},children:"All entries are already in ₹"}),
      ]})
    :o("div",{children:[
        t("button",{onClick:replaceAll,className:"act90 trt w100",style:{marginBottom:20,padding:"13px 16px",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:12,fontFamily:'var(--nf)',fontSize:13,fontWeight:700,letterSpacing:.3},children:`Replace All → ₹  (${total} entries)`}),
        nrA.length>0?o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"0 16px",marginBottom:12},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,padding:"10px 0 6px"},children:"ACCOUNTS"}),
          ...nrA.map(a=>mkRow("account",a.id,a.emoji+" "+a.name,null,a.currency)),
        ]}):null,
        nrE.length>0?o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"0 16px",marginBottom:12},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,padding:"10px 0 6px"},children:"EXPENSES"}),
          ...nrE.map(e=>mkRow("expense",e.id,e.merchant||e.category||"Expense",new Date(e.date).toLocaleDateString("en-US",{month:"short",day:"numeric"}),e.currency)),
        ]}):null,
        nrR.length>0?o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"0 16px",marginBottom:12},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,padding:"10px 0 6px"},children:"RECURRING"}),
          ...nrR.map(r=>mkRow("recurring",r.id,r.merchant||r.category||"Recurring",r.frequency,r.currency)),
        ]}):null,
      ]}),
]});
}
function ThresholdRulesBlock({data,persist}){
  const rules=data.thresholdRules||[];
  const cards=data.cards||[];
  const accounts=data.accounts||[];
  const cats=useMemo(()=>ceAll(),[]);
  const currency=data.currency;
  const[showForm,sShowForm]=useState(false);
  const[tType,sTType]=useState("card");
  const[tId,sTId]=useState("");
  const[op,sOp]=useState(">");
  const[amt,sAmt]=useState("");
  const targets=tType==="card"?cards:tType==="account"?accounts:tType==="category"?cats:[];
  const canAdd=(tType==="overall"||tId)&&amt&&!isNaN(parseFloat(amt))&&parseFloat(amt)>0;
  const addRule=()=>{
    if(!canAdd)return;
    const rule={id:"thr_"+Date.now()+"_"+Math.random().toString(36).slice(2,7),targetType:tType,targetId:tType==="overall"?null:tId,op,amount:parseFloat(amt),enabled:true,createdAt:Date.now()};
    persist({thresholdRules:[...rules,rule]});
    sTId("");sAmt("");sShowForm(false);
  };
  const toggleRule=(id)=>persist({thresholdRules:rules.map(r=>r.id===id?{...r,enabled:r.enabled===false}:r)});
  const deleteRule=(id)=>persist({thresholdRules:rules.filter(r=>r.id!==id)});
  const labelFor=(r)=>{
    if(r.targetType==="overall")return"Overall spend";
    if(r.targetType==="card")return(cards.find(x=>x.id===r.targetId)||{}).name||"Deleted card";
    if(r.targetType==="account")return(accounts.find(x=>x.id===r.targetId)||{}).name||"Deleted account";
    if(r.targetType==="category"){const cc=co(r.targetId);return cc?cc.label:r.targetId}
    return"?";
  };
  const typeIcon={card:"💳",account:"🏦",category:"🏷️",overall:"💰"};
  return o("div",{style:{marginTop:20},children:[
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"THRESHOLD RULES"}),
      t("button",{onClick:()=>sShowForm(v=>!v),className:"act90 trt",style:{fontSize:11,fontFamily:'var(--nf)',color:c.ac,background:"transparent",border:"none",padding:0},children:showForm?"Cancel":"+ Add rule"}),
    ]}),
    t("div",{style:{fontSize:11,color:c.tm,marginBottom:10,lineHeight:1.4},children:"Get an alert on Home (with a suggestion) when spending on a card, account, category, or overall crosses a limit for the current budget period."}),
    showForm&&o("div",{style:{background:c.sfg,borderRadius:14,padding:16,border:`1px solid ${c.brs}`,marginBottom:10},children:[
      t("div",{className:"g g4",style:{gap:6,marginBottom:10},children:["card","account","category","overall"].map(tt=>t("button",{key:tt,onClick:()=>{sTType(tt);sTId("")},className:"act95 tr",style:{padding:"8px 0",background:tType===tt?c.sf3:c.sf2,border:`1px solid ${tType===tt?c.ac:c.brs}`,borderRadius:9,fontSize:10.5,color:tType===tt?c.tx:c.td,textTransform:"capitalize"},children:tt}))}),
      tType!=="overall"&&t("select",{value:tId,onChange:e=>sTId(e.target.value),style:{width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--tf)',boxSizing:"border-box",marginBottom:10,outline:"none"},children:[t("option",{value:"",children:"Select "+tType+"…"}),...targets.map(x=>t("option",{key:x.id,value:x.id,children:(x.emoji?x.emoji+" ":"")+(x.name||x.label)}))]}),
      o("div",{className:"f ia",style:{gap:8,marginBottom:10},children:[
        o("div",{className:"g g2",style:{gap:6,flex:"0 0 110px"},children:[">",">="].map(o2=>t("button",{key:o2,onClick:()=>sOp(o2),className:"act95 tr",style:{padding:"10px 0",background:op===o2?c.sf3:c.sf2,border:`1px solid ${op===o2?c.ac:c.brs}`,borderRadius:9,fontSize:13,fontFamily:'var(--nf)',color:op===o2?c.tx:c.td},children:o2==="=="?"≥":o2}))}),
        t("input",{value:amt,onChange:e=>sAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Amount",type:"text",inputMode:"decimal",style:{flex:1,padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',boxSizing:"border-box",outline:"none"}}),
      ]}),
      t("button",{onClick:addRule,disabled:!canAdd,className:"act90 trt w100",style:{padding:"12px",background:canAdd?c.ac:c.sf2,color:canAdd?(c.onAc||"#0a0a0a"):c.tm,borderRadius:10,fontSize:14,fontWeight:600,border:"none",opacity:canAdd?1:0.6},children:"Add Rule"}),
    ]}),
    rules.length===0&&!showForm?t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",padding:"14px 0"},children:"No threshold rules yet"}):
    o("div",{style:{display:"flex",flexDirection:"column",gap:8},children:rules.map(r=>o("div",{key:r.id,className:"f ia jb",style:{background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,padding:"11px 14px",opacity:r.enabled===false?0.5:1},children:[
      o("div",{className:"f ia",style:{gap:8,minWidth:0},children:[
        t("span",{style:{fontSize:16,flexShrink:0},children:typeIcon[r.targetType]||"🔔"}),
        o("div",{style:{minWidth:0},children:[
          t("div",{className:"tru",style:{fontSize:13,color:c.tx,fontWeight:500},children:labelFor(r)}),
          t("div",{style:{fontSize:11,color:c.tm,fontFamily:'var(--nf)',marginTop:1},children:(r.op===">="?"≥":r.op)+" "+fm(r.amount,currency)}),
        ]}),
      ]}),
      o("div",{className:"f ia",style:{gap:10,flexShrink:0},children:[
        t("button",{onClick:()=>toggleRule(r.id),className:"act90 trt",style:{fontSize:10,fontFamily:'var(--nf)',letterSpacing:.5,color:r.enabled===false?c.tm:c.mt,background:"transparent",border:"none",padding:0},children:r.enabled===false?"OFF":"ON"}),
        t("button",{onClick:()=>deleteRule(r.id),style:{padding:4,background:"transparent",border:"none",color:c.tm,cursor:"pointer"},children:t(X,{size:14})}),
      ]}),
    ]}))}),
  ]});
}
function RowSettings({data,persist,onClose}){
  const cals=data.calculators||{},rp=cals.rowPrefs||{},[tab,sTab]=useState("base");
  const hasOv=tab!=="base"&&rp.ov&&rp.ov[tab];
  const layout=tab==="base"?rowNorm(rp.base):hasOv?rowNorm(rp.ov[tab]):rowNorm(rp.base);
  const editable=tab==="base"||hasOv;
  const write=nl=>persist({calculators:{...cals,rowPrefs:tab==="base"?{...rp,base:nl}:{...rp,ov:{...(rp.ov||{}),[tab]:nl}}}});
  const setItems=fn=>write({...layout,items:fn(layout.items)});
  const toggleOv=()=>{if(hasOv){const ov={...rp.ov};delete ov[tab];persist({calculators:{...cals,rowPrefs:{...rp,ov}}})}else persist({calculators:{...cals,rowPrefs:{...rp,ov:{...(rp.ov||{}),[tab]:layout}}}})};
  const move=(i,d)=>setItems(a=>{const j=i+d;if(j<0||j>=a.length)return a;const b=[...a];[b[i],b[j]]=[b[j],b[i]];return b});
  const preset=k=>{const def=rowDefault();let items=def.items;if(k==="minimal")items=items.map(x=>({...x,on:ROW_PRESETS.minimal.on.includes(x.id)}));else if(k==="everything")items=items.map(x=>({...x,on:true}));write({...layout,items})};
  const now=Date.now(),acc=(data.accounts||[])[0],card=(data.cards||[])[0];
  const sample={id:"_preview",type:"expense",amount:1499,currency:data.currency||"₹",accountId:acc?acc.id:null,cardId:card?card.id:null,category:"food",subcategory:"Restaurants",merchant:"Mehfil Restaurant",note:"Dinner with the team",needWant:"want",cashback:15,source:"recurring",splitId:"x",threadId:"t",reimbursedBy:"x",reimbursedAmount:500,photos:[1],date:now-36e5,hasTime:true};
  const tabs=[["base","Everywhere"],["home","Home"],["calendar","Calendar"],["search","Search"],["cards","Cards"],["list","Other lists"]];
  const chip=(on,l,fn,k)=>t("button",{key:k||l,onClick:fn,className:"act95 trt",style:{flexShrink:0,padding:"7px 13px",borderRadius:999,fontSize:12.5,background:on?c.ac+"26":c.sf2,border:`1px solid ${on?c.ac:c.brs}`,color:on?c.tx:c.td,fontWeight:on?600:400,whiteSpace:"nowrap"},children:l});
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Entry rows"}),onBack:onClose}),
    t("div",{style:{fontSize:12.5,color:c.td,lineHeight:1.5,marginBottom:12},children:"Choose what each entry shows, in which order and on which line. The preview updates as you change things."}),
    t("div",{style:{background:c.sfg,borderRadius:R,boxShadow:cardSh(),overflow:"hidden",marginBottom:6},children:t(TX,{expense:sample,accounts:data.accounts,cards:data.cards||[],isLast:true,rp:layout})}),
    t("div",{style:{fontSize:10.5,color:c.tm,textAlign:"center",marginBottom:14},children:"Preview with sample data"}),
    o("div",{className:"f",style:{gap:6,overflowX:"auto",paddingBottom:4,scrollbarWidth:"none"},children:tabs.map(([k,l])=>chip(tab===k,l,()=>sTab(k),k))}),
    tab!=="base"&&o("button",{onClick:toggleOv,className:"w100 f ia jb act98 trt",style:{marginTop:10,padding:"12px 14px",background:c.sfg,border:`1px solid ${hasOv?c.ac:c.brs}`,borderRadius:12,color:"inherit",textAlign:"left"},children:[t("span",{style:{fontSize:13,color:c.tx},children:"Use a different layout here"}),t("span",{style:{fontSize:12,fontWeight:700,color:hasOv?c.ac:c.tm,fontFamily:'var(--nf)'},children:hasOv?"ON":"OFF"})]}),
    !editable&&t("div",{style:{fontSize:12,color:c.tm,margin:"10px 2px",lineHeight:1.5},children:"This screen follows the “Everywhere” layout. Turn the switch on to give it its own."}),
    editable&&o(Fragment,{children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"16px 2px 8px"},children:"START FROM"}),
      o("div",{className:"f",style:{gap:6,overflowX:"auto"},children:[chip(false,"Minimal",()=>preset("minimal")),chip(false,"Balanced",()=>preset("balanced")),chip(false,"Everything",()=>preset("everything")),chip(false,"Reset",()=>write(rowDefault()))]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"16px 2px 8px"},children:"AMOUNT"}),
      o("div",{className:"f",style:{gap:6,overflowX:"auto"},children:[["full","Full amount"],["net","What you bear"],["both","Both"]].map(([k,l])=>chip(layout.amount===k,l,()=>write({...layout,amount:k}),k))}),
      t("div",{style:{fontSize:10.5,color:c.tm,margin:"6px 2px 0",lineHeight:1.4},children:"“What you bear” takes off reimbursed and lent amounts. “Both” shows the full amount with a small line underneath."}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"16px 2px 8px"},children:"ELEMENTS · TOP TO BOTTOM = ORDER"}),
      t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"2px 12px"},children:layout.items.map((it,i)=>{const d=ROW_ITEMS.find(x=>x.id===it.id);return o("div",{key:it.id,className:"f ia",style:{gap:8,padding:"10px 0",borderTop:i?`1px solid ${c.brs}`:"none",opacity:it.on?1:.55},children:[
        t("button",{onClick:()=>setItems(a=>a.map(x=>x.id===it.id?{...x,on:!x.on}:x)),role:"switch","aria-checked":it.on,"aria-label":d.l,className:"act90 trt",style:{width:42,height:24,borderRadius:12,border:"none",background:it.on?c.ac:c.sf2,position:"relative",flexShrink:0,padding:0},children:t("span",{style:{position:"absolute",top:3,left:it.on?21:3,width:18,height:18,borderRadius:9,background:it.on?"#0a0a0a":c.tm,transition:"left .2s cubic-bezier(.2,.9,.2,1)"}})}),
        t("div",{className:"f1 minw0",style:{fontSize:13,color:c.tx,lineHeight:1.3},children:d.l}),
        !d.fixed?t("button",{onClick:()=>setItems(a=>a.map(x=>x.id===it.id?{...x,line:x.line===3?2:3}:x)),"aria-label":"Change line",className:"act95 trt",style:{padding:"5px 9px",borderRadius:8,border:`1px solid ${c.brs}`,background:"transparent",color:c.td,fontSize:10.5,fontFamily:'var(--nf)',flexShrink:0},children:it.line===3?"TAGS":"DETAILS"}):t("span",{style:{fontSize:10,color:c.tm,fontFamily:'var(--nf)',flexShrink:0,padding:"5px 9px"},children:"TITLE"}),
        o("div",{className:"f",style:{gap:4,flexShrink:0},children:[t("button",{onClick:()=>move(i,-1),disabled:i===0,"aria-label":"Move up",className:"act90 trt",style:{width:28,height:28,borderRadius:8,border:`1px solid ${c.brs}`,background:"transparent",color:c.tx,opacity:i===0?.3:1},children:"↑"}),t("button",{onClick:()=>move(i,1),disabled:i===layout.items.length-1,"aria-label":"Move down",className:"act90 trt",style:{width:28,height:28,borderRadius:8,border:`1px solid ${c.brs}`,background:"transparent",color:c.tx,opacity:i===layout.items.length-1?.3:1},children:"↓"})]})]})})}),
      t("div",{style:{fontSize:10.5,color:c.tm,margin:"8px 2px 0",lineHeight:1.45},children:"DETAILS items sit on the second line, joined by “·”. TAGS items show as small chips on the third line. Only items an entry actually has will show."})]})
  ]});
}
/* Settings → Month-end report: when a category is worth a line in the report. */
const ME_RULE_DEF={pct:10,amt:500};
const meRule=d=>{const r=(d&&d.monthEndRule)||{};const pct=Number(r.pct),amt=Number(r.amt);return{pct:isFinite(pct)&&pct>=0?pct:ME_RULE_DEF.pct,amt:isFinite(amt)&&amt>=0?amt:ME_RULE_DEF.amt}};
function MonthEndRuleBlock({data,persist}){const r=meRule(data);const[pct,sPct]=useState(String(r.pct));const[amt,sAmt]=useState(String(r.amt));
const save=()=>{const p2=parseFloat(pct),a2=parseFloat(amt);persist({monthEndRule:{pct:isFinite(p2)&&p2>=0?p2:ME_RULE_DEF.pct,amt:isFinite(a2)&&a2>=0?a2:ME_RULE_DEF.amt}})};
const inp=(v,sv,suf)=>o("div",{className:"f ia f1",style:{gap:6,minWidth:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"0 10px"},children:[t("input",{value:v,onChange:e=>sv(e.target.value),onBlur:save,type:"number",inputMode:"decimal",style:{flex:1,minWidth:0,width:0,padding:"10px 0",border:"none",background:"transparent",color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none"}}),t("span",{style:{fontSize:12,color:c.tm},children:suf})]});
return o(Fragment,{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8,marginTop:20},children:"MONTH-END REPORT"}),
 o("div",{style:{background:c.sfg,borderRadius:14,padding:16,border:`1px solid ${c.brs}`,marginBottom:4},children:[
  t("div",{style:{fontSize:13,color:c.td,marginBottom:10,lineHeight:1.45},children:"In Stats → Month-end report, list a category when it changed by at least both of these (vs last month or vs its budget):"}),
  o("div",{className:"f",style:{gap:8},children:[inp(pct,sPct,"%"),inp(amt,sAmt,data.currency||"₹")]}),
  t("div",{style:{fontSize:11,color:c.tm,marginTop:8},children:"Default: 10% and "+(data.currency||"₹")+"500."})]})]})}

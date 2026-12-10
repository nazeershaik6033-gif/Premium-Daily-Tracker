// === MERCHANT MEMORY RULES ===
function MerchantRulesView({data,persist,onClose}){
  const mem=useMemo(()=>buildMerchantMemory(data.expenses,data.merchantRules),[data.expenses,data.merchantRules]);
  const known=useMemo(()=>mem.known(),[mem]);
  const rules=data.merchantRules||{};
  const[editKey,sEditKey]=useState(null);
  const cats=ceAll();
  const setRule=(key,category)=>{const nr={...rules,[key]:{...(rules[key]||{}),category}};persist({merchantRules:nr});sEditKey(null)};
  const clearRule=(key)=>{const nr={...rules};delete nr[key];persist({merchantRules:nr})};
  const rows=Array.from(new Set([...Object.keys(rules),...known.map(k=>k.merchant)])).map(key=>{const kn=known.find(x=>x.merchant===key);return{key,n:kn?.n||0,category:(rules[key]&&rules[key].category)||kn?.category||null,overridden:!!(rules[key]&&rules[key].category)}}).sort((a,b)=>b.n-a.n);
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Merchant memory"}),onBack:onClose}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:16,lineHeight:1.5},children:"The app learns each merchant's usual category, account, and card from your history and auto-fills them next time — in Add Expense, Smart Paste, and Scan Receipt. Override any merchant's category below."}),
    rows.length===0?t("div",{style:{padding:"32px 8px",textAlign:"center",color:c.tm,fontSize:13,lineHeight:1.6},children:"Log a merchant twice or more and it'll show up here."}):t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:rows.map((r,i)=>o("div",{key:r.key,style:{padding:"12px 14px",borderBottom:i===rows.length-1?"none":`1px solid ${c.brs}`},children:[
      o("div",{className:"f ia jb",style:{gap:8},children:[
        o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx,fontWeight:500,textTransform:"capitalize"},children:r.key}),t("div",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm,marginTop:2},children:(r.n?r.n+" times · ":"")+(r.category?(co(r.category)||{}).label||r.category:"no category yet")+(r.overridden?" · manual":"")})]}),
        o("div",{className:"f ia",style:{gap:6,flexShrink:0},children:[
          t("button",{onClick:()=>sEditKey(editKey===r.key?null:r.key),className:"act95 trt",style:{padding:"6px 10px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,color:c.td,fontSize:11.5},children:"Change"}),
          r.overridden&&t("button",{onClick:()=>clearRule(r.key),style:{background:"transparent",border:"none",color:c.tm,padding:0,display:"flex"},children:t(X,{size:14})}),
        ]}),
      ]}),
      editKey===r.key&&t("div",{className:"g g3",style:{gap:6,marginTop:10},children:cats.map(x=>t("button",{key:x.id,onClick:()=>setRule(r.key,x.id),className:"act95 tr f fc ia",style:{gap:4,padding:"9px 0",background:r.category===x.id?c.sf3:c.sf,border:`1px solid ${r.category===x.id?c.ac:c.brs}`,borderRadius:10},children:[t("span",{style:{fontSize:16},children:x.emoji}),t("span",{style:{fontSize:9,color:r.category===x.id?c.tx:c.td,textAlign:"center",lineHeight:1.15},children:x.label})]}))}),
    ]}))}),
  ]})
}

// === MONEY AUTOPILOT VIEW ===
function Autopilot({data,onClose}){
  const{currency}=data;
  const fc=useMemo(()=>buildForecast(data,30),[data]);
  const maxAbs=Math.max(Math.abs(fc.startBal),Math.abs(fc.minBal),...fc.days.map(d=>Math.abs(d.bal)),1);
  const W=320,H=110,pad=6;
  const pts=fc.days.map((d,i)=>{const x=pad+(i/(fc.days.length-1))*(W-pad*2);const y=pad+(1-(d.bal+maxAbs)/(maxAbs*2))*(H-pad*2);return[x,y]});
  const path=pts.map((p,i)=>(i===0?"M":"L")+p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
  const zeroY=pad+(1-(0+maxAbs)/(maxAbs*2))*(H-pad*2);
  const dipDay=fc.firstBelow;
  const grouped=useMemo(()=>{const g=[];for(const d of fc.days){if(d.events.length)g.push(d)}return g},[fc]);
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Autopilot forecast"}),onBack:onClose}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:16,lineHeight:1.5},children:"A 30-day projection of your account balance using recurring bills, subscriptions, SIPs, and card dues you've already logged — fully offline."}),
    o("div",{style:{background:c.sfg,borderRadius:20,border:`1px solid ${c.brs}`,padding:18,marginBottom:14},children:[
      o("div",{className:"f ia jb",style:{marginBottom:2},children:[
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"PROJECTED IN 30 DAYS"}),t("div",{style:{fontFamily:"var(--nf)",fontSize:30,fontWeight:300,color:fc.endBal<0?c.co:c.tx,letterSpacing:-1},children:fm(fc.endBal,currency)})]}),
        o("div",{className:"trg",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"SAFE TO SPEND/DAY"}),t("div",{style:{fontFamily:"var(--nf)",fontSize:20,color:c.mt,fontWeight:500},children:fm(fc.safePerDay,currency)})]}),
      ]}),
      t("svg",{viewBox:`0 0 ${W} ${H}`,style:{width:"100%",height:110,marginTop:10},children:o(Fragment,{children:[
        t("line",{x1:pad,y1:zeroY,x2:W-pad,y2:zeroY,stroke:c.brs,strokeWidth:1,strokeDasharray:"3,3"}),
        t("path",{d:path,fill:"none",stroke:fc.minBal<fc.threshold?c.co:c.ac,strokeWidth:2}),
        dipDay&&t("circle",{cx:pts[fc.days.indexOf(dipDay)]?.[0]||0,cy:pts[fc.days.indexOf(dipDay)]?.[1]||0,r:4,fill:c.co}),
      ]})}),
    ]}),
    dipDay&&o("div",{style:{background:c.co+"15",border:`1px solid ${c.co}40`,borderRadius:14,padding:"12px 14px",marginBottom:14},children:[
      t("div",{style:{fontSize:13,color:c.co,fontWeight:600,marginBottom:2},children:`⚠ Balance may drop to ${fm(fc.minBal,currency)}`}),
      t("div",{style:{fontSize:12,color:c.td},children:`Around ${new Date(dipDay.ts).toLocaleDateString("en-US",{month:"short",day:"numeric"})} — consider moving money before then.`}),
    ]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},children:"UPCOMING MONEY EVENTS"}),
    grouped.length===0?t("div",{style:{padding:"32px 0",textAlign:"center",color:c.tm,fontSize:13},children:"No recurring bills, SIPs, or card dues detected in the next 30 days."}):t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:grouped.map((d,i)=>o("div",{key:d.ts,style:{padding:"12px 16px",borderBottom:i===grouped.length-1?"none":`1px solid ${c.brs}`},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:new Date(d.ts).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"}).toUpperCase()}),
      ...d.events.map((ev,k)=>o("div",{key:k,className:"f ia jb",style:{padding:"3px 0"},children:[o("div",{className:"f ia",style:{gap:8},children:[t("span",{children:ev.emoji}),t("span",{style:{fontSize:13,color:c.tx},children:ev.label})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.co},children:fm(ev.amt,currency)})]})),
      t("div",{style:{textAlign:"right",fontFamily:'var(--nf)',fontSize:10.5,color:c.tm,marginTop:4},children:"balance → "+fm(d.bal,currency)}),
    ]}))}),
  ]})
}

// === WRAPPED / YEAR IN REVIEW ===
function Wrapped({data,onClose}){
  const{currency,expenses}=data;
  const now=new Date();
  const[year,sYear]=useState(now.getFullYear());
  const yExp=useMemo(()=>expenses.filter(e=>e.type==="expense"&&new Date(e.date).getFullYear()===year),[expenses,year]);
  const total=yExp.reduce((s,e)=>s+netAmt(e),0);
  const byCat={};for(const e of yExp){const l=(co(e.category)||{}).label||e.category;byCat[l]=(byCat[l]||0)+e.amount}
  const topCats=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const byMerch={};for(const e of yExp){if(e.merchant)byMerch[e.merchant]=(byMerch[e.merchant]||0)+e.amount}
  const topMerch=Object.entries(byMerch).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const biggest=[...yExp].sort((a,b)=>b.amount-a.amount)[0];
  const byMonth=Array.from({length:12},(_,m)=>yExp.filter(e=>new Date(e.date).getMonth()===m).reduce((s,e)=>s+netAmt(e),0));
  const maxMonth=Math.max(...byMonth,1);
  const st=useMemo(()=>calcStreaks(expenses),[expenses]);
  const badges=useMemo(()=>calcBadges(data),[data]);
  const earnedCount=badges.filter(b=>b.earned).length;
  const heatDays=useMemo(()=>{const s=new Date(year,0,1),e2=new Date(year,11,31);const map={};for(const ex of yExp){const d=new Date(ex.date);d.setHours(0,0,0,0);map[d.getTime()]=(map[d.getTime()]||0)+ex.amount}const days=[];for(let ts=s.getTime();ts<=e2.getTime();ts+=864e5)days.push({ts,amt:map[ts]||0});return days},[yExp,year]);
  const heatMax=Math.max(...heatDays.map(d=>d.amt),1);
  const heatColor=amt=>{if(amt<=0)return c.sf2;const r=amt/heatMax;return r>0.66?c.ac:r>0.33?c.ac+"90":c.ac+"40"};
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Year in review"}),onBack:onClose}),
    o("div",{className:"f ia",style:{gap:8,marginBottom:16},children:[now.getFullYear(),now.getFullYear()-1,now.getFullYear()-2].map(y=>t("button",{key:y,onClick:()=>sYear(y),className:"act95 tr",style:{padding:"7px 14px",background:year===y?c.ac:c.sf2,color:year===y?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${year===y?c.ac:c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)'},children:y}))}),
    o("div",{style:{background:`linear-gradient(135deg,${c.ac}18 0%,${c.sfg} 60%)`,borderRadius:20,border:`1px solid ${c.brs}`,padding:18,marginBottom:14},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:`TOTAL SPENT IN ${year}`}),
      t("div",{style:{fontFamily:"var(--nf)",fontSize:32,fontWeight:300,color:c.tx,letterSpacing:-1,marginTop:4},children:fm(total,currency)}),
      t("div",{style:{fontSize:12,color:c.td,marginTop:6},children:`${yExp.length} transactions across ${Object.keys(byCat).length} categories`}),
    ]}),
    o("div",{className:"g g2",style:{gap:10,marginBottom:14},children:[
      o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:14},children:[t("div",{style:{fontSize:22},children:"🔥"}),t("div",{style:{fontFamily:"var(--nf)",fontSize:22,color:c.tx,marginTop:4},children:st.longest}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.5,marginTop:2},children:"LONGEST LOGGING STREAK"})]}),
      o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:14},children:[t("div",{style:{fontSize:22},children:"🧊"}),t("div",{style:{fontFamily:"var(--nf)",fontSize:22,color:c.tx,marginTop:4},children:st.noSpendThisMonth}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.5,marginTop:2},children:"NO-SPEND DAYS THIS MONTH"})]}),
    ]}),
    biggest&&o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:14,marginBottom:14},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1,marginBottom:6},children:"BIGGEST EXPENSE"}),
      o("div",{className:"f ia jb",children:[t("div",{style:{fontSize:14,color:c.tx},children:biggest.merchant||co(biggest.category)?.label||"Expense"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx,fontWeight:600},children:fm(biggest.amount,currency)})]}),
    ]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8},children:"SPENDING BY MONTH"}),
    o("div",{className:"f ia",style:{gap:3,alignItems:"flex-end",height:70,marginBottom:16},children:byMonth.map((v,m)=>t("div",{key:m,style:{flex:1,height:Math.max(3,(v/maxMonth)*70),background:c.ac,borderRadius:3,opacity:0.4+0.6*(v/maxMonth)},title:fm(v,currency)}))}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8},children:"SPENDING HEATMAP"}),
    o("div",{style:{display:"grid",gridTemplateColumns:"repeat(53,1fr)",gap:2,marginBottom:16,overflowX:"auto"},children:heatDays.map(d=>t("div",{key:d.ts,title:new Date(d.ts).toDateString()+": "+fm(d.amt,currency),style:{width:6,height:6,borderRadius:1.5,background:heatColor(d.amt)}}))}),
    topCats.length>0&&o("div",{style:{marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8},children:"TOP CATEGORIES"}),
      t("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,overflow:"hidden"},children:topCats.map(([k,v],i)=>o("div",{key:k,className:"f ia jb",style:{padding:"11px 14px",borderBottom:i===topCats.length-1?"none":`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:13,color:c.tx},children:k}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.td},children:fm(v,currency)})]}))}),
    ]}),
    topMerch.length>0&&o("div",{style:{marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8},children:"TOP MERCHANTS"}),
      t("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,overflow:"hidden"},children:topMerch.map(([k,v],i)=>o("div",{key:k,className:"f ia jb",style:{padding:"11px 14px",borderBottom:i===topMerch.length-1?"none":`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:13,color:c.tx},children:k}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.td},children:fm(v,currency)})]}))}),
    ]}),
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"BADGES"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:`${earnedCount}/${badges.length}`})]}),
    o("div",{className:"g g3",style:{gap:8},children:badges.map(b=>o("div",{key:b.id,title:b.desc,style:{background:b.earned?c.sfg:c.sf2,border:`1px solid ${b.earned?c.ac+"50":c.brs}`,borderRadius:14,padding:"12px 6px",display:"flex",flexDirection:"column",alignItems:"center",gap:4,opacity:b.earned?1:0.4},children:[t("span",{style:{fontSize:20},children:b.emoji}),t("span",{style:{fontSize:9.5,color:c.tx,textAlign:"center",lineHeight:1.2,fontWeight:500},children:b.title})]}))}),
  ]})
}


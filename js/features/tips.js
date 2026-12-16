// === FINANCIAL HEALTH / TIPS ===
// Financial health metrics for this month (Tips screen and the Summary health card).
function healthMetrics(data){
  const{monthStartDay,financeProfile}=data,expenses=data.expenses||[];
  const fp=financeProfile||{};
  const d2=new Date(),mst=new Date(d2.getFullYear(),d2.getMonth(),monthStartDay||1).getTime();
  const monExp=expenses.filter(e=>e.date>=mst&&e.type==="expense");
  const monInc=expenses.filter(e=>e.date>=mst&&e.type==="income");
  const tExp=monExp.reduce((s,e)=>s+netAmt(e),0);
  const tInc=monInc.reduce((s,e)=>_ad(s,e.amount),0)||fp.monthlyIncome||1;
  const net=tInc-tExp;
  const savingsRate=tInc>0?((net/tInc)*100):0;
  const essentialIds=["food","groceries","milk_curd","eggs","transport","bills","health","household_sam"];
  const essAmt=monExp.filter(e=>essentialIds.includes(e.category)).reduce((s,e)=>s+netAmt(e),0);
  const discIds=["entertainment","shopping","apparel_online","apparel_offline","online_purchases"];
  const discAmt=monExp.filter(e=>discIds.includes(e.category)).reduce((s,e)=>s+netAmt(e),0);
  const subAmt=monExp.filter(e=>e.category==="subscriptions").reduce((s,e)=>s+netAmt(e),0);
  const essRatio=tInc>0?(essAmt/tInc)*100:0;
  const discRatio=tInc>0?(discAmt/tInc)*100:0;
  const subRatio=tInc>0?(subAmt/tInc)*100:0;
  const efMonths=fp.emergencyFundMonths||6;
  const totalDebt=fp.totalDebt||0;
  const dtiRatio=tInc>0?(totalDebt/(tInc*12))*100:null;
  const goal=fp.savingsGoalPct||20;
  const metrics=[
    {label:"Savings Rate",value:savingsRate,target:goal,good:savingsRate>=goal,unit:"%",desc:`Target ≥${goal}%`,current:savingsRate.toFixed(1)+"%"},
    {label:"Essentials Ratio",value:essRatio,target:50,good:essRatio<=50,unit:"%",desc:"Target ≤50% (needs)",current:essRatio.toFixed(1)+"%"},
    {label:"Discretionary",value:discRatio,target:30,good:discRatio<=30,unit:"%",desc:"Target ≤30% (wants)",current:discRatio.toFixed(1)+"%"},
    {label:"Subscription Drag",value:subRatio,target:10,good:subRatio<=10,unit:"%",desc:"Target ≤10%",current:subRatio.toFixed(1)+"%"},
    dtiRatio!=null?{label:"Debt-to-Income",value:dtiRatio,target:20,good:dtiRatio<=20,unit:"%",desc:"Total debt vs annual income",current:dtiRatio.toFixed(1)+"%"}:null,
  ].filter(Boolean);
  return{fp,tExp,tInc,net,savingsRate,essRatio,discRatio,metrics,score:metrics.filter(m=>m.good).length};
}
function Tips({data,onClose}){
  const{currency}=data,{fp,tExp,tInc,net,savingsRate,essRatio,discRatio,metrics}=useMemo(()=>healthMetrics(data),[data]);
  const score=metrics.filter(m=>m.good).length;
  const scoreColor=score>=4?c.mt:score>=2?c.gd:c.co;
  const badges=["⚠️ Needs Attention","📊 Getting There","✅ On Track","💪 Healthy","🌟 Excellent!"];
  const badge=badges[Math.min(score,4)];
  return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Financial Health"}),onBack:onClose}),
    o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16,textAlign:"center"},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Health score"}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:64,fontWeight:300,color:scoreColor,lineHeight:1},children:score+"/"+metrics.length}),
      t("div",{style:{fontSize:14,color:c.td,marginTop:8},children:badge}),
    ]}),
    o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:14},children:"This month"}),
      o("div",{className:"g g3",style:{gap:12},children:[
        o("div",{style:{textAlign:"center"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Income"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:22,color:c.mt,marginTop:4},children:fm(tInc,currency)})]}),
        o("div",{style:{textAlign:"center"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Expenses"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:22,color:c.co,marginTop:4},children:fm(tExp,currency)})]}),
        o("div",{style:{textAlign:"center"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Net"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:22,color:net>=0?c.mt:c.co,marginTop:4},children:fm(net,currency)})]}),
      ]}),
    ]}),
    o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:14},children:"Metrics"}),
      o("div",{style:{display:"flex",flexDirection:"column",gap:14},children:metrics.map(m=>o("div",{key:m.label,children:[
        o("div",{className:"f ia jb",style:{marginBottom:6},children:[
          o("div",{children:[t("div",{style:{fontSize:13,fontWeight:500},children:m.label}),t("div",{style:{fontSize:12,color:c.tm},children:m.desc})]}),
          o("div",{style:{textAlign:"right"},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:m.good?c.mt:m.value>m.target*1.5?c.co:c.gd},children:m.current}),
            t("div",{style:{fontSize:12,color:m.good?c.mt:c.co,fontFamily:'var(--nf)'},children:m.good?"Healthy":"Watch"}),
          ]}),
        ]}),
        t("div",{style:{height:4,background:c.sf2,borderRadius:999},children:t("div",{style:{width:Math.min(100,(m.value/Math.max(m.target*2,m.value+1))*100)+"%",height:"100%",background:m.good?c.mt:m.value>m.target*1.5?c.co:c.gd,borderRadius:999,transition:"width 600ms"}})}),
      ]}))}),
    ]}),
    tInc>0&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:12},children:"50/30/20 Rule"}),
      t("div",{style:{fontSize:12,color:c.tm,marginBottom:12},children:"Needs ≤50% · Wants ≤30% · Save ≥20%"}),
      [["Needs",essRatio,50,c.ac],["Wants",discRatio,30,c.gd],["Savings",savingsRate,20,c.mt]].map(([label,ratio,target,col])=>o("div",{key:label,style:{marginBottom:10},children:[
        o("div",{className:"f jb",style:{fontSize:12,marginBottom:4},children:[t("span",{children:label}),o("span",{style:{fontFamily:'var(--nf)',color:c.td},children:[ratio.toFixed(1),"% of income"]})]  }),
        o("div",{style:{height:6,background:c.sf2,borderRadius:999,overflow:"hidden"},children:[
          t("div",{style:{width:Math.min(100,ratio)+"%",height:"100%",background:ratio<=(target*0.9)?col:ratio<=target?col+"cc":c.co,borderRadius:999,transition:"width 600ms"}}),
        ]}),
        t("div",{style:{fontSize:12,color:c.tm,marginTop:2,fontFamily:'var(--nf)'},children:"target: "+target+"%"}),
      ]})),
    ]}),
    !fp.monthlyIncome&&t("div",{style:{background:c.sf2,borderRadius:12,padding:"12px 14px",border:`1px solid ${c.brs}`,fontSize:12,color:c.tm},children:"💡 Add your monthly income in Settings → Finance Profile for more accurate scores."}),
  ]});
}


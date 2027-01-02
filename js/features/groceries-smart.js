// === GROCERIES: what to buy this week, best shop, budget, waste ===
// All read from the items on past bills. Saved in data.groceryPlan: budget (a month), snooze {key:{until,at}}
// ("still have it"), waste [{id,key,name,qty,unit,cost,date,why}], lists.soon.checked {key:time ticked}.
const GS_DAY=864e5;
// Every item you buy, staples first: {key,name,emoji,staple,unit,buys,run,usual,uc,shops}.
function gsItems(data,buysAll,now){
  const staples=grocPlan(data).staples,m=new Map();
  for(const st of staples)m.set(st.id,{key:st.id,name:st.name,emoji:st.emoji,staple:st,unit:st.unit,buys:[]});
  for(const b of buysAll){const st=grocMatchStaple(staples,b.key),k=st?st.id:b.key;
    if(!m.has(k))m.set(k,{key:k,name:b.name,emoji:null,staple:null,unit:grocPrefUnit(b.it),buys:[]});m.get(k).buys.push(b)}
  return[...m.values()].map(x=>{
    const days=new Map();for(const b of x.buys){const v=grocQtyIn(b.it,x.unit);if(v>0)days.set(grocDayIdx(b.date),(days.get(grocDayIdx(b.date))||0)+v)}
    const last=[...days.values()].slice(0,3);
    return{...x,run:x.staple?grocStapleRunout(x.staple,x.buys,now):grocCadence(x.buys,now),shops:gsShops(x.buys,x.unit,now),uc:grocUnitCost(x.buys,x.unit,null),
      usual:last.length?_r2([...last].sort((a,v)=>a-v)[Math.floor((last.length-1)/2)]):x.staple?x.staple.qty:null}});
}
// Latest price per unit at each shop in the last 6 months, cheapest first.
function gsShops(buys,unit,now){
  const m=new Map();
  for(const b of buys){const v=grocQtyIn(b.it,unit),k=grocKey(b.e.merchant);if(!k||!(v>0)||!(b.line>0)||now-b.date>183*GS_DAY)continue;
    const x=m.get(k);if(x)x.n++;else m.set(k,{key:k,shop:b.e.merchant,price:b.line/v,date:b.date,n:1})}
  return[...m.values()].sort((a,b)=>a.price-b.price);
}
// Needed within `days`. An item you clearly stopped buying (three times its usual gap) is left out.
function gsSoon(items,plan,now,days=7){
  return items.filter(x=>{if(!x.run||x.run.left>days)return false;const s=(plan.snooze||{})[x.key];if(s&&s.until>now)return false;
    return now-x.run.last<Math.max(21,x.run.every*3)*GS_DAY}).sort((a,b)=>a.run.left-b.run.left);
}
// A tick means "in the basket". It ends when a bill shows the item, or after three days without one.
const gsTicked=(x,plan,now)=>{const at=(((plan.lists.soon||{}).checked)||{})[x.key];return!!at&&now-at<3*GS_DAY&&!x.buys.some(b=>b.date>at-GS_DAY/2&&(b.e.createdAt||b.date)>at)};
// What the same list costs at each shop, for the items whose price there is known.
function gsBasket(rows){
  const m=new Map();
  for(const x of rows)for(const s of x.shops)if(x.usual>0){const e=m.get(s.key)||{shop:s.shop,key:s.key,n:0,cost:0,other:0};e.n++;e.cost+=s.price*x.usual;e.other+=Math.max(...x.shops.map(q=>q.price))*x.usual;m.set(s.key,e)}
  return[...m.values()].map(e=>({...e,of:rows.length,save:_r2(e.other-e.cost)})).sort((a,b)=>b.n-a.n||a.cost-b.cost);
}
// Items sold at two or more shops: best shop, and what the last 90 days would have saved there.
function gsBest(items,now){
  return items.filter(x=>x.shops.length>1).map(x=>{const best=x.shops[0];let save=0;
    for(const b of x.buys){if(now-b.date>90*GS_DAY)break;const v=grocQtyIn(b.it,x.unit);if(v>0)save+=Math.max(0,b.line-v*best.price)}
    return{...x,best,worst:x.shops[x.shops.length-1],save:_r2(save)}}).sort((a,b)=>b.save-a.save||b.worst.price/b.best.price-a.worst.price/a.best.price);
}
// Budget for the month: spent, left, a day, and where the month is heading.
function gsBudget(data,allGroc,now){
  const msd=data.monthStartDay||1,s=ps(new Date(now),msd),e=new Date(new Date(s).setMonth(new Date(s).getMonth()+1)).getTime(),inM=(a,b)=>allGroc.filter(x=>x.date>=a&&x.date<b).reduce((t2,x)=>t2+(+x.amount||0),0);
  const spent=inM(s,e),past=[];for(let i=1;i<=3;i++){const a=new Date(s),b=new Date(s);a.setMonth(a.getMonth()-i);b.setMonth(b.getMonth()-i+1);const v=inM(a.getTime(),b.getTime());if(v>0)past.push(v)}
  const days=Math.round((e-s)/GS_DAY),day=Math.min(days,Math.floor((now-s)/GS_DAY)+1),left=days-day+1,avg=past.length?past.reduce((a,v)=>a+v,0)/past.length:0,limit=+grocPlan(data).budget||0;
  // Early in the month your own average counts more than a few days of spending.
  const w=day/days,pace=spent/day*days,ahead=avg?pace*w+avg*(1-w):pace;
  return{spent,limit,avg,left:limit-spent,days,day,daysLeft:left,perDay:Math.max(0,(limit-spent)/left),forecast:Math.max(spent,ahead),pct:limit?spent/limit*100:0,suggest:avg?Math.round(avg/100)*100:0};
}
// Bought more than you use: this month against the plan (staples) or your usual month (everything else).
function gsOver(items,now,msd){
  const s=ps(new Date(now),msd||1),out=[];
  for(const x of items){
    if(!x.buys.length||x.uc==null)continue;const sum=(a,b)=>x.buys.reduce((t2,q)=>q.date>=a&&q.date<b?t2+(grocQtyIn(q.it,x.unit)||0):t2,0),got=sum(s,now+1);
    let norm=x.staple?x.staple.qty:null,how="plan";
    if(norm==null){const first=x.buys[x.buys.length-1].date,mo=[];for(let i=1;i<=3;i++){const a=new Date(s),b=new Date(s);a.setMonth(a.getMonth()-i);b.setMonth(b.getMonth()-i+1);if(b.getTime()>first)mo.push(sum(a.getTime(),b.getTime()))}
      if(mo.length<2)continue;norm=mo.reduce((a,v)=>a+v,0)/mo.length;how="usual"}
    if(norm>0&&got>norm*1.25)out.push({...x,got,norm,how,extra:_r2(got-norm),cost:_r2((got-norm)*x.uc)})}
  return out.sort((a,b)=>b.cost-a.cost);
}
const gsWaste=(plan,a,b)=>(plan.waste||[]).filter(w=>w.date>=a&&w.date<b);

// ---- shared bits ----
const gsCard=(ch,x)=>o("div",{style:{background:c.sfg,borderRadius:16,boxShadow:cardSh(),border:`1px solid ${c.brs}`,padding:16,marginTop:12,...x},children:[].concat(ch)});
const gsTitle=(a,b)=>o("div",{style:{marginBottom:10},children:[t("div",{style:{fontSize:17,fontWeight:600,color:c.tx},children:a}),b&&t("div",{style:{fontSize:13,color:c.tm,marginTop:2,lineHeight:1.45},children:b})]});
const gsBtn=(l,fn,main,x)=>t("button",{onClick:fn,className:"act95 tr",style:{minHeight:44,padding:"10px 16px",borderRadius:12,border:"none",background:main?c.mt:c.sf2,color:main?fgOn(c.mt):c.tx,fontSize:15,fontWeight:600,...x},children:l});
const gsEmpty=(a,b)=>gsCard([t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:a}),t("div",{style:{fontSize:13,color:c.tm,marginTop:4,lineHeight:1.5},children:b})]);
const gsRow=({k,name,sub,right,rsub,col,onClick,left,last})=>o("div",{key:k,className:"f ia",style:{gap:12,minHeight:56,padding:"8px 0",borderBottom:last?"none":`1px solid ${c.brs}`},children:[left,
  o(onClick?"button":"div",{onClick,className:"f1 minw0 f ia jb"+(onClick?" act99 trt":""),style:{gap:10,background:"transparent",border:"none",padding:0,textAlign:"left",color:"inherit",minHeight:40},children:[
    o("div",{className:"minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx,overflowWrap:"anywhere"},children:name}),sub&&t("div",{style:{fontSize:13,color:c.tm,marginTop:2,lineHeight:1.4},children:sub})]}),
    o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontSize:15,fontWeight:600,color:col||c.tx},children:right}),rsub&&t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:rsub})]})]})]});
const gsWhen=l=>l<0?"Likely ran out "+Math.abs(l)+" day"+(l===-1?"":"s")+" ago":l===0?"Runs out today":l===1?"Runs out tomorrow":"Runs out in "+l+" days";

// ---- 1. This week's list ----
function GsSoon({data,persist,items,onItem}){
  const plan=grocPlan(data),now=Date.now(),cur=data.currency,rows=gsSoon(items,plan,now),open=rows.filter(x=>!gsTicked(x,plan,now)),basket=gsBasket(open).slice(0,3),soon=plan.lists.soon||{},extras=soon.extras||[];
  const[nm,sNm]=useState("");
  const put=patch=>persist({groceryPlan:{...plan,lists:{...plan.lists,soon:{...soon,...patch}}}});
  const tick=x=>{const ch={...(soon.checked||{})};if(gsTicked(x,plan,now))delete ch[x.key];else ch[x.key]=now;put({checked:ch})};
  const have=x=>persist({groceryPlan:{...plan,snooze:{...(plan.snooze||{}),[x.key]:{until:now+Math.max(3,Math.min(14,Math.round(x.run.every/3)))*GS_DAY,at:now}}}});
  const add=()=>{if(!nm.trim())return;put({extras:[...extras,{id:uid(),name:nm.trim()}]});sNm("")};
  const box=(on,fn,l)=>t("button",{onClick:fn,role:"checkbox","aria-checked":on,"aria-label":l,style:{width:44,height:44,margin:"0 -8px 0 -10px",flexShrink:0,background:"transparent",border:"none",display:"flex",alignItems:"center",justifyContent:"center"},
    children:t("span",{style:{width:24,height:24,borderRadius:8,border:`2px solid ${on?c.mt:c.td}`,background:on?c.mt:"transparent",display:"flex",alignItems:"center",justifyContent:"center"},children:on&&t(Check,{size:15,color:fgOn(c.mt)})})});
  const est=open.reduce((a,x)=>a+(x.uc&&x.usual?x.uc*x.usual:0),0);
  const share=async()=>{const txt="Groceries this week\n"+open.map(x=>"• "+x.name+(x.usual?" "+grocFmtQ(x.usual,x.unit):"")).concat(extras.filter(x=>!x.done).map(x=>"• "+x.name)).join("\n");
    try{if(navigator.share)await navigator.share({text:txt});else{await navigator.clipboard.writeText(txt);alert("List copied.")}}catch(e){}};
  return o("div",{"data-gs":"soon",children:[
    !rows.length&&!extras.length?gsEmpty("Nothing is running out this week","The list fills itself once an item has been on bills on two or more days. Scan a few grocery bills to start it."):gsCard([
      o("div",{className:"f ia jb",style:{gap:10,marginBottom:6},children:[gsTitle(open.length+extras.filter(x=>!x.done).length+" to buy",est>0?"About "+fm(Math.round(est),cur)+" at the prices you last paid":null),gsBtn("Share",share)]}),
      ...rows.map((x,i)=>{const on=gsTicked(x,plan,now),b=x.shops[0];return o("div",{key:x.key,style:{borderBottom:i===rows.length-1&&!extras.length?"none":`1px solid ${c.brs}`,opacity:on?.55:1,paddingBottom:6},children:[
        gsRow({k:"r",last:true,left:box(on,()=>tick(x),x.name),name:(x.emoji?x.emoji+" ":"")+x.name,onClick:()=>onItem(x.key),col:x.run.left<0?c.co:null,sub:gsWhen(x.run.left),right:x.usual?grocFmtQ(x.usual,x.unit):"",rsub:x.uc&&x.usual?"≈ "+fm(Math.round(x.uc*x.usual),cur):null}),
        !on&&o("div",{className:"f ia jb",style:{gap:10,paddingLeft:38},children:[t("div",{style:{fontSize:13,color:x.shops.length>1?c.mt:c.tm},children:x.shops.length>1?"Cheapest at "+b.shop:b?"Last from "+b.shop:""}),
          t("button",{onClick:()=>have(x),"aria-label":"Still have "+x.name,className:"act95",style:{minHeight:44,padding:"0 4px",background:"transparent",border:"none",color:c.ac,fontSize:13,fontWeight:600},children:"Still have it"})]})]})}),
      ...extras.map((x,i)=>gsRow({k:x.id,last:i===extras.length-1,left:box(!!x.done,()=>put({extras:extras.map(q=>q.id===x.id?{...q,done:!q.done}:q)}),x.name),name:x.name,sub:"You added this",
        right:t("button",{onClick:()=>put({extras:extras.filter(q=>q.id!==x.id)}),"aria-label":"Remove "+x.name,style:{width:44,height:44,background:"transparent",border:"none",color:c.tm},children:t(X,{size:16})})}))]),
    o("div",{className:"f",style:{gap:8,marginTop:12},children:[t("input",{value:nm,onChange:e=>sNm(e.target.value),onKeyDown:e=>e.key==="Enter"&&add(),placeholder:"Add something else","aria-label":"Add to this week",style:{...lnInp(),flex:1,minWidth:0}}),gsBtn("Add",add,!!nm.trim())]}),
    basket.length>1&&gsCard([gsTitle("Where to buy this list","Only items whose price at that shop is on a past bill are counted."),
      ...basket.map((b,i)=>gsRow({k:b.key,last:i===basket.length-1,name:b.shop,sub:`Price known for ${b.n} of ${b.of} item${b.of===1?"":"s"}`,right:fm(Math.round(b.cost),cur),rsub:b.save>=1?"saves "+fm(Math.round(b.save),cur):null}))]),
    rows.length>0&&t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.5,margin:"12px 4px 0"},children:"A ticked item leaves the list when its bill is added. With no bill in 3 days it comes back."})]});
}

// ---- 4. Best shop ----
function GsShops({data,items,onItem}){
  const now=Date.now(),cur=data.currency,rows=gsBest(items,now),save=rows.reduce((a,x)=>a+x.save,0),[all,sAll]=useState(false);
  const win=new Map();for(const x of rows)win.set(x.best.shop,(win.get(x.best.shop)||0)+1);
  if(!rows.length)return gsEmpty("No item to compare yet","When the same item is on bills from two shops, the cheaper one shows here. Pack sizes are worked out, so 1 kg and 5 kg packs compare fairly.");
  return o("div",{"data-gs":"shops",children:[
    gsCard([gsTitle(save>=1?fm(Math.round(save),cur)+" more than needed":"You already buy at the best shops",save>=1?"What the last 90 days cost above the cheapest shop for each item.":"In the last 90 days."),
      t("div",{className:"f fw",style:{gap:8},children:[...win].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([s,n])=>t("span",{key:s,style:{fontSize:13,color:c.tx,background:c.sf2,borderRadius:999,padding:"6px 12px"},children:`${s}: cheapest for ${n}`}))})]),
    gsCard([gsTitle("Cheapest shop for each item"),...(all?rows:rows.slice(0,12)).map((x,i,L)=>gsRow({k:x.key,last:i===L.length-1,onClick:()=>onItem(x.key),name:(x.emoji?x.emoji+" ":"")+x.name,col:c.mt,
        sub:x.shops.slice(0,3).map(s=>`${s.shop} ${fm(_r2(s.price),cur)}`).join(", ")+` per ${x.unit}`,right:x.best.shop,rsub:x.save>=1?"save "+fm(Math.round(x.save),cur):now-x.best.date>60*GS_DAY?"price from "+rd(x.best.date):null})),
      rows.length>12&&gsBtn(all?"Show fewer":`Show all ${rows.length}`,()=>sAll(!all),false,{width:"100%",marginTop:10})])]});
}

// ---- 5. Budget ----
function GsBudgetSht({data,persist,B,onClose}){
  const plan=grocPlan(data),[v,sV]=useState(plan.budget?String(plan.budget):B.suggest?String(B.suggest):"");
  const save=x=>{persist({groceryPlan:{...plan,budget:x}});onClose()};
  return t(Sht,{onClose,children:o(Fragment,{children:[gsTitle("Monthly grocery budget",B.avg?`You spent about ${fm(Math.round(B.avg),data.currency)} a month lately.`:"How much you want to spend on groceries in a month."),
    t("input",{value:v,autoFocus:true,inputMode:"decimal",onChange:e=>sV(e.target.value.replace(/[^\d.]/g,"")),"aria-label":"Grocery budget",style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:16},children:[plan.budget?gsBtn("Remove",()=>save(null)):gsBtn("Cancel",onClose),gsBtn("Save",()=>+v>0&&save(+v),+v>0,{flex:1})]})]})});
}
function GsBudget({data,persist,allGroc}){
  const B=gsBudget(data,allGroc,Date.now()),cur=data.currency,[ed,sEd]=useState(false),over=B.left<0,hot=B.forecast>B.limit,col=over?c.co:hot?c.gd:c.mt,f=x=>fm(Math.round(x),cur);
  const sht=ed&&t(GsBudgetSht,{key:"s",data,persist,B,onClose:()=>sEd(false)});
  if(!B.limit)return o("div",{"data-gs":"budget",children:[o("button",{onClick:()=>sEd(true),className:"w100 act98 f ia jb",style:{gap:10,minHeight:56,padding:"10px 16px",marginBottom:12,background:c.sfg,border:`1px dashed ${c.mt}`,borderRadius:14,textAlign:"left",color:"inherit"},children:[
    o("div",{children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Set a monthly grocery budget"}),B.avg>0&&t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:"You spend about "+f(B.avg)+" a month"})]}),t(CR,{size:16,color:c.tm})]}),sht]});
  return o("div",{"data-gs":"budget",children:[gsCard([
    o("div",{className:"f ia jb",style:{gap:10},children:[o("div",{children:[t("div",{style:{fontSize:22,fontWeight:700,color:over?c.co:c.tx},children:over?f(-B.left)+" over":f(B.left)+" left"}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:`${f(B.spent)} of ${f(B.limit)} this month`})]}),gsBtn("Change",()=>sEd(true))]}),
    o("div",{role:"img","aria-label":`${Math.round(B.pct)}% of the budget spent, ${Math.round(B.day/B.days*100)}% of the month gone`,style:{position:"relative",height:10,borderRadius:99,background:c.sf2,margin:"14px 0 10px"},children:[
      t("div",{style:{width:Math.min(100,B.pct)+"%",height:"100%",borderRadius:99,background:col}}),t("div",{style:{position:"absolute",top:-3,bottom:-3,width:2,background:c.tx,left:`calc(${B.day/B.days*100}% - 1px)`}})]}),
    t("div",{style:{fontSize:13,color:c.td,lineHeight:1.5},children:over?`At this pace the month ends near ${f(B.forecast)}.`:hot?`At this pace the month ends near ${f(B.forecast)}, ${f(B.forecast-B.limit)} over. Keep to ${f(B.perDay)} a day.`:`${f(B.perDay)} a day for ${B.daysLeft} more day${B.daysLeft===1?"":"s"}. On track to end near ${f(B.forecast)}.`}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:4},children:"The dark line is today."})],{marginTop:0,marginBottom:12}),sht]});
}

// ---- 6. Waste and overbuying ----
const GS_WHY=["Went bad","Expired","Cooked too much","Didn't like it"];
function GsWasteSht({data,persist,items,editing,onClose}){
  const plan=grocPlan(data),e=editing||{},[key,sKey]=useState(e.key||""),[nm,sNm]=useState(e.name||""),[q,sQ]=useState(e.qty?String(e.qty):""),[unit,sUnit]=useState(e.unit||"kg"),[cost,sCost]=useState(e.cost!=null?String(e.cost):""),[why,sWhy]=useState(e.why||GS_WHY[0]),[date,sDate]=useState(tsToIso(e.date||Date.now()));
  const it=items.find(x=>x.key===key),auto=it&&it.uc!=null&&+q>0&&grocQtyIn({n:"",q:+q,u:unit},it.unit),est=auto!=null&&auto!==false?_r2(auto*it.uc):null,hit=nm.trim()&&!it?items.filter(x=>x.name.toLowerCase().includes(nm.trim().toLowerCase())).slice(0,5):[];
  const val=cost!==""?+cost:est||0,ok=nm.trim()&&+q>0;
  const save=()=>{if(!ok)return;const w={id:e.id||"gw_"+uid(),key:key||grocKey(nm),name:nm.trim(),qty:+q,unit,cost:val,date:isoToTs(date)-12*36e5,why};persist({groceryPlan:{...plan,waste:[w,...(plan.waste||[]).filter(x=>x.id!==w.id)]}});onClose()};
  const chip=(l,on,fn)=>t("button",{key:l,onClick:fn,"aria-pressed":on,className:"act95",style:{minHeight:40,padding:"8px 14px",borderRadius:999,border:"none",fontSize:13,fontWeight:600,background:on?c.mt:c.sf2,color:on?fgOn(c.mt):c.tx},children:l}),lb=x=>t("div",{style:{fontSize:13,color:c.tm,margin:"14px 0 6px"},children:x});
  return t(Sht,{onClose,children:o(Fragment,{children:[gsTitle(e.id?"Edit":"What did you throw away?","The cost is worked out from your bills."),
    t("input",{value:nm,onChange:x=>{sNm(x.target.value);sKey("")},placeholder:"Item, like Tomato","aria-label":"Wasted item",style:lnInp()}),
    hit.length>0&&t("div",{className:"f fw",style:{gap:8,marginTop:8},children:hit.map(x=>chip(x.name,false,()=>{sKey(x.key);sNm(x.name);sUnit(x.unit)}))}),
    lb("How much"),o("div",{className:"f",style:{gap:8},children:[t("input",{value:q,inputMode:"decimal",onChange:x=>sQ(x.target.value.replace(/[^\d.]/g,"")),"aria-label":"Wasted quantity",style:{...lnInp(),flex:1,minWidth:0}}),
      t("select",{value:unit,onChange:x=>sUnit(x.target.value),"aria-label":"Unit",style:{...lnInp(),width:110,colorScheme:c.dk?"dark":"light"},children:GROC_UNITS.map(u=>t("option",{key:u,value:u,children:u}))})]}),
    lb("Worth"),t("input",{value:cost,inputMode:"decimal",onChange:x=>sCost(x.target.value.replace(/[^\d.]/g,"")),placeholder:est!=null?fm(est,data.currency)+" from your bills":"Amount","aria-label":"Wasted value",style:lnInp()}),
    lb("Why"),t("div",{className:"f fw",style:{gap:8},children:GS_WHY.map(x=>chip(x,why===x,()=>sWhy(x)))}),
    lb("Date"),t("input",{type:"date",value:date,max:tsToIso(Date.now()),onChange:x=>x.target.value&&sDate(x.target.value),"aria-label":"Date thrown away",style:{...lnInp(),colorScheme:c.dk?"dark":"light"}}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[e.id?gsBtn("Delete",()=>{persist({groceryPlan:{...plan,waste:(plan.waste||[]).filter(x=>x.id!==e.id)}});onClose()},false,{color:c.co}):gsBtn("Cancel",onClose),gsBtn("Save",save,!!ok,{flex:1})]})]})});
}
function GsWaste({data,persist,items,onItem}){
  const plan=grocPlan(data),now=Date.now(),cur=data.currency,msd=data.monthStartDay||1,s=ps(new Date(now),msd),six=now-183*GS_DAY,[ed,sEd]=useState(null),f=x=>fm(Math.round(x),cur);
  const mon=gsWaste(plan,s,now+GS_DAY),all=gsWaste(plan,six,now+GS_DAY).sort((a,b)=>b.date-a.date),over=gsOver(items,now,msd),sum=L=>L.reduce((a,w)=>a+(+w.cost||0),0),top=new Map();
  for(const w of all){const x=top.get(w.key)||{name:w.name,n:0,cost:0,why:{}};x.n++;x.cost+=+w.cost||0;x.why[w.why]=(x.why[w.why]||0)+1;top.set(w.key,x)}
  const rep=[...top.values()].filter(x=>x.n>1).sort((a,b)=>b.cost-a.cost).slice(0,3);
  return o("div",{"data-gs":"waste",children:[
    gsCard([o("div",{className:"f ia jb",style:{gap:10},children:[gsTitle(f(sum(mon))+" thrown away this month",all.length?f(sum(all))+" in the last 6 months":"Log what you throw away to see what it costs you."),gsBtn("Add",()=>sEd({}),true)]}),
      ...rep.map(x=>t("div",{key:x.name,style:{fontSize:13,color:c.td,lineHeight:1.5,marginTop:6},children:`${x.name} wasted ${x.n} times, ${f(x.cost)}. Mostly: ${Object.entries(x.why).sort((a,b)=>b[1]-a[1])[0][0].toLowerCase()}. Buy a smaller pack next time.`}))]),
    over.length?gsCard([gsTitle("Bought more than you use",f(over.reduce((a,x)=>a+x.cost,0))+" extra this month"),...over.slice(0,10).map((x,i,L)=>gsRow({k:x.key,last:i===L.length-1,onClick:()=>onItem(x.key),name:(x.emoji?x.emoji+" ":"")+x.name,col:c.co,
      sub:`Bought ${grocFmtQ(x.got,x.unit)}, ${x.how==="plan"?"your plan is":"you usually buy"} ${grocFmtQ(x.norm,x.unit)}`,right:"+"+grocFmtQ(x.extra,x.unit),rsub:f(x.cost)}))]):gsEmpty("No overbuying this month","Items you buy well above your plan, or above your usual month, show here."),
    all.length>0&&gsCard([gsTitle("Thrown away"),...all.slice(0,20).map((w,i,L)=>gsRow({k:w.id,last:i===L.length-1,onClick:()=>sEd(w),name:w.name,sub:rd(w.date)+", "+w.why.toLowerCase(),right:f(w.cost),rsub:grocFmtQ(w.qty,w.unit)}))]),
    ed&&t(GsWasteSht,{key:ed.id||"n",data,persist,items,editing:ed,onClose:()=>sEd(null)})]});
}

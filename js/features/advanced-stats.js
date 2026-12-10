// === ADVANCED HNI STATISTICS ===
// Broad calendar-year vs financial-year picture for ITR filing and forward
// expense planning, with fully manual control (custom line-items + auto-tags).
const AS_FY_START=3; // April (0-indexed) — Indian financial year start
const AS_ITR_HEADS=[
  {id:"salary",label:"Salaries",emoji:"💼",cats:["salary","arrears"],note:"Salary, bonus & arrears (cross-check Form 16)"},
  {id:"house",label:"House Property",emoji:"🏠",cats:["rental"],note:"Rent received (30% std. deduction applies at filing)"},
  {id:"business",label:"Business / Profession",emoji:"🛠️",cats:["business"],note:"Freelance, consulting, side income"},
  {id:"capgains",label:"Capital Gains",emoji:"📈",cats:["trading"],note:"Stocks, MF, F&O, crypto — verify STCG/LTCG split"},
  {id:"othersrc",label:"Other Sources",emoji:"🏦",cats:["interest","cashback","gift","income_other"],note:"Interest, cashbacks, gifts & misc"},
];
// Income category → ITR head. Explicit choices live in data.advStats.headMap; anything unmapped falls back to the
// built-in lists above, then a name guess, then Other Sources. "excluded" = not taxable income (reimbursements, refunds).
const AS_HEAD_EXCLUDED="excluded";
const AS_HEAD_KW=[[/reimb|refund|claim|insurance/,AS_HEAD_EXCLUDED],[/salary|bonus|arrear|payroll|wage|stipend/,"salary"],[/rent/,"house"],[/freelanc|consult|business|profession|commission|side/,"business"],[/trading|profit|stock|mutual|\bmf\b|crypto|capital|gain|f&o|ltcg|stcg/,"capgains"]];
function asHeadSuggest(cat){
  const id=cat&&cat.id,label=String(cat&&cat.label||"").toLowerCase();
  if(id==="savings_deposit")return AS_HEAD_EXCLUDED;
  const h=AS_ITR_HEADS.find(x=>x.cats.includes(id));if(h)return h.id;
  for(const[re,hid]of AS_HEAD_KW)if(re.test(label))return hid;
  return"othersrc";
}
const asHeadOf=(cat,headMap)=>(headMap&&headMap[cat.id])||asHeadSuggest(cat);
function AsHeadPicker({value,onChange}){
  return o("select",{value:value||"",onChange:e=>onChange(e.target.value),style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:13.5,outline:"none",fontFamily:'var(--tf)'},children:[
    ...AS_ITR_HEADS.map(h=>t("option",{key:h.id,value:h.id,children:h.emoji+" "+h.label})),
    t("option",{key:AS_HEAD_EXCLUDED,value:AS_HEAD_EXCLUDED,children:"🚫 Not taxable / excluded"})
  ]});
}
const AS_DED_PRESETS=[
  {section:"80C",label:"PPF / ELSS / LIC / EPF / tuition",limit:150000},
  {section:"80CCD(1B)",label:"NPS (additional)",limit:50000},
  {section:"80D",label:"Health insurance premium",limit:25000},
  {section:"24(b)",label:"Home-loan interest",limit:200000},
  {section:"80TTA",label:"Savings-account interest",limit:10000},
  {section:"80E",label:"Education-loan interest",limit:0},
  {section:"80G",label:"Donations",limit:0},
];
const AS_MONTH_MS=2629800000;
function asFyBounds(a){return[new Date(a,AS_FY_START,1).getTime(),new Date(a+1,AS_FY_START,1).getTime()];}
function asCyBounds(y){return[new Date(y,0,1).getTime(),new Date(y+1,0,1).getTime()];}
// `neg` opts the field into accepting negative numbers (salary deductions etc).
// A lone "-" is kept while typing so the minus can be entered before the digits.
const asNumClean=(s,neg)=>{let x=String(s).replace(neg?/[^\d.\-]/g:/[^\d.]/g,"");if(neg){const m=x.startsWith("-");x=(m?"-":"")+x.replace(/-/g,"")}return x};
function ASNum({value,onSave,placeholder,width,prefix,accent,neg,color,readOnly}){const[v,sv]=useState(value==null?"":String(value));useEffect(()=>{sv(value==null?"":String(value))},[value]);const commit=()=>{if(readOnly)return;const n=(v===""||v==="-")?null:Math.round(parseFloat(v)||0);sv(n==null?"":String(n));onSave(n)};return o("div",{className:"f ia",style:{gap:4},children:[prefix&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:prefix}),t("input",{value:v,inputMode:neg?"text":"decimal",readOnly:!!readOnly,placeholder:placeholder||"0",onChange:e=>{if(!readOnly)sv(asNumClean(e.target.value,neg))},onBlur:commit,onKeyDown:e=>{if(e.key==="Enter")e.target.blur()},style:{width:width||96,background:readOnly?"transparent":c.sf2,border:`1px solid ${readOnly?"transparent":accent?c.ac:c.brs}`,borderRadius:9,padding:"8px 10px",color:color||c.tx,fontSize:13,fontFamily:'var(--nf)',textAlign:"right",outline:"none"}})]})}
// report-level exports (summary + transactions) for the Advanced section
function exportAdvXlsx(label,basis,ctx){const X=window.XLSX;if(!X){alert("Excel library isn't loaded — check your connection and reload.");return}const wb=X.utils.book_new();const summary=[{Metric:"Period",Value:label},{Metric:"Basis",Value:basis==="FY"?"Financial year (Apr–Mar)":"Calendar year (Jan–Dec)"},{Metric:"Total income",Value:Math.round(ctx.grossIncome)},{Metric:"Total spending",Value:Math.round(ctx.grossExpense)},{Metric:"Net savings",Value:Math.round(ctx.netSavings)},{Metric:"Savings rate %",Value:Number(ctx.savingsRate.toFixed(1))},{Metric:"Invested / saved",Value:Math.round(ctx.investTotal)}];X.utils.book_append_sheet(wb,X.utils.json_to_sheet(summary),"Summary");if(basis==="FY"){const heads=ctx.heads.filter(h=>h.total>0).map(h=>({"Tax head":h.label,Amount:Math.round(h.total),Entries:h.count}));if(heads.length)X.utils.book_append_sheet(wb,X.utils.json_to_sheet(heads),"Income by tax head");const deds=(ctx.deds||[]).map(d=>({Section:d.section,Item:d.label,Amount:Math.round(+d.amount||0),Limit:d.limit||""}));if(deds.length)X.utils.book_append_sheet(wb,X.utils.json_to_sheet(deds),"Deductions")}else{const months=ctx.months.filter(m=>m.hasData).map(m=>({Month:m.label,Income:Math.round(m.income),Expense:Math.round(m.expense),Net:Math.round(m.net)}));if(months.length)X.utils.book_append_sheet(wb,X.utils.json_to_sheet(months),"Monthly cashflow")}const cats=ctx.catRows.map(r=>({Category:r.label,"This year":Math.round(r.amt),Annualized:r.annualized,"Plan next year":r.plan}));if(cats.length)X.utils.book_append_sheet(wb,X.utils.json_to_sheet(cats),"By category");const rows=_txnExportRows(ctx.inPeriod,ctx.accounts,ctx.currency).map(r=>({Date:r.date,Time:r.time,Type:r.type,"Merchant / Payee":r.merchant,Category:r.category,Account:r.account,Amount:r.amount,Currency:r.currency,Note:r.note}));if(rows.length)X.utils.book_append_sheet(wb,X.utils.json_to_sheet(rows),"Transactions");X.writeFile(wb,_safeName("Advanced_"+label)+".xlsx")}
function exportAdvPdf(label, basis, ctx) {
  const cu = ctx.currency || "";
  const fmt = n => cu + Number(Math.round(n || 0)).toLocaleString("en-US");
  const now = new Date().toLocaleString("en-US");
  const kv = (k, v) => `<div class="kv"><span>${_htmlEsc(k)}</span><b>${_htmlEsc(v)}</b></div>`;
  let mid = "";
  if (basis === "FY") {
    const hrows = ctx.heads
      .filter(h => h.total > 0)
      .map(
        h =>
          `<tr><td>${_htmlEsc(h.label)}</td><td class="r">${fmt(h.total)}</td><td class="r">${h.count}</td></tr>`
      )
      .join("");
    mid += `<h2>Income by tax head</h2><table><thead><tr><th>Head</th><th class="r">Amount</th><th class="r">Entries</th></tr></thead><tbody>${hrows || '<tr><td colspan="3">No income.</td></tr>'}</tbody><tfoot><tr><td>Gross total income</td><td class="r">${fmt(ctx.headTotal)}</td><td></td></tr></tfoot></table>`;
    if ((ctx.deds || []).length) {
      const drows = ctx.deds
        .map(
          d =>
            `<tr><td>${_htmlEsc(d.section)}</td><td>${_htmlEsc(d.label)}</td><td class="r">${fmt(d.amount || 0)}</td><td class="r">${d.limit ? fmt(d.limit) : "—"}</td></tr>`
        )
        .join("");
      mid += `<h2>Deductions</h2><table><thead><tr><th>Section</th><th>Item</th><th class="r">Claimed</th><th class="r">Limit</th></tr></thead><tbody>${drows}</tbody><tfoot><tr><td colspan="2">Total deductions</td><td class="r">${fmt(ctx.dedTotal)}</td><td></td></tr></tfoot></table>`;
    }
  } else {
    const mrows = ctx.months
      .filter(m => m.hasData)
      .map(
        m =>
          `<tr><td>${_htmlEsc(m.label)}</td><td class="r pos">${fmt(m.income)}</td><td class="r neg">${fmt(m.expense)}</td><td class="r ${m.net < 0 ? "neg" : "pos"}">${fmt(m.net)}</td></tr>`
      )
      .join("");
    mid += `<h2>Monthly cashflow</h2><table><thead><tr><th>Month</th><th class="r">Income</th><th class="r">Spending</th><th class="r">Net</th></tr></thead><tbody>${mrows || '<tr><td colspan="4">No data.</td></tr>'}</tbody></table>`;
  }
  const crows = ctx.catRows
    .map(
      r =>
        `<tr><td>${_htmlEsc(r.label)}</td><td class="r">${fmt(r.amt)}</td><td class="r">${fmt(r.plan)}</td></tr>`
    )
    .join("");
  const catTable = ctx.catRows.length
    ? `<h2>Spending by category</h2><table><thead><tr><th>Category</th><th class="r">This year</th><th class="r">Plan next year</th></tr></thead><tbody>${crows}</tbody><tfoot><tr><td>Total</td><td class="r">${fmt(ctx.grossExpense)}</td><td class="r">${fmt(ctx.totalPlan)}</td></tr></tfoot></table>`
    : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Advanced — ${_htmlEsc(label)}</title><style>*{box-sizing:border-box}body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111;margin:24px;font-size:12px}h1{font-size:20px;margin:0 0 2px}h2{font-size:13px;margin:20px 0 6px;text-transform:uppercase;letter-spacing:.5px;color:#333}.sub{color:#666;font-size:11px;margin-bottom:14px}.grid{display:flex;flex-wrap:wrap;gap:8px 26px;margin:10px 0 4px}.kv{min-width:150px}.kv span{color:#666;font-size:10px;text-transform:uppercase;letter-spacing:.5px;display:block}.kv b{font-size:16px}table{width:100%;border-collapse:collapse;margin-top:4px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e6e6e6}th{font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#555;border-bottom:2px solid #999}td.r,th.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}td.neg{color:#b3261e}td.pos{color:#1a7f37}tfoot td{font-weight:700;border-top:2px solid #999}@media print{body{margin:12mm}tr{break-inside:avoid}}</style></head><body><h1>Advanced report — ${_htmlEsc(label)}</h1><div class="sub">${basis === "FY" ? "Financial year (Apr–Mar) · ITR view" : "Calendar year (Jan–Dec) · personal finance"} · exported ${_htmlEsc(now)}</div><div class="grid">${kv("Total income", fmt(ctx.grossIncome))}${kv("Total spending", fmt(ctx.grossExpense))}${kv("Net savings", fmt(ctx.netSavings))}${kv("Savings rate", ctx.savingsRate.toFixed(0) + "%")}${kv("Invested / saved", fmt(ctx.investTotal))}</div>${mid}${catTable}<p style="color:#888;font-size:10px;margin-top:20px">Figures are from your logged transactions — a personal planning aid, not tax advice. Reconcile with Form 16 / AIS / broker statements before filing.</p></body></html>`;
  _printHTML(html);
}
function Collapsible({title,badge,summary,defaultOpen,children}){
  const[open,sOpen]=useState(!!defaultOpen);
  return o("div",{style:{marginTop:16,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18},children:[
    o("button",{onClick:()=>sOpen(v=>!v),className:"act98 trt w100 f ia jb",style:{gap:10,background:"transparent",border:"none",textAlign:"left",padding:0,cursor:"pointer"},children:[
      o("div",{className:"f ia minw0",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:title}),badge||null]}),
      o("div",{className:"f ia",style:{gap:10,flexShrink:0},children:[(summary!=null&&summary!==false)&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:c.td},children:summary}),t("span",{style:{color:c.tm,fontSize:12,fontFamily:'var(--nf)',display:"inline-block",transform:open?"rotate(180deg)":"none",transition:"transform .2s"},children:"▾"})]})
    ]}),
    open&&o("div",{style:{marginTop:14},children:children})
  ]});
}

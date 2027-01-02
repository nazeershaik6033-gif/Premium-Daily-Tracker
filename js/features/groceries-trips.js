function GrocBillThumb({photos}){const src=usePhotoSrc(photos);const[open,sOpen]=useState(false);const url=(photos||[]).map(p=>src(p)).find(Boolean);if(!url)return null;return o("div",{style:{marginTop:12},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Attached bill"}),t("button",{onClick:()=>sOpen(true),className:"act95",style:{padding:0,background:"none",border:"none",display:"block"},children:t("img",{src:url,alt:"bill",style:{maxWidth:120,maxHeight:150,borderRadius:10,border:`1px solid ${c.brs}`,objectFit:"cover",display:"block"}})}),open&&t("div",{className:"fx f ia jc",style:{inset:0,background:"rgba(0,0,0,.88)",zIndex:60,padding:16},onClick:()=>sOpen(false),children:t("img",{src:url,alt:"bill",style:{maxWidth:"92vw",maxHeight:"88vh",borderRadius:8,objectFit:"contain"}})})]})}
const grocSKey=s=>String(s||"").trim().toLowerCase();
function GroceryEditor({data,editing,itemNames,onSave,onDelete,onClose,itemsOnly,linked,start}){
  const ucr=(data.cards||[]).filter(c2=>!c2.isExternal);
  const dStr=ts=>{const d=new Date(ts);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
  const iE=!!editing;
  const initCat=(iE&&editing.category)?editing.category:"groceries";
  const[cat,sCat]=useState(initCat);
  const[sub,sSub]=useState(iE?(editing.subcategory||""):"Supermarket");
  // A fresh row starts on the category default rather than blank, so an item never
  // silently lands in "Uncategorised" just because the user tabbed past the picker.
  const blank=(s0)=>({n:"",q:"1",u:"pc",mrp:"",p:"",disc:"",s:s0!==undefined?s0:grocDefSub(data,initCat)});
  const[store,sStore]=useState(iE?(editing.merchant||""):"");
  const[dt,sDt]=useState(iE?editing.date:Date.now());
  const[gtm,sGtm]=useState(iE?(editing.hasTime?tmStr(editing.date):""):tmStr(Date.now()));
  const[mop,sMop]=useState(iE?(editing.cardId?"card":"account"):"account");
  const[aId,sAId]=useState(iE?(editing.accountId||(data.accounts[0]&&data.accounts[0].id)):(data.accounts[0]&&data.accounts[0].id));
  const[cId,sCId]=useState(iE&&editing.cardId||null);
  const[nt,sNt]=useState(iE&&editing.note||"");
  const[items,sItems]=useState(()=>{const b=iE?grocItemsOf(editing).map(it=>({n:it.n||"",q:it.q!=null?String(it.q):"1",u:it.u||"pc",mrp:(it.mrp!=null&&it.mrp!=="")?String(it.mrp):"",p:it.p!=null?String(it.p):"",disc:(it.disc!=null&&it.disc!=="")?String(it.disc):"",s:grocItemSub(it,editing)})):[];for(const it of(start&&start.items)||[])b.push({n:it.n,q:String(it.q),u:it.u,mrp:it.mrp?String(it.mrp):"",p:String(it.p),disc:"",s:it.s||""});b.push(blank());return b});
  const[scanBusy,sScanBusy]=useState(false);
  const[scanErr,sScanErr]=useState(null);
  const[review,sReview]=useState(null);
  const[scanned,sScanned]=useState(false);const[dupAsk,sDupAsk]=useState(null);
  const[pasteOpen,sPasteOpen]=useState(!!(start&&start.paste));
  const[pasteText,sPasteText]=useState("");
  const[pasteBusy,sPasteBusy]=useState(false);
  const[nw,sNw]=useState(iE&&editing.needWant?editing.needWant:"need");
  const[reimb,sReimb]=useState(iE?!!editing.reimbursable:false);
  // The bill total is what was actually paid. Left blank it follows the items; whatever the items
  // don't cover (delivery, packing, rounding, things not listed) is kept as "Unlisted / charges".
  const[billAmt,sBillAmt]=useState(()=>iE&&editing.amount>0?String(editing.amount):"");
  const fileRef=useRef(null);
  const setIt=(i,k,v)=>sItems(a=>a.map((it,j)=>j===i?{...it,[k]:v}:it));
  const addRow=()=>sItems(a=>[...a,blank()]);
  const rmRow=(i)=>sItems(a=>{const r=a.filter((_,j)=>j!==i);return r.length?r:[blank()]});
  const clean=items.map(it=>({n:(it.n||"").trim(),q:Number(it.q)||0,u:it.u||"pc",mrp:Number(it.mrp)||0,p:Number(it.p)||0,disc:(it.disc!==""&&it.disc!=null)?(Number(it.disc)||0):null,s:grocSnapSub(it.s,cat,data)})).filter(it=>it.n&&it.q>0);
  const grand=clean.reduce((s,it)=>s+it.q*it.p,0);
  const lockBill=!!itemsOnly&&iE&&editing.amount>0;
  const finalTotal=lockBill?(+editing.amount||0):billAmt!==""?(parseFloat(billAmt)||0):grand;
  const billGap=Math.round((finalTotal-grand)*100)/100;
  const savedTot=clean.reduce((s,it)=>s+(it.disc!=null?it.disc:Math.max(0,it.q*((it.mrp||it.p)-it.p))),0);
  const st=store.trim();
  const va=clean.length>0&&finalTotal>0&&(itemsOnly||(mop==="card"?!!cId:!!aId));
  const LB=(txt)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:txt});
  const[rdBusy,sRdBusy]=useState(false),[rdErr,sRdErr]=useState(null);
  const prRows=b=>{const sub=prSubs(data);return b.items.map((it,i)=>{const r=grocTextToRow(it);return{...r,s:grocSnapSub(sub(r.n),cat,data),include:true,_id:i,li:it.li,bad:!it.ok,ai:it.ai}})};
  // The phone reads the bill. AI sees cut-outs of the unclear lines, or the whole photo, only after a tap.
  const runScan=async(file)=>{if(!file)return;sScanBusy(true);sScanErr(null);sRdErr(null);
    try{const L=await prLines(file),b=prBill(L.lines);if(!b.items.length)sReview({store:"",date:"",items:[],file,whole:true});
      else sReview({store:b.store,date:b.date?prIso(b.date):"",time:b.time||null,items:prRows(b),file,L,b,n:b.bad.length,total:b.total,adds:b.adds})}
    catch(e){sReview({store:"",date:"",items:[],file,whole:true})}sScanBusy(false)};
  const askLines=async()=>{const{L,b,ai=0}=review;if(!L.canvas)return runScanAI(review.file);sRdBusy(true);sRdErr(null);
    try{const fix=await prAskAI(L,b.bad),nb=prMerge(b,fix,L.lines),by=Object.fromEntries(prRows(nb).map(x=>[x.li,x]));
      sReview(r=>({...r,b:nb,n:nb.bad.length,ai:ai+Object.keys(fix).length,total:nb.total,adds:nb.adds,items:r.items.map(x=>fix[x.li]&&by[x.li]?{...by[x.li],include:x.include}:x)}))}
    catch(e){sRdErr(friendlyAPIError(e))}sRdBusy(false)};
  const runScanAI=async(file)=>{if(!file)return;if(!gAK()){sScanErr("Add an AI API key in Settings → AI Assistant first.");return}const pv=AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic;if(!pv.vision){sScanErr(`${pv.name} can't read images — switch to Anthropic, OpenAI, Gemini or DeepSeek in Settings.`);return}sScanBusy(true);sScanErr(null);try{const parsed=await grocScanBill(file,grocSubsFor(cat));const rows=parsed.items.map((it,i)=>{const r=grocScanToRow(it);return{...r,s:grocSnapSub(r.s,cat,data),include:true,_id:i}}).filter(r=>r.n);if(!rows.length)throw new Error("No product lines found on this bill.");sReview({store:(parsed.store||"").trim(),date:(parsed.date||"").trim(),time:SNAP_TIME(parsed.time),items:rows,byAI:true})}catch(e){const m=e&&e.message?e.message:friendlyAPIError(e);sScanErr(m);sRdErr(m)}sScanBusy(false)};
  useEffect(()=>{if(start&&start.file)runScan(start.file)},[]);
  const scanAttached=async()=>{if(!iE)return;sScanBusy(true);sScanErr(null);try{const f=await grocPhotoFile(editing);if(!f){sScanErr("No readable bill photo on this expense.");sScanBusy(false);return}await runScan(f)}catch(e){sScanErr(friendlyAPIError(e));sScanBusy(false)}};
  const applyReview=()=>{const inc=review.items.filter(x=>x.include).map(({include,_id,li,bad,ai,...r})=>r);sItems(prev=>{const kept=prev.filter(it=>(it.n||"").trim());return[...kept,...inc,blank(grocDefSub(data,cat))]});if(!store.trim()&&review.store)sStore(review.store);if(review.date){const d=parseAIDate(review.date);if(!isNaN(d.getTime()))sDt(d.getTime())}if(review.time)sGtm(review.time);sScanned(true);sReview(null)};
  const setRev=(i,k,v)=>sReview(r=>({...r,items:r.items.map((it,j)=>j===i?{...it,[k]:v}:it)}));
  const doParse=(useAI)=>{const txt=pasteText.trim();if(!txt)return;sScanErr(null);const finish=(arr)=>{const rows=arr.map((it,i)=>{const r=grocTextToRow(it);return{...r,s:grocSnapSub(r.s,cat,data),include:true,_id:i}}).filter(r=>r.n);if(!rows.length){sScanErr("Couldn't find any items in that text.");return}sReview({store:"",date:"",items:rows});sPasteOpen(false);sPasteText("")};if(useAI){if(!gAK()){sScanErr("Add an AI API key in Settings → AI Assistant for AI parsing.");return}sPasteBusy(true);grocParseTextAI(txt,grocSubsFor(cat)).then(finish).catch(e=>sScanErr(e&&e.message?e.message:"AI parse failed")).finally(()=>sPasteBusy(false))}else{const arr=grocParseText(txt);if(!arr.length){sScanErr("Couldn't parse that — try 'Parse with AI'.");return}finish(arr)}};
  const save=(force)=>{if(!va)return;const payload=({...(iE?{id:editing.id,createdAt:editing.createdAt,reimbursedBy:editing.reimbursedBy,reimbursedAmount:editing.reimbursedAmount,reimbursedAt:editing.reimbursedAt,archived:editing.archived,photos:editing.photos}:{}),type:"expense",category:cat,grocery:true,subcategory:sub||null,amount:Math.round(finalTotal*100)/100,currency:data.currency,accountId:mop==="card"?null:aId,cardId:mop==="card"?(cId||null):null,payMode:mop,merchant:st,note:nt.trim()||null,date:gtm?tsWithTime(dt,gtm):dt,hasTime:!!gtm,groceryItems:clean.map(it=>({n:it.n,q:it.q,u:it.u,mrp:it.mrp>0?Math.round(it.mrp*100)/100:null,p:Math.round(it.p*100)/100,disc:it.disc!=null?Math.round(it.disc*100)/100:null,s:it.s||null})),source:iE?(editing.source||"grocery"):"grocery",needWant:nw,reimbursable:reimb});if(!iE&&scanned&&force!==true){const ex=findDupExpense(data.expenses,payload);if(ex){sDupAsk({payload,exist:ex});return}}onSave(payload)};
  const miniBox=(label,value,onCh,ph,flex)=>o("div",{className:"f ia",style:{gap:3,flex,background:c.sf2,borderRadius:9,padding:"7px 8px",minWidth:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,flexShrink:0},children:label}),t("input",{value:value,inputMode:"decimal",onChange:e=>onCh(e.target.value.replace(/[^\d.]/g,"")),placeholder:ph,style:{width:"100%",background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13.5,fontFamily:'var(--nf)',minWidth:0}})]});
  const subSel=(val,onCh)=>{const subs=grocSubsFor(cat);if(!subs.length)return null;const has=subs.includes(val);return o("div",{className:"f ia",style:{gap:6,marginTop:6,background:c.sf2,borderRadius:9,padding:"6px 9px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,flexShrink:0},children:"Sub"}),t("select",{value:has?val:"",onChange:e=>onCh(e.target.value),style:{flex:1,background:"transparent",border:"none",outline:"none",color:has?c.td:c.tm,fontSize:12.5,fontFamily:'var(--tf)',minWidth:0,colorScheme:c.dk?"dark":"light"},children:[t("option",{value:"",children:"— none —"}),...subs.map(x=>t("option",{key:x,value:x,children:x}))]})]})};
  // Review panel replaces the editor body when an AI scan is awaiting confirmation.
  if(review)return t(Sht,{onClose:()=>sReview(null),children:o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:16},children:[t("div",{style:{width:46,height:46,borderRadius:13,background:c.ac+"22",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:"🧾"}),o("div",{className:"minw0",children:[t("div",{style:{fontSize:17,fontWeight:700,color:c.tx},children:"Review scanned items"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:(review.store?review.store+" · ":"")+review.items.filter(x=>x.include).length+" of "+review.items.length+" selected"})]})]}),
    (review.L||review.whole||review.byAI)&&t(PrNote,{n:review.n||0,ai:review.ai||0,whole:review.whole,busy:rdBusy||scanBusy,err:rdErr,msg:review.byAI?"Read by AI":review.whole?"Your phone could not read this bill":null,
      onAI:review.byAI?null:review.whole?()=>runScanAI(review.file):askLines}),
    review.total!=null&&(()=>{const s=review.items.filter(x=>x.include).reduce((a,x)=>a+(+x.p||0)*(+x.q||0),0),ok=Math.abs(s-review.total)<=1||review.adds&&Math.abs(s-review.b.sum)<=1;return t("div",{"data-pr":"sum",style:{fontSize:13,lineHeight:1.5,color:ok?c.td:c.co,marginBottom:12},
      children:ok?`The items match the bill total of ${fm(review.total,data.currency)}.`:`The items come to ${fm(s,data.currency)}, but the bill says ${fm(review.total,data.currency)}. A line may be missing.`})})(),
    o("div",{className:"f fc",style:{gap:8},children:review.items.map((it,i)=>o("div",{key:i,style:{background:c.sfg,border:`1px solid ${it.bad?c.gd:it.include?c.mt+"55":c.brs}`,borderRadius:12,padding:"10px 11px",opacity:it.include?1:.5},children:[o("div",{className:"f ia",style:{gap:8},children:[t("button",{onClick:()=>setRev(i,"include",!it.include),style:{width:20,height:20,borderRadius:6,flexShrink:0,border:`1.5px solid ${it.include?c.mt:c.tm}`,background:it.include?c.mt:"transparent",color:"#0a0a0a",fontSize:13,display:"flex",alignItems:"center",justifyContent:"center",padding:0},children:it.include?"✓":""}),t("input",{value:it.n,onChange:e=>setRev(i,"n",e.target.value),style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)',minWidth:0}})]}),o("div",{className:"f ia",style:{gap:6,marginTop:8},children:[miniBox("QTY",it.q,v=>setRev(i,"q",v),"1",1),t("select",{value:it.u,onChange:e=>setRev(i,"u",e.target.value),style:{flex:1,background:c.sf2,border:"none",borderRadius:9,padding:"8px 8px",color:c.td,fontSize:12.5,fontFamily:'var(--nf)',outline:"none",colorScheme:c.dk?"dark":"light",minWidth:0},children:GROC_UNITS.map(u=>t("option",{key:u,value:u,children:u}))})]}),o("div",{className:"f ia",style:{gap:6,marginTop:6},children:[miniBox("MRP",it.mrp,v=>setRev(i,"mrp",v),"—",1),miniBox("PAID",it.p,v=>setRev(i,"p",v),"0",1)]}),subSel(it.s,v=>setRev(i,"s",v))]}))}),
    o("div",{className:"f ia",style:{gap:8,marginTop:16},children:[t("button",{onClick:()=>sReview(null),className:"act95 tr",style:{flex:1,padding:"14px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:14,fontWeight:500},children:"Cancel"}),t("button",{onClick:applyReview,disabled:review.items.filter(x=>x.include).length===0,className:"act98 tr",style:{flex:1.4,padding:"14px 0",background:review.items.some(x=>x.include)?c.ac:c.sf2,color:review.items.some(x=>x.include)?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:14,border:"none"},children:"Add "+review.items.filter(x=>x.include).length+" items"})]})
  ]})});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    dupAsk&&t(DupSheet,{pairs:[{cand:dupAsk.payload,exist:dupAsk.exist}],data,onCancel:()=>sDupAsk(null),onDone:f=>{const pl=dupAsk.payload;sDupAsk(null);if(f[0])onSave(pl)}}),
    (itemNames&&itemNames.length>0)&&t("datalist",{id:"grocItemList",children:itemNames.slice(0,400).map((n,i)=>t("option",{key:i,value:n}))}),
    t("input",{ref:fileRef,type:"file",accept:"image/*",style:{display:"none"},onChange:e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(f)runScan(f)}}),
    o("div",{className:"f ia jb",style:{gap:12,marginBottom:16},children:[o("div",{className:"f ia minw0",style:{gap:12,flex:1},children:[t("div",{style:{width:46,height:46,borderRadius:13,background:c.mt+"22",display:"flex",alignItems:"center",justifyContent:"center",fontSize:23,flexShrink:0},children:"🛒"}),o("div",{className:"minw0",children:[t("div",{style:{fontSize:17,fontWeight:700,color:c.tx},children:itemsOnly&&!linked?"Items on this bill":iE?(grocItemsOf(editing).length?"Edit bill items":"Add items to this bill"):"New grocery bill"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:itemsOnly&&!linked?"Scan, paste or type — quantities & prices":iE?(fm(editing.amount||0,data.currency)+(editing.merchant?" · "+editing.merchant:"")+" · "+new Date(editing.date||Date.now()).toLocaleDateString("en-US",{month:"short",day:"numeric"})):"Items, quantities & prices"})]})]}),t("button",{onClick:onClose,"aria-label":"Close",className:"act95 tr",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center",color:c.td,flexShrink:0},children:t(X,{size:16})})]}),
    o("div", {
      style: { marginBottom: 14 },
      children: [
        o("div", {
          className: "f ia",
          style: { gap: 8 },
          children: [
            t("button", {
              onClick: () => fileRef.current && fileRef.current.click(),
              disabled: scanBusy,
              className: "f1 act95 tr f ia jc",
              style: {
                gap: 6,
                padding: "12px 8px",
                background: scanBusy ? c.sf2 : `linear-gradient(135deg,${c.ac}22,${c.sfg})`,
                border: `1px solid ${c.ac}55`,
                borderRadius: 12,
                color: scanBusy ? c.tm : c.tx,
                fontSize: 13,
                fontWeight: 600,
                minWidth: 0
              },
              children: scanBusy
                ? "Reading on your phone…"
                : [t("span", { style: { fontSize: 15 }, children: "📸" }), "Scan bill"]
            }),
            t("button", {
              onClick: () => {
                sPasteOpen(v => !v);
                sScanErr(null);
              },
              className: "f1 act95 tr f ia jc",
              style: {
                gap: 6,
                padding: "12px 8px",
                background: pasteOpen ? c.sf3 : `linear-gradient(135deg,${c.lv}22,${c.sfg})`,
                border: `1px solid ${c.lv}55`,
                borderRadius: 12,
                color: c.tx,
                fontSize: 13,
                fontWeight: 600,
                minWidth: 0
              },
              children: [t("span", { style: { fontSize: 15 }, children: "📝" }), "Paste list"]
            })
          ]
        }),
        iE &&
          (editing.photos || []).length > 0 &&
          t("button", {
            onClick: scanAttached,
            disabled: scanBusy,
            className: "w100 act95 tr",
            style: {
              marginTop: 8,
              padding: "9px 0",
              background: "transparent",
              border: `1px solid ${c.brs}`,
              borderRadius: 10,
              color: c.td,
              fontSize: 12,
              fontWeight: 500
            },
            children: "📎 Scan the attached bill"
          }),
        pasteOpen &&
          o("div", {
            style: {
              marginTop: 10,
              background: c.sfg,
              border: `1px solid ${c.brs}`,
              borderRadius: 12,
              padding: "12px"
            },
            children: [
              t("textarea", {
                value: pasteText,
                onChange: e => sPasteText(e.target.value),
                placeholder:
                  "Paste your list, one item per line:\nMilk 64\nRice 5kg 250\nTomato 500g @40\nMaggi MRP 70 disc 6 64\nBread x2",
                rows: 5,
                style: {
                  width: "100%",
                  background: c.sf2,
                  border: `1px solid ${c.brs}`,
                  borderRadius: 10,
                  padding: "10px 12px",
                  color: c.tx,
                  fontSize: 13,
                  fontFamily: "var(--nf)",
                  outline: "none",
                  boxSizing: "border-box",
                  resize: "vertical",
                  lineHeight: 1.5
                }
              }),
              o("div", {
                className: "f ia",
                style: { gap: 8, marginTop: 8 },
                children: [
                  t("button", {
                    onClick: () => doParse(false),
                    disabled: !pasteText.trim() || pasteBusy,
                    className: "f1 act95 tr",
                    style: {
                      padding: "11px 0",
                      background: pasteText.trim() ? c.ac : c.sf2,
                      color: pasteText.trim() ? c.onAc || "#0a0a0a" : c.tm,
                      borderRadius: 10,
                      fontSize: 13,
                      fontWeight: 600,
                      border: "none"
                    },
                    children: "Parse"
                  }),
                  t("button", {
                    onClick: () => doParse(true),
                    disabled: !pasteText.trim() || pasteBusy,
                    className: "f1 act95 tr f ia jc",
                    style: {
                      gap: 6,
                      padding: "11px 0",
                      background: c.sf3,
                      border: `1px solid ${c.brs}`,
                      borderRadius: 10,
                      fontSize: 12.5,
                      color: c.tx,
                      fontWeight: 600
                    },
                    children: pasteBusy
                      ? "Parsing…"
                      : [t("span", { style: { fontSize: 13 }, children: "✨" }), "Parse with AI"]
                  })
                ]
              })
            ]
          }),
        scanErr &&
          t("div", { style: { marginTop: 8, fontSize: 12, color: c.co, lineHeight: 1.4 }, children: scanErr })
      ]
    }),
    !itemsOnly&&o("div",{style:{marginBottom:14},children:[LB("Shop · optional"),o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{fontSize:16},children:"🛒"}),t("input",{value:store,onChange:e=>sStore(e.target.value),placeholder:"Where you bought it (optional)","aria-label":"Shop",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:15,fontFamily:'var(--tf)',minWidth:0}}),store&&t("button",{onClick:()=>sStore(""),"aria-label":"Clear shop",style:{background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:14})})]})]}),
    !itemsOnly&&o("div",{style:{marginBottom:14},children:[LB("Date"),t("input",{type:"date",value:dStr(dt),onChange:e=>{const[y,m,d]=e.target.value.split("-").map(Number);const x=new Date(dt);x.setFullYear(y,m-1,d);sDt(x.getTime())},style:{display:"block",width:"100%",height:46,lineHeight:"46px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"0 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light",boxSizing:"border-box",WebkitAppearance:"none",appearance:"none"}})]}),
    !itemsOnly&&o("div",{style:{marginBottom:14},children:[LB(gtm?"Time":"Time · optional"),o("div",{className:"f ia",style:{gap:8},children:[t(TimeField,{value:gtm,onChange:v=>sGtm(v),style:{flex:1}}),t("button",{onClick:()=>sGtm(tmStr(Date.now())),className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:10,padding:"0 12px",height:46,color:c.ac,fontSize:12},children:"Now"}),gtm&&t("button",{onClick:()=>sGtm(""),"aria-label":"Clear time",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:18,padding:"0 6px"},children:"×"})]})]}),
    !itemsOnly&&o("div",{style:{marginBottom:14},children:[LB("Category"),t(CatField,{value:cat,data,onChange:({category:v})=>{sCat(v);const subs=grocSubsFor(v);sSub(subs[0]||"");sItems(a=>a.map(it=>({...it,s:grocSnapSub(it.s,v,data)})))}}),(()=>{const subs=grocSubsFor(cat);return subs.length>0&&t("div",{className:"f fw",style:{gap:6,marginTop:8},children:subs.map(s2=>{const on=sub===s2;return t("button",{key:s2,onClick:()=>sSub(on?"":s2),className:"act95 tr",style:{padding:"6px 12px",background:on?c.sf3:c.sf2,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:999,fontSize:12,color:on?c.tx:c.td},children:s2})})})})()]}),
    o("div", {
      style: { marginBottom: 6 },
      children: [
        o("div", {
          className: "f ia jb",
          style: { marginBottom: 8 },
          children: [
            LB("Items"),
            t("div", {
              style: { fontFamily: "var(--nf)", fontSize: 12, color: c.tm },
              children: clean.length + " item" + (clean.length === 1 ? "" : "s")
            })
          ]
        }),
        o("div", {
          className: "f fc",
          style: { gap: 8 },
          children: items.map((it, i) =>
            o("div", {
              key: i,
              style: { background: c.sfg, border: `1px solid ${c.brs}`, borderRadius: 12, padding: "10px 11px" },
              children: [
                o("div", {
                  className: "f ia",
                  style: { gap: 8 },
                  children: [
                    t("input", {
                      value: it.n,
                      list: "grocItemList",
                      onChange: e => setIt(i, "n", e.target.value),
                      placeholder: "Item name",
                      style: {
                        flex: 1,
                        background: "transparent",
                        border: "none",
                        outline: "none",
                        color: c.tx,
                        fontSize: 14,
                        fontFamily: "var(--tf)",
                        minWidth: 0
                      }
                    }),
                    t("button", {
                      onClick: () => rmRow(i),
                      style: {
                        background: "transparent",
                        border: "none",
                        color: c.tm,
                        display: "flex",
                        flexShrink: 0,
                        padding: 2
                      },
                      children: t(Trash2, { size: 15, color: c.tm })
                    })
                  ]
                }),
                o("div", {
                  className: "f ia",
                  style: { gap: 6, marginTop: 8 },
                  children: [
                    miniBox("Qty", it.q, v => setIt(i, "q", v), "1", 1),
                    t("select", {
                      value: it.u || "pc",
                      onChange: e => setIt(i, "u", e.target.value),
                      style: {
                        flex: 1,
                        background: c.sf2,
                        border: "none",
                        borderRadius: 9,
                        padding: "8px 8px",
                        color: c.td,
                        fontSize: 12.5,
                        fontFamily: "var(--nf)",
                        outline: "none",
                        colorScheme: "dark",
                        minWidth: 0
                      },
                      children: GROC_UNITS.map(u => t("option", { key: u, value: u, children: u }))
                    })
                  ]
                }),
                o("div", {
                  className: "f ia",
                  style: { gap: 6, marginTop: 6 },
                  children: [
                    miniBox("MRP", it.mrp, v => setIt(i, "mrp", v), "—", 1),
                    miniBox("Paid", it.p, v => setIt(i, "p", v), "0", 1)
                  ]
                }),
                subSel(it.s, v => setIt(i, "s", v)),
                o("div", {
                  className: "f ia jb",
                  style: { marginTop: 7 },
                  children: [
                    grocLineSaved({
                      q: Number(it.q) || 0,
                      mrp: Number(it.mrp) || 0,
                      p: Number(it.p) || 0,
                      disc: it.disc !== "" && it.disc != null ? Number(it.disc) : null
                    }) > 0
                      ? t("span", {
                          style: { fontFamily: "var(--nf)", fontSize: 12, color: c.mt },
                          children:
                            "saved " +
                            fm(
                              grocLineSaved({
                                q: Number(it.q) || 0,
                                mrp: Number(it.mrp) || 0,
                                p: Number(it.p) || 0,
                                disc: it.disc !== "" && it.disc != null ? Number(it.disc) : null
                              }),
                              data.currency
                            )
                        })
                      : t("span", {}),
                    t("span", {
                      style: {
                        fontFamily: "var(--nf)",
                        fontSize: 13,
                        fontWeight: 600,
                        color: Number(it.q) * Number(it.p) > 0 ? c.tx : c.tm
                      },
                      children: fm((Number(it.q) || 0) * (Number(it.p) || 0), data.currency)
                    })
                  ]
                })
              ]
            })
          )
        }),
        t("button", {
          onClick: addRow,
          className: "w100 act95 tr f ia jc",
          style: {
            marginTop: 8,
            gap: 6,
            padding: "11px 0",
            background: "transparent",
            border: `1px dashed ${c.brs}`,
            borderRadius: 12,
            color: c.td,
            fontSize: 13,
            fontFamily: "var(--nf)",
            letterSpacing: 0.3
          },
          children: [t(Plus, { size: 14, color: c.td }), "Add item"]
        })
      ]
    }),
    o("div",{style:{margin:"14px 0",padding:"12px 14px",background:`linear-gradient(135deg,${c.mt}14,${c.sfg})`,border:`1px solid ${c.mt}44`,borderRadius:12},children:[
      o("div",{className:"f ia jb",style:{gap:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Bill total"}),
        lockBill?t("div",{style:{fontFamily:'var(--nf)',fontSize:20,fontWeight:700,color:c.mt},children:fm(finalTotal,data.currency)})
        :o("div",{className:"f ia",style:{gap:4},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:15,color:c.mt},children:data.currency}),t("input",{value:billAmt,inputMode:"decimal","aria-label":"Bill total",placeholder:String(Math.round(grand*100)/100||0),onChange:e=>sBillAmt(e.target.value.replace(/[^\d.]/g,"")),style:{width:110,textAlign:"right",background:"transparent",border:"none",outline:"none",color:c.mt,fontSize:20,fontWeight:700,fontFamily:'var(--nf)'}})]})]}),
      o("div",{style:{marginTop:8,paddingTop:8,borderTop:`1px solid ${c.mt}22`,fontFamily:'var(--nf)',fontSize:12},children:[
        o("div",{className:"f jb",style:{color:c.td,padding:"2px 0"},children:[t("span",{children:clean.length+" item"+(clean.length===1?"":"s")}),t("span",{children:fm(grand,data.currency)})]}),
        Math.abs(billGap)>=0.01&&o("div",{className:"f jb",style:{color:billGap>0?c.tx:c.mt,padding:"2px 0"},children:[t("span",{children:billGap>0?GROC_UNLISTED:"Bill discount"}),t("span",{children:(billGap>0?"":"−")+fm(Math.abs(billGap),data.currency)})]}),
        savedTot>0&&o("div",{className:"f jb",style:{color:c.mt,padding:"2px 0"},children:[t("span",{children:"Saved vs MRP"}),t("span",{children:fm(savedTot,data.currency)})]})]}),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.45},children:lockBill?(Math.abs(billGap)<0.01?"Items match the expense amount exactly.":billGap>0?"The expense is "+fm(finalTotal,data.currency)+". The "+fm(billGap,data.currency)+" the items don't cover stays on the bill as “"+GROC_UNLISTED+"” — the expense amount isn't changed.":"Items add up to more than the expense — the difference shows as a bill discount."):billAmt===""?"Follows the items. Type what you actually paid if it differs — the difference is kept as “"+GROC_UNLISTED+"” so totals always match.":Math.abs(billGap)<0.01?"Items match the bill exactly.":billGap>0?"Delivery, packing, rounding or items you didn't list — kept as “"+GROC_UNLISTED+"”.":"Items add up to more than you paid — shown as a bill discount."}),
      !lockBill&&billAmt!==""&&Math.abs(billGap)>=0.01&&t("button",{onClick:()=>sBillAmt(""),style:{marginTop:6,background:"transparent",border:"none",padding:0,color:c.ac,fontSize:12,fontFamily:'var(--nf)',fontWeight:600},children:"Use items total instead"})]}),
    !itemsOnly&&o("div",{style:{marginBottom:14},children:[LB("Need or want"),o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:["need","want"].map(k=>{const on=nw===k,col=NW_META[k].color;return t("button",{key:k,onClick:()=>sNw(k),className:"act95 tr f ia jc",style:{flex:1,padding:"10px 0",gap:6,background:on?col+"26":"transparent",color:on?c.tx:c.td,border:on?`1px solid ${col}`:"1px solid transparent",borderRadius:9,fontSize:13,fontWeight:on?600:400},children:(k==="need"?"🧷 ":"✨ ")+NW_META[k].label})})})]}),
    !itemsOnly&&o("div",{style:{marginBottom:14},children:[t(TR,{icon:t(Rpt,{size:16}),label:"Reimbursable trip",subtitle:reimb?"Expecting to be paid back for this":null,active:reimb,onToggle:()=>sReimb(r=>!r)})]}),
    !itemsOnly&&o("div",{style:{marginBottom:14},children:[LB("Paid from"),o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,marginBottom:10},children:[o("button",{onClick:()=>sMop("account"),className:"act95 tr f ia jc",style:{flex:1,padding:"9px 0",background:mop==="account"?(c.aurora?c.ac+"24":c.ac):"transparent",color:mop==="account"?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td,borderRadius:9,fontSize:13,fontWeight:mop==="account"?700:400,border:"none"},children:"🏦 Account"}),o("button",{onClick:()=>sMop("card"),className:"act95 tr f ia jc",style:{flex:1,padding:"9px 0",background:mop==="card"?(c.aurora?c.ac+"24":c.ac):"transparent",color:mop==="card"?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td,borderRadius:9,fontSize:13,fontWeight:mop==="card"?700:400,border:"none"},children:"💳 Card"})]}),mop==="account"&&t("div",{className:"f sx",style:{gap:8,overflowX:"auto"},children:data.accounts.map(a=>{const on=aId===a.id;return o("button",{key:a.id,onClick:()=>sAId(a.id),className:"act95 tr f ia",style:{gap:8,padding:"9px 12px",background:on?c.sf3:c.sf,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:on?c.tx:c.td,fontWeight:on?500:400},children:[t("span",{children:a.emoji}),t("span",{children:a.name})]})})}),mop==="card"&&(ucr.length===0?t("div",{style:{padding:"10px 14px",background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,fontSize:12,color:c.tm,textAlign:"center"},children:"No cards added yet."}):t("div",{className:"f sx",style:{gap:8,overflowX:"auto"},children:ucr.map(cr=>{const on=cId===cr.id;return o("button",{key:cr.id,onClick:()=>sCId(cr.id),className:"act95 tr f ia",style:{gap:8,padding:"9px 12px",background:on?c.sf3:c.sf,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:on?c.tx:c.td,fontWeight:on?500:400},children:[t("span",{style:{fontSize:14},children:"💳"}),t("span",{children:cr.name}),cr.last4&&o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:["··",cr.last4]})]})})}))]}),
    !itemsOnly&&o("div",{style:{marginBottom:8},children:[LB("Note (optional)"),t("input",{value:nt,onChange:e=>sNt(e.target.value),placeholder:"e.g., weekly stock-up",style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',boxSizing:"border-box"}})]}),
    t("button",{disabled:!va,onClick:save,className:"w100 act98 tr",style:{marginTop:12,padding:"16px 0",background:va?c.ac:c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:va?(itemsOnly&&!linked?"Use these items":iE?"Save items":"Save bill"):(clean.length===0?"Add at least one item":(finalTotal<=0?"Enter item prices":"Select a payment source"))}),
    iE&&(!itemsOnly||grocItemsOf(editing).length>0)&&t("button",{onClick:()=>onDelete(editing.id),className:"w100 act95 tr f ia jc",style:{marginTop:10,gap:8,padding:"13px 0",background:"transparent",border:`1px solid ${c.co}40`,borderRadius:12,color:c.co,fontSize:13,fontWeight:500},children:[t(Trash2,{size:14,color:c.co}),itemsOnly?"Remove all items":"Delete this bill"]})
  ]})});
}
function GrocTripCard({ e, isOpen, onToggle, onEdit, onDelete, cur }) {
  const items = grocItemsOf(e);
  return o("div", {
    style: {
      background: c.sfg,
      border: `1px solid ${isOpen ? c.mt + "55" : c.brs}`,
      borderRadius: 16,
      overflow: "hidden"
    },
    children: [
      o("button", {
        onClick: onToggle,
        className: "w100 act98 trc f ia",
        style: {
          gap: 12,
          padding: "13px 15px",
          background: "transparent",
          border: "none",
          textAlign: "left"
        },
        children: [
          t("div", {
            style: {
              width: 40,
              height: 40,
              borderRadius: 12,
              background: c.mt + "1e",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              flexShrink: 0
            },
            children: (e.photos || []).length > 0 ? "🧾" : "🛒"
          }),
          o("div", {
            className: "f1 minw0",
            children: [
              t("div", {
                className: "tru",
                style: { fontSize: 14.5, fontWeight: 600, color: c.tx },
                children: e.merchant || "—"
              }),
              o("div", {
                style: { fontSize: 12, color: c.tm, marginTop: 2 },
                children: [
                  rdt(e),
                  items.length ? " · " + items.length + " item" + (items.length === 1 ? "" : "s") : ""
                ]
              })
            ]
          }),
          o("div", {
            className: "trg",
            style: { flexShrink: 0 },
            children: [
              t("div", {
                style: { fontFamily: "var(--nf)", fontSize: 15, fontWeight: 600, color: c.tx },
                children: fm(e.amount || 0, cur)
              }),
              t("div", {
                style: { fontFamily: "var(--nf)", fontSize: 12, color: c.tm, marginTop: 2 },
                children: isOpen ? "Hide" : "Details"
              })
            ]
          })
        ]
      }),
      isOpen &&
        o("div", {
          style: { padding: "0 15px 14px", borderTop: `1px solid ${c.brs}` },
          children: [
            items.length > 0
              ? t("div", {
                  style: { marginTop: 10 },
                  children: items.map((it, i) =>
                    o("div", {
                      key: i,
                      className: "f ia jb",
                      style: { padding: "5px 0", gap: 8 },
                      children: [
                        o("div", {
                          className: "minw0",
                          children: [
                            t("div", {
                              className: "tru",
                              style: { fontSize: 12.5, color: c.td },
                              children: it.n || "—"
                            }),
                            t("div", {
                              style: { fontFamily: "var(--nf)", fontSize: 12, color: c.tm, marginTop: 1 },
                              children: [
                                grocQty(it) +
                                  " " +
                                  grocUnit(it) +
                                  " × " +
                                  fm(grocUnitPrice(it), cur) +
                                  (it.mrp && grocUnitMrp(it) > grocUnitPrice(it)
                                    ? "  (MRP " + fm(grocUnitMrp(it), cur) + ")"
                                    : ""),
                                it.s &&
                                  t("span", {
                                    style: {
                                      display: "inline-block",
                                      marginLeft: 6,
                                      padding: "1px 7px",
                                      background: c.mt + "1e",
                                      borderRadius: 999,
                                      fontSize: 12,
                                      color: c.mt,
                                      verticalAlign: "middle"
                                    },
                                    children: it.s
                                  })
                              ]
                            })
                          ]
                        }),
                        o("div", {
                          className: "trg",
                          style: { flexShrink: 0 },
                          children: [
                            t("div", {
                              style: {
                                fontFamily: "var(--nf)",
                                fontSize: 12.5,
                                fontWeight: 600,
                                color: c.tx
                              },
                              children: fm(grocLine(it), cur)
                            }),
                            grocLineSaved(it) > 0 &&
                              t("div", {
                                style: {
                                  fontFamily: "var(--nf)",
                                  fontSize: 12,
                                  color: c.mt,
                                  marginTop: 1
                                },
                                children: "saved " + fm(grocLineSaved(it), cur)
                              })
                          ]
                        })
                      ]
                    })
                  )
                })
              : o("div", {
                  style: { marginTop: 10 },
                  children: [
                    t("div", {
                      style: {
                        fontSize: 12,
                        color: c.tm,
                        marginBottom: (e.photos || []).length > 0 ? 8 : 0
                      },
                      children: "No itemised breakdown for this trip."
                    }),
                    (e.photos || []).length > 0 &&
                      t("button", {
                        onClick: () => onEdit(e),
                        className: "act95 tr f ia jc",
                        style: {
                          gap: 6,
                          padding: "8px 14px",
                          background: c.ac + "18",
                          border: `1px solid ${c.ac}44`,
                          borderRadius: 10,
                          fontSize: 12,
                          color: c.tx,
                          fontWeight: 500
                        },
                        children: [
                          t("span", { style: { fontSize: 13 }, children: "📸" }),
                          "Scan attached bill to itemise"
                        ]
                      })
                  ]
                }),
            (e.photos || []).length > 0 && t(GrocBillThumb, { photos: e.photos }),
            e.note &&
              t("div", {
                style: { marginTop: 8, fontSize: 12, color: c.td, lineHeight: 1.5 },
                children: "“" + e.note + "”"
              }),
            o("div", {
              className: "f ia",
              style: { gap: 8, marginTop: 12 },
              children: [
                t("button", {
                  onClick: () => onEdit(e),
                  className: "f1 act95 tr f ia jc",
                  style: {
                    gap: 6,
                    padding: "10px 0",
                    background: c.sf2,
                    border: `1px solid ${c.brs}`,
                    borderRadius: 10,
                    fontSize: 12.5,
                    color: c.td,
                    fontWeight: 500
                  },
                  children: [t(Pencil, { size: 13, color: c.td }), "Edit"]
                }),
                t("button", {
                  onClick: () => onDelete(e.id),
                  className: "act95 tr f ia jc",
                  style: {
                    gap: 6,
                    padding: "10px 16px",
                    background: "transparent",
                    border: `1px solid ${c.co}40`,
                    borderRadius: 10,
                    fontSize: 12.5,
                    color: c.co,
                    fontWeight: 500
                  },
                  children: [t(Trash2, { size: 13, color: c.co }), "Delete"]
                })
              ]
            })
          ]
        })
    ]
  });
}
function GrocCalendar({allGroc,cur,onEdit,onDelete}){
  const[off,sOff]=useState(0);const[sel,sSel]=useState(null);const[exp,sExp]=useState(null);
  const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+off);
  const yr=base.getFullYear(),mo=base.getMonth();
  const byDay=useMemo(()=>{const m={};for(const e of allGroc){const k=new Date(e.date).toDateString();if(!m[k])m[k]={total:0,trips:0,items:[]};m[k].total+=(e.amount||0);m[k].trips+=1;m[k].items.push(e)}return m},[allGroc]);
  const days=useMemo(()=>{const fd=new Date(yr,mo,1).getDay(),la=new Date(yr,mo+1,0).getDate(),x=[];for(let i=fd-1;i>=0;i--)x.push({date:new Date(yr,mo,-i),other:true});for(let d=1;d<=la;d++)x.push({date:new Date(yr,mo,d),other:false});while(x.length<42){const l=x[x.length-1].date,n=new Date(l);n.setDate(l.getDate()+1);x.push({date:n,other:true})}return x},[yr,mo]);
  const monTotal=days.filter(d=>!d.other).reduce((s,d)=>s+((byDay[d.date.toDateString()]||{}).total||0),0);
  const monTrips=days.filter(d=>!d.other).reduce((s,d)=>s+((byDay[d.date.toDateString()]||{}).trips||0),0);
  const monLabel=base.toLocaleDateString("en-US",{month:"long",year:"numeric"});
  const selData=sel?byDay[sel]:null;const todayK=new Date().toDateString();
  return o("div",{children:[
    o("div",{className:"f ia jb",style:{marginBottom:12},children:[t(IB,{onClick:()=>{sSel(null);sExp(null);sOff(o2=>o2-1)},children:t(CL,{size:18,color:c.tx})}),o("div",{className:"tc",children:[t("div",{style:{fontFamily:c.hf,fontSize:18,color:c.tx},children:monLabel}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:monTrips+" trip"+(monTrips===1?"":"s")+" · "+fm(monTotal,cur)})]}),t(IB,{onClick:()=>{sSel(null);sExp(null);sOff(o2=>o2+1)},children:t(CR,{size:18,color:c.tx})})]}),
    o("div",{style:{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:4,marginBottom:4},children:["S","M","T","W","T","F","S"].map((d,i)=>t("div",{key:i,style:{textAlign:"center",fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:d}))}),
    o("div",{style:{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:4},children:days.map((d,i)=>{const k=d.date.toDateString();const info=byDay[k];const has=info&&info.total>0;const isSel=sel===k;const isToday=k===todayK;return t("button",{key:i,onClick:()=>{if(has){sExp(null);sSel(isSel?null:k)}},style:{aspectRatio:"1",borderRadius:9,border:isSel?`1px solid ${c.mt}`:(isToday?`1px solid ${c.brs}`:"1px solid transparent"),background:has?c.mt+(isSel?"38":"1e"):"transparent",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:2,opacity:d.other?.35:1,cursor:has?"pointer":"default"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:d.other?c.tm:(has?c.tx:c.td),fontWeight:has?600:400},children:d.date.getDate()}),has&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,marginTop:1,lineHeight:1},children:fs(info.total,cur)})]})})}),
    selData&&o("div",{style:{marginTop:16},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:new Date(sel).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})+" · "+fm(selData.total,cur)}),o("div",{className:"f fc",style:{gap:10},children:selData.items.map(e=>t(GrocTripCard,{key:e.id,e,isOpen:exp===e.id,onToggle:()=>sExp(exp===e.id?null:e.id),onEdit,onDelete,cur}))})]}),
    !sel&&monTrips===0&&t("div",{style:{textAlign:"center",padding:"36px 20px",color:c.tm,fontSize:12.5,lineHeight:1.5},children:"No grocery bills this month. Tap a highlighted day to see its bills."})
  ]});
}
function GroceryCalendarView({data,persist,onClose}){
  const cur=data.currency;
  const[editorOpen,sEditorOpen]=useState(false);
  const[editing,sEditing]=useState(null);
  const[delId,sDelId]=useState(null);
  const allGroc=useMemo(()=>(data.expenses||[]).filter(e=>grocIsExp(e)).sort((a,b)=>b.date-a.date),[data.expenses]);
  const stores=useMemo(()=>{const m=new Map();for(const e of allGroc){const s=(e.merchant||"").trim();if(!s)continue;const k=s.toLowerCase();if(!m.has(k))m.set(k,s)}return[...m.values()]},[allGroc]);
  const itemNames=useMemo(()=>{const m=new Map();for(const e of allGroc)for(const it of grocItemsOf(e)){const n=(it.n||"").trim();if(!n)continue;const k=n.toLowerCase();if(!m.has(k))m.set(k,n)}return[...m.values()].sort((a,b)=>a.localeCompare(b))},[allGroc]);
  const openAdd=()=>{sEditing(null);sEditorOpen(true)};
  const openEdit=(e)=>{sEditing(e);sEditorOpen(true)};
  const saveEntry=(exp)=>{const full=data.expenses||[];let next;if(exp.id)next=full.map(x=>x.id===exp.id?{...x,...exp}:x);else next=[{...exp,id:"g_"+uid(),createdAt:Date.now()},...full];persist({expenses:next.sort((a,b)=>b.date-a.date)});sEditorOpen(false);sEditing(null)};
  const delEntry=(id)=>sDelId(id);
  const doDeleteEntry=()=>{persist({expenses:(data.expenses||[]).filter(x=>x.id!==delId)});sDelId(null);sEditorOpen(false);sEditing(null)};
  const addBtn=t("button",{onClick:openAdd,"aria-label":"Add grocery bill",className:"act90 f ia jc",style:{width:38,height:38,borderRadius:999,background:c.mt,border:"none"},children:t(Plus,{size:19,color:"#0a0a0a"})});
  return o("div",{style:{padding:"8px 0 40px"},children:[
    t(SH,{title:t("em",{children:"Groceries"}),onBack:onClose,right:addBtn}),
    o("div",{style:{padding:"0 24px"},children:[t(GrocCalendar,{allGroc,cur,onEdit:openEdit,onDelete:delEntry})]}),
    editorOpen&&t(GroceryEditor,{data,editing,stores,itemNames,onSave:saveEntry,onDelete:delEntry,onClose:()=>{sEditorOpen(false);sEditing(null)}}),
    delId&&t(CSht,{title:"Delete this trip?",subtitle:"This also removes it from your Expense Tracker — this can't be undone.",onClose:()=>sDelId(null),onConfirm:doDeleteEntry,confirmLabel:"Delete",danger:true})
  ]});
}
// Full-screen store manager. Stores are editable in their own right now — added
// before their first trip, given a type and icon, starred as the default for new
// trips, and merged when the same shop was typed three different ways.
// Which expense categories count as a grocery trip — plus a shortcut to invent a
// new one without leaving Groceries. A category created here is a normal custom
// expense category (it shows in Add Expense and Settings → Categories too), it
// just arrives pre-ticked for Groceries.
const GROC_CAT_EMOJIS=["🛒","🥬","🍎","🥩","🐟","🍞","🥛","🥚","🧀","🍚","🧂","🧴","🧻","🍫","🥤","🧊","🐕","👶"];
function GroceryCatSht({data,persist,onClose}){
  const cats=useMemo(()=>ceAll(),[data.customExpenseCategories,data.categoryOverrides,data.categoryOrder]);
  const sel=data.groceryCategories||GROC_CATS_DEFAULT;
  const custom=data.customExpenseCategories||[];
  const[showNew,sShowNew]=useState(false);
  const[nl,sNl]=useState("");
  const[ne,sNe]=useState("🛒");
  const[delId,sDelId]=useState(null);
  // Unticking the last category would leave Groceries with nothing to count, so
  // the final one stays locked on.
  const toggle=(id)=>{const on=sel.includes(id);if(on&&sel.length<=1)return;persist({groceryCategories:on?sel.filter(x=>x!==id):[...sel,id]})};
  const reset=()=>persist({groceryCategories:GROC_CATS_DEFAULT});
  const isDefault=sel.length===GROC_CATS_DEFAULT.length&&GROC_CATS_DEFAULT.every(id=>sel.includes(id));
  const dupe=!!nl.trim()&&cats.some(x=>String(x.label).trim().toLowerCase()===nl.trim().toLowerCase());
  const addCat=()=>{
    const label=nl.trim();if(!label||dupe)return;
    const nc={id:"custom_"+uid(),label,emoji:ne||"🛒",color:"#A39B8C",subs:["Other"]};
    const ord=data.categoryOrder||{};
    const grocLine=budLineGroups(data).expense.some(g=>g.lines.some(l=>l.id==="groceries"))?"groceries":null;
    persist({customExpenseCategories:[...custom,nc],categoryOrder:{...ord,expense:[...(ord.expense||[]),nc.id]},groceryCategories:[...sel,nc.id],...budLinkPatch(data,[[grocLine,nc.id]])});
    sNl("");sNe("🛒");sShowNew(false);
  };
  const delCustom=()=>{
    const ord=data.categoryOrder||{};
    persist({customExpenseCategories:custom.filter(x=>x.id!==delId),categoryOrder:{...ord,expense:(ord.expense||[]).filter(x=>x!==delId)},groceryCategories:sel.filter(x=>x!==delId)});
    sDelId(null);
  };
  const delMeta=delId?(custom.find(x=>x.id===delId)||{}):null;
  return t(Sht,{onClose,children:o(Fragment,{children:[
    o("div",{className:"f ia jb",style:{gap:12,marginBottom:6},children:[o("div",{className:"minw0",children:[t("div",{style:{fontSize:17,fontWeight:700,color:c.tx},children:"Categories in Groceries"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"Pick which expense categories count as a grocery trip"})]}),t("button",{onClick:onClose,"aria-label":"Close",className:"act95 tr",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center",color:c.td,flexShrink:0},children:t(X,{size:16})})]}),
    t("div",{style:{fontSize:12,color:c.tm,marginBottom:14,lineHeight:1.5},children:"Selected categories show up in the Groceries screen, its totals, and the sidebar tile. Dining out (Food) is excluded by default so it doesn't inflate your grocery numbers — add it here if you'd rather track it together."}),
    t("div",{className:"g g3",style:{gap:8,marginBottom:12},children:cats.map(cc2=>{
      const on=sel.includes(cc2.id);const isCustom=custom.some(x=>x.id===cc2.id);
      return o("button",{key:cc2.id,onClick:()=>toggle(cc2.id),className:"act95 tr f fc ia",style:{gap:4,padding:"12px 0",background:on?c.sf3:c.sf,border:`1px solid ${on?c.mt:c.brs}`,borderRadius:12,position:"relative"},children:[
        on&&t("span",{style:{position:"absolute",top:6,right:6,color:c.mt},children:t(Check,{size:12,color:c.mt})}),
        isCustom&&t("span",{onClick:e=>{e.stopPropagation();sDelId(cc2.id)},role:"button","aria-label":"Delete "+cc2.label,title:"Delete this custom category",style:{position:"absolute",top:4,left:5,color:c.tm,fontSize:12,lineHeight:1,padding:2},children:"×"}),
        t("span",{style:{fontSize:20},children:cc2.emoji}),
        t("span",{style:{fontSize:12,color:on?c.tx:c.td,fontWeight:on?500:400,textAlign:"center",lineHeight:1.2},children:cc2.label})
      ]})
    })}),
    showNew?o("div",{style:{background:c.sfg,border:`1px solid ${c.ac}55`,borderRadius:14,padding:"12px 14px",marginBottom:14},children:[
      t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx,marginBottom:10},children:"New grocery category"}),
      t("input",{value:nl,autoFocus:true,onChange:e=>sNl(e.target.value),onKeyDown:e=>{if(e.key==="Enter")addCat()},placeholder:"e.g. Bakery run, Pet supplies",style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${dupe?c.co:c.brs}`,borderRadius:10,padding:"11px 13px",color:c.tx,fontSize:14,fontFamily:'var(--tf)',outline:"none"}}),
      dupe&&t("div",{style:{fontSize:12,color:c.co,marginTop:6},children:"You already have a category with that name."}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:12},children:"Icon"}),
      o("div",{className:"f fw",style:{gap:6,marginTop:8},children:GROC_CAT_EMOJIS.map(em=>{const on=ne===em;return t("button",{key:em,onClick:()=>sNe(em),className:"act95 tr",style:{width:34,height:34,borderRadius:9,fontSize:16,background:on?c.sf3:c.sf2,border:`1px solid ${on?c.ac:c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",padding:0},children:em})})}),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:10,lineHeight:1.5},children:"It starts with one subcategory (“Other”) — add your own in Grocery subcategories. It also appears in Add Expense and Settings → Categories."}),
      o("div",{className:"f ia",style:{gap:8,marginTop:12},children:[
        t("button",{onClick:()=>{sShowNew(false);sNl("")},className:"f1 act95 tr",style:{padding:"11px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.td,fontSize:12.5},children:"Cancel"}),
        t("button",{onClick:addCat,disabled:!nl.trim()||dupe,className:"f1 act95 tr",style:{padding:"11px 0",background:(nl.trim()&&!dupe)?c.ac:c.sf2,color:(nl.trim()&&!dupe)?(c.onAc||"#0a0a0a"):c.tm,border:"none",borderRadius:10,fontSize:12.5,fontWeight:600},children:"Create"})
      ]})
    ]}):t("button",{onClick:()=>sShowNew(true),className:"w100 act95 tr f ia jc",style:{gap:6,marginBottom:14,padding:"11px 0",background:"transparent",border:`1px dashed ${c.brs}`,borderRadius:12,color:c.td,fontSize:12.5,fontWeight:500},children:[t(Plus,{size:14,color:c.td}),"New grocery category"]}),
    o("div",{className:"f ia",style:{gap:8},children:[t("button",{onClick:reset,disabled:isDefault,className:"f1 act95 tr",style:{padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:isDefault?c.tm:c.td,fontSize:12.5,fontWeight:500},children:"Reset to default"}),t("button",{onClick:onClose,className:"f1 act95 tr",style:{padding:"12px 0",background:c.mt,border:"none",borderRadius:12,color:"#0a0a0a",fontSize:13,fontWeight:600},children:"Done"})]}),
    delId&&t(CSht,{title:`Delete “${delMeta&&delMeta.label}”?`,subtitle:"The category is removed everywhere, including Add Expense. Past expenses filed under it stay, but show as Other.",onClose:()=>sDelId(null),onConfirm:delCustom,confirmLabel:"Delete",danger:true})
  ]})});
}
// Manage the subcategory list that grocery ITEMS classify into, right where groceries
// are tracked. Writes to categoryOverrides[catId].subs — the same store the
// Settings → Categories editor uses — so a list edited here is the list everywhere.
function GrocSubMgrSht({data,persist,onClose}){
  const gcats=(data.groceryCategories||GROC_CATS_DEFAULT);
  const[catId,sCatId]=useState(gcats[0]||"groceries");
  const[nu,sNu]=useState("");
  const[editIdx,sEditIdx]=useState(-1);
  const[editVal,sEditVal]=useState("");
  const[aiBusy,sAiBusy]=useState(false);
  const[aiErr,sAiErr]=useState(null);
  const ov=data.categoryOverrides||{};
  const meta=co(catId);
  const subs=grocSubsFor(catId);
  const def=grocDefSub(data,catId);
  const builtIn=((CE.find(x=>x.id===catId)||{}).subs)||[];
  const LB=(txt)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:txt});
  // Trim, drop blanks, and de-duplicate case-insensitively — two subcategories that differ
  // only in casing would split the same spend across two rows in the breakdown.
  const writeSubs=(next,nextDef)=>{
    const clean=next.map(x=>String(x||"").trim()).filter(Boolean).filter((x,i,a)=>a.findIndex(y=>y.toLowerCase()===x.toLowerCase())===i);
    const defs={...(data.grocerySubDefaults||{})};
    // A renamed or deleted default would otherwise dangle on a value no longer in the list.
    const want=nextDef!==undefined?nextDef:defs[catId];
    if(want&&clean.includes(want))defs[catId]=want;else delete defs[catId];
    persist({categoryOverrides:{...ov,[catId]:{...(ov[catId]||{}),subs:clean}},grocerySubDefaults:defs});
  };
  const setDefault=(x)=>persist({grocerySubDefaults:{...(data.grocerySubDefaults||{}),[catId]:x}});
  const remove=(i)=>{writeSubs(subs.filter((_,j)=>j!==i));sEditIdx(-1)};
  const move=(i,d)=>{const j=i+d;if(j<0||j>=subs.length)return;const a=[...subs];const tmp=a[i];a[i]=a[j];a[j]=tmp;writeSubs(a);sEditIdx(-1)};
  const commitEdit=()=>{const v=editVal.trim();if(v){const old=subs[editIdx];writeSubs(subs.map((x,j)=>j===editIdx?v:x),def===old?v:undefined)}sEditIdx(-1)};
  const add=()=>{
    const v=nu.trim();if(!v)return;
    if(subs.some(x=>x.toLowerCase()===v.toLowerCase())){sNu("");return}
    // "Other" is the catch-all and stays pinned to the bottom of the list.
    const oi=subs.findIndex(x=>x.toLowerCase()==="other");
    writeSubs(oi>=0?[...subs.slice(0,oi),v,...subs.slice(oi)]:[...subs,v]);sNu("");
  };
  const aiFill=async()=>{
    if(!gAK()){sAiErr("Add an AI API key in Settings → AI Assistant first.");return}
    sAiErr(null);sAiBusy(true);
    try{const sug=await aiSuggestSubs(meta.label||catId,subs);if(Array.isArray(sug)&&sug.length)writeSubs(sug)}
    catch(e){sAiErr(e&&e.message?e.message:"Couldn't suggest subcategories — try again.")}
    sAiBusy(false);
  };
  return t(Sht,{onClose,children:o(Fragment,{children:[
    o("div",{className:"f ia jb",style:{gap:12,marginBottom:6},children:[o("div",{className:"minw0",children:[t("div",{style:{fontSize:17,fontWeight:700,color:c.tx},children:"Grocery subcategories"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"The buckets every scanned item gets sorted into"})]}),t("button",{onClick:onClose,"aria-label":"Close",className:"act95 tr",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center",color:c.td,flexShrink:0},children:t(X,{size:16})})]}),
    t("div",{style:{fontSize:12,color:c.tm,marginBottom:14,lineHeight:1.5},children:"Each grocery category keeps its own list. Tap ☆ to make one the default — new item rows start there, and anything the bill scanner can't confidently place lands there too."}),
    o("div",{style:{marginBottom:14},children:[LB("Category"),t("div",{className:"f sx",style:{gap:8,overflowX:"auto"},children:gcats.map(id=>{const m2=co(id);const on=catId===id;return o("button",{key:id,onClick:()=>{sCatId(id);sEditIdx(-1);sAiErr(null)},className:"act95 tr f ia",style:{gap:7,padding:"9px 12px",background:on?c.sf3:c.sf,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:on?c.tx:c.td,fontWeight:on?600:400,whiteSpace:"nowrap"},children:[t("span",{children:m2.emoji}),t("span",{children:m2.label})]})})})]}),
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[LB(subs.length+" Subcategor"+(subs.length===1?"Y":"Ies")),t("button",{onClick:aiFill,disabled:aiBusy,className:"act95 tr f ia",style:{gap:5,padding:"5px 11px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,color:aiBusy?c.tm:c.td,fontWeight:500},children:aiBusy?"Thinking…":[t("span",{style:{fontSize:12},children:"✨"}),"Suggest"]})]}),
    aiErr&&t("div",{style:{fontSize:12,color:c.co,marginBottom:8,lineHeight:1.4},children:aiErr}),
    subs.length===0&&t("div",{style:{padding:"14px 0",fontSize:12,color:c.tm,textAlign:"center"},children:"No subcategories yet — add one below."}),
    o("div",{className:"f fc",style:{gap:6,marginBottom:12},children:subs.map((x,i)=>{
      const isDef=x===def;const editing2=editIdx===i;
      return o("div",{key:x+"_"+i,className:"f ia",style:{gap:6,padding:"7px 9px",background:c.sfg,border:`1px solid ${isDef?c.mt+"66":c.brs}`,borderRadius:11},children:[
        editing2
          ? o(Fragment,{children:[
              t("input",{value:editVal,autoFocus:true,onChange:e=>sEditVal(e.target.value),onKeyDown:e=>{if(e.key==="Enter")commitEdit();if(e.key==="Escape")sEditIdx(-1)},style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13.5,fontFamily:'var(--tf)',minWidth:0}}),
              t("button",{onClick:commitEdit,"aria-label":"Save",className:"act95",style:{background:"transparent",border:"none",color:c.mt,display:"flex",padding:2},children:t(Check,{size:15,color:c.mt})}),
              t("button",{onClick:()=>sEditIdx(-1),"aria-label":"Cancel",className:"act95",style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:2},children:t(X,{size:14,color:c.tm})})
            ]})
          : o(Fragment,{children:[
              t("button",{onClick:()=>setDefault(x),"aria-label":isDef?"Default subcategory":"Make default",title:isDef?"Default":"Make default",className:"act95",style:{background:"transparent",border:"none",color:isDef?c.mt:c.tm,fontSize:14,display:"flex",padding:"0 2px",flexShrink:0},children:isDef?"★":"☆"}),
              o("div",{className:"f1 minw0 tl",children:[
                t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:x}),
                isDef&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,marginTop:1},children:"Default"})
              ]}),
              t("button",{onClick:()=>move(i,-1),disabled:i===0,"aria-label":"Move up",className:"act95",style:{background:"transparent",border:"none",color:i===0?c.brs:c.tm,fontSize:12,padding:"0 3px",flexShrink:0},children:"▲"}),
              t("button",{onClick:()=>move(i,1),disabled:i===subs.length-1,"aria-label":"Move down",className:"act95",style:{background:"transparent",border:"none",color:i===subs.length-1?c.brs:c.tm,fontSize:12,padding:"0 3px",flexShrink:0},children:"▼"}),
              t("button",{onClick:()=>{sEditIdx(i);sEditVal(x)},"aria-label":"Rename",className:"act95",style:{background:"transparent",border:"none",display:"flex",padding:2,flexShrink:0},children:t(Pencil,{size:13,color:c.tm})}),
              t("button",{onClick:()=>remove(i),"aria-label":"Delete",className:"act95",style:{background:"transparent",border:"none",display:"flex",padding:2,flexShrink:0},children:t(Trash2,{size:13,color:c.tm})})
            ]})
      ]})
    })}),
    o("div",{className:"f ia",style:{gap:8,marginBottom:14},children:[
      t("input",{value:nu,onChange:e=>sNu(e.target.value),onKeyDown:e=>{if(e.key==="Enter")add()},placeholder:"Add a subcategory…",style:{flex:1,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:11,padding:"11px 13px",color:c.tx,fontSize:13.5,outline:"none",fontFamily:'var(--tf)',minWidth:0,boxSizing:"border-box"}}),
      t("button",{onClick:add,disabled:!nu.trim(),className:"act95 tr f ia jc",style:{gap:5,padding:"11px 15px",background:nu.trim()?c.ac:c.sf2,color:nu.trim()?(c.onAc||"#0a0a0a"):c.tm,border:"none",borderRadius:11,fontSize:13,fontWeight:600,flexShrink:0},children:[t(Plus,{size:14,color:nu.trim()?"#0a0a0a":c.tm}),"Add"]})
    ]}),
    o("div",{className:"f ia",style:{gap:8},children:[
      t("button",{onClick:()=>{const nx={...ov};if(nx[catId]){const cp={...nx[catId]};delete cp.subs;nx[catId]=cp}const defs={...(data.grocerySubDefaults||{})};delete defs[catId];persist({categoryOverrides:nx,grocerySubDefaults:defs});sEditIdx(-1)},disabled:!(ov[catId]&&ov[catId].subs),className:"f1 act95 tr",style:{padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:(ov[catId]&&ov[catId].subs)?c.td:c.tm,fontSize:12.5,fontWeight:500},children:"Reset to built-in"}),
      t("button",{onClick:onClose,className:"f1 act95 tr",style:{padding:"12px 0",background:c.mt,border:"none",borderRadius:12,color:"#0a0a0a",fontSize:13,fontWeight:600},children:"Done"})
    ]}),
    builtIn.length>0&&t("div",{style:{fontSize:12,color:c.tm,marginTop:10,lineHeight:1.5,textAlign:"center"},children:"Built-in list: "+builtIn.join(" · ")})
  ]})});
}

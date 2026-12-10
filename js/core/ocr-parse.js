const TESSERACT_CDNS=["https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js","https://unpkg.com/tesseract.js@5/dist/tesseract.min.js","https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js"];
function _loadScriptOnce(src){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=src;s.crossOrigin="anonymous";s.onload=()=>resolve();s.onerror=()=>reject(new Error("failed to load "+src));document.head.appendChild(s)})}
let _tesseractLoading=null;
function ensureTesseract(){
  if(window.Tesseract)return Promise.resolve(window.Tesseract);
  if(_tesseractLoading)return _tesseractLoading;
  _tesseractLoading=(async()=>{
    const reasons=[];
    for(const url of TESSERACT_CDNS){
      try{await _loadScriptOnce(url);if(window.Tesseract)return window.Tesseract;reasons.push(new URL(url).hostname+": loaded but didn't define the OCR library (version mismatch?)")}
      catch(e){reasons.push(new URL(url).hostname+": "+describeErr(e))}
    }
    _tesseractLoading=null;
    throw new Error("Could not load the OCR engine. "+reasons.join(" · "));
  })();
  return _tesseractLoading;
}
// Phones write the camera's physical rotation into the EXIF Orientation tag rather than
// rotating the pixels themselves. Canvas/img draws ignore that tag, so a photo taken in
// portrait but held sideways at capture time gets sent on as a sideways bitmap — invisible
// in the <img> preview (browsers apply EXIF rotation there) but very much not invisible to
// an OCR engine or a vision model reading it. Read the tag ourselves and bake the rotation
// into the canvas so every consumer downstream always gets an upright image.
// Loads `file` onto a canvas, downscaled to `maxDim` — shared by both the AI photo
// extractor and the local OCR path so neither has to special-case a rotated photo.
//
// This used to also hand-parse the file's EXIF Orientation tag and apply a matching
// canvas transform, on the theory that <img>/canvas draws ignore EXIF the way old
// browsers did. Measured against real EXIF-tagged JPEGs in a Chromium build, that
// turned out to be false: <img> (and createImageBitmap, even with imageOrientation
// explicitly set to "none") already decodes the pixels pre-rotated. Applying our own
// correction on top double-rotated the image right back to sideways. So this now does
// exactly one thing — decode via <img> and draw to canvas — and relies entirely on the
// browser's own decode-time correction, which testing confirmed is unconditional.
// Re-exporting via canvas.toDataURL below then hands the AI/OCR a plain JPEG with no
// EXIF block left to be misread, upright pixels included.
async function loadOrientedCanvas(file,maxDim){
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error("Could not read this photo."));im.src=url});
    let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
    if(maxDim&&Math.max(w,h)>maxDim){const scale=maxDim/Math.max(w,h);w=Math.round(w*scale);h=Math.round(h*scale)}
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");
    ctx.drawImage(img,0,0,w,h);
    return canvas;
  }finally{try{URL.revokeObjectURL(url)}catch(e){}}
}
// Re-encodes a picked photo as an upright, reasonably-sized JPEG before it ever reaches the
// AI — fixes sideways captures and sidesteps formats (e.g. HEIC) the vision API can't accept.
async function normalizePhotoForAI(file,maxDim,quality){
  const canvas=await loadOrientedCanvas(file,maxDim||2200);
  const b64=canvas.toDataURL("image/jpeg",quality||0.92);
  return{b64,mediaType:"image/jpeg"};
}
// Downscale (for speed) + grayscale/contrast-stretch (for accuracy) before handing the image to OCR.
async function preprocessImageForOCR(file){
  const canvas=await loadOrientedCanvas(file,1800);
  const w=canvas.width,h=canvas.height;
  const ctx=canvas.getContext("2d");
  try{
    const imgData=ctx.getImageData(0,0,w,h);const d=imgData.data;
    let min=255,max=0;
    for(let i=0;i<d.length;i+=4){const g=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];if(g<min)min=g;if(g>max)max=g}
    const range=Math.max(1,max-min);
    for(let i=0;i<d.length;i+=4){const g=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];const v=Math.min(255,Math.max(0,((g-min)/range)*255));d[i]=d[i+1]=d[i+2]=v}
    ctx.putImageData(imgData,0,0);
  }catch(e){}
  return canvas;
}
const STMT_MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
// Find a date ANYWHERE in the line (not just a whole-line match) — real statements often put
// name, amount and date all on one OCR'd line, not one field per line.
function stmtFindDateToken(line){
  let m;
  if(m=line.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s*(\d{4})?\b/)){const mon=STMT_MON[m[2].slice(0,3).toLowerCase()];if(mon)return{day:+m[1],month:mon,year:m[3]?+m[3]:null,match:m[0]}}
  if(m=line.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s*(\d{4})?\b/)){const mon=STMT_MON[m[1].slice(0,3).toLowerCase()];if(mon)return{day:+m[2],month:mon,year:m[3]?+m[3]:null,match:m[0]}}
  if(m=line.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/)){let y=m[3]?+m[3]:null;if(y!=null&&y<100)y+=2000;return{day:+m[1],month:+m[2],year:y,match:m[0]}}
  return null;
}
// Find an amount ANYWHERE in the line — same reasoning as above.
// Tesseract's base "eng" model has no ₹ glyph in its trained character set at all (it's simply
// never seen it), so on ₹-labelled photos it maps the symbol to whatever character looks closest —
// commonly a stray "3" glued directly onto the real number with no space ("₹303.32" -> "3303.32"),
// silently inflating the amount. But the mirror image is just as common: the ₹ is dropped entirely
// and the amount's OWN leading digit happens to be a 3 ("₹350.00" -> "350.00"). Those two cases are
// character-for-character identical, so no regex can tell them apart on a single line. Instead of
// guessing per-line (which silently ate the first digit of every genuine ₹3xx/₹3,xxx amount), both
// readings are returned here — `amount` as printed and `alt` with the leading 3 removed — and the
// choice is made document-wide in stmtResolveRupee3, with the row flagged for photo verification.
function stmtFindAmountToken(line,rupeeMode){
  const m=line.match(/(₹|rs\.?|inr\.?|\$|€|£)?\s?(-?\d[\d,]*\.\d{2})\b/i);
  if(!m)return null;
  const num=parseFloat(m[2].replace(/,/g,""));
  if(isNaN(num))return null;
  const sym=!!m[1];
  let alt=null;
  // Only ambiguous when the currency symbol itself never made it into the text.
  if(rupeeMode&&!sym&&/^-?3\d/.test(m[2])){
    const stripped=parseFloat(m[2].replace(/,/g,"").replace(/^(-?)3/,"$1"));
    if(!isNaN(stripped)&&Math.abs(stripped)>0)alt=Math.abs(stripped);
  }
  return{amount:Math.abs(num),alt,sym,match:m[0]};
}
// Decide, across the whole statement, whether a leading "3" on symbol-less amounts is a misread ₹.
// One row starting with 3 proves nothing; most of them starting with 3 is the signature of a symbol
// the OCR mapped to "3" on every single line. Whichever way it goes, ambiguous rows keep both
// readings (`amount` + `alt`) and carry an amtFix tag so the UI can ask the user to check the photo.
function stmtResolveRupee3(rows){
  const cands=rows.filter(r=>r.alt!=null);
  if(!cands.length)return rows;
  const noSym=rows.filter(r=>!r.sym);
  const systematic=cands.length>=2&&noSym.length>0&&cands.length/noSym.length>=0.6;
  return rows.map(r=>r.alt==null?r:(systematic
    ?{...r,amount:r.alt,alt:r.amount,amtFix:"stripped3"}
    :{...r,amtFix:"maybe3"}));
}
const STMT_SKIP_RE=/^(statement|summary|total|sub\s*total|balance|available|credit limit|minimum (amount )?due|due date|payment due|page\s*\d|opening balance|closing balance|transaction (history|details)|date\s+description\s+amount)\b/i;
const STMT_CATWORDS=new Set(["grocery","groceries","shopping","food and drinks","food & drinks","medical","others","other","transport","bills","entertainment","subscriptions","subscription","health","travel","fuel","rent","emi","recharge","utilities","utility","insurance","salary","income","transfer","atm","cash withdrawal","refund","reversal"]);
// Strip a matched date/amount token out of a line and return whatever text is left (candidate name/category text).
function stmtStripTokens(line,dt,am){
  let rest=line;
  if(dt)rest=rest.split(dt.match).join(" ");
  if(am)rest=rest.split(am.match).join(" ");
  return rest.replace(/\s+/g," ").trim();
}
// Heuristic reconstruction: handles both "one field per OCR line" (name / category / amount / date
// each on their own line) and "name, amount and date all on one line" layouts. Closes a transaction
// as soon as a date token is seen, using whatever amount/name text has been collected since the last one.
function stmtParseOCRText(text,fallbackYear,currency){
  const rupeeMode=currency==="₹";
  const lines=String(text||"").split(/\r?\n/).map(l=>l.trim()).filter(Boolean).filter(l=>!STMT_SKIP_RE.test(l));
  const out=[];let nameBuf=[],am2=null,amLine=null;
  const allDates=[],allAmounts=[],allNames=[];
  lines.forEach((line,idx)=>{
    const dt=stmtFindDateToken(line);const am=stmtFindAmountToken(line,rupeeMode);
    const rest=stmtStripTokens(line,dt,am);
    if(dt)allDates.push({idx,dt});
    if(am)allAmounts.push({idx,am,line});
    if(rest&&!STMT_CATWORDS.has(rest.toLowerCase()))allNames.push({idx,line:rest});
  });
  for(const line of lines){
    const dt=stmtFindDateToken(line);const am=stmtFindAmountToken(line,rupeeMode);
    const rest=stmtStripTokens(line,dt,am);
    if(am){am2=am;amLine=line}
    if(rest&&!STMT_CATWORDS.has(rest.toLowerCase()))nameBuf.push(rest);
    if(dt){
      if(am2!=null&&nameBuf.length)out.push({name:nameBuf.join(" ").trim(),amount:am2.amount,alt:am2.alt,sym:am2.sym,rawLine:amLine,day:dt.day,month:dt.month,year:dt.year!=null?dt.year:fallbackYear});
      nameBuf=[];am2=null;amLine=null;
    }
  }
  // Fallback for OCR that reads column-by-column instead of row-by-row: if the sequential
  // walk above didn't produce one row per date found, pair amounts/dates/names by position instead.
  if(out.length<allDates.length&&allAmounts.length===allDates.length&&allDates.length>0){
    const fb=[];const namesLineUp=allNames.length===allDates.length;
    for(let i=0;i<allDates.length;i++){
      const{idx:dIdx,dt}=allDates[i];const{am,line:aLine}=allAmounts[i];
      let name;
      if(namesLineUp)name=allNames[i].line;
      else{let nearest=null,bestDist=Infinity;for(const n of allNames){const dist=Math.abs(n.idx-dIdx);if(dist<bestDist){bestDist=dist;nearest=n}}name=(nearest&&nearest.line)||"Unknown"}
      fb.push({name,amount:am.amount,alt:am.alt,sym:am.sym,rawLine:aLine,day:dt.day,month:dt.month,year:dt.year!=null?dt.year:fallbackYear});
    }
    if(fb.length>out.length)return stmtResolveRupee3(fb);
  }
  return stmtResolveRupee3(out);
}
// Local text-list parser: handles "Milk 64", "2 Milk 128", "Rice 5kg 250", "Maggi MRP 70 disc 6 64", bare names.
function grocParseText(text){
  const out=[];const skip=/^\s*(sub\s*total|total|grand\s*total|balance|c?gst|sgst|igst|vat|tax|round|savings?|invoice|bill\s*no|gstin|thank|cash\b|change|tender|s\.?\s?no|hsn)\b/i;
  for(let raw of String(text||"").split(/\r?\n/)){
    let line=raw.trim();if(!line)continue;if(skip.test(line))continue;
    let mrp=null,disc=null,paid=null,qty=null,unit=null,m;
    if(m=line.match(/\bmrp[:\s]*₹?\s*([\d.]+)/i)){mrp=parseFloat(m[1]);line=line.replace(m[0]," ")}
    if(m=line.match(/\b(?:disc(?:ount)?|off|saved?)[:\s]*₹?\s*([\d.]+)/i)){disc=parseFloat(m[1]);line=line.replace(m[0]," ")}
    if(m=line.match(/\b(?:final|paid|net|amount|amt|price|rate)[:\s]*₹?\s*([\d.]+)/i)){paid=parseFloat(m[1]);line=line.replace(m[0]," ")}
    if(m=line.match(/(\d+(?:\.\d+)?)\s*(kgs?|kilos?|grams?|gm|g|ltrs?|litres?|liters?|l|ml|dozen|doz|box|packs?|pkt|pcs?|nos?)\b/i)){qty=parseFloat(m[1]);unit=grocNormUnit(m[2]);line=line.replace(m[0]," ")}
    if(qty==null&&(m=line.match(/(?:^|\s)x\s*(\d+(?:\.\d+)?)(?=\s|$)/i))){qty=parseFloat(m[1]);line=line.replace(m[0]," ")}
    if(qty==null&&(m=line.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*x(?=\s|$)/i))){qty=parseFloat(m[1]);line=line.replace(m[0]," ")}
    if(paid==null&&(m=line.match(/@\s*₹?\s*([\d.]+)/))){paid=parseFloat(m[1]);line=line.replace(m[0]," ")}
    if(qty==null&&(m=line.match(/^\s*(\d+)\s+(?=\D)/))){qty=parseFloat(m[1]);line=line.replace(m[0]," ")}
    line=line.replace(/₹/g," ");
    const bare=(line.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
    if(bare.length===1){if(paid==null)paid=bare[0]}
    else if(bare.length===2){const hi=Math.max(bare[0],bare[1]),lo=Math.min(bare[0],bare[1]);if(mrp==null)mrp=hi;if(paid==null)paid=lo}
    else if(bare.length>=3){if(mrp==null)mrp=bare[0];if(disc==null)disc=bare[1];if(paid==null)paid=bare[bare.length-1]}
    let name=line.replace(/\d+(?:\.\d+)?/g," ").replace(/[*×✕✗•·:@()\[\]\-–—_/\\|]+/g," ").replace(/\s+/g," ").trim();
    if(!name||name.length<2)continue;
    if(qty==null)qty=1;if(paid==null)paid=0;
    out.push({name,qty,unit:unit||"pc",paid,mrp:(mrp!=null&&mrp>0?mrp:null),disc:(disc!=null&&disc>0?disc:null)});
  }
  return out;
}
// Convert a parsed text line (line-total amounts) into an editor row (per-unit p & mrp).
function grocTextToRow(it){const rawSub=String(it.sub||"").trim();const q=Math.max(0,Number(it.qty)||0)||1;const paidLine=Number(it.paid)||0;const mrpLine=(it.mrp!=null)?Number(it.mrp):null;const disc=(it.disc!=null)?Number(it.disc):null;const up=paidLine>0?paidLine/q:0;const umrp=(mrpLine!=null&&mrpLine>0)?mrpLine/q:null;return{n:String(it.name||"").trim(),q:String(q),u:GROC_UNITS.includes(it.unit)?it.unit:"pc",mrp:umrp!=null?String(+umrp.toFixed(2)):"",p:up?String(+up.toFixed(2)):"",disc:disc!=null&&disc>0?String(+disc.toFixed(2)):"",s:rawSub}}
// AI fallback for messy pasted lists — returns the same shape as grocParseText.
async function grocParseTextAI(text,subs){const subList=(subs||[]).filter(Boolean);const subRule=subList.length?` Also classify each item into exactly ONE subcategory copied VERBATIM from ${JSON.stringify(subList)} by what the product IS; use "${subList.includes("Other")?"Other":subList[subList.length-1]}" when unsure and never invent one.`:"";const sys=`You convert a pasted grocery list into structured items. Each line is usually one product. Extract name, qty (number, default 1), unit (${GROC_UNITS.join(",")}; default pc), mrp (per-line MRP if present else null), final (amount paid for the line if a price is present else 0), discount (line discount if present else null).${subRule} Ignore totals, taxes, HSN codes and headers. Return JSON ONLY: {"items":[{"name":"","qty":1,"unit":"pc","mrp":null,"final":0,"discount":null,"sub":""}]}. Numbers plain.`;const r=await cAPI({max_tokens:1800,system:sys,messages:[{role:"user",content:[{type:"text",text:String(text||"").slice(0,6000)}]}]});const txt=r.content?.map(x=>x.text||"").join("")||"";const parsed=extractJSON(txt);if(!parsed||!Array.isArray(parsed.items)||!parsed.items.length)throw new Error(parsed&&parsed.error?parsed.error:"Couldn't parse that list — check the text and try again.");return parsed.items.map(it=>({name:it.name,qty:it.qty,unit:it.unit,paid:it.final,mrp:it.mrp,disc:it.discount,sub:it.sub}))}
// Map an AI-extracted line into the editor's row shape (per-unit p derived from line final).
function grocScanToRow(it){const rawSub=String(it.sub||"").trim();const q=Math.max(0,Number(it.qty)||0)||1;const finalLine=Number(it.final);const mrpUnit=Number(it.mrp);const disc=Number(it.discount);const unitP=isFinite(finalLine)&&finalLine>0?finalLine/q:(isFinite(Number(it.price))?Number(it.price):0);return{n:String(it.name||"").replace(/\s+/g," ").trim(),q:String(q),u:(GROC_UNITS.includes(String(it.unit))?String(it.unit):"pc"),mrp:isFinite(mrpUnit)&&mrpUnit>0?String(+mrpUnit.toFixed(2)):"",p:unitP?String(+unitP.toFixed(2)):"",disc:isFinite(disc)&&disc>0?String(+disc.toFixed(2)):"",s:rawSub}}
function grocRows(entries,currency){const rows=[["Date","Store","Item","Subcategory","Qty","Unit","MRP/unit","Price/unit","Discount","Line Total","Currency","Note"]];for(const e of entries){const d=new Date(e.date).toLocaleDateString("en-CA")+(e.hasTime?" "+fmT(e.date):"");const store=e.merchant||"—";const items=grocItemsOf(e);if(!items.length){rows.push([d,store,"(no itemised breakdown)",e.subcategory||"","","","","","",Number(e.amount||0).toFixed(2),e.currency||currency,e.note||""]);continue}for(const it of items)rows.push([d,store,it.n||"",grocItemSub(it,e),String(grocQty(it)||""),grocUnit(it),(it.mrp!=null&&it.mrp!==""?Number(it.mrp).toFixed(2):""),grocUnitPrice(it).toFixed(2),(grocLineSaved(it)?grocLineSaved(it).toFixed(2):""),grocLine(it).toFixed(2),e.currency||currency,e.note||""])}return rows}
function exportGrocXlsx(title,entries,currency){const X=window.XLSX;if(!X){alert("Excel library isn't loaded — check your connection and reload.");return}const ws=X.utils.aoa_to_sheet(grocRows(entries,currency));const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,"Groceries");X.writeFile(wb,_safeName(title)+".xlsx")}
function exportGrocPdf(title, entries, currency) {
  const fmtN = n =>
    (currency || "") +
    Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const now = new Date().toLocaleString("en-US");
  let grand = 0,
    grandSaved = 0;
  const blocks = entries
    .map(e => {
      const items = grocItemsOf(e);
      const tot = items.length ? grocSum(items) : Number(e.amount || 0);
      const saved = grocSumSaved(items);
      grand += tot;
      grandSaved += saved;
      const d = new Date(e.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
      const body = items.length
        ? items
            .map(
              it =>
                `<tr><td>${_htmlEsc(it.n || "")}</td><td style="color:#666">${_htmlEsc(grocItemSub(it, e))}</td><td class="r">${_htmlEsc(String(grocQty(it) || ""))} ${_htmlEsc(grocUnit(it))}</td><td class="r">${it.mrp != null && it.mrp !== "" ? fmtN(it.mrp) : "—"}</td><td class="r">${fmtN(grocUnitPrice(it))}</td><td class="r">${grocLineSaved(it) ? fmtN(grocLineSaved(it)) : "—"}</td><td class="r">${fmtN(grocLine(it))}</td></tr>`
            )
            .join("")
        : `<tr><td colspan="7" style="color:#888">No itemised breakdown</td></tr>`;
      return `<div class="trip"><div class="th"><span>${_htmlEsc(e.merchant || "—")}</span><span>${_htmlEsc(d)} · ${fmtN(tot)}${saved > 0 ? " · saved " + fmtN(saved) : ""}</span></div><table><thead><tr><th>Item</th><th>Subcategory</th><th class="r">Qty</th><th class="r">MRP/u</th><th class="r">Price/u</th><th class="r">Saved</th><th class="r">Total</th></tr></thead><tbody>${body}</tbody></table>${e.note ? `<div class="note">${_htmlEsc(e.note)}</div>` : ""}</div>`;
    })
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${_htmlEsc(title || "Groceries")}</title><style>*{box-sizing:border-box}body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111;margin:24px;font-size:12px}h1{font-size:18px;margin:0 0 2px}.sub{color:#666;font-size:11px;margin-bottom:14px}.summary{display:flex;gap:26px;margin-bottom:16px}.summary b{font-size:14px}.trip{margin-bottom:16px;break-inside:avoid}.th{display:flex;justify-content:space-between;font-weight:700;font-size:13px;padding:6px 8px;background:#f4f4f4;border-radius:6px}table{width:100%;border-collapse:collapse;margin-top:4px}th,td{text-align:left;padding:5px 8px;border-bottom:1px solid #ececec}th{font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#666}td.r,th.r{text-align:right;font-variant-numeric:tabular-nums}.note{font-size:11px;color:#666;margin-top:4px;padding:0 8px}@media print{body{margin:12mm}}</style></head><body><h1>${_htmlEsc(title || "Groceries")}</h1><div class="sub">Exported ${_htmlEsc(now)} · Expense Tracker Pro</div><div class="summary"><div>Trips <b>${entries.length}</b></div><div>Total <b>${fmtN(grand)}</b></div>${grandSaved > 0 ? `<div>Saved <b>${fmtN(grandSaved)}</b></div>` : ""}</div>${blocks || '<div style="color:#888">No grocery trips.</div>'}</body></html>`;
  _printHTML(html);
}

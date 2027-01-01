// === MONEY PLAYBOOK: your own copy of the book, and chapter summaries ===
// The book is copyrighted, so its pages are never in this repo. You add your PDF on the phone; it is kept in IndexedDB
// (idbPutFile) and only page numbers are stored here. Saved in calculators.guide.book = {files:[{id,name,n,from}], at:{chapter:page}}
//   n = pages in the file, from = the book page its first page is. Backups hold the list, not the PDFs.
// Book pages of each chapter (r) and of each of its lessons, in the order of MG_CH[].les. old: the book's rates are from 2024.
const MG_PG={
  money:{r:[10,28],l:[[12,16],[27,27],[17,21],[24,27],[22,23]]},
  daily:{r:[32,50],l:[[39,39],[36,43],[45,45],[40,48],[49,49]]},
  debt:{r:[52,67],l:[[53,55],[60,61],[56,59],[62,67],[67,67],[54,54]]},
  tax:{r:[68,99],old:1,l:[[72,76],[70,71],[77,96],[86,86],[77,77],[300,300],[96,98]]},
  cards:{r:[102,114],l:[[103,103],[103,103],[110,114],[104,106],[107,109],[111,111]]},
  study:{r:[115,130],old:1,l:[[116,120],[121,123],[130,130],[125,127],[128,129]]},
  car:{r:[131,145],l:[[134,135],[131,133],[136,136],[140,145],[137,139]]},
  home:{r:[146,158],old:1,l:[[146,149],[149,151],[157,157],[158,158],[152,153],[154,155]]},
  efund:{r:[162,174],l:[[173,173],[174,174],[172,172],[174,174],[171,171]]},
  health:{r:[176,222],old:1,l:[[178,179],[200,206],[186,199],[207,211],[190,191],[212,222],[180,185],[199,199]]},
  lifec:{r:[224,245],old:1,l:[[226,226],[227,229],[230,233],[231,232],[226,226],[234,242],[243,245]]},
  goals:{r:[248,275],l:[[257,260],[261,263],[264,267],[250,255],[268,271],[272,274],[272,272]]},
  fd:{r:[279,295],old:1,l:[[280,281],[281,281],[290,291],[285,288],[289,289],[284,284],[282,283],[294,295]]},
  mf:{r:[296,368],old:1,l:[[304,306],[318,320],[307,310],[321,330],[344,350],[342,343],[360,361],[340,341],[274,274],[351,353]]},
  shares:{r:[370,376],l:[[373,373],[374,374],[374,374],[375,376],[270,271]]},
  gold:{r:[378,385],old:1,l:[[379,380],[381,384],[385,385],[383,383]]},
  estate:{r:[386,393],l:[[389,390],[390,393],[389,390],[387,388],[389,389]]},
  end:{r:[394,395],l:[[395,395],[395,395],[395,395],[394,394]]}};
// Each chapter in short, in our own words.
const MG_SUM={
  money:["Money is a tool with limits. It can give you safety, a comfortable life, good experiences and the freedom to choose your work. It can't give you health or close people, so a plan that costs you those is a bad plan.",
    "Most money trouble comes from four habits. We copy what worked for someone else, or jump in because everybody is doing it. We expect big returns in a few weeks. We let our spending rise with every raise. And we keep waiting for the perfect day to start.",
    "The cure is small and steady. Save about a tenth of your pay the day it comes, keep most of each raise, and check facts before you put money anywhere. A bad week is fine. Just go back to the plan."],
  daily:["You can't manage what you don't see. The careful way is to write down every rupee, sort it into groups, and look at it each week. The easy way is to watch only three totals: fixed bills, needs that change, and wants. Pick the one you will still be doing in a year.",
    "On pay day, move money in order: investments within a day or two, then bills, then goals, then wants. What is left at the end is yours to enjoy without guilt.",
    "Once you know your usual month, set a limit for each group and for your card. Then give each kind of investment a target for the year and compare it with what you really put in."],
  debt:["Not every loan is bad. One that raises your income, such as a useful course, can be worth it. So can one that costs less than your money earns elsewhere. A loan for a luxury, a holiday or trading only makes you poorer.",
    "Two numbers tell you if you owe too much. Your debt against your net worth should stay under 40%, or about 70% with a home loan. Your EMIs should stay under 30% of your pay, even if the bank offers more.",
    "To get out, list every loan. Closing the smallest first gives you quick wins. Closing the one with the highest interest first saves the most money. A good mix is one small win, then the costly ones. Each time a loan ends, add its EMI to the next."],
  tax:["Tax is charged on what is left after exempt income and deductions are taken out of your total. So there are two ways to pay less: have more income that is exempt, such as part of your HRA, or claim more deductions, such as 80C and 80D.",
    "There are two sets of rules. The new one has lower rates and very few deductions. The old one has higher rates and lets you claim many. Work out both each year, because the answer changes with your pay, rent and loans.",
    "Deductions follow your life: health cover, a home loan, rent, an education loan, care for a disabled or very ill relative, donations. Selling a house or other assets has its own rules if you buy "+
      "another home or certain bonds in time. But never lock money away only to save tax. The goal comes first."],
  cards:["A credit card used in place of cash is helpful. You get free days, some cashback and a good credit score. It works only if you pay the whole bill on time, every time.",
    "The costs hide in the edges: interest on unpaid bills, a fee for taking cash, extra charges abroad, and surcharges on some payments.",
    "To choose, look at where you already spend, how the reward is paid, the monthly limit on it, and the yearly fee. Work out how much you must spend to earn the fee back. Simple cashback is easier "+
      "to use than points. If you can't get a normal card, a card against a fixed deposit is a good start."],
  study:["A master's degree is a big purchase. Add the fees, living costs, loan interest and the salary you will not earn while studying. Then compare that with the extra pay you can expect after. Money is not the only reason to study, but you should know the number.",
    "Use your savings and scholarships before a loan. Colleges, governments, companies and trusts all give scholarships, for marks or for need.",
    "For a loan, compare the rate, the fees, the time before EMIs start, what security they want and who must sign with you. Government banks are often the cheapest, and finance companies the most "+
      "flexible. If the loan is in a foreign currency and you earn in rupees, a falling rupee makes it costlier."],
  car:["First ask if you need to own one. In a city with good cabs and trains, a car can cost more than all your rides. The price is only the start: fuel, insurance, service, parking and lost value go on for years.",
    "Keep to three limits: pay at least 20% first, take a loan of 4 years or less, and keep all car costs within 10% of your income. That comes to a car of about four months' pay. An electric car costs more on day one and less for each kilometre, so it suits people who drive a lot.",
    "Insurance for damage to others is the law. Cover for your own car is strongly advised. Extras such as engine cover, zero depreciation, key cover and return to invoice matter most in the first years."],
  home:["Renting is not throwing money away, and buying is not always wise. Ask how long you will stay, how safe your job is and who depends on you. Then compare the full cost of both, with the down payment invested if you rent.",
    "A simple rule keeps you safe: a price of about 3 years of income, 30% saved first, EMI up to 30% of pay, and a loan of 20 years or less.",
    "Most home loans have a rate that moves. When it rises, the bank usually adds months instead of raising the EMI, so check. Paying a little extra each year cuts many years off. A joint loan raises "+
      "what you can borrow and lets both save tax. With a good credit score, you can ask for a lower rate or move the loan."],
  efund:["Life surprises everyone: a hospital stay, a lost job, a broken vehicle. Without ready money, you sell good investments at a bad time or take a costly loan.",
    "Keep six to twelve months of spending, including EMIs. Go higher if your income is not steady or others depend on you.",
    "This money has one job: to be there. Keep it in a savings account, a sweep-in deposit or a liquid fund. Shares may be down when you need them, and long schemes such as PPF are locked. Use it only for real emergencies, and fill it again after."],
  health:["Treatment gets costlier every year, and one long stay can eat years of savings. Cover from your employer is useful, but it ends with the job and may be too small, so have your own as well.",
    "The price is the last thing to compare. First look at the share you must pay yourself, the waiting times, limits on the room and on single treatments, and what is covered before and after the stay. A room above your limit can cut the whole claim, not only the room rent.",
    "A family floater shares one cover and suits a young family. Older parents are better with their own policy. A super top-up adds a lot of cover for little money, because it counts all bills of "+
      "the year together. For a planned stay, choose a hospital on the insurer's list, get approval first, check the final bill, and claim the costs before and after separately."],
  lifec:["Life insurance is for the people who live on your income. If someone depends on you, or would have to repay your loan, you need it. The younger you are, the less it costs.",
    "Work out the amount: about 18 to 20 years of family spending, plus big future costs and loans, minus what you already have.",
    "Choose a plain term plan. Plans that mix insurance with saving give too little of both, so buy the cover and invest the difference yourself. Look at three extras: no more premiums if you are "+
      "disabled, a monthly income after disability, and money on a serious illness. Tell your family where the policy is, because they must make the claim, with the death certificate and the policy papers."],
  goals:["Risk means two things: losing money, and not having enough when the day comes. Keeping everything safe can fail you too, because prices rise. How much risk is right depends on how soon you need the money and how well you sleep when it falls.",
    "Write down your goals with a date and a cost, add rising prices, and work out the monthly amount. If it is too much, drop, shrink or delay some. Then put each goal in a group: up to 3 years, 3 to 7 years, and longer. Near goals stay safe. Far goals can hold more equity.",
    "Build in stages: safe money first, then index funds, gold and hybrids, then single shares or property. Sell when the goal is near, when you reach it early, when the market is far too costly, or when a fund stays behind for more than two years."],
  fd:["A fixed deposit gives certainty: you know the rate and the date. It is right for near goals and the safe part of your money, but not for everything, since tax and rising prices take most of the gain.",
    "Rates follow the central bank. When they are high, lock in for longer. Leave the interest inside if you don't need it, and take it out if you live on it. Try odd lengths, as some pay more.",
    "You can keep money easy to reach with a sweep-in deposit, or by making a ladder of deposits that end in different years. Small finance banks pay more; stay within the insured ₹5 lakh in each. "+
      "Recurring deposits, tax-saving deposits and government schemes such as PPF and Sukanya each fit a different need."],
  mf:["A mutual fund pools money from many people and spreads it over many companies or bonds. You can begin small, add every month and take it out when you need to. An active fund has a manager who "+
      "picks. An index fund copies a list at a much lower cost, and most managers of big-company funds fail to beat it for long.",
    "First choose the kind by your years and your nerves: debt for short goals, hybrid for the middle, equity for long ones. Then compare funds of the same kind by size, age, cost, results against "+
      "the benchmark, buying and selling, and how much sits in the top ten holdings. For index funds, look at cost and the gap from the index. For debt funds, look at safety grades and duration.",
    "Take the direct plan with the growth option if you can manage it yourself. Pay for an adviser only if they have a record and a clear method. Skip single-sector funds, last year's star, new fund "+
      "offers and too many funds. Don't wait for the perfect day: time in the market matters far more than timing."],
  shares:["A trader tries to gain from the next move in price. An investor buys a part of a good business and waits for years. Both can be real work, but they are different jobs, and mixing them up is costly.",
    "Most people who trade lose money. They trust tips, expect quick profit, skip learning, and let fear and greed decide. Even full-time professionals are often wrong.",
    "If you can't give it time, use mutual funds. If you enjoy studying companies, begin small, after your safe money and index funds are in place."],
  gold:["Indian homes love gold, and it has held its value over long periods. But jewellery is something to wear. The making charge and the cut when you sell eat much of the gain.",
    "To invest, pick the form with the lowest loss: a gold ETF or fund first, coins and bars if you want to hold it, digital gold for very small sums. Gold bonds paid interest too, but the government has stopped selling new ones.",
    "Gold often does well when shares do badly. A small part, about 5% to 10%, makes your whole mix calmer."],
  estate:["Property feels safe because you can touch it, but its value depends on demand in that one place. Areas that were the best can lose their shine when offices move.",
    "You earn in two ways: rent and a rising price. Rent after costs is often a small part of the price. A building gets old while land does not, so a plot and a flat behave differently. Both need a lot of money, and both are slow to sell.",
    "A REIT lets you own a small part of offices and malls. You buy units like a share, get regular payouts and can sell on any market day. It can also go up and down."],
  end:["You don't need to be an expert to manage money well. You need a few good habits, kept for a long time: save first, stay protected, invest by goal, and keep learning.",
    "Be patient and come back to your plan as your life changes. Nobody gets rich quickly in a way that lasts."]};

// ---- which file holds which page ----
const mgBook=d=>{const b=((((d||{}).calculators||{}).guide)||{}).book||{};return{files:Array.isArray(b.files)?b.files:[],at:b.at||{}}};
const mgBookFile=(d,p)=>mgBook(d).files.find(f=>p>=f.from&&p<f.from+f.n)||null;
const mgPgTxt=r=>r[0]===r[1]?`Page ${r[0]}`:`Pages ${r[0]}–${r[1]}`;
const mgBookSize=d=>{const s=new Set();for(const f of mgBook(d).files)for(let i=0;i<f.n;i++)if(f.from+i<=400)s.add(f.from+i);return s.size};
// Pages that show a chapter's name and number. They tell where in the book a file begins.
const MG_MARK={1:10,2:32,3:52,4:68,5:100,6:162,7:176,8:224,9:256,10:279,11:296,12:370,13:378,14:386};
const mgMarkOf=s=>{const x=String(s||"").replace(/\s+/g," "),m=x.match(/chapter\s*(\d{1,2})\b/i);return m&&x.length<700&&MG_MARK[m[1]]?MG_MARK[m[1]]:null};
// The book page of the first PDF page: guessed from the file name or the order, then proved with the chapter pages.
async function mgFindFrom(doc,name,guess){
  const n=doc.numPages,txt=async p=>{const g=await doc.getPage(p),c2=await g.getTextContent();return c2.items.map(i=>i.str).join(" ")};
  const m=String(name||"").match(/(\d{1,3})\s*[-–_]\s*(\d{1,3})(?=\D*$)/),C=[m&&+m[2]-+m[1]+1===n?+m[1]:null,guess,1].filter(x=>x>0);
  for(const f of[...new Set(C)])for(const k of Object.keys(MG_MARK)){const p=MG_MARK[k]-f+1;if(p<1||p>n)continue;if(mgMarkOf(await txt(p))===MG_MARK[k])return{from:f,sure:true}}
  const V={};for(let p=1;p<=n;p++){const k=mgMarkOf(await txt(p));if(k){const f=k-p+1;V[f]=(V[f]||0)+1;if(V[f]>=2||n<60)return{from:f,sure:true}}}
  const b=Object.entries(V).sort((a,q)=>q[1]-a[1])[0];return b?{from:+b[0],sure:true}:{from:C[0]||1,sure:false};
}
async function mgOpenPdf(blob){const L=await ensurePdfjs();return L.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false}).promise}
// Reads the chosen files and returns the new list. Same pages again = the old copy is replaced.
async function mgAddBook(d,picked,say){
  let files=[...mgBook(d).files];const gone=[];let unsure=null;
  for(const f of[...picked].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))){
    say(`Reading ${f.name}`);const doc=await mgOpenPdf(f),n=doc.numPages,end=files.reduce((m,x)=>Math.max(m,x.from+x.n),1),r=await mgFindFrom(doc,f.name,end);doc.destroy();
    const id="mgbook_"+uid();await idbPutFile(id,new Blob([f],{type:"application/pdf"}));
    gone.push(...files.filter(x=>x.from===r.from).map(x=>x.id));files=[...files.filter(x=>x.from!==r.from),{id,name:f.name,n,from:r.from}];if(!r.sure)unsure=id}
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  return{files:files.sort((a,b)=>a.from-b.from),gone,unsure};
}

// ---- screens ----
const mgPgBtn=(r,f,more)=>t("button",{"data-pages":r.join("-"),onClick:f,className:"act95 tr f ia",style:{gap:7,minHeight:40,padding:"8px 12px",borderRadius:999,border:`1px solid ${c.brs}`,background:"none",color:c.ac,fontSize:13,fontWeight:600,...more},
  children:o(Fragment,{children:[t(PLN_IC.book.I,{size:15}),t("span",{children:`Read ${mgPgTxt(r).toLowerCase()}`})]})});
// Adds, lists and removes your PDFs. then = what to open once the pages are there.
function MgBookSheet({data,persist,onClose,then,onRead}){
  const B=mgBook(data),[busy,sB]=useState(""),[err,sE]=useState(""),[del,sD]=useState(null),inp=useRef(null),put=files=>persist(mgPatch(data,{book:{...B,files}}));
  const pick=async L=>{if(!L||!L.length)return;sE("");sB("Opening");try{const r=await mgAddBook(data,L,sB);for(const g of r.gone)idbDelFile(g);put(r.files);sB("");
      if(r.unsure)sE("I could not find the chapters in that file. Check its first page number below.");else if(then&&r.files.some(f=>then.r[0]>=f.from&&then.r[0]<f.from+f.n))onRead(then)}
    catch(e){sB("");sE(/quota/i.test(String(e&&e.name))?"Your phone has no space left for this file.":/password/i.test(String(e&&e.name))?"This PDF is locked. Remove its password first.":"This file could not be opened. Is it a PDF?")}};
  if(del)return t(CSht,{title:"Remove this PDF from the app?",subtitle:"Your own file stays where it is. You can add it again.",confirmLabel:"Remove PDF",onClose:()=>sD(null),onConfirm:()=>{idbDelFile(del.id);put(B.files.filter(x=>x.id!==del.id));sD(null)}});
  return t(Sht,{onClose:busy?()=>{}:onClose,footer:mgShBtn(busy?busy+"…":B.files.length?"Add another PDF":"Choose the PDF",!busy,()=>inp.current&&inp.current.click()),children:o("div",{"data-mg":"book-sheet",children:[
    lnSheetTitle("Your copy of the book","The Money Guide, by Anushka Rathod"),t("input",{ref:inp,type:"file",multiple:true,accept:"application/pdf,.pdf","aria-label":"Book PDF",style:{display:"none"},onChange:e=>{const L=[...e.target.files];e.target.value="";pick(L)}}),
    t("div",{style:{fontSize:15,lineHeight:1.5,color:c.td},
      children:then&&!B.files.length?`Add your PDF once. ${mgPgTxt(then.r)} will then open here, and so will every other chapter.`:then?`${mgPgTxt(then.r)} is not in the files you added. Add the other part.`:"You can choose both parts together. Each chapter then opens at its own pages."}),
    err&&t("div",{role:"alert",style:{marginTop:12,padding:12,borderRadius:12,background:c.gd+"1c",fontSize:15,lineHeight:1.45,color:c.tx},children:err}),
    ...B.files.map(f=>o("div",{key:f.id,"data-book":f.from,style:{marginTop:14,padding:14,borderRadius:14,background:c.sf2},
      children:[o("div",{className:"f ia jb",style:{gap:10},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:f.name}),
      t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:`Book pages ${f.from} to ${f.from+f.n-1}`})]}),
        t("button",{"aria-label":"Remove "+f.name,onClick:()=>sD(f),className:"act90 f ia jc",style:{width:44,height:44,background:"none",border:"none",color:c.ro,flexShrink:0},children:t(Trash2,{size:18})})]}),
      t("div",{style:{marginTop:10},children:t(MgNum,{id:"b-from",label:"Its first page is book page",ty:"n",cur:"",val:f.from,on:x=>{const v=Math.round(mgN(x));if(v>=1&&v<=400)put(B.files.map(q=>q.id===f.id?{...q,from:v}:q))}})})]})),
    t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.5,marginTop:14},children:"The PDF stays on this phone. It is not sent anywhere and is not in your backup, so on a new phone you add it again."})]})});
}
// One page, drawn when it comes near the screen and dropped again when it is far, to save memory.
function MgPage({p,data,docOf,w}){
  const box=useRef(null),cv=useRef(null),[near,sN]=useState(false),[ratio,sR]=useState(1.414),[bad,sBad]=useState("");
  useEffect(()=>{const io=new IntersectionObserver(E=>sN(E[E.length-1].isIntersecting),{root:box.current.closest("[data-mg=reader-in]"),rootMargin:"900px 0px"});io.observe(box.current);return()=>io.disconnect()},[]);
  useEffect(()=>{const el=cv.current;if(!near||!w){if(el){el.width=0;el.height=0;delete el.dataset.drawn}return}let live=true,task=null;
    (async()=>{try{const f=mgBookFile(data,p),doc=f&&await docOf(f);if(!doc){live&&sBad(f?"This PDF is no longer on this phone. Add it again.":"This page is not in the files you added.");return}
      const g=await doc.getPage(p-f.from+1);if(!live)return;const v1=g.getViewport({scale:1}),dpr=Math.min(window.devicePixelRatio||1,2.5),s=Math.min(w*dpr,2600)/v1.width,v=g.getViewport({scale:s});sR(v1.height/v1.width);
      el.width=Math.round(v.width);el.height=Math.round(v.height);task=g.render({canvasContext:el.getContext("2d"),viewport:v});await task.promise;if(live)el.dataset.drawn="1"}
      catch(e){if(live&&!/cancel/i.test(String(e&&e.name)))sBad("This page could not be drawn.")}})();
    return()=>{live=false;try{task&&task.cancel()}catch(e){}}},[near,w]);
  return o("div",{ref:box,"data-page":p,style:{width:w||"100%",height:w?w*ratio:400,background:"#fff",borderRadius:6,overflow:"hidden",position:"relative",margin:"0 auto 10px"},
    children:[t("canvas",{ref:cv,role:"img","aria-label":"Book page "+p,style:{width:"100%",height:"100%",display:"block"}}),
    bad&&t("div",{style:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",padding:24,textAlign:"center",fontSize:15,color:"#444"},children:bad}),
    t("span",{style:{position:"absolute",right:8,bottom:6,padding:"2px 8px",borderRadius:99,background:"rgba(0,0,0,.55)",color:"#fff",fontSize:12},children:p})]});
}
// The pages of one chapter or lesson. read = {r:[from,to], l:title, ch, at}
function MgReader({read,data,persist,onClose,onFiles}){
  const[rg,sRg]=useState(read.r),[z,sZ]=useState(1),[w0,sW]=useState(0),[cur,sC]=useState(read.at||read.r[0]),sc=useRef(null),docs=useRef({}),last=useRef(cur),top=MG_PG[read.ch];
  const docOf=f=>docs.current[f.id]||(docs.current[f.id]=(async()=>{const b=await idbGetFile(f.id);return b?mgOpenPdf(b):null})());
  const at=p=>{const e=sc.current&&sc.current.querySelector(`[data-page="${p}"]`);if(e)sc.current.scrollTop=e.offsetTop-8};
  const done=()=>{const B=mgBook(data);if(read.ch&&mgBookFile(data,last.current)&&B.at[read.ch]!==last.current&&last.current>=top.r[0]&&last.current<=top.r[1])persist(mgPatch(data,{book:{...B,at:{...B.at,[read.ch]:last.current}}}));onClose()};
  useEffect(()=>{const m=()=>sc.current&&sW(sc.current.clientWidth-16);m();window.addEventListener("resize",m);const k=e=>{if(e.key==="Escape")done()};window.addEventListener("keydown",k);
    return()=>{window.removeEventListener("resize",m);window.removeEventListener("keydown",k)}},[]);
  useEffect(()=>()=>{for(const p of Object.values(docs.current))p.then(x=>x&&x.destroy()).catch(()=>{})},[]);
  useEffect(()=>{if(w0)at(last.current)},[w0>0,z]);
  const scroll=()=>{const s=sc.current,mid=s.scrollTop+s.clientHeight*.4;let p=rg[0];for(const e of s.querySelectorAll("[data-page]"))if(e.offsetTop<=mid)p=+e.dataset.page;if(p!==last.current){last.current=p;sC(p)}};
  const hb=(l,x,f,off)=>t("button",{"aria-label":l,disabled:off,onClick:f,className:"act90 f ia jc",style:{width:44,height:44,background:"none",border:"none",fontSize:22,color:off?c.tm:c.tx,opacity:off?.4:1,flexShrink:0},children:x});
  const more=(l,f)=>t("div",{style:{textAlign:"center",margin:"4px 0 14px"},children:plnBtn(l,f,false,{minHeight:44,padding:"10px 18px",fontSize:15})});
  return createPortal(o("div",{"data-mg":"reader",role:"dialog","aria-label":"Book pages",style:{position:"fixed",inset:0,zIndex:60,background:c.bg,display:"flex",flexDirection:"column"},children:[
    o("div",{className:"f ia",style:{gap:4,padding:"max(6px,env(safe-area-inset-top),var(--sat-fb,0px)) 6px 6px",borderBottom:`1px solid ${c.brs}`,background:c.sfg},children:[hb("Close the book","✕",done),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:read.l}),t("div",{"data-mg":"reader-at",style:{fontSize:13,color:c.tm},children:`Page ${cur} · ${mgPgTxt(rg).toLowerCase()}`})]}),
      hb("Smaller","−",()=>sZ(x=>Math.max(1,x-.5)),z<=1),hb("Bigger","+",()=>sZ(x=>Math.min(3,x+.5)),z>=3)]}),
    o("div",{ref:sc,"data-mg":"reader-in",onScroll:scroll,className:"oy",style:{flex:1,minHeight:0,overflow:"auto",position:"relative",padding:"8px 8px calc(24px + env(safe-area-inset-bottom))",WebkitOverflowScrolling:"touch"},children:[
      rg[0]>1&&more("Show the page before",()=>{const p=rg[0]-1;last.current=p;sRg([p,rg[1]]);setTimeout(()=>at(p),0)}),
      ...Array.from({length:rg[1]-rg[0]+1},(_,i)=>t(MgPage,{key:rg[0]+i,p:rg[0]+i,data,docOf,w:w0?Math.round(Math.min(w0,820)*z):0})),
      rg[1]<400&&more("Show the next page",()=>sRg([rg[0],rg[1]+1])),
      t("div",{style:{textAlign:"center",fontSize:13,color:c.tm},children:t("button",{onClick:onFiles,style:{background:"none",border:"none",minHeight:44,color:c.ac,fontSize:13,fontWeight:600},children:"Wrong page? Check your book files"})})]})]}),document.body);
}

// === CATEGORY MANAGEMENT ===
const EMOJI_KMAP={
  food:["🍎","🍐","🍊","🍋","🍌","🍉","🍇","🍓","🫐","🍒","🍑","🥭","🍍","🥥","🥝","🍅","🍆","🥑","🥦","🥬","🥒","🌶️","🧄","🧅","🥕","🌽","🥔","🍞","🥐","🥖","🥨","🧀","🥚","🍳","🥞","🧇","🥓","🥩","🍗","🍖","🌭","🍔","🍟","🍕","🥪","🥙","🧆","🌮","🌯","🥗","🥘","🥫","🍝","🍜","🍲","🍛","🍣","🍱","🥟","🍤","🍙","🍘","🍥","🥮","🍢","🧁","🍰","🎂","🍮","🍭","🍬","🍫","🍿","🍩","🍪","☕","🍵","🫖","🍶","🍺","🍻","🥂","🍷","🥃","🍸","🍹","🧉","🍾","🫗"],
  eat:["🍔","🍕","🍜","🍣","🍱","🥗","🥘","🍝","🍛","🌮","🌯","🥪","🍗","🍖","🥩","🍳","🥞","🧇","🥓","🍢"],
  drink:["☕","🍵","🫖","🍶","🍺","🍻","🥂","🍷","🥃","🍸","🍹","🧉","🍾","🥤","🧋","🫗","💧","🧃"],
  money:["💰","💴","💵","💶","💷","💸","💳","🪙","🏧","💹","📈","📉","📊","💼","💎","🏦","🏆","🤑"],
  cash:["💰","💵","💴","💶","💷","💸","🪙","🏧","💳"],
  finance:["📈","📉","📊","💹","💰","💳","🏦","💼","📋","🧾","📌","📍"],
  invest:["📈","📊","💹","🏦","💰","💎","🏆","💡","🔭"],
  bank:["🏦","💰","💳","🏧","💵","💶","💷","💴","💸","🪙"],
  car:["🚗","🚕","🚙","🏎️","🚓","🛻","🚚","🚛","🚜","🚑","🚒","🚌","🚎"],
  bike:["🏍️","🛵","🚲","🛴","🚵","🤸"],
  transport:["🚗","🚕","🚙","🚌","🚎","🏎️","🚓","🚑","🚒","🚐","🛻","🚚","🚛","🚜","🏍️","🛵","🛺","🚲","🛴","🚏","⛽","🚨","🚥","🚦","🛑","🚧","🚇","🚈","🚉","🚊","🚝","🚞","🚋","🚃"],
  travel:["✈️","🛩️","🛫","🛬","🪂","💺","🚁","🚀","🛸","🌍","🌎","🌏","🗺️","🧭","⛰️","🌋","🗻","🏕️","🏖️","🏜️","🏝️","🏛️","🏨","🏩","🏰","💒","🗼","🗽","🎡","🎢","🎆","🎇","🌠","🌌","🏷️","🎒","🧳"],
  flight:["✈️","🛩️","🛫","🛬","🪂","💺","🚁","🏔️","🌥️","🌤️","🌈"],
  hotel:["🏨","🏩","🛏️","🛎️","🔑","🏰","💒","🏯","🏬","🏪"],
  health:["💊","🏥","🩺","🩻","🧬","🔬","💉","🩸","🩹","🧠","🫀","🫁","🦷","🦴","👁️","👃","👂","🫦","🪥","🧴","🪒"],
  doctor:["💊","🏥","🩺","🩻","💉","🩸","🩹","🧬","🔬","🧪","🚑"],
  medicine:["💊","💉","🩹","🩸","🏥","🩺","🧬","🔬","🧪"],
  gym:["💪","🏋️","🤸","🧘","🏊","🚵","🤼","🥊","🥋","⚽","🏀","🏈","⚾","🎾","🏐","🏉","🏸","🏒","🏑","🥍","🏏","⛳","🎿","🛷","🥌","🎯","🎽"],
  sport:["⚽","🏀","🏈","⚾","🎾","🏐","🏉","🥏","🎱","🏓","🏸","🏒","🏑","🥍","🏏","⛳","🎯","🎿","🛷","🥌","💪","🏋️","🤸","🧘","🤼","🥊","🥋"],
  home:["🏠","🏡","🏢","🏘️","🛋️","🪑","🛏️","🚿","🛁","🪴","🧹","🧺","🧻","🪠","🧼","🧴","🪒","🧽","🪣","🔑","🚪","🪟","🏗️","🧱"],
  house:["🏠","🏡","🏘️","🏚️","🏗️","🧱","🔑","🚪","🪟","🏢","🏣","🏤","🏥","🏦","🏨","🏩","🏪","🏫","🏬","🏭","🏯","🏰"],
  rent:["🏠","🏡","🏢","🔑","🚪","💰","💵","📋","✍️"],
  shopping:["🛍️","🛒","🏪","🏬","📦","📫","🎁","🎀","🛎️","🏷️","💳","💰","🛻"],
  cloth:["👗","👔","👕","🩱","👖","🩲","🩳","👙","👚","👛","👜","👝","🎒","🛍️","🧳","👞","👟","🥾","🥿","👠","👡","🩴","👢","🧤","🧣","🎩","👒","🪖","⛑️","🌂","☂️"],
  apparel:["👗","👔","👕","🩱","👖","🩲","🩳","👙","👚","👛","👜","👝","🎒","🛍️","🧳","👞","👟","🥾","🥿","👠","👡","🩴","👢","🧤","🧣","🎩","👒"],
  bill:["⚡","💡","🔌","💧","🌊","🔥","☁️","📱","📞","☎️","📶","🛜","📡","🔋","🏠","📋","💰","💵","📌"],
  electricity:["⚡","💡","🔌","🔋","🪫","🌞","🌬️","💨","🌊","🏭"],
  subscription:["📺","🎬","🎵","📻","🎙️","💻","📱","🎮","📰","📚","☁️","🔔"],
  fun:["🎬","🎥","🎞️","🎭","🎪","🎨","🎮","🕹️","🎲","♟️","🎰","🧩","🎵","🎶","🎤","🎧","🎼","🎻","🎸","🎹","🎺","🎷","🥁","🎉","🎊","🎈","🎡","🎢","🎠","🎯","🎳"],
  game:["🎮","🕹️","🎲","♟️","🎰","🧩","🃏","🀄","🎯","🎳","🎱","🪀","🏓","🎯","⚽","🏀","🏈","⚾","🎾"],
  movie:["🎬","🎥","🎞️","🍿","🎭","🎪","📽️","📺","🎦"],
  education:["📚","📖","📝","✏️","✒️","🖊️","🖋️","📓","📔","📒","📕","📗","📘","📙","🎓","🏫","🧠","🔬","🔭","📐","📏","✂️"],
  study:["📚","📖","📝","✏️","📓","📔","📒","📕","📗","📘","📙","🎓","🏫","🧠","📐","📏"],
  pet:["🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼","🐨","🐯","🦁","🐮","🐷","🐸","🐵","🐔","🐧","🐦","🐤","🦆","🐴","🦄","🐢","🦎","🐍","🐟","🐠","🐡","🐙","🦑","🐕","🐩","🐈","🐾"],
  beauty:["💄","💋","💅","🪮","🪥","🧼","🫧","🪒","🧴","💆","💇","🛀","🧖","✨","💫","🌟"],
  gift:["🎁","🎀","🎊","🎉","🎈","💝","💕","❤️","🤝","🙏"],
  donate:["🤝","🙏","💝","🎁","❤️","💕","🤲","💞","💓","💗","💖","💘"],
  phone:["📱","📞","☎️","📟","📠","💻","🖥️","⌨️","🖱️","📲"],
  fuel:["⛽","🏍️","🚗","🛻","🚙","🚚","🛵","💧","🔥"],
  star:["⭐","🌟","✨","💫","⚡","🏆","🥇","🎖️","🏅","🌠","🌌"],
  plant:["🌸","🌺","🌼","🌻","🌹","🥀","🪷","🌷","💐","🍄","🌱","🪴","🌿","☘️","🍀","🎋","🎍","🌵","🌴","🌲","🌳"],
  work:["💼","📋","📌","📍","📎","🖇️","📏","📐","✂️","🗃️","🗄️","🗑️","🔒","🔓","🔑","🗝️","💻","🖥️","🖨️","📠","📟"],
  smile:["😀","😁","😂","🤣","😃","😄","😅","😆","😉","😊","😋","😎","😍","🥰","😘","🤩","🥳","🎉","👍"],
  heart:["❤️","🧡","💛","💚","💙","💜","🖤","🤍","🤎","💔","❤️‍🔥","💕","💞","💓","💗","💖","💘","💝","💟"],
  chicken:["🍗","🍖","🐔","🥚","🍳"],
  egg:["🥚","🍳","🥞","🐣","🐥","🐤"],
  milk:["🥛","🍼","🐄","🧀","🍦","🎂","🍰","🧁"],
  water:["💧","🌊","🫧","💦","🏊","🐟","🐠","🌧️","☔","⛱️","🏖️","🏝️","🛁","🚿","🪣"],
  grocery:["🥦","🥕","🥬","🥒","🧅","🧄","🌶️","🌽","🥔","🍅","🍎","🍐","🍊","🍋","🍌","🍉","🍇","🍓","🫐","🥑","🥚","🧀","🥩","🍗","🍞","🥐","🥖","🥨","🛒","🏪","🧹"],
  grocery2:["🛒","🏪","🏬","📦","🥦","🥕","🥬","🍅","🍎","🍋","🧄","🧅","🌶️"],
  salary:["💰","💵","💸","🏦","💼","📈","🤑","💹","🧾"],
  income:["💰","💵","💸","📈","💹","🏦","🤑","🪙"],
  bonus:["💰","🎁","💸","🤑","🏆","⭐"],
  refund:["💸","💰","↩️","🔙","🧾"],
  loan:["🏦","💰","💳","📋","🧾","✍️","🤝"],
  emi:["🏦","💳","💰","📋","🧾","📆"],
  tax:["🧾","💰","📋","🏛️","📊","💸"],
  insurance:["🛡️","🏥","🚗","🏠","📋","🤝","💼"],
  coffee:["☕","🍵","🫖","🥤"],
  tea:["🍵","🫖","☕"],
  internet:["🌐","🛜","📶","📡","💻","📱","☁️"],
  wifi:["🛜","📶","🌐","📡","📱"],
  baby:["👶","🍼","🧸","🚼","🩲","🛏️"],
  kids:["🧒","👦","👧","🧸","🎈","🎮","🪀","🎨"],
  school:["🏫","📚","📝","✏️","🎓","🎒","📐"],
  repair:["🔧","🪛","🔨","🛠️","⚙️","🪚","🔩"],
  fitness:["💪","🏋️","🤸","🧘","🏃","🚵","🥗"],
  salon:["💇","💆","💅","💄","🪮","✂️","🧴"],
  laundry:["🧺","🧼","🧽","🫧","👕","🧴"],
  charity:["🤝","🙏","💝","❤️","🎁","🤲"],
  savings:["🏦","💰","🐖","🪙","💎","📈"],
  party:["🎉","🎊","🎈","🥳","🍾","🎂","🎁"],
  music:["🎵","🎶","🎧","🎤","🎸","🎹","🎺","🎻","🥁"],
  book:["📚","📖","📕","📗","📘","📙","🔖","📝"],
  fees:["🧾","💰","💳","📋","🏫","🎓"],
  // Common spellings the keys above just miss — "saloon" never matched "salon", and
  // "petrol"/"recharge" returned nothing despite fuel/phone being covered.
  saloon:["💇","💇‍♀️","💈","✂️","🪒","💅","🧴"],
  haircut:["💇","💈","✂️","🪒"],
  petrol:["⛽","🚗","🛵","🏍️","🚙"],
  diesel:["⛽","🚚","🚛","🚗"],
  recharge:["📱","📶","🛜","💳","🔋"],
  maid:["🧹","🧺","🧽","🪣","🏠"],
  vegetable:["🥦","🥬","🥕","🍅","🌽","🥔","🧅","🍆"],
  fruit:["🍎","🍌","🍇","🥭","🍊","🍉","🍓","🥝"],
};
const suggestEmojis=(name)=>{
  const lq=(name||"").trim().toLowerCase();
  if(!lq)return[];
  const words=lq.split(/[^a-z0-9]+/).filter(Boolean);
  if(!words.length)return[];
  const out=[],seen=new Set();
  for(const[kw,ems]of Object.entries(EMOJI_KMAP)){
    if(words.some(w=>w.length>=2&&(kw.startsWith(w)||w.startsWith(kw)||kw.includes(w)))){
      for(const e of ems){if(!seen.has(e)){seen.add(e);out.push(e)}}
    }
  }
  return out.slice(0,16);
};
// === INLINE CATEGORY CREATOR ===
// Lets a brand-new expense category be created without leaving whatever you're in the middle
// of — the expense editor, a split row, or the photo-scan review. Deliberately small: name,
// a suggested emoji, done. Full emoji browsing, renaming and reordering stay in Categories.
// Calls back with the new id so the caller can select it straight away.
const QC_FALLBACK_EMOJIS=["✨","🍜","🛍️","🚗","🏠","💊","🎉","💇","💧","🧾","🎁","📦","☕","🐾","🔧","📚"];
function QuickCatSheet({data,persist,initialLabel,group,onCreated,onClose}){
  const[label,sLabel]=useState(initialLabel||"");
  const[emoji,sEmoji]=useState(null);
  const[custom,sCustom]=useState("");
  const trimmed=label.trim();
  const choices=useMemo(()=>{
    const out=[],seen=new Set();
    for(const e of [...suggestEmojis(trimmed),...QC_FALLBACK_EMOJIS]){if(!seen.has(e)){seen.add(e);out.push(e)}}
    return out.slice(0,12);
  },[trimmed]);
  const picked=emoji||choices[0]||"✨";
  // An existing category with the same name is reused rather than duplicated.
  const dupe=useMemo(()=>{const l=trimmed.toLowerCase();return l?ceAll().find(x=>String(x.label||"").toLowerCase()===l):null},[trimmed,data.customExpenseCategories,data.categoryOverrides]);
  const grp=(group&&group!=="all")?group:"more";
  const gMeta=CE_GROUPS.find(g=>g.id===grp)||CE_GROUPS[CE_GROUPS.length-1];
  // Budget line the new category feeds: pre-filled from its name until the user picks one themselves.
  const[blPick,sBlPick]=useState(undefined);
  const blSug=useMemo(()=>budSuggestLine(trimmed,"expense",budLineGroups(data)),[trimmed,data.calculators]);
  const bl=blPick!==undefined?blPick:blSug;
  const create=()=>{
    if(!trimmed)return;
    if(dupe){onCreated(dupe.id);onClose();return}
    const nc={id:"custom_"+Math.random().toString(36).slice(2),label:trimmed,emoji:picked,color:"#A39B8C",subs:["Other"],grp};
    const co2=data.categoryOrder||{};
    persist({customExpenseCategories:[...(data.customExpenseCategories||[]),nc],categoryOrder:{...co2,expense:[...(co2.expense||[]),nc.id]},...budLinkPatch(data,[[bl,nc.id]])});
    onCreated(nc.id);onClose();
  };
  const inpSty={width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:11,padding:"11px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:"var(--tf)"};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:19,fontWeight:700,color:c.tx,marginBottom:4},children:"New category"}),
    t("div",{style:{fontSize:12.5,color:c.tm,marginBottom:16,lineHeight:1.45},children:"It's added to your categories and picked for this entry right away — you won't lose what you've typed."}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:7},children:"NAME"}),
    t("input",{value:label,onChange:e=>sLabel(e.target.value),placeholder:"e.g. Saloon",autoFocus:true,onKeyDown:e=>{if(e.key==="Enter")create()},style:inpSty}),
    dupe&&t("div",{style:{fontSize:11.5,color:"#d97706",marginTop:8,lineHeight:1.4},children:`“${dupe.label}” already exists — tapping below just selects it.`}),
    o("div",{style:{marginTop:16},children:[
      o("div",{className:"f ia jb",style:{marginBottom:7},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"ICON"}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5},children:trimmed?"SUGGESTED FOR THIS NAME":"PICK ONE"}),
      ]}),
      t("div",{className:"f fw",style:{gap:6},children:choices.map(e=>t("button",{key:e,onClick:()=>{sEmoji(e);sCustom("")},className:"act95 tr",style:{width:42,height:42,fontSize:20,background:picked===e?c.sf3:c.sf,border:`1px solid ${picked===e?c.ac:c.brs}`,borderRadius:11,display:"flex",alignItems:"center",justifyContent:"center"},children:e}))}),
      o("div",{className:"f ia",style:{gap:8,marginTop:9},children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.5,flexShrink:0},children:"OR TYPE ONE"}),
        t("input",{value:custom,onChange:e=>{const v=[...String(e.target.value||"")].slice(0,2).join("");sCustom(v);if(v.trim())sEmoji(v.trim())},placeholder:"🙂",style:{width:64,flexShrink:0,boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:10,padding:"7px 9px",color:c.tx,fontSize:16,outline:"none",textAlign:"center"}}),
      ]}),
    ]}),
    !dupe&&o("div",{style:{marginTop:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:7},children:"ADD TO WHICH BUDGET LINE?"}),
      t(BudLinePicker,{data,kind:"expense",value:bl,onChange:v=>sBlPick(v)}),
      t("div",{style:{fontSize:11,color:c.tm,marginTop:6,lineHeight:1.4},children:bl?"Spending in this category will count toward that line in your Monthly Budget.":"It won't appear in your Monthly Budget until you link it."})
    ]}),
    !dupe&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.4,marginTop:14},children:`FILES INTO ${gMeta.emoji} ${gMeta.label.toUpperCase()} · CHANGE ANY TIME IN CATEGORIES`}),
    o("div",{className:"g g2",style:{gap:8,marginTop:18},children:[
      t("button",{onClick:onClose,className:"act95 trt",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14,fontWeight:500},children:"Cancel"}),
      t("button",{onClick:create,disabled:!trimmed,className:"act95 trt",style:{padding:"13px 0",background:trimmed?c.ac:c.sf2,border:"none",borderRadius:12,color:trimmed?(c.onAc||"#0a0a0a"):c.tm,fontSize:14,fontWeight:600},children:dupe?"Use "+dupe.label:"Create & use"}),
    ]}),
  ]})});
}
// Quick-create sheet for threads, opened from the "Add to thread" picker on the
// expense form. Mirrors QuickCatSheet: stays on top of the expense form (no
// navigating away, nothing typed is lost) and selects the new thread right away.
// Keep it name+icon only — a budget can always be added later by editing the
// thread from the sidebar.
function NewThreadSheet({data,persist,onCreated,onClose}){
  const[n,sN]=useState("");
  const[em,sEm]=useState("🧵");
  const trimmed=n.trim();
  // An existing thread with the same name is reused rather than duplicated.
  const dupe=useMemo(()=>{const l=trimmed.toLowerCase();return l?(data.threads||[]).find(x=>String(x.name||"").toLowerCase()===l):null},[trimmed,data.threads]);
  const create=()=>{
    if(!trimmed)return;
    if(dupe){onCreated(dupe.id);onClose();return}
    const th={id:"th_"+uid(),name:trimmed,emoji:em.trim()||"🧵",budget:null,notes:[],createdAt:Date.now()};
    persist({threads:[th,...(data.threads||[])]});
    onCreated(th.id);onClose();
  };
  const inpSty={width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:11,padding:"11px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:"var(--tf)"};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:19,fontWeight:700,color:c.tx,marginBottom:4},children:"New thread"}),
    t("div",{style:{fontSize:12.5,color:c.tm,marginBottom:16,lineHeight:1.45},children:"It's added to your threads and picked for this entry right away — you won't lose what you've typed."}),
    o("div",{className:"f",style:{gap:10},children:[
      o("div",{style:{flexShrink:0},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:7},children:"ICON"}),
        t("input",{value:em,onChange:e=>sEm([...String(e.target.value||"")].slice(0,2).join("")),style:{width:46,height:46,background:c.sf,border:`1px solid ${c.brs}`,borderRadius:11,padding:0,color:c.tx,fontSize:20,outline:"none",fontFamily:'var(--tf)',textAlign:"center"}}),
      ]}),
      o("div",{style:{flex:1},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:7},children:"NAME"}),
        t("input",{value:n,onChange:e=>sN(e.target.value),placeholder:"e.g., Car loan EMI",autoFocus:true,onKeyDown:e=>{if(e.key==="Enter")create()},style:inpSty}),
      ]}),
    ]}),
    dupe&&t("div",{style:{fontSize:11.5,color:"#d97706",marginTop:10,lineHeight:1.4},children:`“${dupe.name}” already exists — tapping below just selects it.`}),
    !dupe&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.4,marginTop:14},children:"NO BUDGET SET · ADD ONE ANY TIME FROM THE THREAD"}),
    o("div",{className:"g g2",style:{gap:8,marginTop:18},children:[
      t("button",{onClick:onClose,className:"act95 trt",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14,fontWeight:500},children:"Cancel"}),
      t("button",{onClick:create,disabled:!trimmed,className:"act95 trt",style:{padding:"13px 0",background:trimmed?c.ac:c.sf2,border:"none",borderRadius:12,color:trimmed?(c.onAc||"#0a0a0a"):c.tm,fontSize:14,fontWeight:600},children:dupe?"Use "+dupe.name:(trimmed?"Create & select":"Give it a name")}),
    ]}),
  ]})});
}
// Grid tile that opens the creator. Matches the size of the category tiles it sits beside.
function QuickCatTile({label,onClick,accent}){
  return o("button",{onClick,className:"act95 tr f fc ia",style:{gap:4,padding:"12px 4px",background:"transparent",border:`1px dashed ${accent||c.ac}66`,borderRadius:12},children:[
    t("span",{style:{fontSize:20,color:accent||c.ac,lineHeight:1},children:"＋"}),
    t("span",{style:{fontSize:10.5,color:accent||c.ac,fontWeight:500,textAlign:"center",lineHeight:1.2,overflow:"hidden",textOverflow:"ellipsis",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",wordBreak:"break-word"},children:label}),
  ]});
}

function CatMgr({data,persist,onClose,onQuickProfile}){
  const{customExpenseCategories=[],customIncomeCategories=[],categoryOverrides={}}=data;
  const[tab,sTab]=useState("expense");
  const[catQ,sCatQ]=useState("");
  const[showForm,sShowForm]=useState(false);
  const[newLabel,sNewLabel]=useState("");
  const[newBl,sNewBl]=useState(undefined);
  const[newHead,sNewHead]=useState(undefined);
  const[newEmoji,sNewEmoji]=useState("✨");
  const[showPicker,sShowPicker]=useState(false);
  const[emojiQ,sEmojiQ]=useState("");
  const[editId,sEditId]=useState(null);
  const[editLabel,sEditLabel]=useState("");
  const[editEmoji,sEditEmoji]=useState("");
  const[editPickerOpen,sEditPickerOpen]=useState(false);
  const[editPickerQ,sEditPickerQ]=useState("");
  const[custEditId,sCustEditId]=useState(null);
  const[custEditLabel,sCustEditLabel]=useState("");
  const[custEditEmoji,sCustEditEmoji]=useState("");
  const[custPickerOpen,sCustPickerOpen]=useState(false);
  const[custPickerQ,sCustPickerQ]=useState("");
  const[delId,sDelId]=useState(null);
  const[dragCatFrom,sDragCatFrom]=useState(null);
  const[dragCatIdx,sDragCatIdx]=useState(null);
  const[reorderMode,sReorderMode]=useState(false);
  const dragRef3Ref=useRef({active:false});
  const[recentEmojis,sRecentEmojis]=useState(()=>{try{return JSON.parse(localStorage.getItem("etp-recent-emojis")||"[]")}catch{return[]}});
  const recordRecent=(em)=>{const next=[em,...recentEmojis.filter(x=>x!==em)].slice(0,16);sRecentEmojis(next);try{localStorage.setItem("etp-recent-emojis",JSON.stringify(next))}catch{}};
  const[aiSubBusy,sAiSubBusy]=useState(false);
  const[aiSubErr,sAiSubErr]=useState(null);
  const[biSubQ,sBiSubQ]=useState("");
  const[cuSubQ,sCuSubQ]=useState("");
  const isExp=tab==="expense";
  const builtIn=isExp?CE:CI;
  const custom=isExp?customExpenseCategories:customIncomeCategories;
  const uid2=()=>Math.random().toString(36).slice(2);
  const ALL_EMOJIS=[
    // Smileys & emotion
    "😀","😁","😂","🤣","😃","😄","😅","😆","😉","😊","😋","😎","😍","🥰","😘","😗","😙","😚","🙂","🤗","🤩","🥳","😴","🤔","🤨","😐","😑","😶","🙄","😏","😒","🙃","😌","😔","😪","🤤","😷","🤒","🤕","🤢","🤮","🤧","🥵","🥶","🥴","😵","🤯","🤠","🥸","😎","🧐","😕","😟","🙁","😮","😯","😲","😳","🥺","😦","😧","😨","😰","😥","😢","😭","😱","😖","😣","😞","😓","😩","😫","🥱","😤","😡","😠","🤬","😈","👿",
    // Hand gestures & body
    "👋","🤚","🖐️","✋","🖖","👌","🤌","🤏","✌️","🤞","🤟","🤘","🤙","👈","👉","👆","🖕","👇","☝️","👍","👎","✊","👊","🤛","🤜","👏","🙌","🫶","👐","🤲","🤝","🙏","✍️","💅","🤳","💪","🦾","🦵","🦶","👂","🦻","👃","🧠","🫀","🫁","🦷","🦴","👀","👁️","👅","👄","🫦",
    // People
    "👶","🧒","👦","👧","🧑","👱","👨","🧔","👩","🧓","👴","👵","🙍","🙎","🙅","🙆","💁","🙋","🧏","🙇","🤦","🤷","💆","💇","🚶","🧍","🧎","🏃","💃","🕺","🧖","🧗","🏇","🏂","🏋️","🤸","🤼","🤺","⛹️","🤾","🏌️","🧘","🛀","🧑‍🤝‍🧑","👫","👬","👭","👨‍👩‍👦","👨‍👩‍👧","👪",
    // Clothing & accessories
    "👒","🎓","🪖","⛑️","👑","💍","👓","🕶️","🥽","🌂","☂️","🧵","🪡","🧶","👗","👔","👕","🩱","👖","🩲","🩳","👙","👚","👛","👜","👝","🎒","🛍️","🧳","👞","👟","🥾","🥿","👠","👡","🩴","👢","🧤","🧣","🎩","🪭","🪮",
    // Animals
    "🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼","🐨","🐯","🦁","🐮","🐷","🐸","🐵","🙈","🙉","🙊","🐔","🐧","🐦","🐤","🦆","🦅","🦉","🦇","🐺","🐗","🐴","🦄","🐝","🪱","🐛","🦋","🐌","🐞","🐜","🪲","🦟","🦗","🕷️","🦂","🐢","🦎","🐍","🦕","🦖","🦑","🦐","🦞","🦀","🦈","🐳","🐋","🐬","🦭","🐟","🐠","🐡","🐙","🪸","🐚","🪨","🪵","🌾","🐓","🦃","🦤","🦚","🦜","🦢","🕊️","🐇","🦝","🦨","🦡","🦫","🦦","🦥","🐁","🐀","🐿️","🦔","🐾","🐉","🐲","🌵","🎄","🌲","🌳","🌴","🪵","🌿","☘️","🍀","🎋","🪨","🌱","🌾","🍃","🍂","🍁","🪺","🪹","🍄","🌰","🦀","🪸",
    // Food & drink
    "🍎","🍐","🍊","🍋","🍌","🍉","🍇","🍓","🫐","🍈","🍒","🍑","🥭","🍍","🥥","🥝","🍅","🍆","🥑","🥦","🥬","🥒","🌶️","🫑","🧄","🧅","🥕","🌽","🫛","🥔","🍠","🫚","🧅","🫘","🌰","🍞","🥐","🥖","🥨","🧀","🥚","🍳","🧈","🥞","🧇","🥓","🥩","🍗","🍖","🌭","🍔","🍟","🍕","🫓","🥪","🥙","🧆","🌮","🌯","🫔","🥗","🥘","🫕","🥫","🍝","🍜","🍲","🍛","🍣","🍱","🥟","🦪","🍤","🍙","🍘","🍥","🥮","🍢","🧁","🍰","🎂","🍮","🍭","🍬","🍫","🍿","🍩","🍪","🌰","🥜","🍯","🧂","🧃","🥤","🧋","☕","🍵","🫖","🍶","🍺","🍻","🥂","🍷","🥃","🍸","🍹","🧉","🍾","🫗",
    // Travel & places
    "🚗","🚕","🚙","🚌","🚎","🏎️","🚓","🚑","🚒","🚐","🛻","🚚","🚛","🚜","🏍️","🛵","🛺","🚲","🛴","🛹","🛼","🚏","🛣️","🛤️","⛽","🚨","🚥","🚦","🛑","🚧","⚓","🛟","⛵","🚤","🛥️","🛳️","⛴️","🚢","✈️","🛩️","🛫","🛬","🪂","💺","🚁","🚟","🚠","🚡","🛰️","🚀","🛸","🪐","🌍","🌎","🌏","🗺️","🧭","⛰️","🌋","🗻","🏕️","🏖️","🏜️","🏝️","🏞️","🏟️","🏛️","🏗️","🧱","🪨","🪵","🛖","🏘️","🏚️","🏠","🏡","🏢","🏣","🏤","🏥","🏦","🏨","🏩","🏪","🏫","🏬","🏭","🏯","🏰","💒","🗼","🗽","🗾","🎑","⛪","🌁","🌃","🏙️","🌄","🌅","🌆","🌇","🌉","🎠","🎡","🎢","💈","🎪","🛎️","⛩️","🕌","🛕","⛲","⛺","🌌","🌠","🎇","🎆",
    // Objects & tools
    "⌚","📱","💻","⌨️","🖥️","🖨️","🖱️","🖲️","💽","💾","💿","📀","📼","📷","📸","📹","🎥","📽️","🎞️","📞","☎️","📟","📠","📺","📻","🧭","⏱️","⏲️","⏰","🕰️","⌛","⏳","📡","🔋","🪫","🔌","💡","🔦","🕯️","🪔","🧯","🛢️","💰","💴","💵","💶","💷","💸","💳","🪙","🏧","💹","📈","📉","📊","📋","📌","📍","📎","🖇️","📏","📐","✂️","🗃️","🗄️","🗑️","🔒","🔓","🔏","🔐","🔑","🗝️","🔨","🪓","⛏️","⚒️","🛠️","🗡️","⚔️","🛡️","🔧","🪛","🔩","⚙️","🗜️","⚖️","🦯","🔗","⛓️","🪝","🧲","🪜","🧰","🪤","🧲","🔮","🪄","🧿","🪬","🧸","🪆","🪅","🎭","🖼️","🎨","🧵","🪡","🧶","🪢","👓","🕶️","🥽","🌂","🪖","💄","💋","💅","🪮","🪥","🧼","🫧","🪒","🧴","🧹","🧺","🧻","🪠","🧸","🧤","📦","📫","📬","📭","📮","🗳️","✏️","✒️","🖊️","🖋️","📝","📁","📂","🗂️","📓","📔","📒","📕","📗","📘","📙","📚","📖","🔖","🏷️","💰","🔭","🔬","🩺","🩻",
    // Symbols & signs
    "❤️","🧡","💛","💚","💙","💜","🖤","🤍","🤎","💔","❤️‍🔥","❤️‍🩹","💕","💞","💓","💗","💖","💘","💝","💟","☮️","✝️","☪️","🕉️","☸️","✡️","🔯","🕎","☯️","☦️","🛐","⛎","♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓","🆔","⚛️","🉑","☢️","☣️","📴","📳","🈶","🈚","🈸","🈺","🈷️","✴️","🆚","💮","🉐","㊙️","㊗️","🈴","🈵","🈹","🈲","🅰️","🅱️","🆎","🆑","🅾️","🆘","❌","⭕","🛑","⛔","📛","🚫","💯","💢","♨️","🚷","🚯","🚳","🚱","🔞","📵","🚭","❗","❕","❓","❔","‼️","⁉️","🔅","🔆","📶","🛜","📳","📴","🔱","⚜️","🔰","♻️","✅","🈯","💹","❇️","✳️","❎","🌐","💠","Ⓜ️","🌀","💤","🏧","🚾","♿","🅿️","🛗","🈳","🈹","🚰","🚹","🚺","🚻","🚼","🚽","🚾","🛁","⚧️","🔀","🔁","🔂","▶️","⏩","⏭️","⏯️","◀️","⏪","⏮️","🔼","⏫","🔽","⏬","⏸️","⏹️","⏺️","🎦","🔇","🔈","🔉","🔊","📢","📣","🔔","🔕","🎵","🎶","📻","🎷","🪗","🎸","🎹","🎺","🎻","🪘","🥁","🪇","📯","🎼","🎤","🎧","🎚️","🎛️","📻",
    // Nature & weather
    "🌞","🌝","🌛","🌜","🌚","🌕","🌖","🌗","🌘","🌑","🌒","🌓","🌔","🌙","🌟","⭐","🌠","🌌","⛅","🌤️","🌥️","🌦️","🌧️","⛈️","🌩️","🌨️","❄️","☃️","⛄","🌬️","💨","🌪️","🌫️","🌈","☔","⛱️","⚡","🌊","💧","💦","🫧","🌶️","🌿","🍃","🍂","🍁","🌾","🌵","🌴","🌲","🌳","🎋","🎍","☘️","🍀","🌱","🪴","🌺","🌸","🌼","🌻","🌹","🥀","🪷","🌷","💐","🍄","🐚","🪸","🦀",
    // Activities & sports
    "⚽","🏀","🏈","⚾","🥎","🎾","🏐","🏉","🥏","🎱","🪀","🏓","🏸","🏒","🏑","🥍","🏏","🪃","🥅","⛳","🪁","🛝","🎣","🤿","🎽","🎿","🛷","🥌","🎯","🪃","🎲","♟️","🎮","🕹️","🎰","🧩","🪄","🎪","🎭","🎨","🖌️","🖍️","🎬","🎤","🎧","🎼","🎵","🎶","🎻","🥁","🪘","🎷","🎺","🪗","🎸","🎹","🪇","🪈"];
  const filterEmojis=(q)=>{
    if(!q.trim())return ALL_EMOJIS;
    const lq=q.trim().toLowerCase();
    const matched=new Set();
    for(const[kw,ems]of Object.entries(EMOJI_KMAP)){
      if(kw.startsWith(lq)||lq.startsWith(kw)||kw.includes(lq)){
        ems.forEach(e=>matched.add(e));
      }
    }
    if(!matched.size)ALL_EMOJIS.filter(e=>e.includes(q.trim())).forEach(e=>matched.add(e));
    return matched.size?[...matched]:ALL_EMOJIS;
  };
  const newBlSug=useMemo(()=>budSuggestLine(newLabel,tab,budLineGroups(data)),[newLabel,tab,data.calculators]);
  const newBlEff=newBl!==undefined?newBl:newBlSug;
  const newHeadEff=newHead!==undefined?newHead:asHeadSuggest({label:newLabel});
  const addCat=()=>{
    if(!newLabel.trim())return;
    const nc={id:"custom_"+uid2(),label:newLabel.trim(),emoji:newEmoji||"✨",color:"#A39B8C",subs:["Other"]};
    const co2=data.categoryOrder||{};const tabK=isExp?"expense":"income";const newOrd=[...(co2[tabK]||[]),nc.id];
    const blPatch={...budLinkPatch(data,[[newBlEff,nc.id]]),...(isExp?{}:{advStats:{...(data.advStats||{}),headMap:{...((data.advStats||{}).headMap||{}),[nc.id]:newHeadEff}}})};
    if(isExp)persist({customExpenseCategories:[...custom,nc],categoryOrder:{...co2,[tabK]:newOrd},...blPatch});
    else persist({customIncomeCategories:[...custom,nc],categoryOrder:{...co2,[tabK]:newOrd},...blPatch});
    sNewBl(undefined);sNewHead(undefined);sNewLabel("");sNewEmoji("✨");sShowForm(false);sShowPicker(false);sEmojiQ("");
  };
  const delCustom=(id)=>{
    const co2=data.categoryOrder||{};
    const tabK=isExp?"expense":"income";
    const newOrd=(co2[tabK]||[]).filter(oid=>oid!==id);
    if(isExp)persist({customExpenseCategories:custom.filter(x=>x.id!==id),categoryOrder:{...co2,[tabK]:newOrd}});
    else persist({customIncomeCategories:custom.filter(x=>x.id!==id),categoryOrder:{...co2,[tabK]:newOrd}});
    sDelId(null);
  };
  const saveCustEdit=()=>{
    if(!custEditLabel.trim())return;
    const updated=custom.map(x=>x.id===custEditId?{...x,label:custEditLabel.trim(),emoji:custEditEmoji}:x);
    if(isExp)persist({customExpenseCategories:updated});
    else persist({customIncomeCategories:updated});
    sCustEditId(null);sCustPickerOpen(false);sCustPickerQ("");
  };
  const startCustEdit=(cat)=>{sCustEditId(cat.id);sCustEditLabel(cat.label);sCustEditEmoji(cat.emoji);sCustPickerOpen(false);sCustPickerQ("")};
  const hideBuiltIn=(id)=>{
    const co2=data.categoryOrder||{};
    const tabK=isExp?"expense":"income";
    const newOrd=(co2[tabK]||[]).filter(oid=>oid!==id);
    persist({categoryOverrides:{...categoryOverrides,[id]:{...(categoryOverrides[id]||{}),hidden:true}},categoryOrder:{...co2,[tabK]:newOrd}});
    sDelId(null);
  };
  const restoreBuiltIn=(id)=>{
    const ov={...categoryOverrides};delete ov[id];
    const co2=data.categoryOrder||{};
    const tabK=isExp?"expense":"income";
    const newOrd=[...(co2[tabK]||[]).filter(oid=>oid!==id),id];
    persist({categoryOverrides:ov,categoryOrder:{...co2,[tabK]:newOrd}});
  };
  const startEdit=(cat)=>{const ov=categoryOverrides[cat.id]||{};sEditId(cat.id);sEditLabel(ov.label||cat.label);sEditEmoji(ov.emoji||cat.emoji);sEditPickerOpen(false);sEditPickerQ("")};
  const saveEdit=()=>{if(!editLabel.trim())return;persist({categoryOverrides:{...categoryOverrides,[editId]:{...(categoryOverrides[editId]||{}),label:editLabel.trim(),emoji:editEmoji}}});sEditId(null)};
  // EGrid is invoked as a plain function (EGrid({...})), NOT via t(EGrid,{...}),
  // so the search input keeps focus across keystrokes instead of remounting.
  const EGrid=({onSel,cur,q,setQ,nameHint})=>{
    const hasQ=!!(q&&q.trim());
    const sugg=hasQ?[]:suggestEmojis(nameHint);
    const recents=hasQ?[]:recentEmojis;
    const eBtn=(em,i,kp)=>t("button",{key:kp+i,onClick:()=>{recordRecent(em);onSel(em)},style:{padding:6,fontSize:17,background:em===cur?c.ac+"30":c.sf2,border:`1px solid ${em===cur?c.ac:c.brs}`,borderRadius:8,cursor:"pointer"},children:em});
    const lbl=(tx,k)=>t("div",{key:k,style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1,margin:"8px 0 4px"},children:tx});
    const grid=(ems,kp,scroll)=>t("div",{key:kp+"_g",className:"g",style:{gridTemplateColumns:"repeat(8,1fr)",gap:3,...(scroll?{maxHeight:160,overflowY:"auto"}:{})},children:ems.map((em,i)=>eBtn(em,i,kp))});
    return o("div",{children:[
      t("input",{key:"in",value:q,onChange:e=>setQ(e.target.value),placeholder:"Search emoji…",style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"6px 10px",color:c.tx,fontSize:12,outline:"none",fontFamily:'var(--tf)',marginTop:8,boxSizing:"border-box"}}),
      sugg.length?lbl("SUGGESTED","sl"):null,
      sugg.length?grid(sugg,"s",false):null,
      recents.length?lbl("RECENT","rl"):null,
      recents.length?grid(recents,"r",false):null,
      lbl(hasQ?"RESULTS":"ALL","al"),
      grid(filterEmojis(q),"a",true)
    ]});
  };
  const hiddenIds=new Set(Object.keys(categoryOverrides).filter(id=>categoryOverrides[id]?.hidden));
  const visibleBI=builtIn.filter(x=>!hiddenIds.has(x.id));
  const hiddenBI=builtIn.filter(x=>hiddenIds.has(x.id));
  return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Categories"}),onBack:onClose,right:o("div",{className:"f ia",style:{gap:8},children:[
      t("button",{onClick:()=>{sReorderMode(v=>!v);sCatQ("")},className:"act90 trt",title:reorderMode?"Done reordering":"Reorder categories",style:{width:38,height:38,borderRadius:12,background:reorderMode?c.ac:c.sf2,color:reorderMode?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${reorderMode?c.ac:c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(GripV,{size:18})}),
      t("button",{onClick:()=>{sShowForm(!showForm);sShowPicker(false);sEmojiQ("")},className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:t(Plus,{size:20,strokeWidth:2.5})}),
    ]})}),
    reorderMode&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.ac,letterSpacing:.5,marginBottom:12,padding:"8px 12px",background:c.ac+"12",borderRadius:10,border:`1px solid ${c.ac}30`},children:"Reorder mode — drag the handles to reorder. Tap the grip icon above when done."}),
    t("div",{className:"f",style:{gap:4,padding:4,marginBottom:16,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:["expense","income"].map(r=>t("button",{key:r,onClick:()=>{sTab(r);sEditId(null);sCustEditId(null);sShowForm(false);sCatQ("")},className:"f1 tr",style:{padding:"8px 0",background:tab===r?c.sf3:"transparent",color:tab===r?c.tx:c.td,borderRadius:9,fontSize:12,fontWeight:tab===r?500:400,border:"none",textTransform:"capitalize"},children:r}))}),
    !reorderMode&&t("input",{type:"search",value:catQ,onChange:e=>sCatQ(e.target.value),placeholder:`Search ${isExp?"expense":"income"} categories…`,style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 12px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',boxSizing:"border-box",marginBottom:16}}),
    showForm&&o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:16,marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:10},children:"NEW CATEGORY"}),
      o("div",{className:"f ia",style:{gap:8,marginBottom:8},children:[
        o("div",{children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"ICON"}),
          t("button",{onClick:()=>sShowPicker(!showPicker),style:{width:52,height:42,background:c.sf2,border:`1px solid ${showPicker?c.ac:c.brs}`,borderRadius:10,fontSize:22,cursor:"pointer"},children:newEmoji}),
        ]}),
        o("div",{className:"f1",children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"NAME"}),
          t("input",{value:newLabel,onChange:e=>sNewLabel(e.target.value),placeholder:"e.g., Hobbies",style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'}}),
        ]}),
      ]}),
      showPicker&&EGrid({onSel:em=>{sNewEmoji(em);sShowPicker(false);sEmojiQ("")},cur:newEmoji,q:emojiQ,setQ:sEmojiQ,nameHint:newLabel}),
      o("div",{style:{marginTop:8},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"ADD TO WHICH BUDGET LINE?"}),
        t(BudLinePicker,{data,kind:tab,value:newBlEff,onChange:v=>sNewBl(v)})
      ]}),
      !isExp&&o("div",{style:{marginTop:8},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"WHICH TAX HEAD? (ADVANCED)"}),
        t(AsHeadPicker,{value:newHeadEff,onChange:v=>sNewHead(v)})
      ]}),
      o("div",{className:"g g2",style:{gap:8,marginTop:10},children:[
        t("button",{onClick:()=>{sShowForm(false);sShowPicker(false);sEmojiQ("")},className:"act95 trt",style:{padding:"10px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,fontSize:13,color:c.tx},children:"Cancel"}),
        t("button",{disabled:!newLabel.trim(),onClick:addCat,className:"act95 trt",style:{padding:"10px 0",background:newLabel.trim()?c.ac:c.sf2,color:newLabel.trim()?(c.onAc||"#0a0a0a"):c.tm,borderRadius:10,fontSize:13,fontWeight:600,border:"none"},children:"Add"}),
      ]}),
    ]}),
    (()=>{
      const catOrder=data.categoryOrder||{};
      const savedOrder=(isExp?catOrder.expense:catOrder.income)||[];
      const allVisible=[...visibleBI.map(x=>({...x,_ct:"builtin"})),...custom.map(x=>({...x,_ct:"custom"}))];
      const m=new Map(allVisible.map(x=>[x.id,x]));
      const orderedList=[...savedOrder.filter(id=>m.has(id)).map(id=>m.get(id)),...allVisible.filter(x=>!savedOrder.includes(x.id))];
      const ql=catQ.trim().toLowerCase();
      const filteredList=ql?orderedList.filter(cat=>{const ov2=categoryOverrides[cat.id]||{};return(ov2.label||cat.label).toLowerCase().includes(ql)}):orderedList;
      const saveOrder=(list)=>{
        const newOrd=list.map(x=>x.id);
        const co=data.categoryOrder||{};
        persist({categoryOrder:{...co,[isExp?"expense":"income"]:newOrd}});
      };
      const dragRef3=dragRef3Ref.current;
      return o("div",{children:[
        allVisible.length===0&&!showForm&&t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"24px 16px",textAlign:"center",color:c.tm,fontSize:13},children:"No categories yet. Tap + to add one."}),
        allVisible.length>0&&ql&&filteredList.length===0&&t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"24px 16px",textAlign:"center",color:c.tm,fontSize:13},children:`No categories match "${catQ.trim()}".`}),
        allVisible.length>0&&filteredList.length>0&&o("div",{"data-cat-list":true,style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflow:"hidden",marginBottom:16,touchAction:"pan-y"},
          onPointerDown:(e)=>{if(ql)return;const g=e.target.closest('[data-grip]');if(!g)return;const idx=parseInt(g.getAttribute('data-grip'));e.currentTarget.setPointerCapture(e.pointerId);dragRef3.active=true;dragRef3.startIdx=idx;dragRef3.lastOver=idx;dragRef3.el=e.currentTarget;sDragCatFrom(idx);sDragCatIdx(idx)},
          onPointerMove:(e)=>{if(ql||!dragRef3.active)return;const items=e.currentTarget.querySelectorAll('[data-cat-idx]');for(let k=0;k<items.length;k++){const r=items[k].getBoundingClientRect();if(e.clientY>=r.top&&e.clientY<=r.bottom){if(dragRef3.lastOver!==k){dragRef3.lastOver=k;sDragCatIdx(k)}break}}},
          onPointerUp:()=>{if(ql||!dragRef3.active)return;dragRef3.active=false;const si=dragRef3.startIdx,li=dragRef3.lastOver;sDragCatFrom(null);sDragCatIdx(null);if(si!=null&&li!=null&&si!==li){const arr=[...orderedList];const[item]=arr.splice(si,1);arr.splice(li,0,item);saveOrder(arr)}},
          onPointerCancel:()=>{dragRef3.active=false;sDragCatFrom(null);sDragCatIdx(null)},
          children:filteredList.map((cat,i)=>{
            const ov=categoryOverrides[cat.id]||{};
            const isBuiltin=cat._ct==="builtin";
            const isEd=isBuiltin?editId===cat.id:custEditId===cat.id;
            const isDragging=dragCatFrom===i;
            const isOver=dragCatIdx===i&&dragCatFrom!==null&&dragCatFrom!==i;
            return o("div",{key:cat.id,"data-cat-idx":i,style:{borderBottom:i===filteredList.length-1?"none":`1px solid ${c.brs}`,opacity:isDragging?0.4:1,background:isOver?c.ac+"18":"transparent",transition:"background 0.12s"},children:
              isEd?(
                isBuiltin?o("div",{style:{padding:"12px 16px"},children:[
                  o("div",{className:"f ia",style:{gap:8,marginBottom:8},children:[
                    t("button",{onClick:()=>sEditPickerOpen(!editPickerOpen),style:{width:48,height:40,background:c.sf2,border:`1px solid ${editPickerOpen?c.ac:c.brs}`,borderRadius:10,fontSize:20,cursor:"pointer"},children:editEmoji}),
                    t("input",{value:editLabel,onChange:e=>sEditLabel(e.target.value),style:{flex:1,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'}}),
                  ]}),
                  editPickerOpen&&EGrid({onSel:em=>{sEditEmoji(em);sEditPickerOpen(false);sEditPickerQ("")},cur:editEmoji,q:editPickerQ,setQ:sEditPickerQ,nameHint:editLabel}),
                  o("div",{style:{marginTop:8},children:[
                    o("div",{className:"f ia jb",style:{marginBottom:6},children:[
                      t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"SUBCATEGORIES"}),
                      t("button",{onClick:async()=>{if(!gAK()){sAiSubErr("Add an AI API key in Settings → AI Assistant first.");return}sAiSubErr(null);sAiSubBusy(true);try{const cur=(ov.subs||cat.subs||[]);const sug=await aiSuggestSubs(editLabel||cat.label,cur);persist({categoryOverrides:{...categoryOverrides,[editId]:{...(categoryOverrides[editId]||{}),label:editLabel,emoji:editEmoji,subs:mergeSubs(cur,sug)}}})}catch(e){sAiSubErr(friendlyAPIError(e))}sAiSubBusy(false)},disabled:aiSubBusy,style:{padding:"4px 9px",background:aiSubBusy?c.sf2:c.sf3,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:10,fontFamily:'var(--nf)',color:aiSubBusy?c.tm:c.ac,fontWeight:600,cursor:aiSubBusy?"default":"pointer"},children:aiSubBusy?"Thinking…":"✨ Suggest with AI"}),
                    ]}),
                    aiSubErr&&t("div",{style:{fontSize:10.5,color:c.co,marginBottom:6,lineHeight:1.4},children:aiSubErr}),
                    (ov.subs||cat.subs||[]).length>8&&t("input",{value:biSubQ,onChange:e=>sBiSubQ(e.target.value),placeholder:"Search subcategory…",style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"6px 10px",color:c.tx,fontSize:12,outline:"none",fontFamily:'var(--nf)',marginBottom:6}}),
                    o("div",{className:"f",style:{flexWrap:"wrap",gap:4,marginBottom:6},children:[
                      ...(ov.subs||cat.subs||[]).map((s,si)=>({s,si})).filter(({s})=>!biSubQ||s.toLowerCase().includes(biSubQ.toLowerCase())).map(({s,si})=>o("div",{key:si,className:"f ia",style:{gap:3,padding:"3px 8px",background:c.sf2,borderRadius:999,border:`1px solid ${c.brs}`},children:[
                        t("span",{style:{fontSize:11,color:c.tx},children:s}),
                        t("button",{onClick:()=>{const ns=(ov.subs||cat.subs||[]).filter((_,j)=>j!==si);persist({categoryOverrides:{...categoryOverrides,[editId]:{...(categoryOverrides[editId]||{}),label:editLabel,emoji:editEmoji,subs:ns}}})},style:{background:"transparent",border:"none",color:c.tm,cursor:"pointer",display:"flex",padding:0},children:t(X,{size:10})}),
                      ]})),
                    ]}),
                    o("div",{className:"f ia",style:{gap:6},children:[
                      t("input",{id:"biSubIn",placeholder:"Add subcategory…",style:{flex:1,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"6px 10px",color:c.tx,fontSize:12,outline:"none",fontFamily:'var(--tf)'}}),
                      t("button",{onClick:()=>{const el=document.getElementById("biSubIn");if(!el||!el.value.trim())return;const ns=[...(ov.subs||cat.subs||[]),el.value.trim()];persist({categoryOverrides:{...categoryOverrides,[editId]:{...(categoryOverrides[editId]||{}),label:editLabel,emoji:editEmoji,subs:ns}}});el.value=""},style:{padding:"6px 12px",background:c.ac,border:"none",borderRadius:8,fontSize:11,fontFamily:'var(--nf)',color:(c.onAc||"#0a0a0a"),fontWeight:600,cursor:"pointer"},children:"Add"}),
                    ]}),
                  ]}),
                  o("div",{className:"g g2",style:{gap:8,marginTop:8},children:[
                    t("button",{onClick:()=>sEditId(null),className:"act95 trt",style:{padding:"8px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,fontSize:12,color:c.tx},children:"Cancel"}),
                    t("button",{onClick:saveEdit,className:"act95 trt",style:{padding:"8px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:9,fontSize:12,fontWeight:600,border:"none"},children:"Save"}),
                  ]}),
                ]})
                :o("div",{style:{padding:"12px 16px"},children:[
                  o("div",{className:"f ia",style:{gap:8,marginBottom:8},children:[
                    t("button",{onClick:()=>sCustPickerOpen(!custPickerOpen),style:{width:48,height:40,background:c.sf2,border:`1px solid ${custPickerOpen?c.ac:c.brs}`,borderRadius:10,fontSize:20,cursor:"pointer"},children:custEditEmoji}),
                    t("input",{value:custEditLabel,onChange:e=>sCustEditLabel(e.target.value),style:{flex:1,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'}}),
                  ]}),
                  custPickerOpen&&EGrid({onSel:em=>{sCustEditEmoji(em);sCustPickerOpen(false);sCustPickerQ("")},cur:custEditEmoji,q:custPickerQ,setQ:sCustPickerQ,nameHint:custEditLabel}),
                  o("div",{style:{marginTop:8},children:[
                    o("div",{className:"f ia jb",style:{marginBottom:6},children:[
                      t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"SUBCATEGORIES"}),
                      t("button",{onClick:async()=>{if(!gAK()){sAiSubErr("Add an AI API key in Settings → AI Assistant first.");return}sAiSubErr(null);sAiSubBusy(true);try{const cur=(cat.subs||[]);const sug=await aiSuggestSubs(custEditLabel||cat.label,cur);const ns=mergeSubs(cur,sug);const updated=custom.map(x=>x.id===custEditId?{...x,label:custEditLabel,emoji:custEditEmoji,subs:ns}:x);if(isExp)persist({customExpenseCategories:updated});else persist({customIncomeCategories:updated})}catch(e){sAiSubErr(friendlyAPIError(e))}sAiSubBusy(false)},disabled:aiSubBusy,style:{padding:"4px 9px",background:aiSubBusy?c.sf2:c.sf3,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:10,fontFamily:'var(--nf)',color:aiSubBusy?c.tm:c.ac,fontWeight:600,cursor:aiSubBusy?"default":"pointer"},children:aiSubBusy?"Thinking…":"✨ Suggest with AI"}),
                    ]}),
                    aiSubErr&&t("div",{style:{fontSize:10.5,color:c.co,marginBottom:6,lineHeight:1.4},children:aiSubErr}),
                    (cat.subs||[]).length>8&&t("input",{value:cuSubQ,onChange:e=>sCuSubQ(e.target.value),placeholder:"Search subcategory…",style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"6px 10px",color:c.tx,fontSize:12,outline:"none",fontFamily:'var(--nf)',marginBottom:6}}),
                    o("div",{className:"f",style:{flexWrap:"wrap",gap:4,marginBottom:6},children:[
                      ...(cat.subs||[]).map((s,si)=>({s,si})).filter(({s})=>!cuSubQ||s.toLowerCase().includes(cuSubQ.toLowerCase())).map(({s,si})=>o("div",{key:si,className:"f ia",style:{gap:3,padding:"3px 8px",background:c.sf2,borderRadius:999,border:`1px solid ${c.brs}`},children:[
                        t("span",{style:{fontSize:11,color:c.tx},children:s}),
                        t("button",{onClick:()=>{const ns=(cat.subs||[]).filter((_,j)=>j!==si);const updated=custom.map(x=>x.id===custEditId?{...x,label:custEditLabel,emoji:custEditEmoji,subs:ns}:x);if(isExp)persist({customExpenseCategories:updated});else persist({customIncomeCategories:updated})},style:{background:"transparent",border:"none",color:c.tm,cursor:"pointer",display:"flex",padding:0},children:t(X,{size:10})}),
                      ]})),
                    ]}),
                    o("div",{className:"f ia",style:{gap:6},children:[
                      t("input",{id:"cuSubIn",placeholder:"Add subcategory…",style:{flex:1,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"6px 10px",color:c.tx,fontSize:12,outline:"none",fontFamily:'var(--tf)'}}),
                      t("button",{onClick:()=>{const el=document.getElementById("cuSubIn");if(!el||!el.value.trim())return;const ns=[...(cat.subs||[]),el.value.trim()];const updated=custom.map(x=>x.id===custEditId?{...x,label:custEditLabel,emoji:custEditEmoji,subs:ns}:x);if(isExp)persist({customExpenseCategories:updated});else persist({customIncomeCategories:updated});el.value=""},style:{padding:"6px 12px",background:c.ac,border:"none",borderRadius:8,fontSize:11,fontFamily:'var(--nf)',color:(c.onAc||"#0a0a0a"),fontWeight:600,cursor:"pointer"},children:"Add"}),
                    ]}),
                  ]}),
                  o("div",{className:"g g2",style:{gap:8,marginTop:8},children:[
                    t("button",{onClick:()=>sCustEditId(null),className:"act95 trt",style:{padding:"8px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,fontSize:12,color:c.tx},children:"Cancel"}),
                    t("button",{onClick:saveCustEdit,className:"act95 trt",style:{padding:"8px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:9,fontSize:12,fontWeight:600,border:"none"},children:"Save"}),
                  ]}),
                ]})
              )
              :o("div",{className:"f ia",style:{gap:10,padding:"12px 16px"},children:[
                t("span",{style:{fontSize:18,flexShrink:0},children:ov.emoji||cat.emoji}),
                o("div",{className:"f1 minw0",children:[
                  t("div",{style:{fontSize:14,fontWeight:500},children:ov.label||cat.label}),
                  !isBuiltin&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.ac,letterSpacing:.5},children:"CUSTOM"}),
                ]}),
                !reorderMode&&isExp&&(()=>{const cnw=categoryOverrides[cat.id]?.needWant||DEFAULT_NW[cat.id]||"want";const col=NW_META[cnw].color;return t("button",{onClick:()=>{const next=cnw==="need"?"want":"need";persist({categoryOverrides:{...categoryOverrides,[cat.id]:{...(categoryOverrides[cat.id]||{}),needWant:next}}})},style:{padding:"3px 8px",background:col+"25",border:`1px solid ${col}60`,borderRadius:999,fontSize:10,fontFamily:'var(--nf)',color:col,flexShrink:0,letterSpacing:.3,cursor:"pointer"},children:cnw==="need"?"🧷 Need":"✨ Want"})})(),
                !reorderMode&&onQuickProfile&&t("button",{onClick:()=>onQuickProfile({type:isExp?"expense":"income",category:cat.id,merchant:ov.label||cat.label}),title:"Add to quick expense",className:"act90 trt",style:{width:30,height:30,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0,cursor:"pointer"},children:"⚡"}),
                !reorderMode&&t("button",{onClick:()=>isBuiltin?startEdit(cat):startCustEdit(cat),style:{width:30,height:30,borderRadius:8,background:c.sf2,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",color:c.td,flexShrink:0},children:t(Pencil,{size:13})}),
                !reorderMode&&t("button",{onClick:()=>sDelId((isBuiltin?"bi:":"cu:")+cat.id),style:{width:30,height:30,borderRadius:8,background:"transparent",border:"none",display:"flex",alignItems:"center",justifyContent:"center",color:c.tm,flexShrink:0},children:t(X,{size:14})}),
                reorderMode&&t("div",{"data-grip":i,style:{padding:"0 4px",color:c.ac,cursor:"grab",display:"flex",alignItems:"center",userSelect:"none",touchAction:"none"},children:t(GripV,{size:18})}),
              ]})
            });
          })
        }),
        hiddenBI.length>0&&o("div",{style:{marginBottom:16},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8},children:"HIDDEN ("+hiddenBI.length+")"}),
          t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflow:"hidden"},children:hiddenBI.map((cat,i)=>o("div",{key:cat.id,className:"f ia",style:{gap:12,padding:"12px 16px",opacity:.55,borderBottom:i===hiddenBI.length-1?"none":`1px solid ${c.brs}`},children:[
            t("span",{style:{fontSize:18},children:cat.emoji}),
            t("div",{className:"f1",children:t("div",{style:{fontSize:14},children:cat.label})}),
            t("button",{onClick:()=>restoreBuiltIn(cat.id),style:{padding:"4px 10px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,fontSize:11,color:c.td,fontFamily:'var(--nf)'},children:"RESTORE"}),
          ]}))})
        ]}),
      ]});
    })(),
    delId&&t(CSht,{onClose:()=>sDelId(null),title:delId.startsWith("bi:")?"Hide category?":"Delete category?",subtitle:delId.startsWith("bi:")?"Category hidden from expense forms. Tap RESTORE to bring it back.":"Existing expenses with this category keep their label.",onConfirm:()=>delId.startsWith("bi:")?hideBuiltIn(delId.slice(3)):delCustom(delId.slice(3)),confirmLabel:delId.startsWith("bi:")?"Hide":"Delete"}),
  ]});
}

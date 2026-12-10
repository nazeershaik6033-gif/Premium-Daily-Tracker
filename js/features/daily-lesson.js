// === DAILY MONEY LESSON ===
const LESSON_CATS={basics:{l:"Basics",col:"#7FDBFF"},saving:{l:"Saving",col:"#A8E6CF"},investing:{l:"Investing",col:"#DBFF4D"},credit:{l:"Credit & Debt",col:"#FF8C5A"},mindset:{l:"Mindset",col:"#E08CFF"},habits:{l:"Habits",col:"#FFD56B"}};
function DailyLesson({data,persist,onClose}){
  const[tab,sTab]=useState("standard");
  const todayIdx=lessonIdxOfDay();
  const[idx,sIdx]=useState(todayIdx);
  const[,bump]=useState(0);
  const L=LESSONS[idx],cat=LESSON_CATS[L.cat]||LESSON_CATS.basics,isToday=idx===todayIdx;
  useEffect(()=>{if(tab==="standard"){markLessonRead(L.id);bump(x=>x+1)}},[idx,tab]);
  const readCount=lessonsRead().length;
  const nav=(dir)=>sIdx(i=>(i+dir+LESSONS.length)%LESSONS.length);

  // The two tabs keep entirely separate favourites: Standard stars lessons into
  // data.favLessons, My Quotes stars your own writing via each quote's own `fav`
  // flag. Nothing crosses over.
  const favs=favLessonsOf(data);
  const quotes=myQuotesOf(data);
  const[favOpen,sFavOpen]=useState(null);
  const snapOf=(item)=>({id:item.id,source:"standard",emoji:item.emoji||"📖",title:item.title,body:item.body,takeaway:item.takeaway,quote:item.quote||null,author:item.author||null,cat:item.cat||null});
  const onToggleFav=(item)=>persist({favLessons:toggleFavLessonIn(favs,snapOf(item))});
  const favBtn=(item)=>{const on=favs.some(f=>f.id===item.id);return t("button",{onClick:()=>onToggleFav(item),"aria-label":on?"Remove from favourites":"Add to favourites",style:{background:"transparent",border:"none",padding:2,display:"flex",flexShrink:0,cursor:"pointer",color:on?c.gd:c.tm},children:t(Star,{size:16,color:on?c.gd:c.tm,fill:on?c.gd:"none"})})};

  // One-time fold-in of the retired device-local favourites store. Starred
  // Standard lessons keep their snapshot; anything starred from the old Trending
  // tab becomes an editable quote, so removing that tab loses nothing.
  useEffect(()=>{
    try{if(localStorage.getItem(FAV_MIGRATED_KEY))return}catch{return}
    const legacy=legacyFavLessons();
    const done=()=>{try{localStorage.setItem(FAV_MIGRATED_KEY,"1")}catch{}};
    if(!legacy.length){done();return}
    const isStd=f=>f.source==="standard"||(!f.source&&!!f.cat);
    const haveFav=new Set(favs.map(f=>f.id));
    const addFavs=legacy.filter(f=>isStd(f)&&f.id&&!haveFav.has(f.id));
    const haveQ=new Set(quotes.map(q=>q.fromId).filter(Boolean));
    const addQs=legacy.filter(f=>!isStd(f)&&f.id&&!haveQ.has(f.id)).map(f=>({
      ...newQuote([f.body,f.takeaway?"Takeaway: "+f.takeaway:""].filter(Boolean).join("\n\n"),f.title),
      fav:true,fromId:f.id,createdAt:f.favoritedAt||Date.now(),
    }));
    if(addFavs.length||addQs.length)persist({favLessons:[...addFavs,...favs],myQuotes:[...addQs,...quotes]});
    done();
  },[]);

  // --- My Quotes ---
  const[qOpen,sQOpen]=useState(null);   // quote being read full-screen
  const[qEdit,sQEdit]=useState(null);   // draft in the add/edit sheet
  const[qArm,sQArm]=useState(false);    // delete needs a second tap
  const[qq,sQq]=useState("");           // search box
  useEffect(()=>{sQArm(false)},[qOpen]);
  const saveQuote=(q)=>{const clean={...q,text:String(q.text||"").trim(),author:String(q.author||"").trim(),updatedAt:Date.now()};delete clean.isNew;
    persist({myQuotes:quotes.some(x=>x.id===clean.id)?quotes.map(x=>x.id===clean.id?clean:x):[clean,...quotes]});return clean};
  const delQuote=(id)=>persist({myQuotes:quotes.filter(x=>x.id!==id)});
  const toggleQFav=(id)=>persist({myQuotes:quotes.map(x=>x.id===id?{...x,fav:!x.fav}:x)});
  const qFavs=quotes.filter(q=>q.fav);
  const needle=qq.trim().toLowerCase();
  const shown=needle?quotes.filter(q=>(q.text+" "+(q.author||"")).toLowerCase().includes(needle)):quotes;

  const starBtn=(q)=>t("button",{onClick:e=>{e.stopPropagation();toggleQFav(q.id)},"aria-label":q.fav?"Remove from favourites":"Add to favourites",style:{background:"transparent",border:"none",padding:2,marginTop:1,display:"flex",flexShrink:0,cursor:"pointer"},children:t(Star,{size:15,color:q.fav?c.gd:c.tm,fill:q.fav?c.gd:"none"})});
  const qRow=(q,i)=>o("div",{key:q.id,onClick:()=>sQOpen(q),className:"act99 trt f",style:{gap:10,alignItems:"flex-start",padding:"12px 0",borderTop:i?`1px solid ${c.brs}`:"none",cursor:"pointer"},children:[
    starBtn(q),
    o("div",{className:"minw0 f1",children:[
      t("div",{style:{fontSize:13,color:c.tx,lineHeight:1.5,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"},children:`“${q.text}”`}),
      q.author&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.gd,letterSpacing:1,marginTop:5},children:"— "+q.author.toUpperCase()}),
    ]}),
  ]});
  const lbl=(s)=>t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:s});
  const fieldSt={width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'};

  const TABS=[{id:"standard",l:"Standard"},{id:"quotes",l:"My Quotes"}];
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:t("em",{children:"Daily money lesson"}),onBack:onClose}),
    o("div",{className:"f ia",style:{gap:4,background:c.sfg,borderRadius:10,padding:3,border:`1px solid ${c.brs}`,marginTop:8,marginBottom:14},children:TABS.map(tb=>t("button",{key:tb.id,onClick:()=>sTab(tb.id),className:"act95 tr f1",style:{padding:"8px 0",background:tab===tb.id?c.ac:"transparent",color:tab===tb.id?(c.onAc||"#0a0a0a"):c.td,borderRadius:8,fontSize:12,fontFamily:'var(--nf)',fontWeight:tab===tb.id?700:400,border:"none"},children:tb.l}))}),
    tab==="standard"?o(Fragment,{children:[
      o("div",{className:"f ia jb",style:{marginBottom:10},children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:isToday?c.ac:c.tm,letterSpacing:1},children:isToday?"TODAY'S LESSON":`LESSON ${idx+1} OF ${LESSONS.length}`}),
        !isToday&&t("button",{onClick:()=>sIdx(todayIdx),style:{background:"transparent",border:"none",color:c.ac,fontSize:11,fontFamily:'var(--nf)',letterSpacing:.5,cursor:"pointer"},children:"↺ BACK TO TODAY"}),
      ]}),
      o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,borderLeft:`3px solid ${cat.col}`,padding:"18px 18px 16px"},children:[
        o("div",{className:"f ia jb",style:{marginBottom:12},children:[
          t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:1,padding:"3px 10px",borderRadius:999,background:cat.col+"1c",color:cat.col,border:`1px solid ${cat.col}40`},children:cat.l.toUpperCase()}),
          o("div",{className:"f ia",style:{gap:10,flexShrink:0},children:[
            lessonsRead().includes(L.id)&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.mt,letterSpacing:.5},children:"✓ READ"}),
            favBtn(L),
          ]}),
        ]}),
        o("div",{className:"f ia",style:{gap:10,marginBottom:10},children:[
          t("span",{style:{fontSize:28,flexShrink:0},children:L.emoji}),
          t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:19,color:c.tx,lineHeight:1.25},children:L.title}),
        ]}),
        t("div",{style:{fontSize:13.5,color:c.td,lineHeight:1.65},children:L.body}),
        o("div",{style:{marginTop:14,padding:"12px 14px",background:cat.col+"10",border:`1px solid ${cat.col}30`,borderRadius:12},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:cat.col,letterSpacing:1,marginBottom:4},children:"TAKEAWAY"}),
          t("div",{style:{fontSize:13,color:c.tx,fontWeight:500,lineHeight:1.5},children:L.takeaway}),
        ]}),
        L.quote&&o("div",{style:{marginTop:14,paddingLeft:12,borderLeft:`2px solid ${c.gd}`},children:[
          t("div",{style:{fontFamily:c.hf,fontSize:13,color:c.tx,fontStyle:"italic",lineHeight:1.5},children:`“${L.quote}”`}),
          L.author&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.gd,letterSpacing:1,marginTop:6},children:"— "+L.author.toUpperCase()}),
        ]}),
      ]}),
      o("div",{className:"g g2",style:{gap:8,marginTop:12},children:[
        t("button",{onClick:()=>nav(-1),className:"act95 tr",style:{padding:"12px 0",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13,fontWeight:500},children:"← Previous"}),
        t("button",{onClick:()=>nav(1),className:"act95 tr",style:{padding:"12px 0",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13,fontWeight:500},children:"Next →"}),
      ]}),
      o("div",{style:{marginTop:14,textAlign:"center",fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:.5},children:[`${Math.min(readCount,LESSONS.length)} of ${LESSONS.length} lessons read`]}),
      t("div",{style:{marginTop:4,height:4,background:c.sf2,borderRadius:99,overflow:"hidden"},children:t("div",{style:{height:"100%",width:`${Math.min(100,(readCount/LESSONS.length)*100)}%`,background:c.ac,borderRadius:99}})}),
      t(Collapsible,{title:"LESSON FAVOURITES",badge:favs.length>0?t(Pl,{col:c.gd,children:favs.length}):null,defaultOpen:false,children:
        favs.length===0
          ?t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",padding:"16px 0"},children:"Tap the star on any lesson to save it here."})
          :o("div",{style:{display:"flex",flexDirection:"column"},children:favs.map((f,i)=>o("div",{key:f.id,onClick:()=>sFavOpen(f),className:"act99 trt f ia jb",style:{padding:"10px 0",borderTop:i?`1px solid ${c.brs}`:"none",cursor:"pointer"},children:[
            o("div",{className:"f ia minw0",style:{gap:10},children:[
              t("span",{style:{fontSize:18,flexShrink:0},children:f.emoji}),
              t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:f.title}),
            ]}),
            t("button",{onClick:e=>{e.stopPropagation();persist({favLessons:toggleFavLessonIn(favs,f)})},"aria-label":"Remove from favourites",title:"Remove from favourites",style:{background:"transparent",border:"none",padding:4,display:"flex",flexShrink:0,color:c.tm,cursor:"pointer"},children:t(X,{size:15,color:c.tm})}),
          ]}))}),
      }),
    ]}):o(Fragment,{children:[
      o("div",{className:"f ia jb",style:{marginBottom:12},children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:quotes.length?`MY QUOTES · ${quotes.length}`:"MY QUOTES"}),
        o("button",{onClick:()=>sQEdit({id:"q_"+uid(),text:"",author:"",fav:false,createdAt:Date.now(),isNew:true}),className:"act95 tr f ia",style:{gap:5,padding:"7px 13px",background:c.ac,border:"none",borderRadius:999,color:(c.onAc||"#0a0a0a"),fontFamily:'var(--nf)',fontSize:10.5,fontWeight:700,letterSpacing:.5,cursor:"pointer"},children:[t(Plus,{size:13,color:"#0a0a0a"}),"ADD QUOTE"]}),
      ]}),
      quotes.length>5&&t("input",{value:qq,onChange:e=>sQq(e.target.value),placeholder:"Search your quotes…",style:{...fieldSt,background:c.sfg,fontSize:13,marginBottom:12}}),
      qFavs.length>0&&t(Collapsible,{title:"QUOTE FAVOURITES",badge:t(Pl,{col:c.gd,children:qFavs.length}),defaultOpen:true,children:
        o("div",{style:{display:"flex",flexDirection:"column",marginTop:-12},children:qFavs.map((q,i)=>qRow(q,i))}),
      }),
      quotes.length===0
        ?o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:"40px 24px",textAlign:"center"},children:[
            t("div",{style:{fontSize:34,marginBottom:12},children:"🖋️"}),
            t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:17,color:c.tx,marginBottom:8},children:"No quotes yet"}),
            t("div",{style:{fontSize:12.5,color:c.tm,lineHeight:1.65},children:"Save the lines that stick with you — a money rule, a mantra, something a friend said. Write as much as you like and add who said it."}),
          ]})
        :o("div",{style:{marginTop:qFavs.length?16:0,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:"6px 18px 14px"},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,paddingTop:12},children:needle?`${shown.length} MATCH${shown.length===1?"":"ES"}`:"ALL QUOTES"}),
            shown.length===0
              ?t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",padding:"20px 0"},children:"Nothing matches that search."})
              :o("div",{style:{display:"flex",flexDirection:"column",marginTop:2},children:shown.map((q,i)=>qRow(q,i))}),
          ]}),
    ]}),

    favOpen&&t(Sht,{onClose:()=>sFavOpen(null),footer:t("button",{onClick:()=>{persist({favLessons:toggleFavLessonIn(favs,favOpen)});sFavOpen(null)},className:"w100 act98 tr f ia jc",style:{gap:8,padding:"13px 0",background:c.co,color:"#0a0a0a",border:"none",borderRadius:12,fontSize:14,fontWeight:600},children:[t(X,{size:15,color:"#0a0a0a"}),"Remove from Favourites"]}),children:o(Fragment,{children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:1,padding:"3px 10px",borderRadius:999,background:c.gd+"1c",color:c.gd,border:`1px solid ${c.gd}40`,display:"inline-block",marginBottom:12},children:"FAVOURITE"}),
      o("div",{className:"f ia",style:{gap:10,marginBottom:10},children:[
        t("span",{style:{fontSize:28,flexShrink:0},children:favOpen.emoji}),
        t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:19,color:c.tx,lineHeight:1.25},children:favOpen.title}),
      ]}),
      t("div",{style:{fontSize:13.5,color:c.td,lineHeight:1.65},children:favOpen.body}),
      favOpen.takeaway&&o("div",{style:{marginTop:14,padding:"12px 14px",background:c.gd+"10",border:`1px solid ${c.gd}30`,borderRadius:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.gd,letterSpacing:1,marginBottom:4},children:"TAKEAWAY"}),
        t("div",{style:{fontSize:13,color:c.tx,fontWeight:500,lineHeight:1.5},children:favOpen.takeaway}),
      ]}),
      favOpen.quote&&o("div",{style:{marginTop:14,paddingLeft:12,borderLeft:`2px solid ${c.gd}`},children:[
        t("div",{style:{fontFamily:c.hf,fontSize:13,color:c.tx,fontStyle:"italic",lineHeight:1.5},children:`“${favOpen.quote}”`}),
        favOpen.author&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.gd,letterSpacing:1,marginTop:6},children:"— "+favOpen.author.toUpperCase()}),
      ]}),
    ]})}),

    qOpen&&t(Sht,{onClose:()=>sQOpen(null),footer:o("div",{className:"g g2",style:{gap:8},children:[
      o("button",{onClick:()=>{sQEdit({...qOpen,isNew:false});sQOpen(null)},className:"act95 tr f ia jc",style:{gap:7,padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14,fontWeight:500},children:[t(Pencil,{size:15,color:c.tx}),"Edit"]}),
      o("button",{onClick:()=>{if(!qArm){sQArm(true);return}delQuote(qOpen.id);sQOpen(null)},className:"act95 tr f ia jc",style:{gap:7,padding:"13px 0",background:qArm?c.co:c.sf2,border:qArm?"none":`1px solid ${c.brs}`,borderRadius:12,color:qArm?"#0a0a0a":c.co,fontSize:14,fontWeight:qArm?600:500},children:[t(Trash2,{size:15,color:qArm?"#0a0a0a":c.co}),qArm?"Tap again":"Delete"]}),
    ]}),children:o(Fragment,{children:[
      o("div",{className:"f ia jb",style:{marginBottom:14},children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:1,padding:"3px 10px",borderRadius:999,background:c.gd+"1c",color:c.gd,border:`1px solid ${c.gd}40`},children:qOpen.fav?"FAVOURITE":"MY QUOTE"}),
        o("div",{className:"f ia",style:{gap:14,flexShrink:0},children:[
          t("button",{onClick:()=>{cpTxt(qOpen.text+(qOpen.author?"\n— "+qOpen.author:""))},style:{background:"transparent",border:"none",color:c.tm,fontFamily:'var(--nf)',fontSize:10,letterSpacing:1,cursor:"pointer",padding:0},children:"⧉ COPY"}),
          t("button",{onClick:()=>{toggleQFav(qOpen.id);sQOpen(q=>({...q,fav:!q.fav}))},"aria-label":qOpen.fav?"Remove from favourites":"Add to favourites",style:{background:"transparent",border:"none",padding:2,display:"flex",cursor:"pointer"},children:t(Star,{size:17,color:qOpen.fav?c.gd:c.tm,fill:qOpen.fav?c.gd:"none"})}),
        ]}),
      ]}),
      t("div",{style:{paddingLeft:14,borderLeft:`2px solid ${c.gd}`,fontFamily:c.hf,fontSize:16,color:c.tx,fontStyle:"italic",lineHeight:1.6,whiteSpace:"pre-wrap",wordBreak:"break-word"},children:`“${qOpen.text}”`}),
      qOpen.author&&t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.gd,letterSpacing:1.2,marginTop:14,paddingLeft:14},children:"— "+qOpen.author.toUpperCase()}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.5,marginTop:18},children:`${qOpen.text.length} characters · added ${new Date(qOpen.createdAt||Date.now()).toLocaleDateString()}`}),
    ]})}),

    qEdit&&(()=>{const canSave=qEdit.text.trim().length>0;return t(Sht,{onClose:()=>sQEdit(null),footer:o("div",{className:"g g2",style:{gap:8},children:[
      t("button",{onClick:()=>sQEdit(null),className:"act95 tr",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14,fontWeight:500},children:"Cancel"}),
      t("button",{disabled:!canSave,onClick:()=>{const saved=saveQuote(qEdit);sQEdit(null);if(!qEdit.isNew)sQOpen(saved)},className:"act95 tr",style:{padding:"13px 0",background:canSave?c.ac:c.sf2,border:"none",borderRadius:12,color:canSave?(c.onAc||"#0a0a0a"):c.tm,fontSize:14,fontWeight:600},children:qEdit.isNew?"Add quote":"Save changes"}),
    ]}),children:o(Fragment,{children:[
      t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:19,color:c.tx,marginBottom:16},children:qEdit.isNew?"New quote":"Edit quote"}),
      lbl("QUOTE"),
      t("textarea",{value:qEdit.text,onChange:e=>sQEdit(q=>({...q,text:e.target.value})),placeholder:"Write it out in full — there's no length limit…",rows:9,autoFocus:qEdit.isNew,style:{...fieldSt,resize:"vertical",lineHeight:1.6,minHeight:140}}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.5,marginTop:6,marginBottom:16,textAlign:"right"},children:`${qEdit.text.length} character${qEdit.text.length===1?"":"s"} · no limit`}),
      lbl("AUTHOR (OPTIONAL)"),
      t("input",{value:qEdit.author,onChange:e=>sQEdit(q=>({...q,author:e.target.value})),placeholder:"Who said it?",style:fieldSt}),
    ]})})})(),
  ]})
}


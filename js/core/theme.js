// === THEME ===
// CRED-2020 (Fabrik) — luxury dark, gradient depth, champagne gold + jewel tones, Cirka-style serif
const darkC={bg:"#1B1B1D",bgg:"#1B1B1D",sf:"#242427",sfg:"#242427",sf2:"#2C2C30",sf3:"#34343A",br:"#3A3A40",brs:"#303036",tx:"#F4F4F6",td:"#9B9BA2",tm:"#8C8C92",ac:"#FFFFFF",gd:"#FFD66B",cr:"#FF9E7A",co:"#FF5A6E",ro:"#FF4D63",mt:"#2FC59B",sk:"#4D7BF0",lv:"#9B8CFF",cu:"#C99064",hf:"'Space Grotesk','Geist',-apple-system,system-ui,sans-serif",dk:true};
const lightC={bg:"#EDEAE2",bgg:"#EDEAE2",sf:"#FDFCFA",sfg:"#FDFCFA",sf2:"#F4F1EB",sf3:"#E9E5DC",br:"#DCD7CB",brs:"#E7E3D9",tx:"#1A1814",td:"#4A4640",tm:"#76726D",ac:"#1A7A2E",gd:"#8B6A14",cr:"#7A4020",co:"#CC4400",ro:"#CC2020",mt:"#156830",sk:"#0E5FA0",lv:"#5E2EA0",cu:"#8A5A2E",hf:"'Instrument Serif','Times New Roman',serif",dk:false};
const navyC={bg:"#0F1117",bgg:"#0F1117",sf:"#1A1E2E",sfg:"#1A1E2E",sf2:"#232840",sf3:"#2D3354",br:"#2E3555",brs:"#262B45",tx:"#F1F5F9",td:"#94A3B8",tm:"#7B899C",ac:"#6366F1",gd:"#F59E0B",cr:"#FB7185",co:"#F97316",ro:"#EF4444",mt:"#10B981",sk:"#38BDF8",lv:"#A78BFA",cu:"#D8956A",hf:"'Instrument Serif','Times New Roman',serif",dk:true};
// IPO — near-black canvas, electric blue primary, orange nav/highlight; sampled from the IPO app reference.
const snowC={bg:"#0B0A0C",bgg:"#0B0A0C",sf:"#191919",sfg:"#191919",sf2:"#222222",sf3:"#2C2C2E",br:"#3A3A3D",brs:"#2A2A2C",tx:"#F5F5F7",td:"#B4B4BA",tm:"#85858C",ac:"#3A7DFE",gd:"#2DD4BF",cr:"#5EEAD4",co:"#F0392D",ro:"#F0392D",mt:"#3EA342",sk:"#1B8AF0",lv:"#9B8CFF",cu:"#2DD4BF",hf:"'Inter','SF Pro Display',-apple-system,system-ui,sans-serif",dk:true};
// Warm paper tone with a classic ledger serif and a brass accent.
const parchmentC={bg:"#E8DFC8",bgg:"#E8DFC8",sf:"#F7F1E1",sfg:"#F7F1E1",sf2:"#EFE6D0",sf3:"#E4D8BC",br:"#C9B98F",brs:"#DCCEA9",tx:"#2B2113",td:"#5C4E33",tm:"#796B4D",ac:"#8B5E1F",gd:"#A47C1B",cr:"#7A4A20",co:"#A83A1C",ro:"#8F2A1A",mt:"#3F6B3A",sk:"#3E6E8E",lv:"#6B4E8E",cu:"#8A5A2E",hf:"'Georgia','Times New Roman',serif",dk:false};
// Cool charcoal-grey dark theme -- distinct from "dark" (near-black) and "navy" (blue-black).
const slateC={bg:"#1E2328",bgg:"#1E2328",sf:"#262C33",sfg:"#262C33",sf2:"#2E353D",sf3:"#383F48",br:"#454D57",brs:"#3A414A",tx:"#F2F4F6",td:"#A7AFB8",tm:"#8E959D",ac:"#38BDF8",gd:"#F0B429",cr:"#FB923C",co:"#F87171",ro:"#EF4444",mt:"#34D399",sk:"#38BDF8",lv:"#A78BFA",cu:"#94A3B8",hf:"'Space Grotesk','Geist',-apple-system,system-ui,sans-serif",dk:true};
// Studio — bright retail-catalogue look: pure white page, flat white cards with a hairline grey
// border, #F5F5F7 info panels, near-black text, grey secondary text, blue links, system SF font.
const studioC={bg:"#FFFFFF",bgg:"#FFFFFF",sf:"#FFFFFF",sfg:"#FFFFFF",sf2:"#F5F5F7",sf3:"#E8E8ED",br:"#D2D2D7",brs:"#D2D2D7",tx:"#1D1D1F",td:"#6E6E73",tm:"#747478",ac:"#0071E3",gd:"#B25000",cr:"#BF4800",co:"#E30000",ro:"#D70015",mt:"#248A3D",sk:"#0066CC",lv:"#8944AB",cu:"#1D1D1F",hf:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter',system-ui,sans-serif",dk:false,flat:true,onAc:"#FFFFFF"};
// Studio Dark — the same flat, hairline, SF look in Apple's dark palette: true-black page, #1C1C1E
// grouped cards, #2C2C2E fills, system blue/green/red/orange, white primary nav button.
const studioDarkC={bg:"#000000",bgg:"#000000",sf:"#1C1C1E",sfg:"#1C1C1E",sf2:"#2C2C2E",sf3:"#3A3A3C",br:"#48484A",brs:"#38383A",tx:"#F5F5F7",td:"#AEAEB2",tm:"#8E8E93",ac:"#0A84FF",gd:"#FF9F0A",cr:"#FF9F0A",co:"#FF453A",ro:"#FF453A",mt:"#30D158",sk:"#0A84FF",lv:"#BF5AF2",cu:"#F5F5F7",hf:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter',system-ui,sans-serif",dk:true,flat:true,onAc:"#FFFFFF"};
// Aurora (docs/aurora-spec.md) — soft glass: misty page, white/midnight panels, one blue
// action colour, and a violet gradient kept for each screen's hero number, Add and AI.
// g1-g3: hero gradient (white text >= 4.6:1 at every stop); fab1-fab2: the Add button.
const AUR_G={g1:"#4F66E8",g2:"#6A52E6",g3:"#A84AD2",fab1:"#8E4BE8",fab2:"#C2338F",aurora:true};
const auroraC={bg:"#EEF1F8",bgg:"#EEF1F8",sf:"#FFFFFF",sfg:"#FFFFFF",sf2:"#F3F5FA",sf3:"#E6EAF3",br:"#D9DFEC",brs:"#E6EAF3",tx:"#0F1324",td:"#4A5272",tm:"#626A88",ac:"#3F6FE0",gd:"#9A5B00",cr:"#B4387A",co:"#D93A43",ro:"#D93A43",mt:"#11834A",sk:"#2F6FD6",lv:"#6A52E6",cu:"#FFFFFF",hf:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter',system-ui,sans-serif",dk:false,onAc:"#FFFFFF",...AUR_G};
const auroraDarkC={bg:"#0B0D1A",bgg:"#0B0D1A",sf:"#161A2E",sfg:"#161A2E",sf2:"#1E2340",sf3:"#272D4E",br:"#2C3354",brs:"#232846",tx:"#F2F4FB",td:"#AEB5CF",tm:"#8E96B4",ac:"#7FA2FF",gd:"#FFB547",cr:"#FF9EC8",co:"#FF7A80",ro:"#FF7A80",mt:"#4ADE94",sk:"#7FB2FF",lv:"#B9A8FF",cu:"#FFFFFF",hf:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter',system-ui,sans-serif",dk:true,onAc:"#0B0D1A",...AUR_G};
const THEMES={aurora:auroraC,auroraDark:auroraDarkC,dark:darkC,navy:navyC,slate:slateC,light:lightC,snow:snowC,parchment:parchmentC,studio:studioC,studioDark:studioDarkC};
let c={...auroraDarkC};
// Switch the live palette. Keys only some themes have (Aurora's gradient, Studio's flat)
// are cleared first, so switching back to an older theme doesn't keep them.
const setPalette=nc=>{for(const k of ["g1","g2","g3","fab1","fab2","aurora","flat","onAc"])delete c[k];Object.assign(c,nc)};

// Pick black or white text for whatever sits on top of `hex`, by WCAG relative
// luminance. The nav accent (c.cu) is a mid-tone copper that differs per theme,
// so the FAB glyph colour has to be derived, not hardcoded.
const _lum=(hex)=>{const h=String(hex||"").replace("#","");if(h.length!==6)return 0;const ch=[0,2,4].map(i=>{const v=parseInt(h.substr(i,2),16)/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*ch[0]+0.7152*ch[1]+0.0722*ch[2]};
const fgOn=(hex)=>{const L=_lum(hex);return (L+0.05)/0.05 > 1.05/(L+0.05) ? "#14110E" : "#FFFFFF"};

// Push the bottom-nav palette into CSS custom properties. The nav's :active,
// ripple and FAB-ring styles live in CSS, so they can't read the JS `c` object
// directly — these vars are the bridge that keeps the bar theme-reactive.
const paintNavVars=(nc,name)=>{const r=document.documentElement.style;
  r.setProperty("--nb-bg",nc.sfg);
  r.setProperty("--nb-br",nc.brs);
  r.setProperty("--nb-ac",nc.cu);
  // Form focus ring for sheets (CSS can't read the JS palette either).
  r.setProperty("--fx-ac",nc.ac);r.setProperty("--fx-ring",nc.ac+(nc.dk?"40":"2E"));r.setProperty("--fx-bg",nc.sfg);
  r.setProperty("--nb-off",nc.td);
  r.setProperty("--nb-fabfg",fgOn(nc.cu));
  r.setProperty("--nb-glow",nc.cu+(nc.dk?"66":"4D"));
  r.setProperty("--nb-scrim",nc.dk?"rgba(0,0,0,.45)":"rgba(26,24,20,.28)");
  // Floating pill: translucent surface colour so the page shows through the blur.
  const sf=String(nc.sfg||"");
  r.setProperty("--nb-glass",/^#[0-9a-f]{6}$/i.test(sf)?sf+(nc.dk?"B8":"C4"):sf);
  r.setProperty("--nb-rim",nc.dk?"rgba(255,255,255,.09)":"rgba(0,0,0,.07)");
  r.setProperty("--nb-hl",nc.dk?"rgba(255,255,255,.11)":"rgba(0,0,0,.065)");
  if(nc.aurora){r.setProperty("--nb-glass","rgba(20,23,43,.94)");r.setProperty("--nb-rim","rgba(255,255,255,.08)");r.setProperty("--nb-hl","rgba(255,255,255,.10)");r.setProperty("--nb-off","#9AA3C7");r.setProperty("--nb-ac","#FFFFFF");r.setProperty("--nb-bg","#14172B");r.setProperty("--nb-fabfg","#FFFFFF");r.setProperty("--nb-glow","rgba(194,51,143,.55)");r.setProperty("--nb-sh","0 14px 34px rgba(11,13,26,.38),0 2px 8px rgba(11,13,26,.22)");return}
  r.setProperty("--nb-sh",nc.dk?"0 12px 32px rgba(0,0,0,.45),0 2px 8px rgba(0,0,0,.25)":"0 12px 30px rgba(92,80,58,.20),0 2px 8px rgba(92,80,58,.10)");
};
// === LAYOUT TOKENS ===
// One content width and one card radius for the whole app. The app previously
// hardcoded maxWidth:AW in 7 places and used 8 different card radii.
let AW=560;            // max content width — widened in landscape, see computeAW()
const AW_PORTRAIT=560;
// In landscape, let content use more of the width instead of sitting in a
// narrow phone-width column with empty space on both sides. ~72% of the
// landscape width reads well without stretching cards into unreadable
// full-bleed rows; floored at the portrait width and capped so it's never
// wider than the viewport nor absurdly wide on a large desktop window.
const computeAW=(w,h)=>{
  if(w<=h)return AW_PORTRAIT;
  return Math.max(AW_PORTRAIT,Math.min(1100,Math.round(w*0.72),w-32));
};
const R=18;            // card radius
const GUT=12;          // side gutter: cards inset this much from the screen edge
// One card recipe: no border, a single soft elevation. Cards are figure, the
// page is ground -- that separation is what the reference gets from white-on-grey.
const cardSh=()=>c.aurora?(c.dk?"0 1px 2px rgba(0,0,0,.35),0 10px 28px rgba(0,0,0,.28)":"0 1px 2px rgba(15,19,36,.05),0 8px 24px rgba(15,19,36,.07)"):c.flat?`0 0 0 1px ${c.brs}`:c.dk
  ? "0 1px 2px rgba(0,0,0,.30),0 8px 22px rgba(0,0,0,.24)"
  : "0 1px 2px rgba(92,80,58,.08),0 8px 22px rgba(92,80,58,.07)";
const cardSt=(extra)=>Object.assign({background:c.sfg,borderRadius:R,boxShadow:cardSh()},extra||{});
const F={se:"'Instrument Serif','Times New Roman',serif",dp:"'Fraunces','Instrument Serif',serif",sa:"'Geist',-apple-system,system-ui,sans-serif",mo:"'JetBrains Mono','SF Mono',ui-monospace,monospace"};
const FONT_OPT=[
  {id:'system',l:'SF Pro',f:"-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Inter',system-ui,sans-serif"},
  {id:'geist',l:'Geist',f:"'Geist',-apple-system,system-ui,sans-serif"},
  {id:'inter',l:'Inter',f:"'Inter',-apple-system,system-ui,sans-serif"},
  {id:'roboto',l:'Roboto',f:"'Roboto',sans-serif"},
  {id:'lato',l:'Lato',f:"'Lato',sans-serif"},
  {id:'helvetica',l:'Helvetica',f:"'Helvetica Neue',Helvetica,Arial,sans-serif"},
  {id:'fraunces',l:'Fraunces',f:"'Fraunces','Instrument Serif',serif"},
  {id:'instrument',l:'Instrument',f:"'Instrument Serif',Georgia,serif"},
  {id:'playfair',l:'Playfair',f:"'Playfair Display',Georgia,serif"},
  {id:'dm',l:'DM Serif',f:"'DM Serif Display',Georgia,serif"},
  {id:'georgia',l:'Georgia',f:"Georgia,'Times New Roman',serif"},
  {id:'mono',l:'JetBrains',f:"'JetBrains Mono','SF Mono',ui-monospace,monospace"},
  {id:'sfmono',l:'SF Mono',f:"'SF Mono',ui-monospace,monospace"},
  {id:'courier',l:'Courier',f:"'Courier New',Courier,monospace"},
];
const NUM_SZ=[14,16,18,20,24,28,32];
/* Fonts that only appear as choices in Settings → Text load on demand instead of on every open. */
const _FONT_LAZY={roboto:"Roboto:wght@400;500;700",lato:"Lato:wght@400;700",playfair:"Playfair+Display:wght@400;500;600",dm:"DM+Serif+Display"};
const _fontsAdded=new Set();
const _ensureFonts=ids=>{try{const fam=[...new Set(ids||[])].filter(id=>_FONT_LAZY[id]&&!_fontsAdded.has(id));if(!fam.length)return;fam.forEach(id=>_fontsAdded.add(id));const l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?"+fam.map(id=>"family="+_FONT_LAZY[id]).join("&")+"&display=swap";document.head.appendChild(l)}catch(e){}};
// Default matches what every number rendered with the old hardcoded F.mo constant
// looked like (JetBrains Mono, loaded app-wide via Google Fonts) -- so making the
// Number Font setting actually apply everywhere doesn't silently change anyone's
// current look the moment they update.
// Aurora: amounts use the text font with tabular digits unless a number font was really picked.
// Settings used to save the old default ('mono') on every save, so a 'mono' saved before the
// redesign (no `aur` mark) counts as the default, not as a choice.
const numFontId=d=>{const fp=d?.fontPrefs||{};return fp.numFont&&!(fp.numFont==='mono'&&!fp.aur)?fp.numFont:'system'};
const gNF=d=>{const id=numFontId(d);return id==='system'?gTF(d):(FONT_OPT.find(f=>f.id===id)||FONT_OPT[0]).f};
const gTF=d=>FONT_OPT.find(f=>f.id===(d?.fontPrefs?.txtFont||'system'))?.f||FONT_OPT[0].f;
const gNS=d=>d?.fontPrefs?.numSize||14;
// Labels always use the text font (Aurora: no monospace labels).
const gLF=d=>gTF(d);
// Number size also scales every amount in the app (softened so dense rows still fit); 14 = unchanged.
const gNSC=d=>Math.pow(gNS(d)/14,.6);
// Text size scale shared by the app shell and the sheets/pop-ups that render outside it.
// Text size is a percentage (80-140). Older saves stored "small" / "medium" / "large".
const FZ_MIN=80,FZ_MAX=140;
const fzPct=v=>{const n=typeof v==="number"?v:v==="small"?88:v==="large"?112:100;return Math.min(FZ_MAX,Math.max(FZ_MIN,Math.round(Number(n)||100)))};
const gFZ=d=>fzPct(d?.fontSize)/100;
// Keeps the font settings applying everywhere, including text built from variables and portal content: labels that
// were styled with the number font follow the text font, and (once a custom number font/size is chosen) bare numbers
// follow the number font and size. Runs on the nodes React touches, not on the whole tree.
const FX_NUM=/^[₹$€£+\-−]?\s?[\d,]+(\.\d+)?\s?(%|k|L|cr|\/day|\/mo)?$/i;
const FX_SKIP="input,textarea,select,svg,script,style,[contenteditable]";
function fxApply(el,root){
  if(!el||el.nodeType!==1||el.closest(FX_SKIP))return;
  const ds=document.documentElement.dataset,custNF=ds.fxNf==="1",custNS=ds.fxNs==="1";
  const own=el.style.fontFamily||"";
  const isNF=own.indexOf("var(--nf)")>-1,isLF=own.indexOf("var(--lf)")>-1;
  const txt=el.textContent||"",nD=(txt.match(/\d/g)||[]).length,nL=(txt.match(/[A-Za-z\u0900-\u0DFF]/g)||[]).length,dig=nD>0&&nL<=nD;
  if(isNF||isLF){
    if(el.dataset.fxo===undefined)el.dataset.fxo=isNF?"var(--nf)":"var(--lf)";
    const want=dig?"var(--nf)":"var(--lf)";
    if(own!==want)el.style.fontFamily=want;
  }else if(custNF&&el.children.length===0&&FX_NUM.test(txt.trim())&&!el.dataset.fxo){
    el.dataset.fxo="";el.style.fontFamily="var(--nf)";
  }
  const fam=el.style.fontFamily;
  const zoomable=custNS&&el.dataset.fxo!==undefined&&fam.indexOf("var(--nf)")>-1&&dig&&(el.getAttribute("style")||"").indexOf("--ns")<0&&!el.querySelector("[data-fxo]");
  if(zoomable){if(el.dataset.nz===undefined)el.dataset.nz=""}else if(el.dataset.nz!==undefined)delete el.dataset.nz;
}
function fxTree(node){
  if(!node)return;
  if(node.nodeType===3)node=node.parentElement;
  if(!node||node.nodeType!==1)return;
  const q='[style*="var(--nf)"],[style*="var(--lf)"],[data-fxo]';
  fxApply(node);node.querySelectorAll(q).forEach(e=>fxApply(e));
  if(document.documentElement.dataset.fxNf==="1")node.querySelectorAll("div,span,b,strong,td").forEach(e=>{if(e.children.length===0&&e.dataset.fxo===undefined)fxApply(e)});
  let p=node.parentElement;while(p&&p!==document.body){if(p.dataset&&p.dataset.nz!==undefined&&p.querySelector("[data-fxo]"))delete p.dataset.nz;p=p.parentElement}
}
function fxReset(){document.querySelectorAll("[data-fxo]").forEach(e=>{const o=e.dataset.fxo;if(o)e.style.fontFamily=o;else e.style.removeProperty("font-family");delete e.dataset.fxo;delete e.dataset.nz})}

const QQ=[
{q:"The stock market is a device for transferring money from the impatient to the patient.",a:"Warren Buffett"},
{q:"Risk comes from not knowing what you're doing.",a:"Warren Buffett"},
{q:"The big money is not in the buying and the selling, but in the waiting.",a:"Charlie Munger"},
{q:"Invert, always invert: turn a situation or problem upside down.",a:"Charlie Munger"},
{q:"The four most dangerous words in investing are: 'This time it's different.'",a:"Sir John Templeton"},
{q:"In investing, what is comfortable is rarely profitable.",a:"Robert Arnott"},
{q:"Know what you own, and know why you own it.",a:"Peter Lynch"},
{q:"It's not about timing the market. It's about time in the market.",a:"Ken Fisher"},
{q:"Price is what you pay. Value is what you get.",a:"Warren Buffett"},
{q:"The individual investor should act consistently as an investor and not as a speculator.",a:"Benjamin Graham"},
{q:"An investment in knowledge pays the best interest.",a:"Benjamin Franklin"},
{q:"Never invest in a business you can't understand.",a:"Warren Buffett"},
{q:"October: This is one of the peculiarly dangerous months to speculate in stocks. The others are July, January, September, April, November, May, March, June, December, August, and February.",a:"Mark Twain"},
{q:"Wall Street is the only place that people ride to in a Rolls-Royce to get advice from those who take the subway.",a:"Warren Buffett"},
{q:"Wealthy people invest first and spend what's left. Broke people spend first and invest what's left.",a:"Unknown"},
{q:"The most contrarian thing of all is not to oppose the crowd but to think for yourself.",a:"Peter Thiel"},
{q:"Money is a terrible master but an excellent servant.",a:"P. T. Barnum"},
{q:"A budget is telling your money where to go instead of wondering where it went.",a:"John C. Maxwell"},
{q:"Wealth is not about having a lot of money; it's about having a lot of options.",a:"Chris Rock"},
{q:"The chains of habit are too light to be felt until they are too heavy to be broken.",a:"Warren Buffett"},
{q:"Spend each day trying to be a little wiser than you were when you woke up.",a:"Charlie Munger"},
{q:"The most important investment you can make is in yourself.",a:"Warren Buffett"},
{q:"It is not the man who has too little, but the man who craves more, that is poor.",a:"Seneca"},
{q:"Real wealth is not about money. Real wealth is: not having to go to meetings, not having to spend time with jerks, not being locked into status games.",a:"Naval Ravikant"},
{q:"Money is only a tool. It will take you wherever you wish, but it will not replace you as the driver.",a:"Ayn Rand"},
{q:"Formal education will make you a living; self-education will make you a fortune.",a:"Jim Rohn"},
{q:"You must gain control over your money or the absence of it will forever control you.",a:"Dave Ramsey"},
{q:"The art of living easily as to money is to pitch your scale of living one degree below your means.",a:"Sir Henry Taylor"},
{q:"Wealth consists not in having great possessions, but in having few wants.",a:"Epictetus"},
{q:"Every time you borrow money, you're robbing your future self.",a:"Nathan W. Morris"},
{q:"Do not go where the path may lead; go instead where there is no path and leave a trail.",a:"Ralph Waldo Emerson"},
{q:"The price of anything is the amount of life you exchange for it.",a:"Henry David Thoreau"},
{q:"Wealth is the ability to fully experience life.",a:"Henry David Thoreau"},
{q:"It's not your salary that makes you rich, it's your spending habits.",a:"Charles A. Jaffe"},
{q:"An investor who has all the answers doesn't even understand the questions.",a:"Sir John Templeton"},
{q:"Bull markets are born on pessimism, grown on skepticism, mature on optimism, and die on euphoria.",a:"Sir John Templeton"},
{q:"Compound interest is the eighth wonder of the world. He who understands it, earns it; he who doesn't, pays it.",a:"Albert Einstein"},
{q:"I will tell you the secret to getting rich on Wall Street: be greedy when others are fearful, and fearful when others are greedy.",a:"Warren Buffett"},
{q:"Do not save what is left after spending, but spend what is left after saving.",a:"Warren Buffett"},
{q:"The secret of getting ahead is getting started.",a:"Mark Twain"},
{q:"All courses of action are risky, so prudence is not in avoiding danger but calculating risk and acting decisively.",a:"Niccolò Machiavelli"},
{q:"The goal isn't more money. The goal is living life on your own terms.",a:"Chris Brogan"},
{q:"Money grows on the tree of persistence.",a:"Japanese Proverb"},
{q:"A wise man should have money in his head, but not in his heart.",a:"Jonathan Swift"},
{q:"Beware of little expenses; a small leak will sink a great ship.",a:"Benjamin Franklin"},
{q:"How many millionaires do you know who have become wealthy by investing in savings accounts?",a:"Robert G. Allen"},
{q:"Annual income twenty pounds, annual expenditure nineteen six, result happiness. Annual income twenty pounds, annual expenditure twenty pounds ought and six, result misery.",a:"Charles Dickens"},
{q:"The habit of saving is itself an education; it fosters every virtue, teaches self-denial, cultivates the sense of order, trains to forethought.",a:"T. T. Munger"},
{q:"If you don't find a way to make money while you sleep, you will work until you die.",a:"Warren Buffett"},
{q:"Frugality includes all the other virtues.",a:"Cicero"},
{q:"Never spend your money before you have it.",a:"Thomas Jefferson"},
{q:"The more you learn, the more you earn.",a:"Warren Buffett"},
{q:"In the short run, the market is a voting machine. In the long run, it is a weighing machine.",a:"Benjamin Graham"},
{q:"Wide diversification is only required when investors do not understand what they are doing.",a:"Warren Buffett"},
{q:"The desire of gold is not for gold. It is for the means of freedom and benefit.",a:"Ralph Waldo Emerson"},
{q:"The man who does not work for the love of work but only for money is not likely to make money nor find much fun in life.",a:"Charles M. Schwab"},
{q:"Making money is art and working is art and good business is the best art.",a:"Andy Warhol"},
{q:"Too many people spend money they haven't earned to buy things they don't want to impress people they don't like.",a:"Will Rogers"},
{q:"Investing should be more like watching paint dry or watching grass grow. If you want excitement, take $800 and go to Las Vegas.",a:"Paul Samuelson"},
{q:"The stock market is filled with individuals who know the price of everything, but the value of nothing.",a:"Philip Fisher"},
{q:"An investment in knowledge always pays the best dividends.",a:"Abraham Lincoln"},
{q:"Financial peace isn't the acquisition of stuff. It's learning to live on less than you make.",a:"Dave Ramsey"},
{q:"Every investor should be prepared to accept a loss of fifty percent of their investment in equities.",a:"Benjamin Graham"},
{q:"The individual who says it is not possible should move out of the way of those doing it.",a:"Tricia Cunningham"},
{q:"I have not failed. I've just found 10,000 ways that won't work.",a:"Thomas Edison"},
{q:"A ship in harbor is safe, but that is not what ships are for.",a:"John A. Shedd"},
{q:"If money is your hope for independence, you will never have it. The only real security that a man can have in this world is a reserve of knowledge, experience and ability.",a:"Henry Ford"},
{q:"Motivation is what gets you started. Habit is what keeps you going.",a:"Jim Ryun"},
{q:"The question isn't at what age I want to retire, it's at what income.",a:"George Foreman"},
{q:"Opportunity is missed by most people because it is dressed in overalls and looks like work.",a:"Thomas Edison"},
{q:"He who buys what he does not need steals from himself.",a:"Swedish Proverb"},
{q:"When you understand that your self-worth is not determined by your net-worth, then you'll have financial freedom.",a:"Suze Orman"},
{q:"Don't look for the needle in the haystack. Just buy the haystack.",a:"John C. Bogle"},
{q:"Time is the friend of the wonderful company, the enemy of the mediocre.",a:"Warren Buffett"},
{q:"The key to making money is to stay invested.",a:"Suze Orman"},
{q:"Diversification is protection against ignorance. It makes little sense if you know what you are doing.",a:"Warren Buffett"},
{q:"My favorite holding period is forever.",a:"Warren Buffett"},
{q:"Risk more than others think is safe. Dream more than others think is practical.",a:"Howard Schultz"},
{q:"Financial freedom is available to those who learn about it and work for it.",a:"Robert Kiyosaki"},
{q:"It's not how much money you make, but how much money you keep, how hard it works for you, and how many generations you keep it for.",a:"Robert Kiyosaki"},
{q:"The philosophy of the rich and the poor is this: the rich invest their money and spend what is left, the poor spend their money and invest what is left.",a:"Robert Kiyosaki"},
{q:"A man is rich in proportion to the number of things he can afford to let alone.",a:"Henry David Thoreau"},
{q:"Success is not the key to happiness. Happiness is the key to success.",a:"Albert Schweitzer"},
{q:"You can be young without money but you can't be old without it.",a:"Tennessee Williams"},
{q:"Money is good for nothing unless you know the value of it by experience.",a:"P. T. Barnum"},
{q:"The real measure of your wealth is how much you'd be worth if you lost all your money.",a:"Unknown"},
{q:"Someone's sitting in the shade today because someone planted a tree a long time ago.",a:"Warren Buffett"},
{q:"Wealth is not a matter of intelligence; it's a matter of inspiration.",a:"Jim Rohn"},
{q:"The more you know, the less you need.",a:"Yvon Chouinard"},
{q:"Do what you love and the money will follow.",a:"Marsha Sinetar"},
{q:"He who loses money, loses much; he who loses a friend, loses more; he who loses faith, loses all.",a:"Eleanor Roosevelt"},
{q:"I don't focus on what I'm up against. I focus on my goals and I try to ignore the rest.",a:"Venus Williams"},
{q:"The biggest risk of all is not taking one.",a:"Mellody Hobson"},
{q:"Start where you are. Use what you have. Do what you can.",a:"Arthur Ashe"},
{q:"Invest in yourself. Your career is the engine of your wealth.",a:"Paul Clitheroe"},
{q:"It's not about having the right opportunities. It's about handling the opportunities right.",a:"Mark Hunter"},
{q:"The secret to wealth is simple: find a way to do more for others than anyone else does.",a:"Tony Robbins"},
{q:"A big part of financial freedom is having your heart and mind free from worry about the what-ifs of life.",a:"Suze Orman"},
{q:"If we command our wealth, we shall be rich and free; if our wealth commands us, we are poor indeed.",a:"Edmund Burke"},
{q:"Money is a way of measuring wealth but is not wealth itself.",a:"Alan Watts"},
{q:"Earn with your mind, not your time.",a:"Naval Ravikant"},
{q:"The best time to plant a tree was 20 years ago. The second best time is now.",a:"Chinese Proverb"},
];



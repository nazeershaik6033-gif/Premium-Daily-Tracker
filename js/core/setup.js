// === UMD setup ===
const {Fragment,useState,useEffect,useMemo,useRef,forwardRef,useImperativeHandle,createElement:ce}=React;
const {createRoot,createPortal}=ReactDOM;
const _RC=typeof Recharts!=='undefined'?Recharts:{PieChart:()=>null,Pie:()=>null,Cell:()=>null,ResponsiveContainer:p=>p.children||null,BarChart:()=>null,Bar:()=>null,XAxis:()=>null,YAxis:()=>null,Tooltip:()=>null,LineChart:()=>null,Line:()=>null,AreaChart:()=>null,Area:()=>null};
const {PieChart,Pie,Cell,ResponsiveContainer:RC,BarChart,Bar,XAxis,YAxis,Tooltip,LineChart,Line,AreaChart,Area}=_RC;
// JSX-runtime-style wrappers (props.children → varargs)
const t=(type,props,key)=>{
  if(!props)return ce(type);
  const{children,...rest}=props;
  const p=key!==undefined?{...rest,key}:rest;
  if(children===undefined||children===null||children===false)return ce(type,p);
  if(Array.isArray(children))return ce(type,p,...children);
  return ce(type,p,children);
};
const o=t;
// === Inline SVG icons (replacing lucide-react) ===
const _i=(...els)=>(p={})=>ce("svg",{width:p.size||24,height:p.size||24,viewBox:"0 0 24 24",fill:p.fill||"none",stroke:p.color||"currentColor",strokeWidth:p.strokeWidth||2,strokeLinecap:"round",strokeLinejoin:"round",style:p.style},...els.map((e,i)=>{
  if(typeof e==="string")return ce("path",{key:i,d:e});
  if(e.c)return ce("circle",{key:i,cx:e.c[0],cy:e.c[1],r:e.c[2]});
  if(e.r)return ce("rect",{key:i,x:e.r[0],y:e.r[1],width:e.r[2],height:e.r[3],rx:e.r[4]||0});
  if(e.l)return ce("line",{key:i,x1:e.l[0],y1:e.l[1],x2:e.l[2],y2:e.l[3]});
  return null;
}));
const Plus=_i("M12 5v14","M5 12h14");
const Star=_i("M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z");
const X=_i("M18 6 6 18","m6 6 12 12");
const Trash2=_i("M3 6h18","m19 6-3 18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L3 6","M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2","M10 11v6","M14 11v6");
const Hm=_i("m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z","M9 22V12h6v10");
const BarChart3=_i("M3 3v18h18","M18 17V9","M13 17V5","M8 17v-3");
const LayoutDash=_i({r:[3,3,7,9,1]},{r:[14,3,7,5,1]},{r:[14,12,7,9,1]},{r:[3,16,7,5,1]});
const Calc=_i({r:[4,2,16,20,2]},{l:[8,6,16,6]},{l:[16,14,16,18]},"M16 10h.01","M12 10h.01","M8 10h.01","M12 14h.01","M8 14h.01","M12 18h.01","M8 18h.01");
const Sparkles=_i("m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z","M5 3v4","M3 5h4","M19 17v4","M17 19h4");
const CL=_i("m15 18-6-6 6-6");
const CR=_i("m9 18 6-6-6-6");
const UndoI=_i("M9 14 4 9l5-5","M4 9h10.5a5.5 5.5 0 0 1 0 11H11");
const RedoI=_i("m15 14 5-5-5-5","M20 9H9.5a5.5 5.5 0 0 0 0 11H13");
const FunnelI=_i("M3 5h18l-7 8.5V19l-4 2v-7.5z");
const PinI=_i("M12 17v5","M9 3h6l-1 6 3 3v2H7v-2l3-3z");
const ArchI=_i({r:[3,4,18,5,1]},"M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9","M10 13h4");
const MoreH=_i("M5 12h.01","M12 12h.01","M19 12h.01");
const Check=_i("M20 6 9 17l-5-5");
// Fixed brand blue for the "matched against a bank/card statement" tick -- deliberately not a
// theme token: like a verified badge, it should read the same regardless of light/dark or accent.
const STMT_TICK_BLUE="#3b9dfa";
const StmtTick=({size=13,style})=>t("span",{title:"Matched to a bank/card statement",style:{flexShrink:0,width:size,height:size,borderRadius:999,background:STMT_TICK_BLUE,display:"inline-flex",alignItems:"center",justifyContent:"center",...style},children:t(Check,{size:Math.round(size*0.62),color:"#fff",strokeWidth:3.5})});
const Help=_i({c:[12,12,10]},"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3","M12 17h.01");
const Pencil=_i("M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z","M15 5 19 9");
const Tag=_i("M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z","M7.5 8a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z");
const Lightbulb=_i("M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5","M9 18h6","M10 22h4");
const Cal=_i({r:[3,4,18,18,2]},"M16 2v4","M8 2v4","M3 10h18");
const TrendingUp=_i("M16 7h6v6","m22 7-8.5 8.5-5-5L2 17");
const TrendingDown=_i("M16 17h6v-6","m22 17-8.5-8.5-5 5L2 7");
const ADR=_i("m7 7 10 10","M17 7v10H7");
const Clp=_i("M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",{r:[8,2,8,4,1]});
const Rpt=_i("m17 2 4 4-4 4","M3 11v-1a4 4 0 0 1 4-4h14","m7 22-4-4 4-4","M21 13v1a4 4 0 0 1-4 4H3");
const Srch=_i({c:[11,11,8]},"m21 21-4.34-4.34");
const Zap=_i("M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z");
const Menu=_i("M4 12h16","M4 6h16","M4 18h16");
const Dl=_i("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","m7 10 5 5 5-5","M12 15V3");
const Ul=_i("M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","m17 8-5-5-5 5","M12 3v12");
const Copy=_i({r:[9,9,13,13,2]},"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1");
const Camera=_i("M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z",{c:[12,13,3]});
const Mic=_i("M12 19v3","M19 10v2a7 7 0 0 1-14 0v-2",{r:[9,2,6,13,3]});
const ImgIc=_i({r:[3,3,18,18,2]},"m3 21 6-6 4 4 4-5 5 7",{c:[8.5,8.5,1.5]});
const CC=_i({r:[2,5,20,14,2]},"M2 10h20");
const Send=_i("M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z","m21.854 2.147-10.94 10.939");
const KeyI=_i("M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z");
const Target=_i({c:[12,12,10]},{c:[12,12,6]},{c:[12,12,2]});
const Bell=_i("M10.268 21a2 2 0 0 0 3.464 0","M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326");
const AlertCircle=_i({c:[12,12,10]},"M12 8v4","M12 16h.01");
const Eye=_i("M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",{c:[12,12,3]});
const EyeOff=_i("M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49","M14.084 14.158a3 3 0 0 1-4.242-4.242","M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143","m2 2 20 20");
const Share2=_i({c:[18,5,3]},{c:[6,12,3]},{c:[18,19,3]},"m8.59 13.51 6.83 3.98","m15.41 6.51-6.82 3.98");
const Printer=_i("M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2","M6 9V2h12v7",{r:[6,14,12,8,1]});
const Wallet=_i("M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a8 8 0 0 0-8-8","M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4");
const Award=_i("M15.477 12.89 17 22l-5-3-5 3 1.523-9.11",{c:[12,8,6]});
const ArrowDown=_i("M12 5v14","m19 12-7 7-7-7");
const Sun=_i("M12 2v2","M12 20v2","M4.93 4.93l1.41 1.41","M17.66 17.66l1.41 1.41","M2 12h2","M20 12h2","M6.34 17.66l-1.41 1.41","M19.07 4.93l-1.41 1.41",{c:[12,12,4]});
const Moon=_i("M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z");
const Book=_i("M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20");
const Waves=_i("M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5s2.5 2 5 2 2.5-2 5-2","M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2","M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2");
const ArrowUpDown=_i("m21 16-4 4-4-4","M17 20V4","m3 8 4-4 4 4","M7 4v16");
const GripV=(p={})=>ce("svg",{width:p.size||18,height:p.size||18,viewBox:"0 0 18 18",fill:p.color||"currentColor"},ce("circle",{cx:6,cy:4.5,r:1.3}),ce("circle",{cx:6,cy:9,r:1.3}),ce("circle",{cx:6,cy:13.5,r:1.3}),ce("circle",{cx:12,cy:4.5,r:1.3}),ce("circle",{cx:12,cy:9,r:1.3}),ce("circle",{cx:12,cy:13.5,r:1.3}));
const Gear=_i("M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",{c:[12,12,3]});
const PaperClip=_i("M13.234 20.252 21 12.3a3.89 3.89 0 0 0 0-5.5 3.89 3.89 0 0 0-5.5 0l-8.4 8.6a2 2 0 0 0 0 2.83 2 2 0 0 0 2.83 0l7.6-7.78a1 1 0 0 0 0-1.41 1 1 0 0 0-1.41 0l-6.9 7.07");
// Line icons for the Home category circles and their fan (lucide shapes).
const IcCoins=_i({c:[8,8,6]},"M18.09 10.37A6 6 0 1 1 10.34 18","M7 6h1v4","m16.71 13.88.7.71-2.82 2.82");
const IcLandmark=_i("M3 22h18","M6 18v-7","M10 18v-7","M14 18v-7","M18 18v-7","M12 2 20 7H4z");
const IcPiggy=_i("M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z","M16 10h.01","M2 8v1a2 2 0 0 0 2 2h1");
const IcPie=_i("M21.21 15.89A10 10 0 1 1 8 2.83","M22 12A10 10 0 0 0 12 2v10z");
const IcReceipt=_i("M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z","M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8","M12 17.5v-11");
const IcUsers=_i("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",{c:[9,7,4]},"M22 21v-2a4 4 0 0 0-3-3.87","M16 3.13a4 4 0 0 1 0 7.75");
const IcCart=_i({c:[8,21,1]},{c:[19,21,1]},"M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12");
const IcFile=_i("M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z","M14 2v4a2 2 0 0 0 2 2h4","M16 13H8","M16 17H8");
const IcCompass=_i({c:[12,12,10]},"m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z");
const IcChart=_i("M3 3v18h18","m19 9-5 5-4-4-3 3");
const IcSprout=_i("M7 20h10","M10 20c5.5-2.5.8-6.4 3-10","M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z","M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z");
const AUR=ADR,Cog=Gear,Coins=Wallet,Flame=Zap,Banknote=Wallet,Paperclip=Clp,FileText=Clp,Receipt=Clp;

const KS="expense-tracker-pro-v3",KB="expense-tracker-pro-v3-prebuild-backup",KK="etp-anthropic-api-key";
const KU="etp-users",KAU="etp-active-user";


// === CUSTOM SVG CHARTS ===
function SvgBar({data,height,acKey,acCol,baseCol,onBarClick,selectedBarStart}){
  if(!data||!data.length)return null;
  const padB=24,padT=20,max=Math.max(...data.map(d=>d.value),1);
  const W=data.length*50,cH=height-padB-padT,bW=36;
  return ce("svg",{width:"100%",height:height+14,viewBox:`0 0 ${W} ${height+14}`,preserveAspectRatio:"none",style:{display:"block"}},
    ...data.map((d,i)=>{
      const bH=Math.max(4,(d.value/max)*cH),x=i*50+7,y=padT+cH-bH;
      const isAc=acKey!=null?d[acKey]:(i===data.length-1);
      const isSel=selectedBarStart!=null&&d.rangeStart===selectedBarStart;
      const fill=isSel?c.gd:isAc?(acCol||c.ac):(baseCol||c.sf3);
      const lbl=d.value>=1000?(d.value/1000).toFixed(1)+"k":d.value>0?String(Math.round(d.value)):"";
      const lblY=Math.max(y-4,padT-6);
      return ce("g",{key:"g"+i,onClick:()=>onBarClick&&onBarClick(i,d),style:{cursor:onBarClick?"pointer":"default"}},
        ce("rect",{x,y:padT,width:bW,height:cH,rx:5,fill:"transparent"}),
        ce("rect",{x,y,width:bW,height:bH,rx:5,fill}),
        isSel&&ce("rect",{x:x-1,y:y-1,width:bW+2,height:bH+2,rx:6,fill:"none",stroke:c.gd,strokeWidth:1.5}),
        lbl&&ce("text",{x:x+bW/2,y:lblY,textAnchor:"middle",fontSize:11,fontWeight:"600",fill:isSel?c.gd:isAc?(acCol||c.ac):"rgba(255,255,255,0.75)",style:{fontFamily:"var(--nf)"}},lbl),
        ce("text",{x:x+bW/2,y:height+8,textAnchor:"middle",fontSize:11,fill:isSel?c.gd:c.tm,style:{fontFamily:"var(--nf)"}},d.label)
      );
    })
  );
}
function SvgDonut({data,size,innerR,outerR,onSegmentClick,activeIdx}){
  const cx=size/2,cy=size/2,total=data.reduce((s,d)=>s+d.value,0);
  if(!total)return ce("svg",{width:"100%",height:size});
  let ang=-Math.PI/2;
  return ce("svg",{width:"100%",height:size,viewBox:`0 0 ${size} ${size}`},
    ...data.map((d,i)=>{
      const sweep=(d.value/total)*Math.PI*2,gap=data.length>1?0.03:0;
      const a1=ang+gap/2,a2=ang+sweep-gap/2;
      ang+=sweep;
      const large=sweep-gap>Math.PI?1:0;
      const isActive=activeIdx===i;
      const scale=isActive?1.06:1,tx=isActive?(cx*(1-scale)):0,ty=isActive?(cy*(1-scale)):0;
      const path=`M${cx+outerR*Math.cos(a1)},${cy+outerR*Math.sin(a1)}A${outerR},${outerR},0,${large},1,${cx+outerR*Math.cos(a2)},${cy+outerR*Math.sin(a2)}L${cx+innerR*Math.cos(a2)},${cy+innerR*Math.sin(a2)}A${innerR},${innerR},0,${large},0,${cx+innerR*Math.cos(a1)},${cy+innerR*Math.sin(a1)}Z`;
      return ce("path",{key:i,d:path,fill:d.color||c.ac,onClick:()=>onSegmentClick&&onSegmentClick(i,d),style:{cursor:onSegmentClick?"pointer":"default",transform:isActive?`scale(${scale}) translate(${tx}px,${ty}px)`:"none",transformOrigin:`${cx}px ${cy}px`,transition:"transform 0.15s",opacity:activeIdx!=null&&!isActive?0.6:1}});
    })
  );
}
function SvgArea({data,height,lineCol,fillCol}){
  if(!data||data.length<2)return ce("svg",{width:"100%",height});
  const W=300,padB=22,padT=8,H=height-padB-padT;
  const vals=data.map(d=>d.value),minV=Math.min(...vals),maxV=Math.max(...vals,minV+1);
  const scX=i=>(i/(data.length-1))*W,scY=v=>padT+H-((v-minV)/(maxV-minV))*H;
  const polyPts=data.map((d,i)=>`${scX(i)},${scY(d.value)}`).join(" ");
  const lc=lineCol||c.gd,fc=fillCol||c.gd;
  const step=Math.max(1,Math.ceil(data.length/5));
  return ce("svg",{width:"100%",height,viewBox:`0 0 ${W} ${height}`,preserveAspectRatio:"none",style:{display:"block"}},
    ce("defs",{},ce("linearGradient",{id:"svgag",x1:"0",y1:"0",x2:"0",y2:"1"},
      ce("stop",{offset:"0%",stopColor:fc,stopOpacity:.35}),
      ce("stop",{offset:"100%",stopColor:fc,stopOpacity:.02})
    )),
    ce("polygon",{points:`0,${padT+H} ${polyPts} ${W},${padT+H}`,fill:"url(#svgag)"}),
    ce("polyline",{points:polyPts,fill:"none",stroke:lc,strokeWidth:2,strokeLinejoin:"round",strokeLinecap:"round"}),
    ...data.filter((_,i)=>i===0||i===data.length-1||i%step===0).map(d=>{
      const i=data.indexOf(d);
      return ce("text",{key:i,x:scX(i),y:height-5,textAnchor:i===0?"start":i===data.length-1?"end":"middle",fontSize:11,fill:c.tm,style:{fontFamily:"var(--nf)"}},d.label);
    })
  );
}


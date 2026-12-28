// === 7TH CPC PAY MATRIX (civilian) and D.A. rates ===
// Each level is its first cell and the number of cells. The next cell is 3% more, rounded to the
// nearest 100: that rule gives every published cell, and tests/run.js checks the last ones.
const PM_START={"1":[18000,40],"2":[19900,40],"3":[21700,40],"4":[25500,40],"5":[29200,40],"6":[35400,40],"7":[44900,40],"8":[47600,40],"9":[53100,40],"10":[56100,40],
  "11":[67700,39],"12":[78800,34],"13":[123100,20],"13A":[131100,18],"14":[144200,15],"15":[182200,8],"16":[205400,4],"17":[225000,1],"18":[250000,1]};
const PM_LEVELS=["1","2","3","4","5","6","7","8","9","10","11","12","13","13A","14","15","16","17","18"];
// Old grade pay of each level (6th CPC), to find the level when a slip prints only grade pay.
const PM_GP={"1":1800,"2":1900,"3":2000,"4":2400,"5":2800,"6":4200,"7":4600,"8":4800,"9":5400,"10":5400,"11":6600,"12":7600,"13":8700,"13A":8900,"14":10000};
const PAY_MATRIX=Object.fromEntries(PM_LEVELS.map(l=>{const[s,n]=PM_START[l],a=[s];while(a.length<n)a.push(Math.round(a[a.length-1]*1.03/100)*100);return[l,a]}));
// 1-based cell of a basic pay in a level; 0 when it isn't one of its cells.
const pmCell=(lvl,basic)=>(PAY_MATRIX[lvl]||[]).indexOf(Math.round(basic||0))+1;
const pmPay=(lvl,cell)=>(PAY_MATRIX[lvl]||[])[cell-1]||0;
const pmLevelsWith=basic=>PM_LEVELS.filter(l=>pmCell(l,basic)>0);
// One yearly increment = the next cell down; the last cell stays.
const pmNext=(lvl,basic)=>{const i=pmCell(lvl,basic);return i?(pmPay(lvl,i+1)||basic):basic};
// Promotion (Rule 13): one increment in the old level, then the equal or next higher cell of the new one.
function pmPromote(from,basic,to){
  const bumped=pmNext(from,basic),list=PAY_MATRIX[to]||[];
  const pay=list.find(v=>v>=bumped)||list[list.length-1]||bumped;
  return{bumped,pay,cell:pmCell(to,pay)};
}
// D.A. % from each date for central government (7th CPC). The user can add or correct rates (payslips.set.da).
const PM_DA=[["2016-01",0],["2016-07",2],["2017-01",4],["2017-07",5],["2018-01",7],["2018-07",9],["2019-01",12],["2019-07",17],["2021-07",31],["2022-01",34],["2022-07",38],
  ["2023-01",42],["2023-07",46],["2024-01",50],["2024-07",53],["2025-01",55],["2025-07",58],["2026-01",60],["2026-07",63]];
const pmDaList=extra=>{const m=Object.fromEntries(PM_DA);for(const[k,v]of Object.entries(extra||{}))m[k]=v;return Object.entries(m).sort((a,b)=>a[0]<b[0]?-1:1)};
const pmDaAt=(ym,extra)=>{let r=0;for(const[k,v]of pmDaList(extra))if(k<=ym)r=v;return r};
// H.R.A. for X/Y/Z cities goes up when D.A. crosses 25% and 50%.
const pmHraAt=(da,city="X")=>({X:[24,27,30],Y:[16,18,20],Z:[8,9,10]}[city]||[24,27,30])[da>=50?2:da>=25?1:0];

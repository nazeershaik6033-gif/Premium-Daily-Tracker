const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:860},deviceScaleFactor:2});await p.goto('file://'+process.cwd()+'/mock2.html');
const ph=await p.$$('.ph');const names=['v2-home','v2-edit'];
for(let i=0;i<2;i++){const w=await ph[i].evaluateHandle(e=>e.parentElement);await w.asElement().screenshot({path:names[i]+'.png'})}
await p.screenshot({path:'v2-all.png',fullPage:true});await b.close()})()

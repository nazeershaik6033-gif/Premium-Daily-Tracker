const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:2200,height:900},deviceScaleFactor:2});await p.goto('file://'+process.cwd()+'/folders.html');
const ph=await p.$$('.ph');const n='ABCDE';for(let i=0;i<ph.length;i++){const w=await ph[i].evaluateHandle(e=>e.parentElement);await w.asElement().screenshot({path:`idea-${n[i]}.png`})}
await p.screenshot({path:'all-ideas.png',fullPage:true});await b.close()})()

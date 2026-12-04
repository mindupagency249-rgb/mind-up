// node render.js  -> renders /tmp/blogcards/jobs.json to site/blog/img/*.jpg
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const OUT=process.env.OUTDIR||path.resolve(__dirname,'../../img');
(async()=>{const jobs=JSON.parse(fs.readFileSync('/tmp/blogcards/jobs.json'));const b=await chromium.launch();
for(const [f,name,[w,h]] of jobs){const p=await b.newPage({viewport:{width:w,height:h}});await p.goto('file://'+f);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
await p.screenshot({path:path.join(OUT,name+'.jpg'),type:'jpeg',quality:86});await p.close()}
await b.close();console.log('rendered',jobs.length)})();

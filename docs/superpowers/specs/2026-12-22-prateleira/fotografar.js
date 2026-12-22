const path=require("path"),fs=require("fs");const raiz=process.argv[2],D=__dirname;
const pw=require(path.join(raiz,"node_modules/playwright"));
(async()=>{const b=await pw.chromium.launch({args:["--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
await Promise.all((process.argv[3]||"larga,estreita").split(",").map(async n=>{const p=await b.newPage({viewport:{width:800,height:600}});
p.on("console",m=>console.log(n,m.text().slice(0,300)));p.on("pageerror",e=>console.log(n,"ERRO",e.message));
await p.route("http://cena.local/**",r=>{const u=new URL(r.request().url());const f=u.pathname.startsWith("/three/")?path.join(raiz,"node_modules",u.pathname):path.join(D,"cena.html");r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith(".js")?"text/javascript":"text/html"});});
const t=Date.now();await p.goto("http://cena.local/#"+n);await p.waitForFunction("window.pronto",null,{timeout:90000});
const d=await p.evaluate(()=>document.querySelector("canvas").toDataURL("image/png"));fs.writeFileSync(path.join(D,n+".png"),Buffer.from(d.split(",")[1],"base64"));console.log(n,Date.now()-t,"ms");}));await b.close();})();

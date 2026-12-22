const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const TIPOS={".webp":"image/webp",".css":"text/css",".js":"text/javascript"};
http.createServer((q,r)=>{
  const p=new URL(q.url,"http://x").pathname;
  if(p.startsWith("/prova/")){const f=path.join(__dirname,path.basename(p).endsWith(".webp")?"img":"",path.basename(p));return fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{"content-type":TIPOS[path.extname(f)],"cache-control":"no-store"});r.end(b);});}
  if(q.method!=="GET"){r.writeHead(403);return r.end();}
  http.get({host:"localhost",port:4340,path:q.url,headers:{host:"localhost:4340",cookie:q.headers.cookie||"","accept":q.headers.accept||"*/*"}},s=>{
    const c=[];s.on("data",d=>c.push(d));s.on("end",()=>{let b=Buffer.concat(c);const h={"content-type":s.headers["content-type"]||"text/plain"};if(s.headers.location)h.location=s.headers.location;
      if(/html/.test(h["content-type"])) b=Buffer.from(b.toString().replace("</head>",'<link rel="stylesheet" href="/prova/prova.css"></head>').replace("</body>",'<script src="/prova/prova.js" defer></script></body>'));
      r.writeHead(s.statusCode,h);r.end(b);});}).on("error",()=>{r.writeHead(502);r.end();});
}).listen(4350,"127.0.0.1",()=>console.log("http://localhost:4350"));

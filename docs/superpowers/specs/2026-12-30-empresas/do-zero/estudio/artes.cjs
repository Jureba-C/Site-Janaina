const R="/Users/caio/Códigos/Janaina - Cara Nova/server/",{chromium}=require(R+"node_modules/playwright"),fs=require("fs"),S=__dirname;
const f=n=>fs.readFileSync(R+"css/fonts/"+n+".woff2").toString("base64");
const L=2400,H=832,M=L/2;
const t=(txt,y,s,c,o="")=>`<text x="${M}" y="${y}" text-anchor="middle" font-size="${s}" fill="${c}" ${o}>${txt}</text>`;
const fundo=c=>`<rect width="${L}" height="${H}" fill="${c}"/>`;
const rep=(w,h,d)=>{let o="";for(let x=M%w-w;x<L+w;x+=w)for(let y=0;y<H+h;y+=h)o+=`<g transform="translate(${x} ${y})">${d(Math.round((x-M)/w),Math.round(y/h))}</g>`;return o};
const AR="font-family='Archivo' font-weight='780' letter-spacing='-4'",FR="font-family='Fraunces' font-weight='700' letter-spacing='-3'",AL="font-family='Allura'";
const A={
 boasvindas:fundo("#17493A")+t("Que bom",330,168,"#F4E9D2",FR)+t("ter você",490,168,"#F4E9D2",FR)+t("aqui",650,168,"#F0A93B",FR),
 bomdia:fundo("#F3EDE1")+`<circle cx="${M}" cy="610" r="270" fill="#E9682B"/><rect y="610" width="${L}" height="222" fill="#1450B4"/>`+t("Bom dia,",190,128,"#1450B4",AR)+t("equipe",305,128,"#1450B4",AR)+t("",0,1,"#fff"),
 anos:t("10",560,560,"#F6F3EC","font-family='Archivo' font-weight='800' letter-spacing='-30'")+t("anos juntos",700,104,"#F0A93B",AR),
 ondas:fundo("#F6C443")+rep(240,166.4,()=>`<path d="M0 83a60 60 0 0 1 120 0a60 60 0 0 0 120 0" fill="none" stroke="#C93A24" stroke-width="44"/>`),
 xadrez:fundo("#F7D9D2")+rep(208,208,(i,j)=>(i+j)%2?`<rect width="209" height="209" fill="#A3202E"/>`:`<circle cx="104" cy="104" r="50" fill="#A3202E"/>`),
 arcos:fundo("#F3EDE1")+rep(277.4,277.4,(i,j)=>{const c=["#E9682B","#17493A","#F0A93B","#1450B4"][((i*3+j*5)%4+4)%4];return `<path d="M0 278V139a139 139 0 0 1 278 0v139h-70V139a69 69 0 0 0-138 0v139z" fill="${c}"/>`}),
 marca:fundo("#1450B4")+`<rect x="${M-330}" y="216" width="660" height="400" rx="200" fill="none" stroke="#fff" stroke-width="14"/>`+t("sua",390,150,"#fff",AR)+t("marca",530,150,"#fff",AR),
 obrigado:fundo("#C2521C")+t("Obrigado",430,200,"#FFF3E2",AL)+t("por este ano",600,80,"#FFF3E2",AR),
};
const G={ // garrafa 1:0.453
 agua:`<rect width="2400" height="1087" fill="#E9682B"/>`+t("beba",430,210,"#fff",AR)+t("água",620,210,"#fff",AR)+`<circle cx="1200" cy="800" r="70" fill="#F6C443"/>`,
 folhas:`<rect width="2400" height="1087" fill="#F3EDE1"/>`+rep(300,272,(i,j)=>`<path d="M20 252C20 120 120 20 280 20C280 150 180 252 20 252Z" fill="${["#17493A","#E9682B","#F0A93B"][((i+j*2)%3+3)%3]}"/>`),
 logo:t("sua",470,190,"#17181A",AR)+t("marca",640,190,"#17181A",AR),
};
const B={sol2:`<rect width="1200" height="1200" fill="#F3EDE1"/><g transform="scale(1.02 1)">`+rep(300,300,(i,j)=>`<path d="M0 0H300A300 300 0 0 1 0 300Z" fill="${["#E9682B","#1450B4","#F0A93B","#17493A"][((i+j*3)%4+4)%4]}"/>`)+`</g>`,sol:`<rect width="1200" height="1200" fill="#F6C443"/><circle cx="600" cy="600" r="250" fill="#C93A24"/>`+Array.from({length:12},(_,i)=>`<rect x="565" y="110" width="70" height="170" rx="35" fill="#C93A24" transform="rotate(${i*30} 600 600)"/>`).join(""),
 time:`<rect width="1200" height="1200" fill="#1450B4"/><g transform="translate(-600 0)">`+t("eu sou",570,220,"#fff",AR)+t("do time",770,220,"#F6C443",AR)+`</g>`};
(async()=>{const n=await chromium.launch(),p=await n.newPage();
await p.setContent(`<style>@font-face{font-family:Archivo;font-weight:100 900;src:url(data:font/woff2;base64,${f("archivo")})}@font-face{font-family:Fraunces;font-weight:500 800;src:url(data:font/woff2;base64,${f("fraunces-500-800-latin")})}@font-face{font-family:Allura;src:url(data:font/woff2;base64,${f("allura-400-latin")})}body{margin:0}</style><div id=x></div><p style="font:700 9px Archivo">a</p><p style="font:700 9px Fraunces">a</p><p style="font:9px Allura">a</p>`);
for(const[g,w,h]of[[A,L,H],[G,2400,1087],[B,1200,1200]])for(const[k,s]of Object.entries(g)){await p.setViewportSize({width:w,height:h+200});await p.evaluate(([s,w,h])=>{x.innerHTML=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`;return document.fonts.ready},[s,w,h]);await p.locator("svg").screenshot({path:`${S}/arte/${k}.png`,omitBackground:true})}
await p.setViewportSize({width:1500,height:1000});await p.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;gap:8px;background:#888">`+fs.readdirSync(S+"/arte").map(a=>`<img height=240 src="data:image/png;base64,${fs.readFileSync(S+"/arte/"+a).toString("base64")}">`).join(""));await p.screenshot({path:S+"/artes.png"});await n.close()})()

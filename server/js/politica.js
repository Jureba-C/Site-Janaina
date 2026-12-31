(function(){
  "use strict";

  const partes = [...document.querySelectorAll(".folhas details")];
  if(matchMedia("(min-width: 1024px)").matches) partes.forEach(parte => { parte.open = true; });

  function abrirParte(){
    const alvo = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const parte = alvo && (alvo.closest("details") || alvo.querySelector("details"));
    if(!parte) return;
    parte.open = true;
    alvo.scrollIntoView();
  }

  addEventListener("hashchange", abrirParte);
  document.addEventListener("click", evento => {
    if(evento.target.closest?.('a[href^="#"]')) setTimeout(abrirParte);
  });
  abrirParte();
})();

(function () {
  "use strict";

  var CHAVE = "plc_cookie_consent";
  var EVENTOS = ["scroll", "pointerdown", "keydown", "touchstart"];

  try { if (localStorage.getItem(CHAVE)) return; } catch (e) { return; }

  function aparecer() {
    EVENTOS.forEach(function (evento) { removeEventListener(evento, aparecer); });
    var aviso = document.createElement("div");
    aviso.className = "aviso-cookies";
    aviso.setAttribute("role", "region");
    aviso.setAttribute("aria-label", "Aviso de privacidade");
    aviso.innerHTML = '<p>Só usamos o cookie do login, sem rastrear você. <a href="/politica.html#privacidade">Privacidade</a>.</p><button type="button">Entendi</button>';
    aviso.querySelector("button").addEventListener("click", function () {
      try { localStorage.setItem(CHAVE, "seen"); } catch (e) { }
      aviso.remove();
    });
    document.body.appendChild(aviso);
  }

  EVENTOS.forEach(function (evento) { addEventListener(evento, aparecer, { once: true, passive: true }); });
})();

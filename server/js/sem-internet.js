(function(){
  "use strict";

  const recarregar = () => location.reload();
  document.getElementById("tentar").addEventListener("click", recarregar);
  addEventListener("online", recarregar);
})();

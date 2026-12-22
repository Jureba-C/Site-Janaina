const http = require("node:http");

function melhorEnvioFalso(){
  const estado = { etiquetas: new Map(), chamadas: [], precoCotado: 21.9, precoNoCarrinho: 21.9, falhaNoPagamento: null, falhaAoGerar: false, falhaNaCotacao: null, proximo: 1 };
  const servidor = http.createServer((req, res) => {
    let texto = "";
    req.on("data", parte => { texto += parte; });
    req.on("end", () => {
      const corpo = texto ? JSON.parse(texto) : {};
      const rota = req.url.replace("/api/v2/me/", "");
      estado.chamadas.push(`${req.method} ${rota}`);
      const responder = (status, dados) => {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(dados === undefined ? "" : JSON.stringify(dados));
      };
      const etiqueta = estado.etiquetas.get(rota.split("/").pop());
      if(rota === "shipment/calculate"){
        if(estado.falhaNaCotacao) return responder(estado.falhaNaCotacao, { message: "fora do ar" });
        return responder(200, [{ id: 1, name: "PAC", price: String(estado.precoCotado), custom_price: String(estado.precoCotado), company: { name: "Correios" }, delivery_time: 6, custom_delivery_time: 6 }]);
      }
      if(rota === "cart" && req.method === "POST"){
        const id = `etiqueta-${estado.proximo++}`;
        const nova = { id, price: estado.precoNoCarrinho, status: "pending", paid_at: null, generated_at: null, tracking: null };
        estado.etiquetas.set(id, nova);
        return responder(201, nova);
      }
      if(rota.startsWith("cart/") && req.method === "DELETE"){
        estado.etiquetas.delete(rota.split("/").pop());
        return responder(204);
      }
      if(rota === "shipment/checkout"){
        if(estado.falhaNoPagamento) return responder(estado.falhaNoPagamento.status, estado.falhaNoPagamento.dados);
        for(const id of corpo.orders) Object.assign(estado.etiquetas.get(id), { status: "released", paid_at: "2026-12-22 10:00:00" });
        return responder(200, { purchase: { status: "paid" } });
      }
      if(rota === "shipment/generate"){
        if(estado.falhaAoGerar) return responder(500, { message: "tente depois" });
        for(const id of corpo.orders) Object.assign(estado.etiquetas.get(id), { generated_at: "2026-12-22 10:01:00", tracking: `ME${id.replace(/\D/g, "").padStart(9, "0")}BR` });
        return responder(200, Object.fromEntries(corpo.orders.map(id => [id, { status: true }])));
      }
      if(rota === "shipment/print") return responder(200, { url: `http://localhost:${servidor.address().port}/imprimir/${corpo.orders[0]}` });
      if(rota.startsWith("orders/") && etiqueta) return responder(200, etiqueta);
      if(rota.startsWith("/imprimir/")) { res.writeHead(200, { "Content-Type": "text/html" }); return res.end("<h1>Etiqueta de teste</h1>"); }
      responder(404, { message: "não encontrado" });
    });
  });
  return { servidor, estado, contar: chamada => estado.chamadas.filter(c => c === chamada).length };
}

module.exports = { melhorEnvioFalso };

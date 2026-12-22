const { Payment } = require("mercadopago");

let proximo = 7000;

Payment.prototype.create = async () => ({
  id: ++proximo,
  status: "pending",
  point_of_interaction: { transaction_data: { qr_code: "pix-de-teste", qr_code_base64: "AA==" } },
});

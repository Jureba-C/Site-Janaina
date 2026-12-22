
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PLCPricing = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PAYMENT_RULES = {
    pixDiscountPercent: 10,
    maxInstallments: 3,
    interestFreeInstallments: 3,
    monthlyInterestRate: 0,
    minInstallmentValue: 5,
  };

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function formatMoney(n) {
    return "R$ " + (Number(n) || 0).toFixed(2).replace(".", ",");
  }

  function pixDiscountFor(amount) {
    return round2((Number(amount) || 0) * PAYMENT_RULES.pixDiscountPercent / 100);
  }
  function pixPriceFor(amount) {
    return round2((Number(amount) || 0) - pixDiscountFor(amount));
  }

  const REGRAS_DE_DESCONTO = [
    { id: "cumulativo", nome: "Somar os dois", explicacao: "O cupom sai primeiro e o desconto do Pix vale sobre o que sobrou." },
    { id: "excludente", nome: "Um ou outro", explicacao: "Com cupom, o desconto do Pix não entra." },
    { id: "maior", nome: "Vale o maior", explicacao: "Entra só o desconto que tirar mais do valor." },
  ];

  function regraDeDesconto(id) {
    return REGRAS_DE_DESCONTO.some(r => r.id === id) ? id : "cumulativo";
  }

  function calcularDescontos({ itens, percentualCupom = 0, pix = false, regra }) {
    const aplicar = (cupom, comPix) => {
      const soma = { subtotal: 0, cupom: 0, pix: 0, unitarios: [] };
      for (const { preco, qty } of itens) {
        const depoisDoCupom = round2(preco * (1 - cupom / 100));
        const final = comPix ? pixPriceFor(depoisDoCupom) : depoisDoCupom;
        soma.subtotal += preco * qty;
        soma.cupom += (preco - depoisDoCupom) * qty;
        soma.pix += (depoisDoCupom - final) * qty;
        soma.unitarios.push(final);
      }
      const [subtotal, descontoCupom, descontoPix] = [soma.subtotal, soma.cupom, soma.pix].map(round2);
      return { subtotal, descontoCupom, descontoPix, unitarios: soma.unitarios, total: round2(subtotal - descontoCupom - descontoPix) };
    };
    const escolhida = regraDeDesconto(regra);
    const disputa = percentualCupom > 0 && pix && escolhida !== "cumulativo";
    if (!disputa) return { ...aplicar(percentualCupom, pix), regra: escolhida, ficouDeFora: null };
    const soCupom = aplicar(percentualCupom, false);
    const soPix = aplicar(0, true);
    const pixGanha = escolhida === "maior" && soPix.total < soCupom.total;
    return { ...(pixGanha ? soPix : soCupom), regra: escolhida, ficouDeFora: pixGanha ? "cupom" : "pix" };
  }

  function installmentValueFor(amount, count) {
    const total = Number(amount) || 0;
    const rate = PAYMENT_RULES.monthlyInterestRate;
    const raw = (count <= PAYMENT_RULES.interestFreeInstallments || rate <= 0)
      ? total / count
      : total * (rate / (1 - Math.pow(1 + rate, -count)));
    return Math.ceil(raw * 100) / 100;
  }

  function installmentCountFor(amount) {
    const total = Number(amount) || 0;
    if (total <= 0) return 1;
    let count = Math.max(1, PAYMENT_RULES.maxInstallments);
    while (count > 1 && installmentValueFor(total, count) < PAYMENT_RULES.minInstallmentValue) count--;
    return count;
  }

  function installmentPlanFor(amount) {
    const total = Number(amount) || 0;
    const count = installmentCountFor(total);
    const value = installmentValueFor(total, count);
    return {
      count,
      value,
      interestFree: count <= PAYMENT_RULES.interestFreeInstallments || PAYMENT_RULES.monthlyInterestRate <= 0,
      totalWithInterest: round2(count <= PAYMENT_RULES.interestFreeInstallments ? total : value * count),
    };
  }

  function installmentLabelFor(amount) {
    const plan = installmentPlanFor(amount);
    if (plan.count <= 1) return `${formatMoney(amount)} à vista no cartão`;
    return `${plan.count}x de ${formatMoney(plan.value)} ${plan.interestFree ? "sem juros" : "com juros"}`;
  }


  return {
    PAYMENT_RULES,
    round2,
    formatMoney,
    pixDiscountFor,
    pixPriceFor,
    REGRAS_DE_DESCONTO,
    regraDeDesconto,
    calcularDescontos,
    installmentValueFor,
    installmentCountFor,
    installmentPlanFor,
    installmentLabelFor,
  };
});

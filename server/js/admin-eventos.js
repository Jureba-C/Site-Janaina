(function(){
  "use strict";

  const { escapar: esc, ic } = window.ArteJanela;
  const SEMANA_MS = 7 * 86400000;

  const ROTULOS = {
    login_ok: "Entrou na conta",
    login_falhou: "Senha errada",
    conta_lenta: "Conta com muitas senhas erradas",
    admin_novo_acesso: "Acesso ao painel liberado",
    admin_2fa_falhou: "Código do app errado no painel",
    admin_2fa_redefinido: "App autenticador zerado pela hospedagem",
    dois_fatores_trocado: "App autenticador ativado ou trocado",
    senha_redefinida: "Senha redefinida por uma cliente",
    senha_redefinida_admin: "Senha do painel redefinida",
    email_trocado: "E-mail de uma conta trocado",
    export_completo: "Planilha completa de clientes baixada",
    backup_baixado: "Backup criptografado baixado",
    pedido_arquivado: "Pedido não pago arquivado",
    cupom_alterado: "Cupom alterado",
    confirmacao_admin: "Ação confirmada com o código do app",
    webhook_assinatura_invalida: "Aviso de pagamento falso recusado",
    webhook_sem_segredo: "Aviso de pagamento recusado (falta configuração)",
    webhook_ts_antigo: "Aviso de pagamento antigo recusado",
    pagamento_duplicado: "Pedido pago duas vezes",
    pagamento_divergente: "Pagamento com valor ou forma diferente",
    pago_atrasado: "Pagamento depois do cancelamento",
    pagamento_apos_reembolso: "Pagamento em pedido reembolsado",
    reembolso: "Pedido reembolsado",
    estorno: "Estorno no cartão",
    estorno_revertido: "Estorno revertido",
    disputa_aberta: "Disputa aberta",
    cupom_repetido: "Cupom de uso único repetido",
    etiqueta_comprada: "Etiqueta comprada",
    etapa_voltada: "Pedido voltou uma etapa",
    etiqueta_repetida_bloqueada: "Etiqueta repetida bloqueada",
    upload_quota: "Limite de fotos atingido",
    cron_token_invalido: "Chamada errada na rotina automática",
    backup_ok: "Backup diário enviado",
    backup_falhou: "Backup diário falhou",
    backup_atrasado: "Backup atrasado",
    erro_nao_tratado: "Erro inesperado no site",
    csp_violacao: "Bloqueio de conteúdo estranho na página",
    sessoes_derrubadas: "Aparelhos desconectados",
  };

  const GRUPOS = {
    acessos: /login|admin_|dois_fatores|senha|email_trocado|conta_lenta|sessoes|confirmacao/,
    pagamentos: /pagamento|pago_|reembolso|estorno|disputa|webhook|cupom|etiqueta/,
  };

  function quando(ms){
    return new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }

  function aparelho(agente){
    const ua = String(agente || "");
    if(!ua) return "";
    const sistema = /iPhone|iPad/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "";
    const navegador = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
    return [navegador, sistema].filter(Boolean).join(" no ");
  }

  const SO_INFORMATIVOS = new Set(["admin_novo_acesso", "dois_fatores_trocado", "backup_ok"]);

  function nivel(e){
    return SO_INFORMATIVOS.has(e.tipo) ? "info" : e.gravidade;
  }

  function icone(e){
    if(e.tipo === "admin_novo_acesso") return "bi-door-open";
    if(nivel(e) === "critico") return "bi-exclamation-octagon";
    if(nivel(e) === "aviso") return "bi-exclamation-triangle";
    return "bi-info-circle";
  }

  const visiveis = (eventos, grupo) => eventos.filter(e => {
    if(grupo === "critico") return nivel(e) === "critico";
    return GRUPOS[grupo] ? GRUPOS[grupo].test(e.tipo) : e.tipo !== "login_ok";
  });

  function linha(e){
    const onde = [quando(e.quando), e.pedido && `pedido ${e.pedido}`, aparelho(e.agente), e.ip && `IP ${e.ip}`, e.detalhes?.pagamento && `pagamento ${e.detalhes.pagamento}`].filter(Boolean).join(", ");
    return `<li class="linha acontecido is-${nivel(e)}">${ic(icone(e))}<span><strong>${esc(ROTULOS[e.tipo] || e.titulo || e.tipo)}</strong><small>${nivel(e) === "critico" ? "Grave. " : ""}${esc(onde)}</small></span></li>`;
  }

  const daSemana = eventos => eventos.filter(e => e.quando >= Date.now() - SEMANA_MS);
  const graves = eventos => daSemana(eventos).filter(e => nivel(e) === "critico").length;

  function resumo(eventos){
    const recentes = daSemana(eventos);
    const conta = (...tipos) => recentes.filter(e => tipos.includes(e.tipo)).length;
    const alertas = graves(eventos);
    const partes = [[conta("admin_novo_acesso"), "acesso ao painel", "acessos ao painel"], [conta("login_falhou", "admin_2fa_falhou"), "senha ou código errado", "senhas ou códigos errados"], [conta("backup_ok"), "cópia de segurança enviada", "cópias de segurança enviadas"]].map(([n, um, varios]) => `${n || "nenhum" + (um.startsWith("acesso") ? "" : "a")} ${n > 1 ? varios : um}`);
    const texto = partes.join(", ");
    return `${alertas ? `<p class="tranquilo alerta">${ic("bi-exclamation-octagon")}${alertas === 1 ? "1 alerta grave" : `${alertas} alertas graves`} nos últimos 7 dias</p>` : `<p class="tranquilo">${ic("bi-shield-check")}Nenhum alerta grave nos últimos 7 dias</p>`}<p class="estado">Na semana: ${texto}.</p>`;
  }

  window.ArteAdminSeguranca = { visiveis, linha, resumo, graves };
})();

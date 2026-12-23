(function(){
  "use strict";

  function setLoading(btn, loading, loadingLabel){
    if(!btn) return;
    if(loading){
      btn.dataset.originalLabel = btn.dataset.originalLabel || btn.innerHTML;
      btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>${loadingLabel}`;
    } else if(btn.dataset.originalLabel){
      btn.innerHTML = btn.dataset.originalLabel;
    }
    btn.disabled = loading;
  }

  function showMessage(el, text, type){
    if(!el) return;
    el.textContent = text || "";
    el.classList.toggle("text-danger", type === "error");
    el.classList.toggle("text-success", type === "success");
  }

  const widgetsTurnstile = {};

  async function prepararTurnstile(){
    const caixas = [...document.querySelectorAll("[data-turnstile]")];
    if(!caixas.length) return;
    let chave = null;
    try{
      chave = (await (await fetch("/api/auth/protecao")).json()).turnstile;
    }catch{
      return;
    }
    if(!chave) return;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    }).catch(() => null);
    if(!window.turnstile) return;
    caixas.forEach(caixa => {
      widgetsTurnstile[caixa.dataset.turnstile] = window.turnstile.render(caixa, {
        sitekey: chave, language: "pt-br", appearance: "interaction-only", theme: "light",
      });
    });
  }

  function tokenTurnstile(nome){
    const id = widgetsTurnstile[nome];
    if(id === undefined || !window.turnstile) return undefined;
    return window.turnstile.getResponse(id) || undefined;
  }

  function reiniciarTurnstile(nome){
    const id = widgetsTurnstile[nome];
    if(id !== undefined && window.turnstile) window.turnstile.reset(id);
  }

  prepararTurnstile();

  async function postJSON(url, body){
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){
      const err = new Error(data.error || "Algo deu errado. Tente novamente em instantes.");
      if(typeof data.retryAfterMs === "number") err.retryAfterMs = data.retryAfterMs;
      throw err;
    }
    return data;
  }

  function destinationFor(user){
    if(user?.isAdmin) return "admin.html";

    const retorno = new URLSearchParams(location.search).get("retorno");
    return retorno === "carrinho" ? "/?carrinho=1" : "pedidos.html";
  }

  const blocosGoogle = [...document.querySelectorAll("[data-auth-google]")];

  function avisoGoogle(texto, tipo){
    blocosGoogle.forEach(bloco => showMessage(bloco.querySelector("[data-auth-google-msg]"), texto, tipo));
  }

  let googleClientId = null;

  async function novoNonceDoGoogle(){
    try{
      const res = await fetch("/api/auth/google/config");
      const config = await res.json();
      if(config?.enabled && config.nonce && window.google?.accounts?.id){
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: entrarComGoogle,
          ux_mode: "popup",
          cancel_on_tap_outside: true,
          nonce: config.nonce,
        });
      }
    }catch{}
  }

  async function entrarComGoogle(resposta){
    avisoGoogle("Entrando...", "");
    try{
      const user = await postJSON("/api/auth/google", { credential: resposta.credential });
      window.location.href = destinationFor(user);
    }catch(err){
      avisoGoogle(err.message, "error");
      novoNonceDoGoogle();
    }
  }

  async function prepararGoogle(){
    if(!blocosGoogle.length) return;
    let config;
    try{
      const res = await fetch("/api/auth/google/config");
      config = await res.json();
    }catch{
      return;
    }
    if(!config?.enabled || !config.clientId) return;

    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    }).catch(() => null);

    if(!window.google?.accounts?.id) return;

    googleClientId = config.clientId;
    window.google.accounts.id.initialize({
      client_id: config.clientId,
      callback: entrarComGoogle,
      ux_mode: "popup",
      cancel_on_tap_outside: true,
      nonce: config.nonce,
    });

    blocosGoogle.forEach(bloco => {
      bloco.classList.remove("d-none");
      window.google.accounts.id.renderButton(bloco.querySelector("[data-auth-google-botao]"), {
        theme: "outline", size: "large", shape: "pill",
        text: "continue_with", locale: "pt-BR", width: innerWidth < 360 ? 240 : 280,
      });
    });
  }

  prepararGoogle();

  const authShell = document.getElementById("authForms");
  const modeButtons = document.querySelectorAll("[data-auth-mode]");

  function setAuthMode(mode, moveFocus){
    if(!authShell || authShell.dataset.mode === mode) return;
    authShell.dataset.mode = mode;

    const tabMode = mode === "forgot" ? "login" : mode;
    modeButtons.forEach((btn) => {

      if(btn.getAttribute("role") === "tab"){
        btn.setAttribute("aria-selected", String(btn.dataset.authMode === tabMode));
      }
    });
    if(!moveFocus) return;

    const firstFieldId = { login: "loginEmail", register: "registerName", forgot: "forgotEmail", twofactor: "twoFactorCode" }[mode];
    document.getElementById(firstFieldId)?.focus();
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setAuthMode(btn.dataset.authMode, true));
  });

  const loginForm = document.getElementById("loginForm");
  const loginMsg = document.getElementById("loginMsg");

  let pendingChallengeToken = null;

  const tokenDaTrocaDeEmail = new URLSearchParams(location.search).get("confirmarEmail");
  if(tokenDaTrocaDeEmail){
    history.replaceState(null, "", location.pathname);
    postJSON("/api/auth/email/confirmar", { token: tokenDaTrocaDeEmail })
      .then(dados => {
        const campo = document.getElementById("loginEmail");
        if(campo && dados.email) campo.value = dados.email;
        showMessage(loginMsg, "Novo e-mail confirmado! Entre com ele e a sua senha.", "success");
      })
      .catch(err => showMessage(loginMsg, err.message, "error"));
  }

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("loginSubmitBtn");
    showMessage(loginMsg, "", null);
    setLoading(btn, true, "Entrando...");
    try{
      const user = await postJSON("/api/auth/login", {
        email: document.getElementById("loginEmail").value.trim(),
        password: document.getElementById("loginPassword").value,
      });

      if(user?.twoFactorRequired){
        pendingChallengeToken = user.challengeToken;
        setLoading(btn, false);
        resetTwoFactorStepsUI();
        setAuthMode("twofactor", true);
        if(user.soApp){
          showCodeStep("app");
          twoFactorBackBtn?.classList.add("d-none");
          twoFactorEmailBtn?.classList.add("d-none");
        }
        return;
      }
      window.location.href = destinationFor(user);
    }catch(err){
      showMessage(loginMsg, err.message, "error");
      setLoading(btn, false);
    }
  });

  const twoFactorChoiceStep = document.getElementById("twoFactorChoiceStep");
  const twoFactorCodeStep = document.getElementById("twoFactorCodeStep");
  const chooseAppBtn = document.getElementById("chooseAppBtn");
  const chooseEmailBtn = document.getElementById("chooseEmailBtn");
  const twoFactorBackBtn = document.getElementById("twoFactorBackBtn");
  const twoFactorCodeSubtitle = document.getElementById("twoFactorCodeSubtitle");
  const twoFactorHint = document.getElementById("twoFactorHint");
  const twoFactorEmailHint = document.getElementById("twoFactorEmailHint");
  const twoFactorForm = document.getElementById("twoFactorForm");
  const twoFactorMsg = document.getElementById("twoFactorMsg");
  const twoFactorCode = document.getElementById("twoFactorCode");
  const twoFactorEmailBtn = document.getElementById("twoFactorEmailBtn");

  const APP_SUBTITLE = "Abra seu app de autenticação e digite o código de 6 dígitos.";
  const EMAIL_SUBTITLE = "Enviamos um código para o seu e-mail — confira a caixa de entrada e digite abaixo.";

  let emailCooldownTimer = null;

  function resetEmailCooldownUI(){
    clearInterval(emailCooldownTimer);
    emailCooldownTimer = null;
    if(twoFactorEmailBtn){
      twoFactorEmailBtn.disabled = false;
      twoFactorEmailBtn.textContent = "Reenviar código";
    }
  }

  function startEmailCooldown(seconds){
    clearInterval(emailCooldownTimer);
    let remaining = Math.max(1, Math.round(seconds));
    twoFactorEmailBtn.disabled = true;
    twoFactorEmailBtn.textContent = `Reenviar em ${remaining}s`;
    emailCooldownTimer = setInterval(() => {
      remaining -= 1;
      if(remaining <= 0){ resetEmailCooldownUI(); return; }
      twoFactorEmailBtn.textContent = `Reenviar em ${remaining}s`;
    }, 1000);
  }

  function resetTwoFactorStepsUI(){
    resetEmailCooldownUI();
    showMessage(twoFactorMsg, "", null);
    twoFactorCode.value = "";
    twoFactorChoiceStep.classList.remove("d-none");
    twoFactorCodeStep.classList.add("d-none");
    chooseAppBtn.disabled = false;
    chooseEmailBtn.disabled = false;
    chooseEmailBtn.classList.remove("is-sending");
  }

  function showCodeStep(method){
    twoFactorChoiceStep.classList.add("d-none");
    twoFactorCodeStep.classList.remove("d-none");
    twoFactorCodeSubtitle.textContent = method === "email" ? EMAIL_SUBTITLE : APP_SUBTITLE;
    twoFactorHint.classList.toggle("d-none", method === "email");
    twoFactorEmailHint.classList.toggle("d-none", method !== "email");
    twoFactorCode.value = "";
    twoFactorCode.focus();
  }

  function handleExpiredChallenge(message){
    pendingChallengeToken = null;
    resetTwoFactorStepsUI();
    setAuthMode("login", true);
    showMessage(loginMsg, message, "error");
  }

  chooseAppBtn?.addEventListener("click", () => showCodeStep("app"));

  chooseEmailBtn?.addEventListener("click", async () => {
    if(!pendingChallengeToken) return;
    showMessage(twoFactorMsg, "", null);
    chooseAppBtn.disabled = true;
    chooseEmailBtn.disabled = true;
    chooseEmailBtn.classList.add("is-sending");
    try{
      await postJSON("/api/auth/login/2fa/email", { challengeToken: pendingChallengeToken });
      chooseEmailBtn.classList.remove("is-sending");
      showCodeStep("email");
      startEmailCooldown(60);
    }catch(err){
      chooseAppBtn.disabled = false;
      chooseEmailBtn.disabled = false;
      chooseEmailBtn.classList.remove("is-sending");
      if(/expirada/i.test(err.message)){
        handleExpiredChallenge(err.message);
        return;
      }
      showMessage(twoFactorMsg, err.message, "error");
    }
  });

  twoFactorBackBtn?.addEventListener("click", () => {
    resetEmailCooldownUI();
    showMessage(twoFactorMsg, "", null);
    twoFactorChoiceStep.classList.remove("d-none");
    twoFactorCodeStep.classList.add("d-none");
    chooseAppBtn.disabled = false;
    chooseEmailBtn.disabled = false;
  });

  twoFactorCode?.addEventListener("input", () => {
    const v = twoFactorCode.value.toUpperCase();
    twoFactorCode.maxLength = /^\d*$/.test(v.replace(/-/g, "")) && !v.includes("-") ? 6 : 11;
    twoFactorCode.value = v;
  });

  twoFactorForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("twoFactorSubmitBtn");
    showMessage(twoFactorMsg, "", null);
    setLoading(btn, true, "Verificando...");
    try{
      const user = await postJSON("/api/auth/login/2fa", {
        challengeToken: pendingChallengeToken,
        code: twoFactorCode.value.trim(),
      });
      window.location.href = destinationFor(user);
    }catch(err){
      setLoading(btn, false);

      if(/expirada/i.test(err.message)){
        handleExpiredChallenge(err.message);
        return;
      }
      showMessage(twoFactorMsg, err.message, "error");
      twoFactorCode.select();
    }
  });

  twoFactorEmailBtn?.addEventListener("click", async () => {
    if(!pendingChallengeToken) return;
    showMessage(twoFactorMsg, "", null);
    twoFactorEmailBtn.disabled = true;
    try{
      const data = await postJSON("/api/auth/login/2fa/email", { challengeToken: pendingChallengeToken });
      showMessage(twoFactorMsg, data.message || "Código enviado! Confira seu e-mail.", "success");
      startEmailCooldown(60);
    }catch(err){
      if(/expirada/i.test(err.message)){
        handleExpiredChallenge(err.message);
        return;
      }
      if(typeof err.retryAfterMs === "number" && err.retryAfterMs > 0){
        startEmailCooldown(err.retryAfterMs / 1000);
      }else{
        twoFactorEmailBtn.disabled = false;
      }
      showMessage(twoFactorMsg, err.message, "error");
    }
  });

  const registerForm = document.getElementById("registerForm");
  const registerMsg = document.getElementById("registerMsg");
  const registerCpf = document.getElementById("registerCpf");

  const registerPassword = document.getElementById("registerPassword");
  registerPassword?.addEventListener("input", () => {
    const faltam = 10 - registerPassword.value.length;
    const ajuda = document.getElementById("senhaAjuda");
    ajuda.classList.toggle("pronta", faltam <= 0);
    ajuda.textContent = faltam <= 0 ? "Senha no tamanho certo." : faltam === 10 ? "A senha precisa de 10 letras ou números." : `${faltam === 1 ? "Falta 1 letra ou número" : `Faltam ${faltam} letras ou números`} na senha.`;
  });

  registerCpf?.addEventListener("input", () => {
    let v = registerCpf.value.replace(/\D/g, "").slice(0, 11);
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    registerCpf.value = v;
  });
  registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("registerSubmitBtn");
    showMessage(registerMsg, "", null);

    const password = document.getElementById("registerPassword").value;
    if(password.length < 10){
      showMessage(registerMsg, "A senha precisa ter pelo menos 10 caracteres.", "error");
      return;
    }
    const cpf = registerCpf.value.replace(/\D/g, "");
    if(cpf.length !== 11){
      showMessage(registerMsg, "Informe um CPF válido, com 11 dígitos.", "error");
      return;
    }
    const consent = document.getElementById("registerConsent");
    if(consent && !consent.checked){
      showMessage(registerMsg, "Aceite a Política de Privacidade para criar a conta.", "error");
      return;
    }

    setLoading(btn, true, "Criando conta...");
    try{
      const user = await postJSON("/api/auth/register", {
        name: document.getElementById("registerName").value.trim(),
        email: document.getElementById("registerEmail").value.trim(),
        cpf,
        password,
        "cf-turnstile-response": tokenTurnstile("cadastro"),
      });
      window.location.href = destinationFor(user);
    }catch(err){
      showMessage(registerMsg, err.message, "error");
      setLoading(btn, false);
      reiniciarTurnstile("cadastro");
    }
  });

  const forgotForm = document.getElementById("forgotForm");
  const forgotMsg = document.getElementById("forgotMsg");
  forgotForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("forgotSubmitBtn");
    showMessage(forgotMsg, "", null);

    const emailValue = document.getElementById("forgotEmail").value.trim();
    if(!emailValue){
      showMessage(forgotMsg, "Informe o e-mail da sua conta.", "error");
      return;
    }

    setLoading(btn, true, "Enviando...");
    try{
      const data = await postJSON("/api/auth/forgot-password", { email: emailValue, "cf-turnstile-response": tokenTurnstile("esqueci") });
      showMessage(forgotMsg, data.message || "Se existir uma conta com esse e-mail, enviamos o link de redefinição.", "success");
      forgotForm.reset();
    }catch(err){
      reiniciarTurnstile("esqueci");
      showMessage(forgotMsg, err.message, "error");
    }finally{
      setLoading(btn, false);
    }
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".password-toggle-btn");
    if(!btn) return;
    const input = document.getElementById(btn.dataset.target);
    if(!input) return;
    const showing = input.type === "text";
    input.type = showing ? "password" : "text";
    btn.setAttribute("aria-pressed", String(!showing));
    btn.setAttribute("aria-label", showing ? "Mostrar senha" : "Ocultar senha");
    btn.querySelector("i").className = showing ? "bi bi-eye" : "bi bi-eye-slash";
  });

  PLCAuth.aoSaberDaSessao(({ user }) => {
    const authForms = document.getElementById("authForms");
    const alreadyBox = document.getElementById("alreadyLoggedIn");
    if(user && authForms && alreadyBox){
      authForms.classList.add("d-none");
      alreadyBox.classList.remove("d-none");
      document.getElementById("alreadyName").textContent = window.ArteCliente.primeiroNome(user);
      const primaryLink = document.getElementById("alreadyPrimaryLink");
      if(primaryLink && user.isAdmin){
        primaryLink.href = "admin.html";
        primaryLink.textContent = "Abrir o painel da loja";
      }
    }
  });
})();

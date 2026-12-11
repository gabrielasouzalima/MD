const trackingForm = document.querySelector("#tracking-form");
const trackingStatus = document.querySelector("#tracking-status");
const trackingResult = document.querySelector("#tracking-result");
const requestForm = document.querySelector("#request-form");
const requestStatus = document.querySelector("#request-status");

const escapeHtml = (value = "") => String(value).replace(/[&<>'"]/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;","\"":"&quot;"}[character]));

trackingForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const plate = document.querySelector("#tracking-plate").value.trim().toUpperCase().replace(/\s/g, "");
  trackingStatus.textContent = "Consultando...";
  trackingResult.innerHTML = "";

  try {
    const apiBase = window.AUTO_POSITION_API_URL || "https://md-production-4357c881.up.railway.app";
    const response = await fetch(`${apiBase}/api/public/veiculo/${encodeURIComponent(plate)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Veículo não encontrado.");

    const stageIndex = { entrada: 1, aguardando_diagnostico: 2, em_manutencao: 3, aguardando_revisao: 4, finalizado: 5 };
    const current = stageIndex[data.etapa_id] || 1;
    trackingStatus.textContent = "";
    trackingResult.innerHTML = `<article class="public-tracking-card"><h3>${escapeHtml(data.placa)} • ${escapeHtml(data.marca)} ${escapeHtml(data.modelo)}</h3><p><strong>Etapa:</strong> ${escapeHtml(data.etapa)}</p><p><strong>Responsável:</strong> ${escapeHtml(data.responsavel || "A definir")}</p><p><strong>Previsão:</strong> ${data.previsao_entrega ? new Date(`${data.previsao_entrega}T12:00:00`).toLocaleDateString("pt-BR") : "A confirmar"}</p><div class="public-progress"><i style="width:${current * 20}%"></i></div></article>`;
  } catch (error) {
    trackingStatus.textContent = error.message;
  }
});

requestForm?.addEventListener("submit", async event => {
  event.preventDefault();
  requestStatus.textContent = "Enviando solicitação...";
  const formData = new FormData(requestForm);
  const payload = {
    nome: formData.get("nome"),
    telefone: formData.get("telefone"),
    placa: formData.get("placa"),
    modelo: formData.get("modelo"),
    servico: formData.get("servico")
  };

  try {
    const apiBase = window.AUTO_POSITION_API_URL || "https://md-production-4357c881.up.railway.app";
    const response = await fetch(`${apiBase}/api/public/solicitacoes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível enviar a solicitação.");
    requestForm.reset();
    requestStatus.textContent = "Solicitação enviada. A equipe poderá consultar os dados no sistema.";
  } catch (error) {
    requestStatus.textContent = error.message;
  }
});

const year = document.querySelector("#current-year");
if (year) year.textContent = new Date().getFullYear();

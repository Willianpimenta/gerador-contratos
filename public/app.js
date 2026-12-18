const $ = (sel) => document.querySelector(sel);
let templates = [];
let lastText = "";

const api = async (url, body) => {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Erro"), { data, status: res.status });
  return data;
};

const current = () => templates.find((t) => t.id === $("#template").value);

function renderForm() {
  const t = current();
  $("#template-desc").textContent = t.description;
  $("#form").innerHTML = "";
  for (const f of t.fields) {
    const label = document.createElement("label");
    label.className = "field";
    label.innerHTML = `<span>${f.label}${f.required ? " *" : ""}</span>`;
    const input = document.createElement(f.type === "textarea" ? "textarea" : "input");
    input.name = f.key;
    if (f.type === "date") input.type = "date";
    if (f.type === "integer") input.inputMode = "numeric";
    if (f.type === "money") input.placeholder = "2.500,00";
    if (f.type === "document") input.placeholder = "000.000.000-00";
    if (f.placeholder) input.placeholder = f.placeholder;
    if (f.default) input.value = f.default;
    if (f.type === "textarea") input.rows = 2;
    label.append(input);
    $("#form").append(label);
  }
}

function formValues() {
  return Object.fromEntries(new FormData($("#form")).entries());
}

function showErrors(details = []) {
  document.querySelectorAll(".field.invalid").forEach((el) => el.classList.remove("invalid"));
  const box = $("#errors");
  if (!details.length) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.innerHTML = "<strong>Corrija os campos:</strong><ul>" + details.map((d) => `<li>${d.message}</li>`).join("") + "</ul>";
  for (const d of details) $(`[name="${d.field}"]`)?.closest(".field")?.classList.add("invalid");
}

async function extract() {
  const status = $("#ai-status");
  status.textContent = "Lendo a descrição...";
  $("#extract").disabled = true;
  try {
    const { fields, missing } = await api("/api/ai/extract", {
      templateId: current().id,
      description: $("#description").value,
    });
    let filled = 0;
    for (const [key, value] of Object.entries(fields)) {
      if (value) {
        $(`[name="${key}"]`).value = value;
        filled++;
      }
    }
    status.textContent =
      `${filled} campo(s) preenchido(s).` + (missing.length ? ` Faltou informar: ${missing.join(", ")}.` : "");
  } catch (err) {
    status.textContent = err.message;
  } finally {
    $("#extract").disabled = false;
  }
}

async function generate() {
  try {
    const { html, text } = await api("/api/contracts", { templateId: current().id, fields: formValues() });
    showErrors();
    lastText = text;
    $("#contract").innerHTML = html;
    $("#toolbar").hidden = false;
    $("#review-box").hidden = true;
    $("#contract").scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    showErrors(err.data?.details ?? [{ message: err.message }]);
  }
}

async function review() {
  const box = $("#review-box");
  box.hidden = false;
  box.innerHTML = "<p>Revisando o contrato...</p>";
  try {
    const { resumo, pontos } = await api("/api/ai/review", { text: lastText });
    const icon = { alta: "🔴", media: "🟡", baixa: "🟢" };
    box.innerHTML =
      `<h3>Revisão da IA</h3><p>${resumo}</p>` +
      (pontos.length
        ? "<ul>" + pontos.map((p) => `<li>${icon[p.gravidade]} <strong>${p.trecho}:</strong> ${p.observacao}</li>`).join("") + "</ul>"
        : "<p>Nenhum ponto de atenção encontrado.</p>");
  } catch (err) {
    box.innerHTML = `<p>${err.message}</p>`;
  }
}

$("#template").addEventListener("change", () => {
  renderForm();
  showErrors();
});
$("#extract").addEventListener("click", extract);
$("#generate").addEventListener("click", generate);
$("#review").addEventListener("click", review);
$("#print").addEventListener("click", () => window.print());
$("#copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(lastText);
  $("#copy").textContent = "✅ Copiado";
  setTimeout(() => ($("#copy").textContent = "📋 Copiar texto"), 1500);
});

templates = await api("/api/templates");
$("#template").innerHTML = templates.map((t) => `<option value="${t.id}">${t.name}</option>`).join("");
renderForm();

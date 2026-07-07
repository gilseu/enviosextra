const STORAGE_KEY = "corridasEnviosExtraV2";
let corridas = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let deferredPrompt = null;

const $ = id => document.getElementById(id);
const moeda = valor => Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const numero = id => Number($(id).value || 0);

function hoje() {
  return new Date().toISOString().slice(0, 10);
}

function calcularGasto(km, kmLitro, precoLitro) {
  if (!km || !kmLitro || !precoLitro) return 0;
  return (km / kmLitro) * precoLitro;
}

function atualizarPreview() {
  const valor = numero("valor");
  const gasto = calcularGasto(numero("km"), numero("kmLitro"), numero("precoLitro"));
  $("previewCombustivel").textContent = moeda(gasto);
  $("previewLiquido").textContent = moeda(valor - gasto);
}

function salvarStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(corridas));
  renderizar();
}

function limparFormulario() {
  $("formCorrida").reset();
  $("editingId").value = "";
  $("data").value = hoje();
  $("formTitle").textContent = "Nova corrida";
  $("submitBtn").textContent = "Salvar corrida";
  $("cancelEditBtn").classList.add("hidden");
  atualizarPreview();
}

function salvarCorrida(e) {
  e.preventDefault();

  const idEditando = $("editingId").value;
  const km = numero("km");
  const kmLitro = numero("kmLitro");
  const precoLitro = numero("precoLitro");
  const valor = numero("valor");
  const combustivel = calcularGasto(km, kmLitro, precoLitro);

  const corrida = {
    id: idEditando ? Number(idEditando) : Date.now(),
    data: $("data").value,
    local: $("local").value.trim(),
    valor,
    km,
    kmLitro,
    precoLitro,
    obs: $("obs").value.trim(),
    combustivel,
    liquido: valor - combustivel,
    atualizadoEm: new Date().toISOString()
  };

  if (idEditando) {
    corridas = corridas.map(c => c.id === Number(idEditando) ? corrida : c);
  } else {
    corridas.unshift(corrida);
  }

  salvarStorage();
  limparFormulario();
}

function editarCorrida(id) {
  const c = corridas.find(item => item.id === id);
  if (!c) return;

  $("editingId").value = c.id;
  $("data").value = c.data;
  $("local").value = c.local;
  $("valor").value = c.valor;
  $("km").value = c.km;
  $("kmLitro").value = c.kmLitro;
  $("precoLitro").value = c.precoLitro;
  $("obs").value = c.obs || "";
  $("formTitle").textContent = "Editando corrida";
  $("submitBtn").textContent = "Salvar alterações";
  $("cancelEditBtn").classList.remove("hidden");
  atualizarPreview();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function excluirCorrida(id) {
  if (!confirm("Excluir esta corrida?")) return;
  corridas = corridas.filter(c => c.id !== id);
  salvarStorage();
}

function corridasFiltradas() {
  const inicio = $("filtroInicio").value;
  const fim = $("filtroFim").value;
  const local = $("filtroLocal").value.toLowerCase().trim();

  return corridas.filter(c => {
    const okInicio = !inicio || c.data >= inicio;
    const okFim = !fim || c.data <= fim;
    const okLocal = !local || c.local.toLowerCase().includes(local);
    return okInicio && okFim && okLocal;
  });
}

function atualizarDashboard(dados) {
  const bruto = dados.reduce((s, c) => s + c.valor, 0);
  const combustivel = dados.reduce((s, c) => s + c.combustivel, 0);
  const liquido = dados.reduce((s, c) => s + c.liquido, 0);
  const km = dados.reduce((s, c) => s + c.km, 0);

  $("totalBruto").textContent = moeda(bruto);
  $("totalCombustivel").textContent = moeda(combustivel);
  $("totalLiquido").textContent = moeda(liquido);
  $("totalKm").textContent = `${km.toFixed(1)} km`;
}

function renderResumoLocal(dados) {
  const box = $("resumoLocal");
  const porLocal = {};

  dados.forEach(c => {
    if (!porLocal[c.local]) porLocal[c.local] = { bruto: 0, liquido: 0, km: 0, count: 0 };
    porLocal[c.local].bruto += c.valor;
    porLocal[c.local].liquido += c.liquido;
    porLocal[c.local].km += c.km;
    porLocal[c.local].count += 1;
  });

  const entradas = Object.entries(porLocal).sort((a, b) => b[1].liquido - a[1].liquido);

  if (!entradas.length) {
    box.innerHTML = `<p class="text-slate-400 text-sm">Nenhum registro no filtro atual.</p>`;
    return;
  }

  box.innerHTML = entradas.map(([local, r]) => `
    <article class="bg-slate-800 rounded-2xl p-3 border border-slate-700">
      <h3 class="font-black">${escapeHtml(local)}</h3>
      <p class="text-sm text-slate-400">${r.count} corrida(s) • ${r.km.toFixed(1)} km</p>
      <p class="text-sm">Bruto: <strong class="text-green-400">${moeda(r.bruto)}</strong></p>
      <p class="text-sm">Líquido: <strong class="text-blue-400">${moeda(r.liquido)}</strong></p>
    </article>
  `).join("");
}

function renderLista(dados) {
  const lista = $("listaCorridas");
  if (!dados.length) {
    lista.innerHTML = `<p class="text-slate-400 text-sm">Nenhuma corrida salva.</p>`;
    return;
  }

  lista.innerHTML = dados.map(c => `
    <article class="bg-slate-800 border border-slate-700 rounded-2xl p-4 space-y-3">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-xs text-slate-400">${formatarData(c.data)}</p>
          <h3 class="font-black text-lg">${escapeHtml(c.local)}</h3>
          ${c.obs ? `<p class="text-sm text-slate-400 mt-1">${escapeHtml(c.obs)}</p>` : ""}
        </div>
        <strong class="text-blue-400 text-lg">${moeda(c.liquido)}</strong>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
        <div class="bg-slate-900 rounded-xl p-2"><span class="text-slate-400 block text-xs">Bruto</span>${moeda(c.valor)}</div>
        <div class="bg-slate-900 rounded-xl p-2"><span class="text-slate-400 block text-xs">KM</span>${c.km.toFixed(1)}</div>
        <div class="bg-slate-900 rounded-xl p-2"><span class="text-slate-400 block text-xs">KM/L</span>${c.kmLitro.toFixed(1)}</div>
        <div class="bg-slate-900 rounded-xl p-2"><span class="text-slate-400 block text-xs">Comb.</span>${moeda(c.combustivel)}</div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button onclick="editarCorrida(${c.id})" class="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black p-2 rounded-xl">Editar</button>
        <button onclick="excluirCorrida(${c.id})" class="bg-red-600 hover:bg-red-700 font-black p-2 rounded-xl">Excluir</button>
      </div>
    </article>
  `).join("");
}

function renderizar() {
  const dados = corridasFiltradas();
  atualizarDashboard(dados);
  renderResumoLocal(dados);
  renderLista(dados);
}

function limparFiltros() {
  $("filtroInicio").value = "";
  $("filtroFim").value = "";
  $("filtroLocal").value = "";
  renderizar();
}

function exportarBackup() {
  const blob = new Blob([JSON.stringify(corridas, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `backup-envios-extra-${hoje()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importarBackup(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const dados = JSON.parse(reader.result);
      if (!Array.isArray(dados)) throw new Error("Formato inválido");
      corridas = dados;
      salvarStorage();
      alert("Backup importado com sucesso.");
    } catch {
      alert("Não foi possível importar este arquivo.");
    }
  };
  reader.readAsText(file);
}

function formatarData(data) {
  if (!data) return "";
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

function escapeHtml(texto) {
  return String(texto || "").replace(/[&<>'"]/g, tag => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
  }[tag]));
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredPrompt = event;
  $("installBtn").classList.remove("hidden");
});

$("installBtn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $("installBtn").classList.add("hidden");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("service-worker.js"));
}

$("formCorrida").addEventListener("submit", salvarCorrida);
$("cancelEditBtn").addEventListener("click", limparFormulario);
["valor", "km", "kmLitro", "precoLitro"].forEach(id => $(id).addEventListener("input", atualizarPreview));
["filtroInicio", "filtroFim", "filtroLocal"].forEach(id => $(id).addEventListener("input", renderizar));

limparFormulario();
renderizar();

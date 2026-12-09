const SUPABASE_URL = "https://umrbxqkktcivuszwcrqt.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KGPYUQAe673jSaGWMeU7eA_rqh_WrTp";
const ADMIN_EMAIL = "guidomousinho654@gmail.com";
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const sections = {
  destinations: { title: "Destinos turísticos", description: "Destinos e províncias de Moçambique.", kind: "destination", categories: ["Praia", "Natureza", "Cultura", "Província", "Cidade"] },
  stays: { title: "Hotéis e alojamentos", description: "Estabelecimentos de hospedagem e estadia.", kind: "stay", categories: ["Hotel", "Alojamento", "Lodge", "Resort", "Guest house"] },
  partners: { title: "Empresas e guias turísticos", description: "Parceiros comerciais, restaurantes e profissionais de turismo.", kind: "partner", categories: ["Empresa", "Restaurante", "Guia turístico", "Experiência", "Actividade"] },
  ads: { title: "Anúncios e patrocinadores", description: "Campanhas pagas, destaques e períodos de publicidade.", kind: "ad", categories: ["Patrocinado", "Banner", "Destaque", "Parceiro"] },
  content: { title: "Fotografias e conteúdos", description: "Biblioteca de imagens e conteúdos editoriais do portal.", kind: "content", categories: ["Fotografia", "Artigo", "Página", "Experiência"] }
};
let currentView = "overview";
let records = [];
let toastTimer;
const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

function showMessage(element, message, error = false) { element.textContent = message; element.classList.toggle("error", error); }
function notify(message, error = false) { const toast = $("#toast"); toast.textContent = message; toast.classList.toggle("error", error); toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 3200); }
function statusText(status) { return ({ published: "Publicado", draft: "Rascunho", active: "Activo", expired: "Expirado" })[status] || status; }
function statusClass(status) { return ["published", "draft", "active", "expired"].includes(status) ? status : "draft"; }

function displayApp(user) {
  if ((user.email || "").toLowerCase() !== ADMIN_EMAIL) {
    supabase.auth.signOut();
    showMessage($("#login-message"), "Esta conta não tem autorização para aceder ao painel.", true);
    return;
  }
  $("#login-view").hidden = true;
  $("#admin-app").hidden = false;
  $("#account-email").textContent = user.email;
  loadRecords();
  loadSettings();
}

$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button[type=submit]");
  const email = $("#email").value.trim().toLowerCase();
  if (email !== ADMIN_EMAIL) return showMessage($("#login-message"), "Apenas a conta de administrador autorizada pode entrar.", true);
  button.disabled = true;
  showMessage($("#login-message"), "A verificar credenciais…");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: $("#password").value });
  button.disabled = false;
  if (error) return showMessage($("#login-message"), "Não foi possível iniciar sessão. Verifique a palavra-passe e se o provedor Email está activo no Supabase.", true);
  showMessage($("#login-message"), "Sessão iniciada.");
  displayApp(data.user);
});

supabase.auth.getSession().then(({ data, error }) => {
  if (error) return;
  if (data.session) displayApp(data.session.user);
});
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user && !$("#admin-app").hidden) displayApp(session.user);
  if (!session) { $("#admin-app").hidden = true; $("#login-view").hidden = false; }
});

$("#signout-button").addEventListener("click", async () => { await supabase.auth.signOut(); $("#password").value = ""; showMessage($("#login-message"), "Sessão terminada."); });

async function loadRecords() {
  const { data, error } = await supabase.from("visitmoz_content").select("id,kind,title,category,location,description,image_url,status,featured,starts_at,ends_at,created_at").order("created_at", { ascending: false });
  if (error) { notify("Não foi possível carregar os dados. Execute supabase-setup.sql no Supabase.", true); records = []; }
  else records = data || [];
  updateOverview();
  if (sections[currentView]) renderRecords();
}
function updateOverview() {
  const count = (kind) => records.filter((row) => row.kind === kind && row.status !== "draft").length;
  $("#stat-destinations").textContent = count("destination");
  $("#stat-stays").textContent = count("stay");
  $("#stat-ads").textContent = records.filter((row) => row.kind === "ad" && row.status === "active" && (!row.ends_at || row.ends_at >= new Date().toISOString().slice(0, 10))).length;
  $("#stat-partners").textContent = count("partner");
  const recent = records.slice(0, 5);
  $("#recent-list").innerHTML = recent.length ? recent.map((row) => `<div class="recent-row"><span class="recent-dot ${statusClass(row.status)}"></span><div><strong>${escapeHTML(row.title)}</strong><small>${escapeHTML(row.category)} · ${escapeHTML(row.location || "Sem localização")}</small></div><span class="badge ${statusClass(row.status)}">${statusText(row.status)}</span></div>`).join("") : '<div class="empty-state">Ainda não existem conteúdos. Crie o primeiro registo.</div>';
}

function openView(view) {
  currentView = view;
  document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach((el) => el.classList.toggle("active", el.dataset.view === view));
  const title = view === "overview" ? "Visão geral" : view === "settings" ? "Configurações" : sections[view]?.title;
  $("#top-title").textContent = title || "Visão geral";
  if (view === "overview" || view === "settings") $("#view-" + view).classList.add("active");
  else {
    $("#view-records").classList.add("active");
    const section = sections[view];
    $("#section-title").textContent = section.title;
    $("#section-description").textContent = section.description;
    $("#section-eyebrow").textContent = "GESTÃO · " + section.title.toLocaleUpperCase("pt");
    $("#add-record").textContent = "＋ " + (view === "ads" ? "Criar anúncio" : "Adicionar");
    $("#search-input").value = "";
    $("#status-filter").value = "all";
    renderRecords();
  }
  $("#sidebar").classList.remove("open");
}
document.querySelectorAll(".nav-item").forEach((button) => button.addEventListener("click", () => openView(button.dataset.view)));
document.querySelectorAll("[data-goto]").forEach((button) => button.addEventListener("click", () => openView(button.dataset.goto)));
$("#sidebar-toggle").addEventListener("click", () => $("#sidebar").classList.toggle("open"));

function renderRecords() {
  if (!sections[currentView]) return;
  const kind = sections[currentView].kind;
  const query = $("#search-input").value.trim().toLocaleLowerCase("pt");
  const status = $("#status-filter").value;
  const filtered = records.filter((row) => row.kind === kind && (status === "all" || row.status === status) && `${row.title} ${row.location || ""} ${row.category}`.toLocaleLowerCase("pt").includes(query));
  $("#records-body").innerHTML = filtered.map((row) => {
    const period = row.kind === "ad" ? `${row.starts_at || "—"} → ${row.ends_at || "Sem fim"}` : "—";
    return `<tr><td><div class="record-name">${row.image_url ? `<img src="${escapeHTML(row.image_url)}" alt="" loading="lazy">` : '<span class="record-placeholder">✳</span>'}<strong>${escapeHTML(row.title)}</strong>${row.featured ? '<span class="featured-mark" title="Destaque patrocinado">✦</span>' : ""}</div></td><td>${escapeHTML(row.category)}</td><td>${escapeHTML(row.location || "—")}</td><td><span class="badge ${statusClass(row.status)}">${statusText(row.status)}</span></td><td class="period">${escapeHTML(period)}</td><td><div class="row-actions"><button data-edit="${row.id}" aria-label="Editar ${escapeHTML(row.title)}">Editar</button><button class="delete-action" data-delete="${row.id}" aria-label="Eliminar ${escapeHTML(row.title)}">Eliminar</button></div></td></tr>`;
  }).join("");
  $("#records-empty").hidden = filtered.length !== 0;
  $("#records-body").querySelectorAll("[data-edit]").forEach((button) => button.addEventListener("click", () => editRecord(button.dataset.edit)));
  $("#records-body").querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", () => deleteRecord(button.dataset.delete)));
}
$("#search-input").addEventListener("input", renderRecords);
$("#status-filter").addEventListener("change", renderRecords);

function openRecord(kind, row = null) {
  const section = Object.values(sections).find((item) => item.kind === kind) || sections.content;
  $("#record-form").reset();
  $("#record-id").value = row?.id || "";
  $("#record-kind").value = kind;
  $("#dialog-title").textContent = row ? "Editar conteúdo" : kind === "ad" ? "Criar anúncio patrocinado" : "Adicionar conteúdo";
  $("#record-category").innerHTML = section.categories.map((cat) => `<option value="${escapeHTML(cat)}">${escapeHTML(cat)}</option>`).join("");
  $("#record-title").value = row?.title || "";
  $("#record-category").value = row?.category || section.categories[0];
  $("#record-status").value = row?.status || (kind === "ad" ? "active" : "published");
  $("#record-location").value = row?.location || "";
  $("#record-description").value = row?.description || "";
  $("#record-image").value = row?.image_url || "";
  $("#record-start").value = row?.starts_at || "";
  $("#record-end").value = row?.ends_at || "";
  $("#record-featured").checked = Boolean(row?.featured);
  showMessage($("#dialog-message"), "");
  $("#record-dialog").showModal();
}
function editRecord(id) { const row = records.find((item) => item.id === id); if (row) openRecord(row.kind, row); }
$("#add-record").addEventListener("click", () => openRecord(sections[currentView].kind));
document.querySelectorAll("[data-create]").forEach((button) => button.addEventListener("click", () => { openView(button.dataset.create === "ad" ? "ads" : "destinations"); openRecord(button.dataset.create); }));
$("#close-dialog").addEventListener("click", () => $("#record-dialog").close());
$("#cancel-dialog").addEventListener("click", () => $("#record-dialog").close());

$("#record-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#save-record");
  const start = $("#record-start").value || null;
  const end = $("#record-end").value || null;
  if (start && end && end < start) return showMessage($("#dialog-message"), "A data de fim tem de ser posterior à data de início.", true);
  const payload = { kind: $("#record-kind").value, title: $("#record-title").value.trim(), category: $("#record-category").value, status: $("#record-status").value, location: $("#record-location").value.trim() || null, description: $("#record-description").value.trim() || null, image_url: $("#record-image").value.trim() || null, starts_at: start, ends_at: end, featured: $("#record-featured").checked };
  button.disabled = true;
  const id = $("#record-id").value;
  const request = id ? supabase.from("visitmoz_content").update(payload).eq("id", id) : supabase.from("visitmoz_content").insert(payload);
  const { error } = await request;
  button.disabled = false;
  if (error) return showMessage($("#dialog-message"), "Não foi possível guardar. Confirme se executou o ficheiro supabase-setup.sql.", true);
  $("#record-dialog").close(); notify("Conteúdo guardado com sucesso."); await loadRecords();
});
async function deleteRecord(id) {
  const row = records.find((item) => item.id === id);
  if (!row || !window.confirm(`Eliminar “${row.title}”? Esta acção não pode ser desfeita.`)) return;
  const { error } = await supabase.from("visitmoz_content").delete().eq("id", id);
  if (error) return notify("Não foi possível eliminar o registo.", true);
  notify("Registo eliminado."); await loadRecords();
}

async function loadSettings() {
  const { data } = await supabase.from("visitmoz_settings").select("value").eq("key", "languages").maybeSingle();
  const languages = data?.value?.enabled || ["pt"];
  document.querySelectorAll('input[name="language"]').forEach((input) => { input.checked = languages.includes(input.value); });
}
$("#languages-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const enabled = [...document.querySelectorAll('input[name="language"]:checked')].map((input) => input.value);
  if (!enabled.length) return showMessage($("#settings-message"), "Seleccione pelo menos um idioma.", true);
  const { error } = await supabase.from("visitmoz_settings").upsert({ key: "languages", value: { enabled } }, { onConflict: "key" });
  showMessage($("#settings-message"), error ? "Não foi possível guardar. Execute supabase-setup.sql." : "Idiomas guardados.", Boolean(error));
});

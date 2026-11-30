const cards = [...document.querySelectorAll("[data-product]")];
const search = document.querySelector("#search");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const results = document.querySelector("[data-results]");
const drawer = document.querySelector("[data-selection-drawer]");
const drawerPanel = document.querySelector(".drawer-panel");
const selectionItems = document.querySelector("[data-selection-items]");
const countLabels = [...document.querySelectorAll("[data-selection-count], [data-drawer-count]")];
const whatsappLink = document.querySelector("[data-whatsapp-link]");
const dialog = document.querySelector("[data-product-dialog]");
const toast = document.querySelector("[data-toast]");
const pieceProgress = document.querySelector("[data-piece-progress]");
const pieceProgressLabel = document.querySelector("[data-piece-progress-label]");
const pieceProgressRemaining = document.querySelector("[data-piece-progress-remaining]");
const progressBar = document.querySelector("[data-progress-bar]");
const selection = new Map();
let activeFilter = "all";
let purchaseMode = "varejo";
let toastTimer;
let lastFocused;
const whatsappNumber = "5585999484768";

function productFrom(card) {
  return {id: card.dataset.id, name: card.dataset.name, price: card.dataset.price, image: card.dataset.image};
}

function updateProducts() {
  const query = search.value.trim().toLocaleLowerCase("pt-BR");
  let visible = 0;
  for (const card of cards) {
    const matchesText = !query || `${card.dataset.search} ${card.dataset.name}`.toLocaleLowerCase("pt-BR").includes(query);
    const matchesFilter = activeFilter === "all" || card.dataset.color === activeFilter;
    const show = matchesText && matchesFilter;
    card.hidden = !show;
    if (show) visible += 1;
  }
  results.textContent = String(visible).padStart(2, "0");
  let empty = document.querySelector(".no-results");
  if (!visible && !empty) {
    empty = document.createElement("p");
    empty.className = "no-results";
    empty.textContent = "Não encontramos um modelo com esse termo. Tente outra cor ou fale com a loja.";
    document.querySelector("#product-grid").append(empty);
  } else if (visible && empty) empty.remove();
}

function renderSelection() {
  const items = [...selection.values()];
  const modelCount = items.length;
  const pieceCount = items.reduce((total, item) => total + item.quantity, 0);
  countLabels[0].textContent = String(modelCount);
  countLabels[1].textContent = `(${modelCount} ${modelCount === 1 ? "modelo" : "modelos"})`;
  pieceProgress.hidden = purchaseMode !== "atacado" || modelCount === 0;
  if (purchaseMode === "atacado" && modelCount) {
    const remaining = Math.max(0, 10 - pieceCount);
    pieceProgressLabel.textContent = `${pieceCount} de 10 peças selecionadas`;
    pieceProgressRemaining.textContent = remaining ? `Faltam ${remaining}` : "Mínimo atingido";
    progressBar.style.width = `${Math.min(100, (pieceCount / 10) * 100)}%`;
  }
  if (!modelCount) {
    selectionItems.innerHTML = '<p class="empty-selection">Sua seleção está vazia.<br /><a href="#catalogo" data-close-selection>Escolha um modelo para começar ↗</a></p>';
    whatsappLink.href = "#";
    whatsappLink.setAttribute("aria-disabled", "true");
    whatsappLink.classList.add("is-disabled");
  } else {
    selectionItems.innerHTML = items.map(item => `<article class="selected-item"><img src="${item.image}" alt="" /><div class="selected-details"><strong>${item.name}</strong><small>R$ ${item.price} · referência atacado</small><div class="quantity-controls" aria-label="Quantidade de ${item.name}"><button type="button" data-quantity-change="-1" data-quantity-id="${item.id}" aria-label="Diminuir ${item.name}">−</button><output>${item.quantity}</output><button type="button" data-quantity-change="1" data-quantity-id="${item.id}" aria-label="Aumentar ${item.name}">+</button></div></div><button class="remove-item" type="button" data-remove="${item.id}" aria-label="Remover ${item.name}">Remover</button></article>`).join("");
    const names = items.map(item => `• ${item.name} — ${item.quantity} un. (R$ ${item.price} ref. atacado)`).join("\n");
    const mode = purchaseMode === "atacado" ? `Atacado (a partir de 10 peças; combinando modelos). Total selecionado: ${pieceCount} peças.` : "Varejo.";
    const message = `Oi! Encontrei estes modelos na vitrine da Bonés e Companhia e queria confirmar disponibilidade, valores atualizados e condições.\nConsulta: ${mode}\n${names}`;
    whatsappLink.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    whatsappLink.removeAttribute("aria-disabled");
    whatsappLink.classList.remove("is-disabled");
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2300);
}

function openDrawer() {
  lastFocused = document.activeElement;
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  document.querySelectorAll(".site-header, main, .site-footer, .announcement").forEach(node => { node.inert = true; });
  document.body.classList.add("drawer-open");
  drawerPanel.focus();
}

function closeDrawer() {
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  document.querySelectorAll(".site-header, main, .site-footer, .announcement").forEach(node => { node.inert = false; });
  document.body.classList.remove("drawer-open");
  lastFocused?.focus?.();
}

function addProduct(card) {
  const product = productFrom(card);
  if (selection.has(product.id)) {
    selection.get(product.id).quantity += 1;
    showToast(`Mais uma unidade de ${product.name} foi adicionada.`);
  } else {
    selection.set(product.id, {...product, quantity: 1});
    showToast(`${product.name} foi adicionado à sua seleção.`);
  }
  renderSelection();
}

search.addEventListener("input", updateProducts);
search.addEventListener("keydown", event => {
  if (event.key === "Escape") { search.value = ""; updateProducts(); }
});
filterButtons.forEach(button => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  filterButtons.forEach(item => {
    const selected = item === button;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  updateProducts();
}));
cards.forEach(card => {
  card.querySelector("[data-add]").addEventListener("click", () => addProduct(card));
  card.querySelector("[data-open-product]").addEventListener("click", () => {
    const product = productFrom(card);
    document.querySelector("[data-dialog-title]").textContent = product.name;
    document.querySelector("[data-dialog-price]").textContent = product.price;
    const image = document.querySelector("[data-dialog-image]");
    image.src = product.image;
    image.alt = `Boné ${product.name}, recorte do catálogo enviado pela loja`;
    document.querySelector("[data-dialog-add]").onclick = () => { addProduct(card); dialog.close(); };
    dialog.showModal();
  });
});
document.querySelectorAll("[data-open-selection]").forEach(button => button.addEventListener("click", openDrawer));
document.querySelectorAll("[data-close-selection]").forEach(button => button.addEventListener("click", closeDrawer));
drawerPanel.addEventListener("keydown", event => {
  if (event.key !== "Tab") return;
  const controls = [...drawerPanel.querySelectorAll('a[href]:not([aria-disabled="true"]), button:not([disabled])')].filter(node => node.offsetParent !== null);
  if (!controls.length) return;
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
selectionItems.addEventListener("click", event => {
  if (event.target.closest(".empty-selection a")) closeDrawer();
  const quantityButton = event.target.closest("[data-quantity-change]");
  if (quantityButton) {
    const item = selection.get(quantityButton.dataset.quantityId);
    if (item) item.quantity = Math.max(1, item.quantity + Number(quantityButton.dataset.quantityChange));
    renderSelection();
    return;
  }
  const remove = event.target.closest("[data-remove]");
  if (!remove) return;
  selection.delete(remove.dataset.remove);
  renderSelection();
  showToast("Modelo removido da sua seleção.");
});
document.querySelectorAll('input[name="purchase-type"]').forEach(input => input.addEventListener("change", () => {
  purchaseMode = input.value;
  renderSelection();
}));
document.querySelector("[data-close-product]").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
document.addEventListener("keydown", event => {
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) { event.preventDefault(); search.focus(); }
  if (event.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer();
});
renderSelection();

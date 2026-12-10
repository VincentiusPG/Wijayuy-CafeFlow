// =========================================================================
// CafeFlow Frontend Application (Vanilla JS)
// Bergantung pada konstanta global API_BASE_URL dari config.js
// =========================================================================

const state = {
  activeTab: "pos",
  menus: [],
  customers: [],
  orders: [],
  cart: [], // [{ menu_id, quantity }]
  posSearch: "",
  posCategory: "Semua",
  menuManageSearch: "",
  customerManageSearch: "",
  orderStatusFilter: "Semua",
  isCheckingOut: false,
  demoMode: false,
};

// Fallback data statis apabila backend tidak terjangkau (mis. preview PaaS frontend-only di Vercel)
const DEMO_SEED = {
  menus: [
    { id: 1, name: "Kopi Susu Gula Aren", category: "Kopi", price: 24000, stock: 35 },
    { id: 2, name: "Iced Americano", category: "Kopi", price: 20000, stock: 40 },
    { id: 3, name: "Caramel Macchiato", category: "Kopi", price: 32000, stock: 22 },
    { id: 4, name: "Cafe Latte", category: "Kopi", price: 28000, stock: 25 },
    { id: 5, name: "Matcha Latte", category: "Non-Kopi", price: 29000, stock: 18 },
    { id: 6, name: "Signature Chocolate", category: "Non-Kopi", price: 26000, stock: 20 },
    { id: 7, name: "Iced Lychee Tea", category: "Non-Kopi", price: 22000, stock: 30 },
    { id: 8, name: "Butter Croissant", category: "Makanan", price: 25000, stock: 15 },
    { id: 9, name: "Choco Banana Bread", category: "Makanan", price: 22000, stock: 12 },
    { id: 10, name: "Chicken Katsu Rice Bowl", category: "Makanan", price: 42000, stock: 10 },
  ],
  customers: [
    { id: 1, name: "Andi Pratama", phone: "0812-3456-7890", email: "andi.pratama@example.com" },
    { id: 2, name: "Siti Rahmawati", phone: "0813-9876-5432", email: "siti.rahma@example.com" },
    { id: 3, name: "Budi Santoso", phone: "0856-1122-3344", email: "budi.santoso@example.com" },
    { id: 4, name: "Dewita Sari", phone: "0878-5566-7788", email: "dewita.sari@example.com" },
  ],
  orders: [
    {
      id: 1,
      customer_id: 1,
      items: [
        { menu_id: 1, menu_name: "Kopi Susu Gula Aren", quantity: 2, price: 24000, subtotal: 48000 },
        { menu_id: 8, menu_name: "Butter Croissant", quantity: 1, price: 25000, subtotal: 25000 },
      ],
      total_price: 73000,
      status: "Done",
      created_at: "2026-12-10T02:15:00+00:00",
    },
    {
      id: 2,
      customer_id: 2,
      items: [
        { menu_id: 5, menu_name: "Matcha Latte", quantity: 1, price: 29000, subtotal: 29000 },
        { menu_id: 10, menu_name: "Chicken Katsu Rice Bowl", quantity: 1, price: 42000, subtotal: 42000 },
      ],
      total_price: 71000,
      status: "Pending",
      created_at: "2026-12-10T05:30:00+00:00",
    },
    {
      id: 3,
      customer_id: 3,
      items: [
        { menu_id: 2, menu_name: "Iced Americano", quantity: 3, price: 20000, subtotal: 60000 },
      ],
      total_price: 60000,
      status: "Done",
      created_at: "2026-12-10T06:10:00+00:00",
    },
  ],
};

const demoStore = {
  menus: DEMO_SEED.menus.map((m) => ({ ...m })),
  customers: DEMO_SEED.customers.map((c) => ({ ...c })),
  orders: DEMO_SEED.orders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) })),
  nextIds: { menu: 11, customer: 5, order: 4 },
};

// ==========================================
// Helper Utilities
// ==========================================
function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function formatDateTime(isoString) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function extractErrorMessage(payload, fallback = "Terjadi kesalahan pada server.") {
  if (!payload) return fallback;
  if (typeof payload.detail === "string") return payload.detail;
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
  }
  return payload.message || fallback;
}

function demoApiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(options.body) : null;

  if (path === "/health") {
    return { status: "ok", hostname: "vercel-static-demo" };
  }
  if (path === "/api/menus" && method === "GET") {
    return demoStore.menus.map((m) => ({ ...m }));
  }
  if (path === "/api/menus" && method === "POST") {
    const newMenu = { id: demoStore.nextIds.menu++, ...body };
    demoStore.menus.push(newMenu);
    return { ...newMenu };
  }
  const menuMatch = path.match(/^\/api\/menus\/(\d+)$/);
  if (menuMatch) {
    const id = Number(menuMatch[1]);
    const idx = demoStore.menus.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error(`Menu #${id} tidak ditemukan.`);
    if (method === "PUT") {
      demoStore.menus[idx] = { ...demoStore.menus[idx], ...body };
      return { ...demoStore.menus[idx] };
    }
    if (method === "DELETE") {
      demoStore.menus.splice(idx, 1);
      return { deleted_id: id };
    }
  }

  if (path === "/api/customers" && method === "GET") {
    return demoStore.customers.map((c) => ({ ...c }));
  }
  if (path === "/api/customers" && method === "POST") {
    const newCustomer = { id: demoStore.nextIds.customer++, ...body };
    demoStore.customers.push(newCustomer);
    return { ...newCustomer };
  }
  const custOrdersMatch = path.match(/^\/api\/customers\/(\d+)\/orders$/);
  if (custOrdersMatch && method === "GET") {
    const id = Number(custOrdersMatch[1]);
    const customer = demoStore.customers.find((c) => c.id === id);
    if (!customer) throw new Error(`Pelanggan #${id} tidak ditemukan.`);
    const orders = demoStore.orders.filter((o) => o.customer_id === id).sort((a, b) => b.id - a.id);
    const total_spent = orders.filter((o) => o.status !== "Cancelled").reduce((s, o) => s + o.total_price, 0);
    return { customer, total_orders: orders.length, total_spent, orders };
  }
  const custMatch = path.match(/^\/api\/customers\/(\d+)$/);
  if (custMatch) {
    const id = Number(custMatch[1]);
    const idx = demoStore.customers.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error(`Pelanggan #${id} tidak ditemukan.`);
    if (method === "PUT") {
      demoStore.customers[idx] = { ...demoStore.customers[idx], ...body };
      return { ...demoStore.customers[idx] };
    }
    if (method === "DELETE") {
      demoStore.customers.splice(idx, 1);
      return { deleted_id: id };
    }
  }

  if (path === "/api/orders" && method === "GET") {
    return [...demoStore.orders].sort((a, b) => b.id - a.id);
  }
  if (path === "/api/orders" && method === "POST") {
    const customer = demoStore.customers.find((c) => c.id === body.customer_id);
    if (!customer) throw new Error("Pelanggan tidak ditemukan.");
    const items = body.items.map((it) => {
      const menu = demoStore.menus.find((m) => m.id === it.menu_id);
      if (!menu || menu.stock < it.quantity) throw new Error(`Stok '${menu ? menu.name : it.menu_id}' tidak mencukupi.`);
      menu.stock -= it.quantity;
      return {
        menu_id: menu.id,
        menu_name: menu.name,
        quantity: it.quantity,
        price: menu.price,
        subtotal: menu.price * it.quantity,
      };
    });
    const newOrder = {
      id: demoStore.nextIds.order++,
      customer_id: customer.id,
      items,
      total_price: items.reduce((s, i) => s + i.subtotal, 0),
      status: "Pending",
      created_at: new Date().toISOString(),
    };
    demoStore.orders.push(newOrder);
    return newOrder;
  }
  const orderMatch = path.match(/^\/api\/orders\/(\d+)$/);
  if (orderMatch) {
    const id = Number(orderMatch[1]);
    const idx = demoStore.orders.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error(`Pesanan #${id} tidak ditemukan.`);
    if (method === "PUT") {
      const oldStatus = demoStore.orders[idx].status;
      const newStatus = body.status;
      if (oldStatus !== "Cancelled" && newStatus === "Cancelled") {
        demoStore.orders[idx].items.forEach((it) => {
          const m = demoStore.menus.find((x) => x.id === it.menu_id);
          if (m) m.stock += it.quantity;
        });
      }
      demoStore.orders[idx].status = newStatus;
      return { ...demoStore.orders[idx] };
    }
    if (method === "DELETE") {
      demoStore.orders.splice(idx, 1);
      return { deleted_id: id };
    }
  }
  throw new Error("Endpoint demo tidak ditemukan.");
}

async function apiRequest(path, options = {}) {
  if (state.demoMode) {
    return demoApiRequest(path, options);
  }

  const url = `${API_BASE_URL}${path}`;
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(url, config);
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(extractErrorMessage(data, `HTTP ${response.status}`));
  }
  return data;
}

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const styles = {
    success: "bg-emerald-600 text-white",
    error: "bg-rose-600 text-white",
    info: "bg-stone-800 text-white",
  };

  const toast = document.createElement("div");
  toast.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center justify-between gap-3 transition-all ${styles[type] || styles.info}`;
  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button type="button" class="opacity-80 hover:opacity-100 font-bold">&times;</button>
  `;

  toast.querySelector("button").addEventListener("click", () => toast.remove());
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("opacity-0", "translate-y-1");
    setTimeout(() => toast.remove(), 220);
  }, 3500);
}

function getCategoryBadgeClass(category) {
  switch (category) {
    case "Kopi":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "Non-Kopi":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Makanan":
      return "bg-orange-100 text-orange-800 border-orange-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
}

function getOrderStatusBadgeClass(status) {
  switch (status) {
    case "Pending":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "Done":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Cancelled":
      return "bg-rose-100 text-rose-700 border-rose-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
}

// ==========================================
// Modal Controls
// ==========================================
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

// ==========================================
// Data Loading & Health Check
// ==========================================
async function checkHealth() {
  const desktopBadge = document.getElementById("health-badge");
  const mobileBadge = document.getElementById("health-badge-mobile");
  state.demoMode = false;

  try {
    const res = await apiRequest("/health");
    const label = `API Online (${res.hostname || "host"})`;
    const html = `<span class="w-2 h-2 rounded-full bg-emerald-500"></span><span>${escapeHtml(label)}</span>`;
    desktopBadge.className = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200";
    desktopBadge.innerHTML = html;
    mobileBadge.className = "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700";
    mobileBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500"></span><span>Online</span>`;
  } catch {
    state.demoMode = true;
    desktopBadge.className = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200";
    desktopBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500"></span><span>Static Demo Mode</span>`;
    mobileBadge.className = "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800";
    mobileBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500"></span><span>Demo</span>`;
  }
}

function syncCartWithMenus() {
  state.cart = state.cart
    .map((item) => {
      const menu = state.menus.find((m) => m.id === item.menu_id);
      if (!menu || menu.stock <= 0) return null;
      return {
        menu_id: item.menu_id,
        quantity: Math.min(item.quantity, menu.stock),
      };
    })
    .filter(Boolean);
}

async function loadAllData({ silent = false } = {}) {
  try {
    const [menus, customers, orders] = await Promise.all([
      apiRequest("/api/menus"),
      apiRequest("/api/customers"),
      apiRequest("/api/orders"),
    ]);

    state.menus = menus;
    state.customers = customers;
    state.orders = orders;

    syncCartWithMenus();
    renderAll();
  } catch (err) {
    if (!silent) {
      showToast(`Gagal memuat data dari backend (${API_BASE_URL}): ${err.message}`, "error");
    }
  }
}

// ==========================================
// Tab Navigation
// ==========================================
function switchTab(tabName) {
  state.activeTab = tabName;

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    const isActive = btn.dataset.tab === tabName;
    btn.className = isActive
      ? "nav-tab px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors bg-amber-700 text-white shadow-sm"
      : "nav-tab px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors text-stone-600 hover:bg-stone-100 hover:text-stone-900";
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
  });
}

// ==========================================
// Render: Tab 1 (POS / Buat Pesanan)
// ==========================================
function renderCategoryFilters() {
  document.querySelectorAll(".pos-cat-btn").forEach((btn) => {
    const isActive = btn.dataset.category === state.posCategory;
    btn.className = isActive
      ? "pos-cat-btn px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors bg-stone-900 text-white"
      : "pos-cat-btn px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors bg-stone-100 text-stone-600 hover:bg-stone-200";
  });
}

function renderPosMenus() {
  const grid = document.getElementById("pos-menu-grid");
  const keyword = state.posSearch.trim().toLowerCase();

  const filtered = state.menus.filter((m) => {
    const matchesCategory = state.posCategory === "Semua" || m.category === state.posCategory;
    const matchesSearch = !keyword || m.name.toLowerCase().includes(keyword);
    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl border border-dashed border-stone-300 p-10 text-center text-stone-500 text-sm">
        Tidak ada menu yang sesuai dengan pencarian.
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
    .map((menu) => {
      const cartItem = state.cart.find((c) => c.menu_id === menu.id);
      const inCartQty = cartItem ? cartItem.quantity : 0;
      const isOutOfStock = menu.stock <= 0;
      const isMaxReached = inCartQty >= menu.stock;
      const stockClass = isOutOfStock
        ? "text-rose-600 font-semibold"
        : menu.stock <= 5
        ? "text-amber-600 font-semibold"
        : "text-stone-500";

      return `
        <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4 ${isOutOfStock ? "opacity-70" : ""}">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getCategoryBadgeClass(menu.category)}">
                ${escapeHtml(menu.category)}
              </span>
              <span class="text-xs ${stockClass}">
                ${isOutOfStock ? "Stok Habis" : `Stok: ${menu.stock}`}
              </span>
            </div>
            <h3 class="font-bold text-stone-900 text-base leading-snug">${escapeHtml(menu.name)}</h3>
          </div>

          <div class="flex items-center justify-between pt-2 border-t border-stone-100">
            <span class="text-base font-extrabold text-amber-800">${formatRupiah(menu.price)}</span>
            <button
              type="button"
              onclick="addToCart(${menu.id})"
              ${isOutOfStock || isMaxReached ? "disabled" : ""}
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                isOutOfStock || isMaxReached
                  ? "bg-stone-200 text-stone-400 cursor-not-allowed"
                  : "bg-amber-700 hover:bg-amber-800 text-white shadow-sm"
              }"
            >
              <span>[+]</span>
              <span>${inCartQty > 0 ? `(${inCartQty})` : "Tambah"}</span>
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderCustomerDropdown() {
  const select = document.getElementById("pos-customer-select");
  const currentValue = select.value;

  const options = ['<option value="">-- Pilih Pelanggan --</option>'].concat(
    state.customers.map(
      (c) => `<option value="${c.id}">${escapeHtml(c.name)} (${escapeHtml(c.phone)})</option>`
    )
  );
  select.innerHTML = options.join("");

  if (currentValue && state.customers.some((c) => String(c.id) === currentValue)) {
    select.value = currentValue;
  }
}

function renderCart() {
  const container = document.getElementById("cart-items-container");
  const countEl = document.getElementById("cart-item-count");
  const totalEl = document.getElementById("cart-total-price");
  const clearBtn = document.getElementById("btn-clear-cart");
  const checkoutBtn = document.getElementById("btn-checkout");

  const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  countEl.textContent = `${totalItems} item dipilih`;
  clearBtn.classList.toggle("hidden", state.cart.length === 0);

  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="py-8 text-center text-stone-400 text-sm">
        Keranjang masih kosong. Pilih menu di panel kiri untuk memulai pesanan.
      </div>
    `;
    totalEl.textContent = formatRupiah(0);
    checkoutBtn.disabled = true;
    return;
  }

  let totalPrice = 0;
  container.innerHTML = state.cart
    .map((item) => {
      const menu = state.menus.find((m) => m.id === item.menu_id);
      if (!menu) return "";
      const subtotal = menu.price * item.quantity;
      totalPrice += subtotal;

      return `
        <div class="py-3 flex items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-stone-900 truncate">${escapeHtml(menu.name)}</p>
            <p class="text-xs text-stone-500">${formatRupiah(menu.price)} &times; ${item.quantity} = <span class="font-semibold text-stone-700">${formatRupiah(subtotal)}</span></p>
          </div>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              onclick="updateCartQty(${menu.id}, -1)"
              class="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-200 text-stone-700 font-bold text-sm"
            >-</button>
            <span class="w-6 text-center text-sm font-bold">${item.quantity}</span>
            <button
              type="button"
              onclick="updateCartQty(${menu.id}, 1)"
              ${item.quantity >= menu.stock ? "disabled" : ""}
              class="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed text-stone-700 font-bold text-sm"
            >+</button>
            <button
              type="button"
              onclick="removeFromCart(${menu.id})"
              class="ml-1 p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
              title="Hapus dari keranjang"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  totalEl.textContent = formatRupiah(totalPrice);
  checkoutBtn.disabled = state.isCheckingOut;
}

// ==========================================
// Cart Actions & Checkout
// ==========================================
window.addToCart = function (menuId) {
  const menu = state.menus.find((m) => m.id === menuId);
  if (!menu) return;

  const existing = state.cart.find((c) => c.menu_id === menuId);
  const nextQty = (existing ? existing.quantity : 0) + 1;

  if (nextQty > menu.stock) {
    showToast(`Stok '${menu.name}' hanya tersisa ${menu.stock}.`, "error");
    return;
  }

  if (existing) {
    existing.quantity = nextQty;
  } else {
    state.cart.push({ menu_id: menuId, quantity: 1 });
  }
  renderPosMenus();
  renderCart();
};

window.updateCartQty = function (menuId, delta) {
  const menu = state.menus.find((m) => m.id === menuId);
  const existing = state.cart.find((c) => c.menu_id === menuId);
  if (!existing || !menu) return;

  const nextQty = existing.quantity + delta;
  if (nextQty <= 0) {
    state.cart = state.cart.filter((c) => c.menu_id !== menuId);
  } else if (nextQty > menu.stock) {
    showToast(`Stok maksimal '${menu.name}' adalah ${menu.stock}.`, "error");
    return;
  } else {
    existing.quantity = nextQty;
  }

  renderPosMenus();
  renderCart();
};

window.removeFromCart = function (menuId) {
  state.cart = state.cart.filter((c) => c.menu_id !== menuId);
  renderPosMenus();
  renderCart();
};

async function handleCheckout() {
  const customerId = Number(document.getElementById("pos-customer-select").value);
  if (!customerId) {
    showToast("Silakan pilih pelanggan terlebih dahulu.", "error");
    return;
  }
  if (state.cart.length === 0) {
    showToast("Keranjang masih kosong.", "error");
    return;
  }

  state.isCheckingOut = true;
  renderCart();

  try {
    const newOrder = await apiRequest("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        customer_id: customerId,
        items: state.cart,
      }),
    });

    state.cart = [];
    await loadAllData();
    showToast(`Pesanan #${newOrder.id} berhasil dibuat (${formatRupiah(newOrder.total_price)})!`, "success");
  } catch (err) {
    showToast(`Checkout gagal: ${err.message}`, "error");
  } finally {
    state.isCheckingOut = false;
    renderCart();
  }
}

// ==========================================
// Render & CRUD: Tab 2 (Kelola Menu)
// ==========================================
function renderManageMenus() {
  const tbody = document.getElementById("manage-menu-tbody");
  const keyword = state.menuManageSearch.trim().toLowerCase();

  const filtered = state.menus.filter(
    (m) => !keyword || m.name.toLowerCase().includes(keyword) || m.category.toLowerCase().includes(keyword)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="py-8 text-center text-stone-400">Belum ada data menu.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (menu) => `
      <tr class="hover:bg-stone-50/70 transition-colors">
        <td class="py-3.5 px-5 font-mono text-xs text-stone-500">#${menu.id}</td>
        <td class="py-3.5 px-5 font-semibold text-stone-900">${escapeHtml(menu.name)}</td>
        <td class="py-3.5 px-5">
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getCategoryBadgeClass(menu.category)}">
            ${escapeHtml(menu.category)}
          </span>
        </td>
        <td class="py-3.5 px-5 font-semibold text-stone-800">${formatRupiah(menu.price)}</td>
        <td class="py-3.5 px-5">
          <span class="font-semibold ${menu.stock === 0 ? "text-rose-600" : menu.stock <= 5 ? "text-amber-600" : "text-stone-700"}">
            ${menu.stock}
          </span>
        </td>
        <td class="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
          <button
            type="button"
            onclick="openEditMenuModal(${menu.id})"
            class="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >Edit</button>
          <button
            type="button"
            onclick="deleteMenu(${menu.id})"
            class="px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >Hapus</button>
        </td>
      </tr>
    `
    )
    .join("");
}

function openAddMenuModal() {
  document.getElementById("menu-modal-title").textContent = "Tambah Menu Baru";
  document.getElementById("menu-id-input").value = "";
  document.getElementById("menu-name-input").value = "";
  document.getElementById("menu-category-input").value = "Kopi";
  document.getElementById("menu-price-input").value = "";
  document.getElementById("menu-stock-input").value = "";
  openModal("menu-modal");
}

window.openEditMenuModal = function (menuId) {
  const menu = state.menus.find((m) => m.id === menuId);
  if (!menu) return;

  document.getElementById("menu-modal-title").textContent = `Edit Menu #${menu.id}`;
  document.getElementById("menu-id-input").value = menu.id;
  document.getElementById("menu-name-input").value = menu.name;
  document.getElementById("menu-category-input").value = menu.category;
  document.getElementById("menu-price-input").value = menu.price;
  document.getElementById("menu-stock-input").value = menu.stock;
  openModal("menu-modal");
};

async function handleMenuFormSubmit(event) {
  event.preventDefault();
  const id = document.getElementById("menu-id-input").value;
  const payload = {
    name: document.getElementById("menu-name-input").value.trim(),
    category: document.getElementById("menu-category-input").value,
    price: Number(document.getElementById("menu-price-input").value),
    stock: Number(document.getElementById("menu-stock-input").value),
  };

  try {
    if (id) {
      await apiRequest(`/api/menus/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      showToast("Menu berhasil diperbarui.", "success");
    } else {
      await apiRequest("/api/menus", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      showToast("Menu baru berhasil ditambahkan.", "success");
    }
    closeModal("menu-modal");
    await loadAllData();
  } catch (err) {
    showToast(`Gagal menyimpan menu: ${err.message}`, "error");
  }
}

window.deleteMenu = async function (menuId) {
  const menu = state.menus.find((m) => m.id === menuId);
  if (!menu || !confirm(`Hapus menu "${menu.name}"?`)) return;

  try {
    await apiRequest(`/api/menus/${menuId}`, { method: "DELETE" });
    showToast(`Menu "${menu.name}" dihapus.`, "info");
    await loadAllData();
  } catch (err) {
    showToast(`Gagal menghapus menu: ${err.message}`, "error");
  }
};

// ==========================================
// Render & CRUD: Tab 3 (Kelola Pelanggan)
// ==========================================
function renderManageCustomers() {
  const tbody = document.getElementById("manage-customer-tbody");
  const keyword = state.customerManageSearch.trim().toLowerCase();

  const filtered = state.customers.filter(
    (c) =>
      !keyword ||
      c.name.toLowerCase().includes(keyword) ||
      c.email.toLowerCase().includes(keyword) ||
      c.phone.toLowerCase().includes(keyword)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="py-8 text-center text-stone-400">Belum ada data pelanggan.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (c) => `
      <tr class="hover:bg-stone-50/70 transition-colors">
        <td class="py-3.5 px-5 font-mono text-xs text-stone-500">#${c.id}</td>
        <td class="py-3.5 px-5 font-semibold text-stone-900">${escapeHtml(c.name)}</td>
        <td class="py-3.5 px-5 text-stone-700">${escapeHtml(c.phone)}</td>
        <td class="py-3.5 px-5 text-stone-600">${escapeHtml(c.email)}</td>
        <td class="py-3.5 px-5 text-right space-x-2 whitespace-nowrap">
          <button
            type="button"
            onclick="viewCustomerHistory(${c.id})"
            class="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >Riwayat Pesanan</button>
          <button
            type="button"
            onclick="openEditCustomerModal(${c.id})"
            class="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >Edit</button>
          <button
            type="button"
            onclick="deleteCustomer(${c.id})"
            class="px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >Hapus</button>
        </td>
      </tr>
    `
    )
    .join("");
}

function openAddCustomerModal() {
  document.getElementById("customer-modal-title").textContent = "Tambah Pelanggan Baru";
  document.getElementById("customer-id-input").value = "";
  document.getElementById("customer-name-input").value = "";
  document.getElementById("customer-phone-input").value = "";
  document.getElementById("customer-email-input").value = "";
  openModal("customer-modal");
}

window.openEditCustomerModal = function (customerId) {
  const c = state.customers.find((item) => item.id === customerId);
  if (!c) return;

  document.getElementById("customer-modal-title").textContent = `Edit Pelanggan #${c.id}`;
  document.getElementById("customer-id-input").value = c.id;
  document.getElementById("customer-name-input").value = c.name;
  document.getElementById("customer-phone-input").value = c.phone;
  document.getElementById("customer-email-input").value = c.email;
  openModal("customer-modal");
};

async function handleCustomerFormSubmit(event) {
  event.preventDefault();
  const id = document.getElementById("customer-id-input").value;
  const payload = {
    name: document.getElementById("customer-name-input").value.trim(),
    phone: document.getElementById("customer-phone-input").value.trim(),
    email: document.getElementById("customer-email-input").value.trim(),
  };

  try {
    if (id) {
      await apiRequest(`/api/customers/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      showToast("Data pelanggan berhasil diperbarui.", "success");
    } else {
      await apiRequest("/api/customers", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      showToast("Pelanggan baru berhasil ditambahkan.", "success");
    }
    closeModal("customer-modal");
    await loadAllData();
  } catch (err) {
    showToast(`Gagal menyimpan pelanggan: ${err.message}`, "error");
  }
}

window.deleteCustomer = async function (customerId) {
  const c = state.customers.find((item) => item.id === customerId);
  if (!c || !confirm(`Hapus pelanggan "${c.name}"?`)) return;

  try {
    await apiRequest(`/api/customers/${customerId}`, { method: "DELETE" });
    showToast(`Pelanggan "${c.name}" dihapus.`, "info");
    await loadAllData();
  } catch (err) {
    showToast(`Gagal menghapus pelanggan: ${err.message}`, "error");
  }
};

window.viewCustomerHistory = async function (customerId) {
  const subtitle = document.getElementById("history-modal-subtitle");
  const body = document.getElementById("history-modal-body");

  subtitle.textContent = "Memuat riwayat pesanan...";
  body.innerHTML = `<div class="py-8 text-center text-sm text-stone-500">Mengambil data dari server...</div>`;
  openModal("history-modal");

  try {
    const data = await apiRequest(`/api/customers/${customerId}/orders`);
    const { customer, total_orders, total_spent, orders } = data;

    subtitle.textContent = `${customer.name} • ${customer.phone} • ${customer.email}`;

    const summaryHtml = `
      <div class="grid grid-cols-2 gap-3">
        <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
          <p class="text-xs text-stone-500">Total Pesanan</p>
          <p class="text-lg font-extrabold text-stone-900">${total_orders} transaksi</p>
        </div>
        <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
          <p class="text-xs text-amber-800">Total Belanja (Non-Batal)</p>
          <p class="text-lg font-extrabold text-amber-900">${formatRupiah(total_spent)}</p>
        </div>
      </div>
    `;

    if (orders.length === 0) {
      body.innerHTML = `
        ${summaryHtml}
        <div class="py-8 text-center text-sm text-stone-400 border border-dashed border-stone-200 rounded-xl">
          Pelanggan ini belum memiliki riwayat pesanan.
        </div>
      `;
      return;
    }

    const ordersHtml = orders
      .map(
        (order) => `
        <div class="rounded-xl border border-stone-200 p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="font-bold text-stone-900">Order #${order.id}</span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getOrderStatusBadgeClass(order.status)}">
                ${escapeHtml(order.status)}
              </span>
            </div>
            <span class="text-xs text-stone-500">${formatDateTime(order.created_at)}</span>
          </div>
          <div class="bg-stone-50 rounded-lg p-3 space-y-1.5 text-xs">
            ${order.items
              .map(
                (item) => `
              <div class="flex items-center justify-between">
                <span class="text-stone-700">${escapeHtml(item.menu_name)} &times; ${item.quantity} (${formatRupiah(item.price)})</span>
                <span class="font-semibold text-stone-900">${formatRupiah(item.subtotal)}</span>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="flex items-center justify-between pt-1 text-sm">
            <span class="text-stone-500 font-medium">Total Pesanan</span>
            <span class="font-extrabold text-amber-800">${formatRupiah(order.total_price)}</span>
          </div>
        </div>
      `
      )
      .join("");

    body.innerHTML = `${summaryHtml}<div class="space-y-3">${ordersHtml}</div>`;
  } catch (err) {
    subtitle.textContent = "Gagal memuat data";
    body.innerHTML = `<div class="py-6 text-center text-sm text-rose-600">${escapeHtml(err.message)}</div>`;
  }
};

// ==========================================
// Render & CRUD: Tab 4 (Daftar Pesanan)
// ==========================================
function renderOrderStatusFilters() {
  document.querySelectorAll(".order-status-btn").forEach((btn) => {
    const isActive = btn.dataset.status === state.orderStatusFilter;
    btn.className = isActive
      ? "order-status-btn px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors bg-stone-900 text-white"
      : "order-status-btn px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors bg-stone-100 text-stone-600 hover:bg-stone-200";
  });
}

function renderManageOrders() {
  const totalOrders = state.orders.length;
  const pendingOrders = state.orders.filter((o) => o.status === "Pending").length;
  const doneOrders = state.orders.filter((o) => o.status === "Done").length;
  const revenue = state.orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((sum, o) => sum + o.total_price, 0);

  document.getElementById("stat-total-orders").textContent = totalOrders;
  document.getElementById("stat-pending-orders").textContent = pendingOrders;
  document.getElementById("stat-done-orders").textContent = doneOrders;
  document.getElementById("stat-revenue").textContent = formatRupiah(revenue);

  const tbody = document.getElementById("manage-order-tbody");
  const filtered = state.orders.filter(
    (o) => state.orderStatusFilter === "Semua" || o.status === state.orderStatusFilter
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="py-8 text-center text-stone-400">Tidak ada pesanan untuk ditampilkan.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered
    .map((order) => {
      const customer = state.customers.find((c) => c.id === order.customer_id);
      const customerName = customer ? customer.name : `Pelanggan #${order.customer_id} (Terhapus)`;
      const itemsHtml = order.items
        .map(
          (item) =>
            `<div class="text-xs text-stone-700">${escapeHtml(item.menu_name)} <span class="text-stone-400">&times;${item.quantity}</span></div>`
        )
        .join("");

      const actionButtons = [];
      if (order.status === "Pending") {
        actionButtons.push(`
          <button
            type="button"
            onclick="updateOrderStatus(${order.id}, 'Done')"
            class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >Done</button>
        `);
        actionButtons.push(`
          <button
            type="button"
            onclick="updateOrderStatus(${order.id}, 'Cancelled')"
            class="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold"
          >Cancel</button>
        `);
      } else if (order.status === "Done") {
        actionButtons.push(`
          <button
            type="button"
            onclick="updateOrderStatus(${order.id}, 'Cancelled')"
            class="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold"
          >Cancel</button>
        `);
      }

      actionButtons.push(`
        <button
          type="button"
          onclick="deleteOrder(${order.id})"
          class="px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
        >Hapus</button>
      `);

      return `
        <tr class="hover:bg-stone-50/70 transition-colors align-top">
          <td class="py-3.5 px-5 font-mono text-xs font-bold text-stone-700">#${order.id}</td>
          <td class="py-3.5 px-5 font-semibold text-stone-900">${escapeHtml(customerName)}</td>
          <td class="py-3.5 px-5 space-y-0.5">${itemsHtml}</td>
          <td class="py-3.5 px-5 font-bold text-amber-800 whitespace-nowrap">${formatRupiah(order.total_price)}</td>
          <td class="py-3.5 px-5">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getOrderStatusBadgeClass(order.status)}">
              ${escapeHtml(order.status)}
            </span>
          </td>
          <td class="py-3.5 px-5 text-xs text-stone-500 whitespace-nowrap">${formatDateTime(order.created_at)}</td>
          <td class="py-3.5 px-5 text-right whitespace-nowrap space-x-1.5">${actionButtons.join("")}</td>
        </tr>
      `;
    })
    .join("");
}

window.updateOrderStatus = async function (orderId, newStatus) {
  try {
    await apiRequest(`/api/orders/${orderId}`, {
      method: "PUT",
      body: JSON.stringify({ status: newStatus }),
    });
    showToast(`Status pesanan #${orderId} diubah menjadi ${newStatus}.`, "success");
    await loadAllData();
  } catch (err) {
    showToast(`Gagal mengubah status pesanan: ${err.message}`, "error");
  }
};

window.deleteOrder = async function (orderId) {
  if (!confirm(`Hapus pesanan #${orderId}?`)) return;
  try {
    await apiRequest(`/api/orders/${orderId}`, { method: "DELETE" });
    showToast(`Pesanan #${orderId} berhasil dihapus.`, "info");
    await loadAllData();
  } catch (err) {
    showToast(`Gagal menghapus pesanan: ${err.message}`, "error");
  }
};

// ==========================================
// Master Render & Initialization
// ==========================================
function renderAll() {
  renderCategoryFilters();
  renderPosMenus();
  renderCustomerDropdown();
  renderCart();
  renderManageMenus();
  renderManageCustomers();
  renderOrderStatusFilters();
  renderManageOrders();
}

function bindEvents() {
  // Navigation tabs
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Global refresh button
  document.getElementById("btn-refresh-all").addEventListener("click", async () => {
    await checkHealth();
    await loadAllData();
    showToast("Data berhasil dimuat ulang.", "info");
  });

  // POS filters & cart
  document.getElementById("pos-search-input").addEventListener("input", (e) => {
    state.posSearch = e.target.value;
    renderPosMenus();
  });

  document.querySelectorAll(".pos-cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.posCategory = btn.dataset.category;
      renderCategoryFilters();
      renderPosMenus();
    });
  });

  document.getElementById("btn-clear-cart").addEventListener("click", () => {
    state.cart = [];
    renderPosMenus();
    renderCart();
  });

  document.getElementById("btn-checkout").addEventListener("click", handleCheckout);

  // Manage Menus
  document.getElementById("manage-menu-search").addEventListener("input", (e) => {
    state.menuManageSearch = e.target.value;
    renderManageMenus();
  });
  document.getElementById("btn-open-add-menu").addEventListener("click", openAddMenuModal);
  document.getElementById("menu-form").addEventListener("submit", handleMenuFormSubmit);

  // Manage Customers
  document.getElementById("manage-customer-search").addEventListener("input", (e) => {
    state.customerManageSearch = e.target.value;
    renderManageCustomers();
  });
  document.getElementById("btn-open-add-customer").addEventListener("click", openAddCustomerModal);
  document.getElementById("customer-form").addEventListener("submit", handleCustomerFormSubmit);

  // Order status filters
  document.querySelectorAll(".order-status-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.orderStatusFilter = btn.dataset.status;
      renderOrderStatusFilters();
      renderManageOrders();
    });
  });

  // Close modal buttons & backdrop click
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  ["menu-modal", "customer-modal", "history-modal"].forEach((modalId) => {
    const modal = document.getElementById(modalId);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal(modalId);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      ["menu-modal", "customer-modal", "history-modal"].forEach(closeModal);
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  switchTab("pos");
  bindEvents();
  await checkHealth();
  await loadAllData();
});

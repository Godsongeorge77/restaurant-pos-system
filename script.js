const DEFAULT_STATE = {
  users: [
    { id: 1, name: "Ige Samuel Oluwanifemi", username: "admin", password: "1234", role: "Administrator", email: "admin@eatwel.ng" },
    { id: 2, name: "Adebayo Tobi", username: "cashier", password: "1234", role: "Cashier", email: "cashier@eatwel.ng" },
    { id: 3, name: "Chidi Okafor", username: "chef", password: "1234", role: "Kitchen", email: "chef@eatwel.ng" }
  ],
  menu: [
    { id: 1, name: "Jollof Rice & Chicken", cat: "Rice Dishes", price: 3500, status: "Available" },
    { id: 2, name: "Fried Rice & Beef", cat: "Rice Dishes", price: 3200, status: "Available" },
    { id: 3, name: "Ofada Rice & Ayamase", cat: "Rice Dishes", price: 4000, status: "Available" },
    { id: 4, name: "Pounded Yam & Egusi", cat: "Swallow & Soup", price: 4500, status: "Available" },
    { id: 5, name: "Amala & Ewedu", cat: "Swallow & Soup", price: 3500, status: "Available" },
    { id: 6, name: "Grilled Catfish", cat: "Grills", price: 6500, status: "Available" },
    { id: 7, name: "Chicken Suya", cat: "Grills", price: 2800, status: "Available" },
    { id: 8, name: "Chapman Cocktail", cat: "Drinks", price: 1500, status: "Available" },
    { id: 9, name: "Chilled Bottled Water", cat: "Drinks", price: 500, status: "Available" }
  ],
  inventory: [
    { id: 1, item: "Parboiled Rice", qty: 45, unit: "kg", reorder: 15, supplier: "Ogun Agro Mills" },
    { id: 2, item: "Chicken Portions", qty: 18, unit: "pcs", reorder: 20, supplier: "Fresh Farms Ltd" },
    { id: 3, item: "Vegetable Oil", qty: 30, unit: "liters", reorder: 10, supplier: "Golden Oil Co" },
    { id: 4, item: "Egusi Melon", qty: 8, unit: "kg", reorder: 10, supplier: "Saapade Market" },
    { id: 5, item: "Catfish", qty: 22, unit: "pcs", reorder: 10, supplier: "RiverSide Farms" }
  ],
  orders: [
    {
      id: 1001, customer: "Tunde Bakare", type: "Dine-in", table: "T4",
      items: [{ name: "Jollof Rice & Chicken", qty: 2, price: 3500 }],
      subtotal: 7000, discount: 0, total: 7000, method: "Card",
      status: "Completed", date: new Date().toISOString()
    }
  ]
};

let state = JSON.parse(localStorage.getItem("restopos_state")) || structuredClone(DEFAULT_STATE);
let currentUser = null;
let cart = [];
let activeCat = "All";

function saveState() {
  localStorage.setItem("restopos_state", JSON.stringify(state));
}

function fmt(n) {
  return "₦" + Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 3000);
}

// LOGIN
document.querySelectorAll(".role-pill").forEach(btn => {
  btn.addEventListener("click", () => {
    document.getElementById("username").value = btn.dataset.user;
    document.getElementById("password").value = "1234";
    login(btn.dataset.user, "1234");
  });
});

document.getElementById("login-form").addEventListener("submit", e => {
  e.preventDefault();
  login(document.getElementById("username").value.trim(), document.getElementById("password").value);
});

function login(username, password) {
  const user = state.users.find(u => u.username === username && u.password === password);
  if (!user) return toast("Invalid username or password");
  currentUser = user;
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("current-role-label").textContent = user.role;
  document.getElementById("user-greeting").textContent = user.name;

  document.querySelectorAll(".admin-only").forEach(el => {
    el.style.display = user.role === "Administrator" ? "flex" : "none";
  });

  if (user.role === "Kitchen") switchView("kitchen");
  else if (user.role === "Cashier") switchView("pos");
  else switchView("dashboard");
  renderAll();
}

document.getElementById("logout-btn").addEventListener("click", () => {
  currentUser = null;
  document.getElementById("app").classList.add("hidden");
  document.getElementById("login-screen").classList.remove("hidden");
});

document.getElementById("reset-demo-btn").addEventListener("click", () => {
  if (confirm("Reset all demo data?")) {
    state = structuredClone(DEFAULT_STATE);
    saveState();
    cart = [];
    renderAll();
    toast("Demo data reset.");
  }
});

// NAV
document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

function switchView(view) {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + view));
  const titles = {
    dashboard: "Dashboard", pos: "POS / Order Entry", kitchen: "Kitchen Display System",
    menu: "Menu Management", inventory: "Inventory Management", reports: "Sales & Order Reports", staff: "Staff Accounts"
  };
  document.getElementById("page-title").textContent = titles[view] || view;
}

// CLOCK
setInterval(() => {
  document.getElementById("live-clock").textContent = new Date().toLocaleString();
}, 1000);

// RENDER ALL
function renderAll() {
  renderDashboard();
  renderPOS();
  renderKitchen();
  renderMenuTable();
  renderInventory();
  renderReports();
  renderStaff();
}

function renderDashboard() {
  const totalSales = state.orders.reduce((s, o) => s + o.total, 0);
  const activeKitchen = state.orders.filter(o => o.status === "Pending" || o.status === "Preparing").length;
  const lowStock = state.inventory.filter(i => i.qty <= i.reorder).length;

  document.getElementById("kpi-sales").textContent = fmt(totalSales);
  document.getElementById("kpi-orders").textContent = state.orders.length;
  document.getElementById("kpi-kitchen").textContent = activeKitchen;
  document.getElementById("kpi-lowstock").textContent = lowStock;
  document.getElementById("kitchen-badge").textContent = activeKitchen;

  const tbody = document.getElementById("recent-orders-body");
  tbody.innerHTML = state.orders.slice().reverse().slice(0, 8).map(o => `
    <tr>
      <td>#${o.id}</td>
      <td>${o.customer || "Walk-in"}</td>
      <td>${o.type}</td>
      <td>${fmt(o.total)}</td>
      <td><span class="status-pill s-${o.status.toLowerCase()}">${o.status}</span></td>
      <td>${new Date(o.date).toLocaleTimeString()}</td>
    </tr>
  `).join("");
}

// POS
function renderPOS() {
  const cats = ["All", ...new Set(state.menu.map(m => m.cat))];
  document.getElementById("pos-categories").innerHTML = cats.map(c =>
    `<button class="cat-tab ${c === activeCat ? "active" : ""}" onclick="setCat('${c}')">${c}</button>`
  ).join("");

  const q = document.getElementById("pos-search").value.toLowerCase();
  const filtered = state.menu.filter(m =>
    (activeCat === "All" || m.cat === activeCat) && m.name.toLowerCase().includes(q)
  );
  document.getElementById("pos-menu-grid").innerHTML = filtered.map(m => `
    <div class="menu-card" onclick="addToCart(${m.id})">
      <div class="cat">${m.cat}</div>
      <h4>${m.name}</h4>
      <div class="price">${fmt(m.price)}</div>
    </div>
  `).join("");
  renderCart();
}

window.setCat = function(c) { activeCat = c; renderPOS(); };
document.getElementById("pos-search").addEventListener("input", renderPOS);

window.addToCart = function(id) {
  const item = state.menu.find(m => m.id === id);
  const existing = cart.find(c => c.id === id);
  if (existing) existing.qty++;
  else cart.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
  renderCart();
};

window.chgQty = function(id, delta) {
  const idx = cart.findIndex(c => c.id === id);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  renderCart();
};

function renderCart() {
  const box = document.getElementById("cart-items");
  if (cart.length === 0) {
    box.innerHTML = `<p style="color:#888;text-align:center;font-size:13px;">No items added yet.</p>`;
  } else {
    box.innerHTML = cart.map(c => `
      <div class="cart-item">
        <div><strong>${c.name}</strong><br><small>${fmt(c.price)}</small></div>
        <div class="qty-ctrl">
          <button class="qty-btn" onclick="chgQty(${c.id}, -1)">-</button>
          <span>${c.qty}</span>
          <button class="qty-btn" onclick="chgQty(${c.id}, 1)">+</button>
        </div>
      </div>
    `).join("");
  }
  const sub = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const disc = Number(document.getElementById("cart-discount").value || 0);
  document.getElementById("cart-subtotal").textContent = fmt(sub);
  document.getElementById("cart-total").textContent = fmt(Math.max(0, sub - disc));
}

document.getElementById("cart-discount").addEventListener("input", renderCart);
document.getElementById("clear-cart-btn").addEventListener("click", () => { cart = []; renderCart(); });

// PAYMENT MODAL
document.getElementById("checkout-btn").addEventListener("click", () => {
  if (cart.length === 0) return toast("Add items to the cart first.");
  const sub = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const disc = Number(document.getElementById("cart-discount").value || 0);
  const total = Math.max(0, sub - disc);
  document.getElementById("pay-due").textContent = fmt(total);
  document.getElementById("pay-amount").value = total;
  document.getElementById("pay-balance").textContent = fmt(0);
  document.getElementById("payment-modal").classList.remove("hidden");
});

document.getElementById("pay-amount").addEventListener("input", () => {
  const sub = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const disc = Number(document.getElementById("cart-discount").value || 0);
  const total = Math.max(0, sub - disc);
  const paid = Number(document.getElementById("pay-amount").value || 0);
  document.getElementById("pay-balance").textContent = fmt(paid - total);
});

document.getElementById("close-pay-modal").addEventListener("click", () => {
  document.getElementById("payment-modal").classList.add("hidden");
});

document.getElementById("confirm-pay-btn").addEventListener("click", () => {
  const sub = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const disc = Number(document.getElementById("cart-discount").value || 0);
  const total = Math.max(0, sub - disc);
  const paid = Number(document.getElementById("pay-amount").value || 0);
  if (paid < total) return toast("Amount paid is less than total due.");

  const order = {
    id: 1000 + state.orders.length + 1,
    customer: document.getElementById("cart-customer").value.trim() || "Walk-in",
    type: document.getElementById("cart-type").value,
    table: document.getElementById("cart-table").value.trim() || "-",
    items: structuredClone(cart),
    subtotal: sub, discount: disc, total,
    method: document.getElementById("pay-method").value,
    paid, balance: paid - total,
    status: "Pending",
    date: new Date().toISOString()
  };

  state.orders.push(order);
  // Automatic inventory deduction
  state.inventory.forEach(inv => {
    if (inv.qty > 0) inv.qty = Math.max(0, inv.qty - 1);
  });
  saveState();

  document.getElementById("payment-modal").classList.add("hidden");
  showReceipt(order);
  cart = [];
  document.getElementById("cart-customer").value = "";
  document.getElementById("cart-discount").value = 0;
  renderAll();
  toast("Order #" + order.id + " sent to Kitchen Queue!");
});

function showReceipt(o) {
  document.getElementById("receipt-content").innerHTML = `
    <h3>eatwel</h3>
    <p style="text-align:center;font-size:11px;margin-top:-4px;">...your neighborhood grocers</p>
    <p style="text-align:center;">Order #${o.id} | ${o.type} (Table: ${o.table})</p>
    <p style="text-align:center;">${new Date(o.date).toLocaleString()}</p>
    <div class="receipt-line"></div>
    ${o.items.map(i => `<div style="display:flex;justify-content:space-between;"><span>${i.qty}x ${i.name}</span><span>${fmt(i.price * i.qty)}</span></div>`).join("")}
    <div class="receipt-line"></div>
    <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>${fmt(o.subtotal)}</span></div>
    <div style="display:flex;justify-content:space-between;"><span>Discount</span><span>${fmt(o.discount)}</span></div>
    <div style="display:flex;justify-content:space-between;font-weight:bold;"><span>TOTAL</span><span>${fmt(o.total)}</span></div>
    <div style="display:flex;justify-content:space-between;"><span>Paid (${o.method})</span><span>${fmt(o.paid)}</span></div>
    <div style="display:flex;justify-content:space-between;"><span>Change</span><span>${fmt(o.balance)}</span></div>
    <div class="receipt-line"></div>
    <p style="text-align:center;">Thank you for dining with us!</p>
  `;
  document.getElementById("receipt-modal").classList.remove("hidden");
}

document.getElementById("close-receipt-modal").addEventListener("click", () => {
  document.getElementById("receipt-modal").classList.add("hidden");
});

// KITCHEN
function renderKitchen() {
  const queue = state.orders.filter(o => o.status !== "Completed");
  const grid = document.getElementById("kitchen-grid");
  if (queue.length === 0) {
    grid.innerHTML = `<div class="card"><p>All orders completed! Kitchen queue is clear.</p></div>`;
    return;
  }
  grid.innerHTML = queue.map(o => {
    const nextStatus = o.status === "Pending" ? "Preparing" : o.status === "Preparing" ? "Ready" : "Completed";
    return `
      <div class="k-card">
        <div style="display:flex;justify-content:space-between;">
          <h4>Order #${o.id}</h4>
          <span class="status-pill s-${o.status.toLowerCase()}">${o.status}</span>
        </div>
        <small>${o.customer} • ${o.type} (${o.table})</small>
        <ul class="k-items">
          ${o.items.map(i => `<li>${i.qty}× ${i.name}</li>`).join("")}
        </ul>
        <button class="btn btn-primary btn-sm btn-block" onclick="advanceOrder(${o.id}, '${nextStatus}')">
          Mark as ${nextStatus}
        </button>
      </div>
    `;
  }).join("");
}

window.advanceOrder = function(id, status) {
  const o = state.orders.find(x => x.id === id);
  if (!o) return;
  o.status = status;
  saveState();
  renderAll();
  if (status === "Ready") toast(`Order #${id} is READY for Front-of-House!`);
};

// MENU CRUD
function renderMenuTable() {
  document.getElementById("menu-table-body").innerHTML = state.menu.map(m => `
    <tr>
      <td>#${m.id}</td><td>${m.name}</td><td>${m.cat}</td><td>${fmt(m.price)}</td><td>${m.status}</td>
      <td><button class="btn btn-outline btn-sm" onclick="delMenu(${m.id})">Delete</button></td>
    </tr>
  `).join("");
}

window.delMenu = function(id) {
  state.menu = state.menu.filter(m => m.id !== id);
  saveState(); renderAll();
};

document.getElementById("open-menu-modal-btn").addEventListener("click", () => document.getElementById("menu-modal").classList.remove("hidden"));
document.getElementById("close-menu-modal").addEventListener("click", () => document.getElementById("menu-modal").classList.add("hidden"));
document.getElementById("menu-form").addEventListener("submit", e => {
  e.preventDefault();
  state.menu.push({
    id: state.menu.length ? Math.max(...state.menu.map(m => m.id)) + 1 : 1,
    name: document.getElementById("m-name").value.trim(),
    cat: document.getElementById("m-cat").value,
    price: Number(document.getElementById("m-price").value),
    status: "Available"
  });
  saveState();
  e.target.reset();
  document.getElementById("menu-modal").classList.add("hidden");
  renderAll();
  toast("Menu item added.");
});

// INVENTORY
function renderInventory() {
  document.getElementById("inventory-table-body").innerHTML = state.inventory.map(i => `
    <tr>
      <td>#${i.id}</td><td>${i.item}</td><td>${i.qty} ${i.unit}</td><td>${i.reorder}</td><td>${i.supplier}</td>
      <td><span class="status-pill ${i.qty <= i.reorder ? "s-low" : "s-ready"}">${i.qty <= i.reorder ? "Low Stock" : "In Stock"}</span></td>
      <td><button class="btn btn-outline btn-sm" onclick="restock(${i.id})">+20 Restock</button></td>
    </tr>
  `).join("");
}

window.restock = function(id) {
  const i = state.inventory.find(x => x.id === id);
  if (i) i.qty += 20;
  saveState(); renderAll();
};

document.getElementById("open-inv-modal-btn").addEventListener("click", () => document.getElementById("inv-modal").classList.remove("hidden"));
document.getElementById("close-inv-modal").addEventListener("click", () => document.getElementById("inv-modal").classList.add("hidden"));
document.getElementById("inv-form").addEventListener("submit", e => {
  e.preventDefault();
  state.inventory.push({
    id: state.inventory.length ? Math.max(...state.inventory.map(x => x.id)) + 1 : 1,
    item: document.getElementById("i-name").value.trim(),
    qty: Number(document.getElementById("i-qty").value),
    unit: document.getElementById("i-unit").value.trim(),
    reorder: Number(document.getElementById("i-reorder").value),
    supplier: document.getElementById("i-supplier").value.trim()
  });
  saveState();
  e.target.reset();
  document.getElementById("inv-modal").classList.add("hidden");
  renderAll();
  toast("Ingredient added.");
});

// REPORTS & CSV
function renderReports() {
  document.getElementById("reports-table-body").innerHTML = state.orders.map(o => `
    <tr>
      <td>#${o.id}</td><td>${o.customer}</td><td>${o.type}</td><td>${o.method}</td>
      <td>${fmt(o.total)}</td><td>${o.status}</td><td>${new Date(o.date).toLocaleDateString()}</td>
    </tr>
  `).join("");
}

document.getElementById("export-csv-btn").addEventListener("click", () => {
  const header = "OrderID,Customer,Type,Payment,Total,Status,Date\n";
  const rows = state.orders.map(o => `${o.id},"${o.customer}",${o.type},${o.method},${o.total},${o.status},${o.date}`).join("\n");
  const blob = new Blob([header + rows], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "restaurant-sales-report.csv";
  a.click();
});

// STAFF
function renderStaff() {
  document.getElementById("staff-table-body").innerHTML = state.users.map(u => `
    <tr><td>#${u.id}</td><td>${u.name}</td><td>${u.username}</td><td>${u.role}</td><td>${u.email}</td></tr>
  `).join("");
}

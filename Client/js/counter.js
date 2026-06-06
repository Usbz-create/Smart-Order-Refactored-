const ordersContainer = document.getElementById("ordersContainer");
const logoutBtn = document.getElementById("logoutBtn");

requireRole("counter");

// ── Helpers ────────────────────────────────────────────────────────────────

function formatItems(items) {
  if (!Array.isArray(items) || items.length === 0) return "<li>No items</li>";
  return items
    .map(
      (item) =>
        `<li>
          <strong>${item.name}</strong> &times; ${item.quantity}
          <span style="color:#666; font-size:12px;"> (Rs ${Number(item.unitPrice || 0).toFixed(2)} each)</span>
        </li>`
    )
    .join("");
}

async function markAsPaid(orderId) {
  const response = await fetch(`/order/${orderId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "paid" })
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.message || "Failed to mark order as paid.");
  }
}

// ── Render ──────────────────────────────────────────────────────────────────

function renderOrders(orders) {
  const servedOrders = orders.filter((o) => o.status === "served");

  if (servedOrders.length === 0) {
    ordersContainer.innerHTML = `<p class="empty">✅ No pending payments right now.</p>`;
    return;
  }

  ordersContainer.innerHTML = servedOrders
    .map(
      (order) => `
      <article class="order-card" style="border-left: 4px solid #27ae60;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:6px;">
          <div>
            <p style="margin:0 0 2px;"><strong>Order #${order.id}</strong> — Table <strong>${order.tableNumber}</strong></p>
            <span class="status-badge" style="background:#e8f8f0; color:#27ae60; border:1px solid #a8e6c0;">
              🍽️ Served
            </span>
          </div>
          <p style="margin:0; font-weight:700; font-size:18px; color:#27ae60;">Rs ${Number(order.totalPrice || 0).toFixed(2)}</p>
        </div>

        <p style="margin:12px 0 4px; font-weight:600; font-size:13px; color:#444;">🧾 Items:</p>
        <ul class="order-items" style="margin:0 0 12px; background:#f9f9f9; border-radius:8px; padding:10px 10px 10px 28px;">
          ${formatItems(order.items)}
        </ul>

        <div class="button-row">
          <button class="success" data-id="${order.id}">✅ Mark Paid</button>
        </div>
      </article>`
    )
    .join("");
}

// ── Data loading ──────────────────────────────────────────────────────────

async function loadOrders() {
  try {
    const response = await fetch("/orders");
    const orders = await response.json();
    renderOrders(orders);
  } catch {
    ordersContainer.innerHTML = `<p class="empty">Failed to load orders.</p>`;
  }
}

// ── Event delegation ─────────────────────────────────────────────────────

ordersContainer.addEventListener("click", async (event) => {
  const target = event.target.closest("button[data-id]");
  if (!target) return;

  const orderId = target.dataset.id;
  target.disabled = true;
  try {
    await markAsPaid(orderId);
    await loadOrders();
  } catch (error) {
    alert(error.message);
    target.disabled = false;
  }
});

// ── Init & poll ───────────────────────────────────────────────────────────

loadOrders();
setInterval(loadOrders, 5000);

logoutBtn.addEventListener("click", () => {
  clearRole();
  window.location.href = "./index.html";
});

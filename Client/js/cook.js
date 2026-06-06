const ordersContainer = document.getElementById("ordersContainer");
const logoutBtn = document.getElementById("logoutBtn");
const resetOrdersForm = document.getElementById("resetOrdersForm");
const resetMessage = document.getElementById("resetMessage");

requireRole("cook");

// ── Helpers ───────────────────────────────────────────────────────────────────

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

async function updateOrderStatus(orderId, status) {
  const response = await fetch(`/order/${orderId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.message || "Failed to update order status.");
  }
}

// ── Render ─────────────────────────────────────────────────────────────────────

function renderOrders(orders) {
  // Cook sees: pending, cooking, AND call_waiter
  const cookOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "cooking" || o.status === "call_waiter"
  );

  if (cookOrders.length === 0) {
    ordersContainer.innerHTML = `<p class="empty">✅ All clear — no active orders right now.</p>`;
    return;
  }

  ordersContainer.innerHTML = cookOrders
    .map((order) => {
      // ── Call-waiter alert card ──
      if (order.status === "call_waiter") {
        return `
          <article class="order-card" style="border-left:4px solid #f39c12; background:#fffbf0;">
            <p style="font-size:18px; font-weight:700; margin:0 0 4px;">🔔 Waiter Needed!</p>
            <p style="margin:4px 0;"><strong>Table:</strong> ${order.tableNumber}</p>
            <p style="margin:4px 0; color:#888; font-size:13px;">Customer called for the waiter.</p>
            <div class="button-row" style="margin-top:10px;">
              <button class="ghost" data-id="${order.id}" data-action="served"
                style="font-size:13px; padding:6px 14px;">✓ Acknowledged</button>
            </div>
          </article>`;
      }

      // ── Cooking / Pending order card ──
      const statusColor = order.status === "cooking" ? "#e67e22" : "#3498db";
      const statusLabel = order.status === "cooking" ? "🔥 Cooking" : "⏳ Pending";

      return `
        <article class="order-card" style="border-left:4px solid ${statusColor};">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:6px;">
            <div>
              <p style="margin:0 0 2px;"><strong>Order #${order.id}</strong> — Table <strong>${order.tableNumber}</strong></p>
              <span class="status-badge" style="background:${statusColor}20; color:${statusColor}; border:1px solid ${statusColor}40;">
                ${statusLabel}
              </span>
            </div>
            <p style="margin:0; font-weight:700; color:#333;">Rs ${Number(order.totalPrice || 0).toFixed(2)}</p>
          </div>

          <p style="margin:12px 0 4px; font-weight:600; font-size:13px; color:#444;">🧾 Items to cook:</p>
          <ul class="order-items" style="margin:0 0 12px; padding-left:20px; background:#f9f9f9; border-radius:8px; padding:10px 10px 10px 28px;">
            ${formatItems(order.items)}
          </ul>

          <div class="button-row">
            ${order.status === "pending"
              ? `<button class="secondary" data-id="${order.id}" data-action="cooking">🍳 Start Cooking</button>`
              : ""}
            <button class="success" data-id="${order.id}" data-action="ready">✅ Mark Ready</button>
          </div>
        </article>`;
    })
    .join("");
}

// ── Data loading ──────────────────────────────────────────────────────────────

async function loadOrders() {
  try {
    const response = await fetch("/orders");
    const orders = await response.json();
    renderOrders(orders);
  } catch {
    ordersContainer.innerHTML = `<p class="empty">Failed to load orders.</p>`;
  }
}

// ── Event delegation (Start Cooking / Mark Ready / Acknowledged) ──────────────

ordersContainer.addEventListener("click", async (event) => {
  const target = event.target.closest("button[data-id]");
  if (!target) return;

  const orderId  = target.dataset.id;
  const newStatus = target.dataset.action;
  if (!orderId || !newStatus) return;

  target.disabled = true;
  try {
    await updateOrderStatus(orderId, newStatus);
    await loadOrders();
  } catch (error) {
    alert(error.message);
    target.disabled = false;
  }
});

// ── Init & poll ───────────────────────────────────────────────────────────────

loadOrders();
setInterval(loadOrders, 4000);

logoutBtn.addEventListener("click", () => {
  clearRole();
  window.location.href = "./index.html";
});

// ── Reset orders form ────────────────────────────────────────────────────────

resetOrdersForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  resetMessage.className = "message";
  if (!confirm("This will clear all orders and reset IDs. Continue?")) return;

  const pin = document.getElementById("cookPinInput").value.trim();
  try {
    const response = await fetch("/orders/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "cook", pin })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to reset orders.");
    resetMessage.classList.add("ok");
    resetMessage.textContent = data.message;
    resetOrdersForm.reset();
    await loadOrders();
  } catch (error) {
    resetMessage.classList.add("error");
    resetMessage.textContent = error.message;
  }
});

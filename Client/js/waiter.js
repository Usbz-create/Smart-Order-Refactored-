const ordersContainer = document.getElementById("ordersContainer");
const logoutBtn = document.getElementById("logoutBtn");

requireRole("waiter");

// ── Notification helpers ────────────────────────────────────────────────────

// Request browser notification permission as soon as the page loads
if ("Notification" in window && Notification.permission === "default") {
  Notification.requestPermission();
}

/** Show an OS-level browser notification */
function sendBrowserNotification(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, {
      body,
      icon: "https://cdn-icons-png.flaticon.com/512/857/857681.png"
    });
  }
}

/** Show an animated in-page toast banner */
function showToast(message) {
  // Remove any existing toast first
  const existing = document.getElementById("waiter-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.id = "waiter-toast";
  toast.textContent = message;
  document.body.appendChild(toast);

  // Trigger entrance animation
  requestAnimationFrame(() => toast.classList.add("toast-visible"));

  // Auto-dismiss after 5 s
  setTimeout(() => {
    toast.classList.remove("toast-visible");
    toast.addEventListener("transitionend", () => toast.remove(), { once: true });
  }, 5000);
}

// ── Order tracking ──────────────────────────────────────────────────────────

/** Set of order IDs that were already "ready" on the previous poll */
let knownReadyIds = new Set();
let isFirstLoad = true;

function formatItems(items) {
  return items
    .map((item) => `<li>${item.name} x ${item.quantity} (Rs ${Number(item.unitPrice || 0).toFixed(2)} each)</li>`)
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

function checkForNewReadyOrders(orders) {
  const readyOrders = orders.filter((o) => o.status === "ready");
  const currentReadyIds = new Set(readyOrders.map((o) => String(o.id)));

  if (!isFirstLoad) {
    // Find orders that are ready NOW but weren't on the previous poll
    for (const order of readyOrders) {
      if (!knownReadyIds.has(String(order.id))) {
        const msg = `🍽️ Order #${order.id} — Table ${order.tableNumber} is ready to serve!`;
        sendBrowserNotification("Order Ready!", msg);
        showToast(msg);
      }
    }
  }

  knownReadyIds = currentReadyIds;
  isFirstLoad = false;
}

function renderOrders(orders) {
  const readyOrders = orders.filter((order) => order.status === "ready");

  if (readyOrders.length === 0) {
    ordersContainer.innerHTML = `<p class="empty">No ready orders for waiter.</p>`;
    return;
  }

  ordersContainer.innerHTML = readyOrders
    .map(
      (order) => `
      <article class="order-card">
        <p><strong>Order ID:</strong> ${order.id}</p>
        <p><strong>Table:</strong> ${order.tableNumber}</p>
        <p><strong>Status:</strong> ${order.status}</p>
        <p><strong>Total:</strong> Rs ${Number(order.totalPrice || 0).toFixed(2)}</p>
        <p><strong>Items:</strong></p>
        <ul class="order-items">${formatItems(order.items)}</ul>
        <button class="success" data-id="${order.id}" data-action="served">Mark Served</button>
      </article>
    `
    )
    .join("");
}

async function loadOrders() {
  try {
    const response = await fetch("/orders");
    const orders = await response.json();
    checkForNewReadyOrders(orders);
    renderOrders(orders);
  } catch (_error) {
    ordersContainer.innerHTML = `<p class="empty">Failed to load orders.</p>`;
  }
}

ordersContainer.addEventListener("click", async (event) => {
  const target = event.target;

  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const orderId = target.dataset.id;
  if (!orderId) {
    return;
  }

  try {
    await updateOrderStatus(orderId, "served");
    await loadOrders();
  } catch (error) {
    alert(error.message);
  }
});

loadOrders();
setInterval(loadOrders, 4000);

logoutBtn.addEventListener("click", () => {
  clearRole();
  window.location.href = "./index.html";
});

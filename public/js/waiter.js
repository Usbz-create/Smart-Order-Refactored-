const ordersContainer = document.getElementById("ordersContainer");
const logoutBtn = document.getElementById("logoutBtn");

requireRole("waiter");

// ── Service Worker + PWA ───────────────────────────────────────────────────
let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const banner = document.getElementById('install-banner');
  if (banner) banner.style.display = 'flex';
});

// Hide install banner once app is installed
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  const banner = document.getElementById('install-banner');
  if (banner) banner.style.display = 'none';
  localStorage.setItem('pwaInstalled', '1');
});

// Also hide if already installed (PWA running standalone)
if (window.matchMedia('(display-mode: standalone)').matches || localStorage.getItem('pwaInstalled')) {
  window.addEventListener('load', () => {
    const banner = document.getElementById('install-banner');
    if (banner) banner.style.display = 'none';
  });
}

function installApp() {
  if (!deferredInstallPrompt) {
    alert('To install: tap the 3-dot menu in Chrome → "Add to Home screen"');
    return;
  }
  deferredInstallPrompt.prompt();
  deferredInstallPrompt.userChoice.then(() => {
    deferredInstallPrompt = null;
    const banner = document.getElementById('install-banner');
    if (banner) banner.style.display = 'none';
  });
}

// Register service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(reg => {
    console.log('SW registered:', reg.scope);
  }).catch(err => {
    console.log('SW failed:', err);
  });
}

// ── Notifications ──────────────────────────────────────────────────────────
function checkNotificationBanner() {
  const banner = document.getElementById('notif-banner');
  if (!banner) return;
  if (!("Notification" in window)) {
    banner.innerHTML = '<span style="font-size:13px; color:#666;">⚠️ Notifications not supported in this browser.</span>';
  } else if (Notification.permission === 'granted') {
    banner.style.display = 'none';
  }
}

function enableNotifications() {
  if (!("Notification" in window)) {
    alert('Notifications are not supported in this browser.');
    return;
  }
  if (Notification.permission === 'denied') {
    alert('Notifications are blocked!\n\nTo fix:\n1. Tap the lock icon in the address bar\n2. Tap Notifications\n3. Select "Allow"');
    return;
  }
  Notification.requestPermission().then(permission => {
    const banner = document.getElementById('notif-banner');
    if (permission === 'granted') {
      if (banner) banner.style.display = 'none';
      showToast('✅ Notifications enabled!', '#27ae60');
      // Send test notification via service worker (works on Android)
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(reg => {
          reg.showNotification('Smart Order ✅', {
            body: 'Notifications are working! You will be alerted for new orders.',
            icon: 'https://cdn-icons-png.flaticon.com/512/857/857681.png',
            requireInteraction: false
          });
        });
      }
    } else {
      if (banner) banner.innerHTML = `
        <span style="font-size:13px; color:#c00;">
          ❌ Blocked. Tap the 🔒 lock icon in address bar → Notifications → Allow.
        </span>`;
    }
  });
}

function sendBrowserNotification(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  // Use service worker notification — works reliably on Android
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(reg => {
      reg.showNotification(title, {
        body,
        icon: 'https://cdn-icons-png.flaticon.com/512/857/857681.png',
        requireInteraction: true,
        vibrate: [200, 100, 200],
        data: { url: '/waiter.html' }
      });
    });
  } else {
    new Notification(title, { body });
  }
}

function showToast(message, color = "#e67e22") {
  const existing = document.getElementById("waiter-toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.id = "waiter-toast";
  toast.textContent = message;
  toast.style.cssText = `
    position:fixed; bottom:24px; left:50%; transform:translateX(-50%) translateY(200px);
    background:${color}; color:white; padding:16px 24px; border-radius:12px;
    font-weight:700; font-size:15px; z-index:9999; transition:transform 0.4s ease;
    box-shadow:0 4px 20px rgba(0,0,0,0.3); max-width:90%; text-align:center;
  `;
  document.body.appendChild(toast);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    toast.style.transform = 'translateX(-50%) translateY(0)';
  }));
  setTimeout(() => {
    toast.style.transform = 'translateX(-50%) translateY(200px)';
    toast.addEventListener("transitionend", () => toast.remove(), { once: true });
  }, 7000);
}

// ── Order tracking ──────────────────────────────────────────────────────────
let knownReadyIds = new Set();
let knownWaiterIds = new Set();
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



function checkForNewOrders(orders) {
  const readyOrders = orders.filter((o) => o.status === "ready");
  const waiterOrders = orders.filter((o) => o.status === "call_waiter");

  if (!isFirstLoad) {
    for (const order of readyOrders) {
      if (!knownReadyIds.has(String(order.id))) {
        const msg = `🍽️ Order #${order.id} — Table ${order.tableNumber} is ready to serve!`;
        sendBrowserNotification("Order Ready! 🍽️", msg);
        showToast(msg, "#27ae60");
      }
    }
    for (const order of waiterOrders) {
      if (!knownWaiterIds.has(String(order.id))) {
        const msg = `🔔 Table ${order.tableNumber} is calling for the waiter!`;
        sendBrowserNotification("Waiter Needed! 🔔", msg);
        showToast(msg, "#e67e22");
      }
    }
  }

  knownReadyIds = new Set(readyOrders.map((o) => String(o.id)));
  knownWaiterIds = new Set(waiterOrders.map((o) => String(o.id)));
  isFirstLoad = false;
}

function renderOrders(orders) {
  const waiterCalls = orders.filter((o) => o.status === "call_waiter");
  const readyOrders = orders.filter((o) => o.status === "ready");



  let html = "";

  if (waiterCalls.length > 0) {
    html += `<h3 style="color:#e67e22; margin:0 0 12px;">🔔 Waiter Calls</h3>`;
    html += waiterCalls.map((order) => `
      <article class="order-card" style="border-left:4px solid #e67e22; background:#fffbf0;">
        <p style="font-size:18px; font-weight:700; margin:0 0 4px;">🔔 Waiter Needed!</p>
        <p style="margin:4px 0;"><strong>Table:</strong> ${order.tableNumber}</p>
        <div class="button-row" style="margin-top:10px;">
          <button class="ghost" data-id="${order.id}" data-action="served"
            style="font-size:13px; padding:6px 14px;">✓ Acknowledged</button>
        </div>
      </article>`).join("");
  }

  if (readyOrders.length > 0) {
    html += `<h3 style="color:#27ae60; margin:16px 0 12px;">🍽️ Ready to Serve</h3>`;
    html += readyOrders.map((order) => `
      <article class="order-card" style="border-left:4px solid #27ae60;">
        <p><strong>Order #${order.id}</strong> — Table <strong>${order.tableNumber}</strong></p>
        <p><strong>Total:</strong> Rs ${Number(order.totalPrice || 0).toFixed(2)}</p>
        <ul class="order-items">${formatItems(order.items)}</ul>
        <button class="success" data-id="${order.id}" data-action="served">✅ Mark Served</button>
      </article>`).join("");
  }



  if (!html) {
    ordersContainer.innerHTML = `<p class="empty">✅ All clear — nothing to do right now.</p>`;
    return;
  }
  ordersContainer.innerHTML = html;
}

async function loadOrders() {
  try {
    const response = await fetch("/orders");
    if (!response.ok) throw new Error();
    const orders = await response.json();
    checkForNewOrders(orders);
    renderOrders(orders);
  } catch {
    setTimeout(loadOrders, 3000);
  }
}

ordersContainer.addEventListener("click", async (event) => {
  const target = event.target.closest("button[data-id]");
  if (!target) return;
  const orderId = target.dataset.id;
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

checkNotificationBanner();
loadOrders();
setInterval(loadOrders, 4000);

logoutBtn.addEventListener("click", () => {
  clearRole();
  window.location.href = "/index.html";
});

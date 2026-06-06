let cart = [];
const MAX_ITEMS = 10; // Bug 5: max total items per order

// ── Read table number from URL ?table=1 OR localStorage ──────────────────
const urlParams = new URLSearchParams(window.location.search);
// ─── TABLE MAP: add new tables here ───────────────────────────────────────────────
// Format:  'french-word': actual_table_number
// To add a table: just add a new line, e.g.  'seize': 16,
// QR code URL will be:  /customer.html?table=seize
const TABLE_MAP = {
    'un':       1,
    'deux':     2,
    'trois':    3,
    'quatre':   4,
    'cinq':     5,
    'six':      6,
    'sept':     7,
    'huit':     8,
    'neuf':     9,
    'dix':      10,
    'onze':     11,
    'douze':    12,
    'treize':   13,
    'quatorze': 14,
    'quinze':   15,
};

const tableParam = urlParams.get('table');
// Resolve French word -> real table number; unknown/tampered values are ignored
const resolvedTable = tableParam ? TABLE_MAP[tableParam.toLowerCase()] : null;
if (resolvedTable) {
    localStorage.setItem('tableNumber', String(resolvedTable));
}
let tableNumber = localStorage.getItem('tableNumber');

// ── Init ──────────────────────────────────────────────────────────────────
window.onload = () => {
    if (tableNumber) {
        document.getElementById('login-overlay').style.display = 'none';
        document.getElementById('table-num').innerText = tableNumber;
        loadMenu();
        loadTableHistory();
    }
};

function setTable() {
    const num = document.getElementById('table-input').value.trim();
    if (!num || Number(num) < 1) return;
    localStorage.setItem('tableNumber', num);
    location.reload();
}

function logout() {
    localStorage.removeItem('tableNumber');
    location.reload();
}

// ── Tabs ──────────────────────────────────────────────────────────────────
function showTab(tab, btn) {
    document.getElementById('menu-tab').style.display    = tab === 'menu'    ? 'block' : 'none';
    document.getElementById('history-tab').style.display = tab === 'history' ? 'block' : 'none';
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    if (tab === 'history') loadTableHistory();
}

// ── Menu ──────────────────────────────────────────────────────────────────
let menuLoaded = false;
async function loadMenu() {
    try {
        const res = await fetch('/menu');
        if (!res.ok) throw new Error();
        const items = await res.json();
        const container = document.getElementById('menu-container');
        menuLoaded = true;
        if (!items.length) { container.innerHTML = '<p style="color:#888;">No items available.</p>'; return; }
        container.innerHTML = items.map(item => `
            <div class="menu-card">
                <div style="font-size:32px; margin-bottom:6px;">${itemEmoji(item.name)}</div>
                <h4 style="margin:0 0 4px;">${item.name}</h4>
                <p style="margin:0 0 10px; color:#666;">Rs ${Number(item.price).toFixed(2)}</p>
                <button class="btn-add" onclick="addToCart('${item.name}', ${item.price})">Add +</button>
            </div>`).join('');
    } catch {
        if (!menuLoaded) setTimeout(loadMenu, 3000);
    }
}

function itemEmoji(name) {
    const n = name.toLowerCase();
    if (n.includes('momo'))                          return '🥟';
    if (n.includes('chow') || n.includes('noodle')) return '🍜';
    if (n.includes('coke') || n.includes('drink'))  return '🥤';
    if (n.includes('pizza'))   return '🍕';
    if (n.includes('burger'))  return '🍔';
    if (n.includes('rice'))    return '🍚';
    if (n.includes('chicken')) return '🍗';
    return '🍽️';
}

// ── Cart ──────────────────────────────────────────────────────────────────
function totalCartItems() {
    return cart.reduce((sum, i) => sum + i.quantity, 0);
}

function addToCart(name, price) {
    if (totalCartItems() >= MAX_ITEMS) {
        alert(`⚠️ Maximum ${MAX_ITEMS} items per order. Please place your current order first.`);
        return;
    }
    const exists = cart.find(i => i.name === name);
    if (exists) exists.quantity++;
    else cart.push({ name, price, quantity: 1 });
    updateCartUI();
    const p = document.getElementById('cart-panel');
    if (p && p.style.display !== 'block') {
        p.style.display = 'block';
        requestAnimationFrame(() => {
            document.body.style.paddingBottom = (p.offsetHeight + 20) + 'px';
        });
    }
}

function removeFromCart(i) { cart.splice(i, 1); updateCartUI(); }

function changeQty(i, delta) {
    if (delta > 0 && totalCartItems() >= MAX_ITEMS) {
        alert(`⚠️ Maximum ${MAX_ITEMS} items per order.`);
        return;
    }
    cart[i].quantity += delta;
    if (cart[i].quantity <= 0) cart.splice(i, 1);
    updateCartUI();
}

function updateCartUI() {
    let total = 0, count = 0;
    const el = document.getElementById('cart-items');
    if (!cart.length) {
        el.innerHTML = '<p style="color:#888; font-size:14px;">Cart is empty.</p>';
        document.getElementById('cart-total').innerText = 'Rs 0';
        document.getElementById('cart-count').innerText = '0';
        return;
    }
    el.innerHTML = cart.map((item, i) => {
        const lineTotal = item.price * item.quantity;
        total += lineTotal;
        count += item.quantity;
        return `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:6px;">
            <span style="font-size:14px; flex:1; min-width:0;">${item.name}</span>
            <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                <button onclick="changeQty(${i},-1)" style="background:#e74c3c; color:white; border:none; border-radius:6px; width:30px; height:30px; cursor:pointer; font-size:18px; font-weight:bold; display:flex; align-items:center; justify-content:center; line-height:1;">−</button>
                <span style="font-size:15px; font-weight:700; min-width:20px; text-align:center;">${item.quantity}</span>
                <button onclick="changeQty(${i}, 1)" style="background:#27ae60; color:white; border:none; border-radius:6px; width:30px; height:30px; cursor:pointer; font-size:18px; font-weight:bold; display:flex; align-items:center; justify-content:center; line-height:1;">+</button>
            </div>
            <span style="font-size:13px; min-width:70px; text-align:right; flex-shrink:0;">Rs ${lineTotal.toFixed(2)}</span>
            <button onclick="removeFromCart(${i})" style="color:#e74c3c; border:none; background:none; cursor:pointer; font-size:18px; font-weight:bold; flex-shrink:0; padding:0 4px;">✕</button>
        </div>`;
    }).join('');
    // Show item count limit warning
    const remaining = MAX_ITEMS - count;
    const limitNote = remaining <= 3 ? `<p style="color:#e67e22; font-size:12px; text-align:center; margin:6px 0 0;">${remaining} item slot(s) remaining</p>` : '';
    el.innerHTML += limitNote;
    document.getElementById('cart-total').innerText = `Rs ${total.toFixed(2)}`;
    document.getElementById('cart-count').innerText = count;
}

function toggleCart() {
    const p = document.getElementById('cart-panel');
    const isOpen = p.style.display === 'block';
    if (isOpen) {
        p.style.display = 'none';
        document.body.style.paddingBottom = '';
    } else {
        p.style.display = 'block';
        // Defer so the panel is rendered before measuring
        requestAnimationFrame(() => {
            document.body.style.paddingBottom = (p.offsetHeight + 20) + 'px';
        });
    }
}

// ── Place Order ───────────────────────────────────────────────────────────
async function placeOrder() {
    if (!cart.length) return alert('Your cart is empty!');
    const btn = document.getElementById('place-order-btn');
    btn.disabled = true;
    btn.innerText = 'Placing…';
    try {
        const res = await fetch('/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tableNumber, items: cart })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Order failed');
        cart = [];
        updateCartUI();
        document.getElementById('cart-panel').style.display = 'none';
        document.body.style.paddingBottom = '';
        showTab('history', document.querySelectorAll('.tab-btn')[1]);
    } catch (err) {
        alert(err.message);
    } finally {
        btn.disabled = false;
        btn.innerText = 'Place Order';
    }
}

// ── Cancel Order ──────────────────────────────────────────────────────────
async function cancelOrder(orderId) {
    if (!confirm('Cancel this order? This can only be done before the cook starts preparing it.')) return;
    try {
        const res = await fetch(`/order/${orderId}/cancel`, { method: 'POST' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Could not cancel order.');
        loadTableHistory();
    } catch (err) {
        alert(err.message);
    }
}

// ── Update item quantity in placed order ──────────────────────────────────
async function updateOrderItem(orderId, itemName, delta) {
    try {
        const res = await fetch(`/order/${orderId}/items`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ itemName, delta })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Could not update item.');
        loadTableHistory();
    } catch (err) {
        alert(err.message);
    }
}

// ── Call Waiter ───────────────────────────────────────────────────────────
async function callWaiter() {
    const btn = document.getElementById('waiter-btn');
    btn.disabled = true;
    try {
        const res = await fetch('/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tableNumber, isCallWaiter: true })
        });
        if (!res.ok) throw new Error();
        alert('🔔 Waiter is on the way!');
    } catch {
        alert('Could not notify waiter. Try again.');
    } finally {
        setTimeout(() => btn.disabled = false, 5000);
    }
}

// ── Request Bill — removed, counter handles payment ──────────────────────

// ── Table History ─────────────────────────────────────────────────────────
async function loadTableHistory() {
    if (!tableNumber) return;
    try {
        const res = await fetch(`/orders/table/${tableNumber}`);
        if (!res.ok) throw new Error();
        const orders = await res.json();
        renderHistory(orders);
    } catch {
        setTimeout(loadTableHistory, 3000);
    }
}

function renderHistory(orders) {
    const preparingDiv = document.getElementById('preparing-list');
    const eatenDiv     = document.getElementById('eaten-list');
    const grandTotalEl = document.getElementById('grand-total');
    const paySection   = document.getElementById('pay-bill-section');

    let preparingHTML = '', eatenHTML = '', grandTotal = 0, hasActive = false;

    orders.forEach(o => {
        if (o.status === 'call_waiter') return;
        if (!Array.isArray(o.items) || o.items.length === 0) return; // skip empty waiter-call orders
        const itemsStr = Array.isArray(o.items) && o.items.length
            ? o.items.map(i => `${i.name} ×${i.quantity}`).join(', ') : '—';
        const price = Number(o.totalPrice || 0);

        if (o.status === 'served') {
            grandTotal += price;
            eatenHTML += `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">
                    <span style="flex:1;">${itemsStr} <span class="status-badge status-served">Served 🎉</span></span>
                    <span style="font-weight:bold;">Rs ${price.toFixed(2)}</span>
                </div>`;
        } else {
            hasActive = true;
            if (o.status === 'pending') {
                // Show editable items for pending orders
                const itemRows = Array.isArray(o.items) ? o.items.map(item => `
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; background:#f9f9f9; padding:6px 10px; border-radius:8px;">
                        <span style="flex:1; font-size:14px;">${item.name}</span>
                        <div style="display:flex; align-items:center; gap:6px;">
                            <button onclick="updateOrderItem(${o.id}, '${item.name.replace(/'/g,"\'")}', -1)"
                                style="background:#e74c3c; color:white; border:none; border-radius:6px; width:28px; height:28px; font-size:16px; font-weight:bold; cursor:pointer;">−</button>
                            <span style="font-weight:700; min-width:16px; text-align:center;">${item.quantity}</span>
                            <button onclick="updateOrderItem(${o.id}, '${item.name.replace(/'/g,"\'")}', 1)"
                                style="background:#27ae60; color:white; border:none; border-radius:6px; width:28px; height:28px; font-size:16px; font-weight:bold; cursor:pointer;">+</button>
                        </div>
                        <span style="font-size:13px; min-width:65px; text-align:right;">Rs ${(item.unitPrice * item.quantity).toFixed(2)}</span>
                    </div>`).join('') : '';
                preparingHTML += `
                    <div style="margin-bottom:14px; border:1px solid #fdd; border-radius:10px; padding:10px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <span><span class="status-badge status-pending">Pending ⏳</span></span>
                            <span style="font-weight:bold;">Rs ${price.toFixed(2)}</span>
                        </div>
                        ${itemRows}
                        <button onclick="cancelOrder(${o.id})" style="margin-top:6px; width:100%; background:#e74c3c; color:white; border:none; border-radius:8px; padding:8px; font-size:13px; font-weight:600; cursor:pointer;">🗑 Cancel Entire Order</button>
                    </div>`;
            } else {
                preparingHTML += `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">
                        <span style="flex:1;">${itemsStr} <span class="status-badge status-${o.status}">${statusLabel(o.status)}</span></span>
                        <span style="font-weight:bold;">Rs ${price.toFixed(2)}</span>
                    </div>`;
            }
        }
    });

    preparingDiv.innerHTML = preparingHTML || '<p style="color:#888;">Nothing preparing right now.</p>';
    eatenDiv.innerHTML     = eatenHTML     || '<p style="color:#888;">No items served yet.</p>';
    grandTotalEl.innerText = grandTotal.toFixed(2);

    if (paySection) {
        if (grandTotal > 0 && !hasActive) {
            paySection.innerHTML = `
                <div style="text-align:center; padding:20px 16px; background:#f0f4ff; border-radius:12px; margin-top:16px; border:1px solid #c7d2fe;">
                    <p style="font-size:28px; margin:0 0 8px;">🧾</p>
                    <p style="font-weight:700; color:#4f46e5; font-size:16px; margin:0 0 6px;">Please pay at the counter</p>
                    <p style="color:#666; font-size:13px; margin:0;">Thank you for dining with us!</p>
                </div>`;
        } else if (grandTotal > 0 && hasActive) {
            paySection.innerHTML = `<p style="text-align:center; color:#888; font-size:13px; margin-top:12px;">⏳ Waiting for all orders to be served…</p>`;
        } else {
            paySection.innerHTML = '';
        }
    }
}

function statusLabel(s) {
    return { pending: 'Pending ⏳', cooking: 'Cooking 🔥', ready: 'Ready ✅', served: 'Served 🎉' }[s] || s;
}

setInterval(() => {
    if (!menuLoaded) loadMenu();
    if (document.getElementById('history-tab').style.display !== 'none') loadTableHistory();
}, 5000);

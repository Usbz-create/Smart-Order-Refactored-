let cart = [];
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

// ── Table login ───────────────────────────────────────────────────────────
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
async function loadMenu() {
    try {
        const res   = await fetch('/menu');
        const items = await res.json();
        const container = document.getElementById('menu-container');

        if (!items.length) {
            container.innerHTML = '<p style="color:#888;">No items available.</p>';
            return;
        }

        container.innerHTML = items.map(item => `
            <div class="menu-card">
                <div style="font-size:32px; margin-bottom:6px;">${itemEmoji(item.name)}</div>
                <h4 style="margin:0 0 4px;">${item.name}</h4>
                <p style="margin:0 0 10px; color:#666;">Rs ${Number(item.price).toFixed(2)}</p>
                <button class="btn-add" onclick="addToCart('${item.name}', ${item.price})">Add +</button>
            </div>
        `).join('');
    } catch {
        document.getElementById('menu-container').innerHTML =
            '<p style="color:#c00;">Failed to load menu. Refresh to retry.</p>';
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
function addToCart(name, price) {
    const exists = cart.find(i => i.name === name);
    if (exists) exists.quantity++;
    else        cart.push({ name, price, quantity: 1 });
    updateCartUI();
    document.getElementById('cart-panel').style.display = 'block';
}

function removeFromCart(i) { cart.splice(i, 1); updateCartUI(); }

function changeQty(i, delta) {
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
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:6px;">
                <span style="font-size:14px; flex:1;">${item.name}</span>
                <span style="display:flex; align-items:center; gap:5px;">
                    <button onclick="changeQty(${i},-1)" style="background:#eee; border:none; border-radius:4px; width:22px; height:22px; cursor:pointer; font-weight:bold;">−</button>
                    <span style="font-size:13px; font-weight:700; min-width:16px; text-align:center;">${item.quantity}</span>
                    <button onclick="changeQty(${i}, 1)" style="background:#eee; border:none; border-radius:4px; width:22px; height:22px; cursor:pointer; font-weight:bold;">+</button>
                </span>
                <span style="font-size:13px; min-width:68px; text-align:right;">Rs ${lineTotal.toFixed(2)}</span>
                <button onclick="removeFromCart(${i})" style="color:red; border:none; background:none; cursor:pointer; font-weight:bold;">✕</button>
            </div>`;
    }).join('');

    document.getElementById('cart-total').innerText = `Rs ${total.toFixed(2)}`;
    document.getElementById('cart-count').innerText = count;
}

function toggleCart() {
    const p = document.getElementById('cart-panel');
    p.style.display = p.style.display === 'block' ? 'none' : 'block';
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
        // Switch to history tab
        showTab('history', document.querySelectorAll('.tab-btn')[1]);
    } catch (err) {
        alert(err.message);
    } finally {
        btn.disabled = false;
        btn.innerText = 'Place Order';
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
        setTimeout(() => btn.disabled = false, 5000); // prevent spam
    }
}

// ── Pay Bill / Checkout ───────────────────────────────────────────────────
async function payBill() {
    const btn = document.getElementById('pay-bill-btn');
    if (!confirm('Pay the bill and clear this table? This cannot be undone.')) return;

    btn.disabled = true;
    btn.innerText = 'Processing…';

    try {
        const res = await fetch(`/table/${tableNumber}/checkout`, { method: 'POST' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Checkout failed');

        // Clear history display and show confirmation
        document.getElementById('preparing-list').innerHTML =
            '<p style="color:#2ecc71; font-weight:bold;">✅ Bill paid! Thank you for dining with us.</p>';
        document.getElementById('eaten-list').innerHTML = '';
        document.getElementById('grand-total').innerText = '0.00';

        // Hide the pay button since bill is settled
        btn.style.display = 'none';
        document.getElementById('pay-bill-section').innerHTML =
            '<p style="text-align:center; color:#2ecc71; font-weight:bold; font-size:18px; padding:12px;">🎉 All paid! Enjoy!</p>';

    } catch (err) {
        alert(err.message);
        btn.disabled = false;
        btn.innerText = '💳 Pay Bill';
    }
}

// ── Table History ─────────────────────────────────────────────────────────
async function loadTableHistory() {
    if (!tableNumber) return;
    try {
        const res    = await fetch(`/orders/table/${tableNumber}`);
        const orders = await res.json();
        renderHistory(orders);
    } catch {
        // silently fail; polling will retry
    }
}

function renderHistory(orders) {
    const preparingDiv  = document.getElementById('preparing-list');
    const eatenDiv      = document.getElementById('eaten-list');
    const grandTotalEl  = document.getElementById('grand-total');
    const paySection    = document.getElementById('pay-bill-section');

    let preparingHTML = '', eatenHTML = '', grandTotal = 0;
    let hasActive = false; // any pending/cooking/ready order?

    orders.forEach(o => {
        if (o.status === 'call_waiter') return;

        const itemsStr = Array.isArray(o.items) && o.items.length
            ? o.items.map(i => `${i.name} ×${i.quantity}`).join(', ')
            : '—';

        const badge = `<span class="status-badge status-${o.status}">${statusLabel(o.status)}</span>`;
        const price = Number(o.totalPrice || 0);

        const row = `
            <div style="display:flex; justify-content:space-between; align-items:center;
                        margin-bottom:10px; gap:8px; flex-wrap:wrap;">
                <span style="flex:1;">${itemsStr} ${badge}</span>
                <span style="font-weight:bold;">Rs ${price.toFixed(2)}</span>
            </div>`;

        if (o.status === 'served') {
            grandTotal += price;
            eatenHTML += row;
        } else {
            hasActive = true;
            preparingHTML += row;
        }
    });

    preparingDiv.innerHTML = preparingHTML || '<p style="color:#888;">Nothing preparing right now.</p>';
    eatenDiv.innerHTML     = eatenHTML     || '<p style="color:#888;">No items served yet.</p>';
    grandTotalEl.innerText = grandTotal.toFixed(2);

    // Show Pay Bill button only when there are served items and nothing still cooking
    if (paySection) {
        if (grandTotal > 0 && !hasActive) {
            paySection.innerHTML = `
                <button id="pay-bill-btn" onclick="payBill()"
                    style="width:100%; padding:14px; margin-top:16px; font-size:16px; font-weight:700;
                           background:linear-gradient(135deg,#2ecc71,#27ae60); color:#fff;
                           border:none; border-radius:12px; cursor:pointer;">
                    💳 Pay Bill — Rs ${grandTotal.toFixed(2)}
                </button>`;
        } else if (grandTotal > 0 && hasActive) {
            // Still cooking — show total but not pay yet
            paySection.innerHTML = `
                <p style="text-align:center; color:#888; font-size:13px; margin-top:12px;">
                    ⏳ Waiting for all orders to be served before billing…
                </p>`;
        } else {
            paySection.innerHTML = '';
        }
    }
}

function statusLabel(s) {
    return {
        pending: 'Pending',
        cooking: 'Cooking 🔥',
        ready:   'Ready ✅',
        served:  'Served 🎉'
    }[s] || s;
}

// Poll history every 8 s while history tab is open
setInterval(() => {
    if (document.getElementById('history-tab').style.display !== 'none') loadTableHistory();
}, 8000);

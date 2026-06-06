requireAnyRole(["admin", "cook"]);

const salesRows = document.getElementById("salesRows");
const salesSummary = document.getElementById("salesSummary");
const backLink = document.getElementById("backLink");

const role = getRole();
backLink.href = role === "admin" ? "./admin.html" : "./cook.html";
backLink.textContent = role === "admin" ? "Back to Admin" : "Back to Cook";

function renderSales(data) {
  const rows = data.rows || [];
  const totalSales = Number(data.totalSales || 0);
  salesSummary.innerHTML = `<p><strong>Total Sales Today:</strong> Rs ${totalSales.toFixed(2)}</p>`;

  if (rows.length === 0) {
    salesRows.innerHTML = `<p class="empty">No served orders for today yet.</p>`;
    return;
  }

  salesRows.innerHTML = rows
    .map(
      (row) => `
      <article class="order-card">
        <p><strong>Order ID:</strong> ${row.id}</p>
        <p><strong>Table:</strong> ${row.tableNumber}</p>
        <p><strong>Order Price:</strong> Rs ${Number(row.totalPrice || 0).toFixed(2)}</p>
        <p><strong>Time:</strong> ${row.createdAt}</p>
      </article>
    `
    )
    .join("");
}

async function loadSales() {
  try {
    const response = await fetch("/sales/today");
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch sales.");
    }
    renderSales(data);
  } catch (_error) {
    salesRows.innerHTML = `<p class="empty">Failed to load today's sales.</p>`;
  }
}

loadSales();
setInterval(loadSales, 5000);

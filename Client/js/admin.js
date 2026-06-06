requireRole("admin");

const logoutBtn = document.getElementById("logoutBtn");
const passwordForm = document.getElementById("passwordForm");
const passwordMessage = document.getElementById("passwordMessage");
const menuMessage = document.getElementById("menuMessage");
const menuAdminList = document.getElementById("menuAdminList");
const addItemForm = document.getElementById("addItemForm");

function getAdminPin() {
  return document.getElementById("adminPinInput").value.trim();
}

function setMessage(target, text, type) {
  target.className = "message";
  if (type) {
    target.classList.add(type);
  }
  target.textContent = text;
}

async function loadMenuItems() {
  try {
    const response = await fetch("/admin/menu");
    const items = await response.json();

    menuAdminList.innerHTML = items
      .map(
        (item) => `
      <article class="order-card">
        <div class="admin-item-row">
          <input type="text" value="${item.name}" data-name-id="${item.id}" />
          <input type="number" min="0" step="0.01" value="${Number(item.price || 0).toFixed(2)}" data-price-id="${item.id}" />
          <label class="inline-check">
            <input type="checkbox" data-active-id="${item.id}" ${item.isActive ? "checked" : ""} />
            Active
          </label>
          <button data-save-id="${item.id}" class="secondary">Save</button>
          <button data-delete-id="${item.id}" class="danger">Delete</button>
        </div>
      </article>
    `
      )
      .join("");

    if (items.length === 0) {
      menuAdminList.innerHTML = `<p class="empty">No menu items found.</p>`;
    }
  } catch (_error) {
    menuAdminList.innerHTML = `<p class="empty">Failed to load menu management list.</p>`;
  }
}

passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const adminPin = getAdminPin();
  const role = document.getElementById("targetRole").value;
  const newPin = document.getElementById("newPinInput").value.trim();

  try {
    const response = await fetch("/admin/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminPin, role, newPin })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to update password.");
    }
    setMessage(passwordMessage, data.message, "ok");
    passwordForm.reset();
  } catch (error) {
    setMessage(passwordMessage, error.message, "error");
  }
});

addItemForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const adminPin = getAdminPin();
  const name = document.getElementById("newItemName").value.trim();
  const price = Number(document.getElementById("newItemPrice").value);
  if (!name || Number.isNaN(price) || price < 0) {
    setMessage(menuMessage, "Item name and valid price are required.", "error");
    return;
  }

  try {
    const response = await fetch("/admin/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminPin, name, price })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to add menu item.");
    }
    setMessage(menuMessage, data.message, "ok");
    addItemForm.reset();
    await loadMenuItems();
  } catch (error) {
    setMessage(menuMessage, error.message, "error");
  }
});

menuAdminList.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const adminPin = getAdminPin();
  if (!adminPin) {
    setMessage(menuMessage, "Enter Admin PIN first.", "error");
    return;
  }

  const saveId = target.dataset.saveId;
  const deleteId = target.dataset.deleteId;

  try {
    if (saveId) {
      const nameInput = document.querySelector(`[data-name-id="${saveId}"]`);
      const priceInput = document.querySelector(`[data-price-id="${saveId}"]`);
      const activeInput = document.querySelector(`[data-active-id="${saveId}"]`);
      const name = nameInput.value.trim();
      const price = Number(priceInput.value);
      const isActive = activeInput.checked;

      const response = await fetch(`/admin/menu/${saveId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPin, name, price, isActive })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to save menu item.");
      }
      setMessage(menuMessage, data.message, "ok");
    }

    if (deleteId) {
      const response = await fetch(`/admin/menu/${deleteId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPin })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to delete menu item.");
      }
      setMessage(menuMessage, data.message, "ok");
    }

    await loadMenuItems();
  } catch (error) {
    setMessage(menuMessage, error.message, "error");
  }
});

logoutBtn.addEventListener("click", () => {
  clearRole();
  window.location.href = "./index.html";
});

loadMenuItems();

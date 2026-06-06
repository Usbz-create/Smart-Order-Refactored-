const express = require("express");
const router  = express.Router();
const db      = require("../db");
const { verifyRolePin } = require("../utils/auth");
const { isValidPin }    = require("../utils/validation");

const VALID_STATUSES = ["pending", "cooking", "ready", "served", "call_waiter", "paid"];

// POST /order
router.post("/order", (req, res) => {
  const { tableNumber, items, isCallWaiter = false } = req.body;
  if (!tableNumber)
    return res.status(400).json({ message: "Table number is required." });

  if (isCallWaiter) {
    db.run(
      "INSERT INTO orders (table_number, items, total_price, status) VALUES (?, ?, 0, 'call_waiter') RETURNING id",
      [String(tableNumber), JSON.stringify([])],
      function (error) {
        if (error) return res.status(500).json({ message: "Failed to notify waiter." });
        return res.json({ message: "Waiter notified!", orderId: this.lastID });
      }
    );
    return;
  }

  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ message: "Invalid data. At least one item is required." });

  const hasInvalidItem = items.some(
    (item) => !item.name || typeof item.quantity !== "number" || item.quantity <= 0
  );
  if (hasInvalidItem)
    return res.status(400).json({ message: "Each item must include a name and quantity greater than 0." });

  const itemNames    = [...new Set(items.map((item) => item.name))];
  const placeholders = itemNames.map(() => "?").join(", ");

  db.all(
    `SELECT name, price, is_active AS isActive FROM menu_items WHERE name IN (${placeholders})`,
    itemNames,
    (menuError, menuRows) => {
      if (menuError) return res.status(500).json({ message: "Failed to verify menu items." });
      if (menuRows.length !== itemNames.length)
        return res.status(400).json({ message: "One or more items are invalid." });

      const menuMap      = new Map(menuRows.map((row) => [row.name, row]));
      const computedItems = [];
      let totalPrice     = 0;

      for (const item of items) {
        const menuItem = menuMap.get(item.name);
        if (!menuItem || !menuItem.isactive)
          return res.status(400).json({ message: "Selected item is not currently available." });
        const unitPrice = Number(menuItem.price || 0);
        totalPrice     += unitPrice * item.quantity;
        computedItems.push({ name: item.name, quantity: item.quantity, unitPrice });
      }

      db.run(
        "INSERT INTO orders (table_number, items, total_price, status) VALUES (?, ?, ?, 'pending') RETURNING id",
        [String(tableNumber), JSON.stringify(computedItems), totalPrice],
        function (error) {
          if (error) return res.status(500).json({ message: "Failed to place order." });
          return res.status(201).json({ message: "Order placed successfully.", orderId: this.lastID, totalPrice });
        }
      );
    }
  );
});

// GET /orders  — all active orders today (cook / waiter view)
router.get("/orders", (_req, res) => {
  const query = `
    SELECT id, table_number AS "tableNumber", items, total_price AS "totalPrice",
           status, created_at AS "createdAt"
    FROM orders
    WHERE created_at::date = CURRENT_DATE
      AND status NOT IN ('paid')
    ORDER BY id DESC
  `;
  db.all(query, [], (error, rows) => {
    if (error) return res.status(500).json({ message: "Failed to fetch orders." });
    return res.json(rows.map((row) => ({ ...row, items: JSON.parse(row.items) })));
  });
});

// GET /orders/table/:num  — orders for a specific table today
router.get("/orders/table/:num", (req, res) => {
  const query = `
    SELECT id, table_number AS "tableNumber", items, total_price AS "totalPrice",
           status, created_at AS "createdAt"
    FROM orders
    WHERE table_number = ?
      AND created_at::date = CURRENT_DATE
      AND status != 'paid'
    ORDER BY id ASC
  `;
  db.all(query, [req.params.num], (error, rows) => {
    if (error) return res.status(500).json({ message: "Failed to fetch table orders." });
    return res.json(rows.map((r) => ({ ...r, items: r.items ? JSON.parse(r.items) : [] })));
  });
});

// PATCH /order/:id  — update order status
router.patch("/order/:id", (req, res) => {
  const { id }     = req.params;
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status))
    return res.status(400).json({ message: "Invalid status value." });

  db.get("SELECT id FROM orders WHERE id = ?", [id], (checkError, row) => {
    if (checkError) return res.status(500).json({ message: "Failed to update order." });
    if (!row) return res.status(404).json({ message: "Order not found." });

    db.run("UPDATE orders SET status = ? WHERE id = ?", [status, id], (updateError) => {
      if (updateError) return res.status(500).json({ message: "Failed to update order." });
      return res.json({ message: "Order updated successfully." });
    });
  });
});

// PATCH /order/:id/items  — adjust item quantity in a pending order
router.patch("/order/:id/items", (req, res) => {
  const { id }              = req.params;
  const { itemName, delta } = req.body;

  db.get("SELECT id, status, items, total_price FROM orders WHERE id = ?", [id], (err, row) => {
    if (err)  return res.status(500).json({ message: "Failed to update order." });
    if (!row) return res.status(404).json({ message: "Order not found." });
    if (row.status !== "pending")
      return res.status(400).json({ message: "Cannot edit — cook has already started." });

    let items = JSON.parse(row.items);
    const idx = items.findIndex((i) => i.name === itemName);
    if (idx === -1) return res.status(404).json({ message: "Item not found in order." });

    if (delta === 0 || items[idx].quantity + delta <= 0) {
      items.splice(idx, 1);
    } else {
      items[idx].quantity += delta;
    }

    if (items.length === 0) {
      db.run("DELETE FROM orders WHERE id = ?", [id], (delErr) => {
        if (delErr) return res.status(500).json({ message: "Failed to cancel order." });
        return res.json({ message: "Order cancelled (no items left).", cancelled: true });
      });
      return;
    }

    const newTotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    db.run(
      "UPDATE orders SET items = ?, total_price = ? WHERE id = ?",
      [JSON.stringify(items), newTotal, id],
      (updateErr) => {
        if (updateErr) return res.status(500).json({ message: "Failed to update order." });
        return res.json({ message: "Order updated.", items, newTotal });
      }
    );
  });
});

// POST /order/:id/cancel  — cancel a pending order
router.post("/order/:id/cancel", (req, res) => {
  const { id } = req.params;
  db.get("SELECT id, status FROM orders WHERE id = ?", [id], (err, row) => {
    if (err)  return res.status(500).json({ message: "Failed to cancel order." });
    if (!row) return res.status(404).json({ message: "Order not found." });
    if (row.status !== "pending")
      return res.status(400).json({ message: "Order cannot be cancelled — cook has already started." });

    db.run("DELETE FROM orders WHERE id = ?", [id], (delErr) => {
      if (delErr) return res.status(500).json({ message: "Failed to cancel order." });
      return res.json({ message: "Order cancelled successfully." });
    });
  });
});

// POST /table/:num/checkout
router.post("/table/:num/checkout", (req, res) => {
  const tableNum = req.params.num;

  db.all(
    "SELECT id, status, total_price, created_at FROM orders WHERE table_number = $1",
    [tableNum],
    (err, rows) => {
      if (err) return res.status(500).json({ message: "Checkout failed." });
      console.log("Checkout debug - table:", tableNum, "orders:", JSON.stringify(rows));

      const query = `
        UPDATE orders SET status = 'paid'
        WHERE table_number = $1
          AND status IN ('served', 'ready', 'cooking', 'pending')
          AND total_price > 0
      `;
      db.run(query, [tableNum], function (error) {
        if (error) {
          console.log("Checkout error:", error);
          return res.status(500).json({ message: "Checkout failed." });
        }
        console.log("Checkout changes:", this.changes);
        if (this.changes === 0)
          return res.status(400).json({ message: "No active orders found for this table." });
        return res.json({
          message: `Table ${tableNum} paid. ${this.changes} order(s) cleared.`,
          updated: this.changes
        });
      });
    }
  );
});

// POST /orders/reset  — clear all orders (cook/admin auth or no auth)
router.post("/orders/reset", (req, res) => {
  const { role, pin } = req.body;
  if (role && pin) {
    if (!["cook", "admin"].includes(role) || !isValidPin(pin))
      return res.status(400).json({ message: "Valid cook/admin credentials are required." });
    verifyRolePin(role, pin, (authError) => {
      if (authError) return res.status(authError.status).json({ message: authError.message });
      doReset(res);
    });
  } else {
    doReset(res);
  }
});

function doReset(res) {
  db.run("DELETE FROM orders", [], (deleteError) => {
    if (deleteError) return res.status(500).json({ message: "Failed to clear orders." });
    db.run("ALTER SEQUENCE orders_id_seq RESTART WITH 1", [], () => {
      return res.json({ message: "All orders cleared. Order ID reset to 1." });
    });
  });
}

module.exports = router;

const express = require("express");
const router  = express.Router();
const db      = require("../db");
const { verifyAdminPin } = require("../utils/auth");
const { isValidPin, isValidPrice } = require("../utils/validation");

// PATCH /admin/password
router.patch("/password", (req, res) => {
  const { adminPin, role, newPin } = req.body;
  if (!["cook", "waiter", "counter"].includes(role))
    return res.status(400).json({ message: "Only cook or waiter password can be changed." });
  if (!isValidPin(newPin))
    return res.status(400).json({ message: "New PIN must be 4-20 characters." });

  verifyAdminPin(adminPin, (authError) => {
    if (authError) return res.status(authError.status).json({ message: authError.message });
    db.run("UPDATE role_pins SET pin = ? WHERE role = ?", [newPin, role], (error) => {
      if (error) return res.status(500).json({ message: "Failed to update password." });
      return res.json({ message: `${role} password updated.` });
    });
  });
});

// GET /admin/menu
router.get("/menu", (_req, res) => {
  db.all(
    "SELECT id, name, price, is_active AS isActive FROM menu_items ORDER BY id ASC",
    [],
    (error, rows) => {
      if (error) return res.status(500).json({ message: "Failed to fetch menu items." });
      return res.json(rows);
    }
  );
});

// POST /admin/menu
router.post("/menu", (req, res) => {
  const { adminPin, name, price } = req.body;
  const itemName  = typeof name === "string" ? name.trim() : "";
  const itemPrice = Number(price);
  if (!itemName || !isValidPrice(itemPrice))
    return res.status(400).json({ message: "Menu item name and valid price are required." });

  verifyAdminPin(adminPin, (authError) => {
    if (authError) return res.status(authError.status).json({ message: authError.message });
    db.run(
      "INSERT INTO menu_items (name, price, is_active) VALUES (?, ?, 1) RETURNING id",
      [itemName, itemPrice],
      function (error) {
        if (error) return res.status(500).json({ message: "Failed to add menu item." });
        return res.status(201).json({ message: "Menu item added.", id: this.lastID });
      }
    );
  });
});

// PUT /admin/menu/:id
router.put("/menu/:id", (req, res) => {
  const { id } = req.params;
  const { adminPin, name, isActive, price } = req.body;
  const itemName  = typeof name === "string" ? name.trim() : "";
  const itemPrice = Number(price);
  if (!itemName || typeof isActive !== "boolean" || !isValidPrice(itemPrice))
    return res.status(400).json({ message: "Name, price and isActive are required." });

  verifyAdminPin(adminPin, (authError) => {
    if (authError) return res.status(authError.status).json({ message: authError.message });
    db.run(
      "UPDATE menu_items SET name = ?, price = ?, is_active = ? WHERE id = ?",
      [itemName, itemPrice, isActive ? 1 : 0, id],
      function (error) {
        if (error) return res.status(500).json({ message: "Failed to update menu item." });
        if (this.changes === 0) return res.status(404).json({ message: "Menu item not found." });
        return res.json({ message: "Menu item updated." });
      }
    );
  });
});

// DELETE /admin/menu/:id
router.delete("/menu/:id", (req, res) => {
  const { id }       = req.params;
  const { adminPin } = req.body;

  verifyAdminPin(adminPin, (authError) => {
    if (authError) return res.status(authError.status).json({ message: authError.message });
    db.run("DELETE FROM menu_items WHERE id = ?", [id], function (error) {
      if (error) return res.status(500).json({ message: "Failed to delete menu item." });
      if (this.changes === 0) return res.status(404).json({ message: "Menu item not found." });
      return res.json({ message: "Menu item deleted." });
    });
  });
});

module.exports = router;

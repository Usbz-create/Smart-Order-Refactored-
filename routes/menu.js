const express = require("express");
const router  = express.Router();
const db      = require("../db");

// GET /menu  — public menu (active items only)
router.get("/menu", (_req, res) => {
  db.all(
    "SELECT id, name, price FROM menu_items WHERE is_active = 1 ORDER BY id ASC",
    [],
    (error, rows) => {
      if (error) return res.status(500).json({ message: "Failed to fetch menu." });
      return res.json(rows);
    }
  );
});

module.exports = router;

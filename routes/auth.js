const express = require("express");
const router  = express.Router();
const db      = require("../db");
const { isValidPin } = require("../utils/validation");

// POST /auth/login
router.post("/login", (req, res) => {
  const { role, pin } = req.body;
  if (!role || !isValidPin(pin))
    return res.status(400).json({ message: "Role and valid PIN are required." });

  db.get("SELECT pin FROM role_pins WHERE role = ?", [role], (error, row) => {
    if (error) return res.status(500).json({ message: "Login failed." });
    if (!row || row.pin !== pin) return res.status(401).json({ message: "Invalid role or PIN." });
    return res.json({ message: "Login successful." });
  });
});

module.exports = router;

const express = require("express");
const router = express.Router();
const db = require("../db");

// GET /manager/stats — today's revenue and order count
router.get("/manager/stats", (_req, res) => {
  const query = `
    SELECT COALESCE(SUM(total_price), 0) AS "totalRevenue", COUNT(id) AS "totalOrders"
    FROM orders
    WHERE created_at::date = CURRENT_DATE AND status = 'paid'
  `;
  db.get(query, [], (error, row) => {
    if (error) return res.status(500).json({ message: "Failed to fetch stats." });
    return res.json(row || { totalRevenue: 0, totalOrders: 0 });
  });
});

// GET /sales/today — list of paid orders today with totals
router.get("/sales/today", (_req, res) => {
  const query = `
    SELECT id, table_number AS "tableNumber", total_price AS "totalPrice", created_at AS "createdAt"
    FROM orders
    WHERE created_at::date = CURRENT_DATE AND status = 'paid'
    ORDER BY id DESC
  `;
  db.all(query, [], (error, rows) => {
    if (error) return res.status(500).json({ message: "Failed to fetch today's sales." });
    const totalSales = rows.reduce((sum, row) => sum + Number(row.totalPrice || 0), 0);
    return res.json({ rows, totalSales });
  });
});

module.exports = router;

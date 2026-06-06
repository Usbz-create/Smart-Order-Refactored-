const express = require("express");
const path    = require("path");

const authRoutes   = require("./routes/auth");
const menuRoutes   = require("./routes/menu");
const orderRoutes  = require("./routes/orders");
const adminRoutes  = require("./routes/admin");
const salesRoutes  = require("./routes/sales");
const staticRoutes = require("./routes/static");
const { scheduleAutoReset } = require("./utils/scheduler");

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ── API routes ─────────────────────────────────────────────────────────────
app.use("/auth",  authRoutes);
app.use("/",      menuRoutes);
app.use("/",      orderRoutes);
app.use("/admin", adminRoutes);
app.use("/",      salesRoutes);

// ── Static file routes (HTML, CSS, JS, manifest, sw) ──────────────────────
app.use("/", staticRoutes);

// ── Start ──────────────────────────────────────────────────────────────────
scheduleAutoReset();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

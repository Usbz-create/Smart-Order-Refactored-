const express = require("express");
const path    = require("path");
const router  = express.Router();

const PUBLIC = path.join(__dirname, "../public");

// Serve the PWA files
router.get("/sw.js",         (_req, res) => res.sendFile(path.join(PUBLIC, "sw.js")));
router.get("/manifest.json", (_req, res) => res.sendFile(path.join(PUBLIC, "manifest.json")));
router.get("/styles.css",    (_req, res) => res.sendFile(path.join(PUBLIC, "styles.css")));

// JS bundles
router.get("/js/auth.js",     (_req, res) => res.sendFile(path.join(PUBLIC, "js/auth.js")));
router.get("/js/admin.js",    (_req, res) => res.sendFile(path.join(PUBLIC, "js/admin.js")));
router.get("/js/cook.js",     (_req, res) => res.sendFile(path.join(PUBLIC, "js/cook.js")));
router.get("/js/customer.js", (_req, res) => res.sendFile(path.join(PUBLIC, "js/customer.js")));
router.get("/js/sales.js",    (_req, res) => res.sendFile(path.join(PUBLIC, "js/sales.js")));
router.get("/js/waiter.js",   (_req, res) => res.sendFile(path.join(PUBLIC, "js/waiter.js")));

// HTML pages
router.get(["/", "/index.html"],  (_req, res) => res.sendFile(path.join(PUBLIC, "html/index.html")));
router.get("/admin.html",     (_req, res) => res.sendFile(path.join(PUBLIC, "html/admin.html")));
router.get("/cook.html",      (_req, res) => res.sendFile(path.join(PUBLIC, "html/cook.html")));
router.get("/customer.html",  (_req, res) => res.sendFile(path.join(PUBLIC, "html/customer.html")));
router.get("/counter.html",   (_req, res) => res.sendFile(path.join(PUBLIC, "html/counter.html")));
router.get("/manager.html",   (_req, res) => res.sendFile(path.join(PUBLIC, "html/manager.html")));
router.get("/sales.html",     (_req, res) => res.sendFile(path.join(PUBLIC, "html/sales.html")));
router.get("/waiter.html",    (_req, res) => res.sendFile(path.join(PUBLIC, "html/waiter.html")));

module.exports = router;

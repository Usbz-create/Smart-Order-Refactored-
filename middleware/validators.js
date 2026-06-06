const db = require("../db");

const VALID_STATUSES = ["pending", "cooking", "ready", "served", "call_waiter", "paid"];

function isValidPin(pin) {
  return typeof pin === "string" && pin.length >= 4 && pin.length <= 20;
}

function isValidPrice(price) {
  return typeof price === "number" && !Number.isNaN(price) && price >= 0;
}

function verifyAdminPin(adminPin, callback) {
  db.get("SELECT pin FROM role_pins WHERE role = 'admin'", [], (error, row) => {
    if (error) return callback({ status: 500, message: "Failed to verify admin credentials." });
    if (!row || row.pin !== adminPin) return callback({ status: 401, message: "Invalid admin PIN." });
    callback(null);
  });
}

function verifyRolePin(role, pin, callback) {
  db.get("SELECT pin FROM role_pins WHERE role = ?", [role], (error, row) => {
    if (error) return callback({ status: 500, message: "Failed to verify credentials." });
    if (!row || row.pin !== pin) return callback({ status: 401, message: "Invalid role PIN." });
    callback(null);
  });
}

module.exports = { VALID_STATUSES, isValidPin, isValidPrice, verifyAdminPin, verifyRolePin };

const db = require("../db");

function verifyAdminPin(adminPin, callback) {
  db.get("SELECT pin FROM role_pins WHERE role = 'admin'", [], (error, row) => {
    if (error) { callback({ status: 500, message: "Failed to verify admin credentials." }); return; }
    if (!row || row.pin !== adminPin) { callback({ status: 401, message: "Invalid admin PIN." }); return; }
    callback(null);
  });
}

function verifyRolePin(role, pin, callback) {
  db.get("SELECT pin FROM role_pins WHERE role = ?", [role], (error, row) => {
    if (error) { callback({ status: 500, message: "Failed to verify credentials." }); return; }
    if (!row || row.pin !== pin) { callback({ status: 401, message: "Invalid role PIN." }); return; }
    callback(null);
  });
}

module.exports = { verifyAdminPin, verifyRolePin };

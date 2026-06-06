const db = require("../db");

function scheduleAutoReset() {
  const now      = new Date();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const msUntilMidnight = midnight - now;

  setTimeout(() => {
    db.run("DELETE FROM orders", [], (err) => {
      if (!err) {
        db.run("ALTER SEQUENCE orders_id_seq RESTART WITH 1", [], () => {
          console.log("Auto-reset: orders cleared at midnight.");
        });
      }
    });
    scheduleAutoReset();
  }, msUntilMidnight);

  console.log(`Auto-reset scheduled in ${Math.round(msUntilMidnight / 1000 / 60)} minutes.`);
}

module.exports = { scheduleAutoReset };

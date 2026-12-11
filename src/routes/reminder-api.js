const express = require("express");
const { getInstanceDateTime } = require("../instance-timezone");

function createReminderApiRouter({ repository, getSettings }) {
  const router = express.Router();
  router.get("/api/reminders/pending", (req, res) => {
    const now = getInstanceDateTime(getSettings()).format("YYYY-MM-DDTHH:mm");
    const reminders = repository.listPending(now);
    return res.json({
      count: repository.countActiveOpen("REPLACE(reminders.due_at, ' ', 'T') <= ?", now),
      reminders,
    });
  });
  router.heartpetMountPath = "";
  return router;
}

module.exports = { createReminderApiRouter };

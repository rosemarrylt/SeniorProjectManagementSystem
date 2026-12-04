const mongoose = require("mongoose");
const Notification = require("../models/Notification");

/**
 * Save notifications first, then emit only to the authenticated recipient's room.
 * Notification delivery must never break the main business workflow.
 */
async function createNotifications({
  recipients,
  type,
  title,
  message,
  link = "",
  project = null,
  relatedId = null,
  io = null,
}) {
  try {
    const ids = [...new Set((recipients || []).filter(Boolean).map(String))];
    const validIds = ids.filter((id) => mongoose.isValidObjectId(id));
    if (!validIds.length) return [];

    const docs = validIds.map((recipient) => ({
      recipient,
      type,
      title,
      message,
      link,
      project,
      relatedId,
    }));

    const saved = await Notification.insertMany(docs, { ordered: false });

    // Controllers do not need to know about Socket.IO. Resolve it from the
    // Express app set by server.js; this keeps existing createNotifications calls valid.
    const socketServer = io || global.__notificationIO;
    if (socketServer) {
      for (const item of saved) {
        const payload = {
          _id: String(item._id),
          id: String(item._id),
          recipient: String(item.recipient),
          type: item.type,
          title: item.title,
          message: item.message,
          link: item.link || "",
          project: item.project ? String(item.project) : null,
          relatedId: item.relatedId ? String(item.relatedId) : null,
          readAt: item.readAt || null,
          read: false,
          createdAt: item.createdAt,
        };
        socketServer.to(`user:${String(item.recipient)}`).emit("notification:new", payload);
      }
    }

    return saved;
  } catch (error) {
    console.error("Notification creation failed:", error.message);
    return [];
  }
}

module.exports = { createNotifications };

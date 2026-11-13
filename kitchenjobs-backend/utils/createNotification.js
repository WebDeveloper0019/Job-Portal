import Notification from "../models/Notification.js";

export const createNotification = async ({
  recipient,
  type,
  title,
  message,
  entityType = "system",
  entityId,
  actionUrl,
  dedupe = false,
  eventCode,
  eventVersion = 1,
  eventData,
}) => {
  if (!recipient) return null;

  if (dedupe && entityId) {
    return Notification.findOneAndUpdate(
      {
        recipient,
        type,
        entityType,
        entityId,
      },
      {
        $set: {
          title,
          message,
          actionUrl,
          isRead: false,
          readAt: null,
          eventCode,
          eventVersion,
          eventData,
        },
        $setOnInsert: {
          recipient,
          type,
          entityType,
          entityId,
        },
      },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    );
  }

  return Notification.create({
    recipient,
    type,
    title,
    message,
    entityType,
    entityId,
    actionUrl,
    eventCode,
    eventVersion,
    eventData,
  });
};

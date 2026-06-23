import Notification from "../models/Notification.js";

export const createNotification = async ({
  recipient,
  type,
  title,
  message,
  entityType = "system",
  entityId,
  actionUrl,
}) => {
  if (!recipient) return null;

  return Notification.create({
    recipient,
    type,
    title,
    message,
    entityType,
    entityId,
    actionUrl,
  });
};

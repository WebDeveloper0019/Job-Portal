import Notification from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { getSafePagination } from "../utils/querySafety.js";
import { localizeNotification } from "../utils/notificationLocalization.js";

export const getMyNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query, {
    defaultLimit: 20,
  });

  const filter = { recipient: req.user._id };

  if (req.query.isRead === "true") filter.isRead = true;
  if (req.query.isRead === "false") filter.isRead = false;
  if (Notification.schema.path("type").enumValues.includes(req.query.type)) {
    filter.type = req.query.type;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      unreadCount,
      notifications: notifications.map((notification) => localizeNotification(notification, req.query.language || req.get("X-KJ-Locale") || "en")),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: req.params.notificationId,
      recipient: req.user._id,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  if (!notification) {
    throw new ApiError(404, "Notification not found.");
  }

  res.status(200).json({
    success: true,
    message: "Notification marked as read.",
    data: { notification },
  });
});

export const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    {
      recipient: req.user._id,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );

  res.status(200).json({
    success: true,
    message: "All notifications marked as read.",
  });
});

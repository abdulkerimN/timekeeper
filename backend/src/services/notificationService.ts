
import Notification from "../models/Notification";

export const getUserNotifications = async (
  userId: string,
  page: number,
  limit: number
) => {
  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Notification.countDocuments({ user: userId }),
  ]);

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getUnreadNotificationCount = async (
  userId: string
) => {
  return await Notification.countDocuments({
    user: userId,
    isRead: false,
  });
};

export const markNotificationAsRead = async (
  notificationId: string,
  userId: string
) => {
  return await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      user: userId,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );
};

export const markAllNotificationsAsRead = async (
  userId: string
) => {
  return await Notification.updateMany(
    {
      user: userId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );
};

// Delete one notification belonging to the user.
export const deleteNotification = async (
  notificationId: string,
  userId: string
) => {
  return await Notification.findOneAndDelete({
    _id: notificationId,
    user: userId,
  });
};

// Delete all notifications belonging to the user.
export const deleteAllNotifications = async (
  userId: string
) => {
  return await Notification.deleteMany({
    user: userId,
  });
};

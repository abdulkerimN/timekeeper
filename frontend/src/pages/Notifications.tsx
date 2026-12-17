
import { useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";

import api, { getApiErrorMessage } from "../services/api";
import socket from "../services/socket";

interface NotificationItem {
  _id: string;
  type:
    | "deadline_reminder"
    | "deadline_overdue"
    | "schedule_reminder"
    | "system";
  title: string;
  message: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState("");

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  const fetchNotifications = async (page: number) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/notifications", {
        params: {
          page,
          limit: 10,
        },
      });

      setNotifications(response.data.notifications);
      setPagination(response.data.pagination);
    } catch (error) {
      setError(
        getApiErrorMessage(error, "Failed to load notifications.")
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(pagination.page);
  }, [pagination.page]);

  useEffect(() => {
    const handleNewNotification = (notification: NotificationItem) => {
      setNotifications((previous) => {
        const alreadyExists = previous.some(
          (item) => item._id === notification._id
        );

        if (alreadyExists) {
          return previous;
        }

        return [notification, ...previous].slice(0, 10);
      });

      setPagination((previous) => ({
        ...previous,
        total: previous.total + 1,
        totalPages: Math.ceil(
          (previous.total + 1) / previous.limit
        ),
      }));
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, []);

  const notifySidebarUpdate = () => {
    window.dispatchEvent(
      new Event("timekeeper:notifications-updated")
    );
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      setUpdating(true);
      setError("");

      await api.patch(`/notifications/${notificationId}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? {
                ...notification,
                isRead: true,
                readAt: new Date().toISOString(),
              }
            : notification
        )
      );

      notifySidebarUpdate();
    } catch (error) {
      setError(
        getApiErrorMessage(error, "Failed to update notification.")
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setUpdating(true);
      setError("");

      await api.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
          readAt: notification.readAt || new Date().toISOString(),
        }))
      );

      notifySidebarUpdate();
    } catch (error) {
      setError(
        getApiErrorMessage(error, "Failed to update notifications.")
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(notificationId);
      setError("");

      await api.delete(`/notifications/${notificationId}`);

      const remainingNotifications = notifications.filter(
        (notification) => notification._id !== notificationId
      );

      const newTotal = Math.max(0, pagination.total - 1);
      const newTotalPages = Math.ceil(
        newTotal / pagination.limit
      );

      setNotifications(remainingNotifications);

      setPagination((previous) => ({
        ...previous,
        total: newTotal,
        totalPages: newTotalPages,
        page:
          remainingNotifications.length === 0 && previous.page > 1
            ? previous.page - 1
            : previous.page,
      }));

      notifySidebarUpdate();
    } catch (error) {
      setError(
        getApiErrorMessage(error, "Failed to delete notification.")
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    if (pagination.total === 0) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete all your notifications? This action cannot be undone."
    );

    if (!confirmed) {
      return;
    }

    try {
      setClearing(true);
      setError("");

      await api.delete("/notifications");

      setNotifications([]);

      setPagination((previous) => ({
        ...previous,
        page: 1,
        total: 0,
        totalPages: 0,
      }));

      notifySidebarUpdate();
    } catch (error) {
      setError(
        getApiErrorMessage(error, "Failed to clear notifications.")
      );
    } finally {
      setClearing(false);
    }
  };

  const getNotificationIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "deadline_reminder":
      case "deadline_overdue":
        return <Clock size={20} />;

      case "schedule_reminder":
        return <CalendarDays size={20} />;

      default:
        return <FileText size={20} />;
    }
  };

  const getNotificationColor = (type: NotificationItem["type"]) => {
    switch (type) {
      case "deadline_reminder":
        return "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300";

      case "deadline_overdue":
        return "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300";

      case "schedule_reminder":
        return "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300";

      default:
        return "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300";
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-10 text-foreground">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-1 text-sm font-semibold text-brand-dark dark:text-brand">
            Stay updated
          </p>

          <div className="flex items-center gap-3">
            <h1 className="font-heading text-3xl font-extrabold text-foreground">
              Notifications
            </h1>

            <Bell size={25} className="text-brand-dark dark:text-brand" />
          </div>

          <p className="mt-2 text-sm text-muted">
            Important reminders and updates, all in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchNotifications(pagination.page)}
            disabled={loading || clearing}
            className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-muted transition hover:bg-surface-secondary hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={updating || unreadCount === 0 || clearing}
            className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck size={16} />
            Mark all as read
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            disabled={clearing || pagination.total === 0 || loading}
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-surface px-4 py-2.5 text-sm font-bold text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            {clearing ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}
            Clear all
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5 transition-colors">
          <p className="text-sm text-muted">Total notifications</p>
          <p className="mt-2 text-3xl font-extrabold text-foreground">
            {pagination.total}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 transition-colors">
          <p className="text-sm text-muted">Unread on this page</p>
          <p className="mt-2 text-3xl font-extrabold text-brand-dark dark:text-brand">
            {unreadCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 transition-colors">
          <p className="text-sm text-muted">Current page</p>
          <p className="mt-2 text-3xl font-extrabold text-foreground">
            {pagination.totalPages === 0 ? 0 : pagination.page}{" "}
            <span className="text-lg text-muted">
              / {pagination.totalPages}
            </span>
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <p>{error}</p>

          <button
            type="button"
            onClick={() => fetchNotifications(pagination.page)}
            className="shrink-0 font-bold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Notification List */}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface transition-colors">
        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-brand-dark dark:text-brand" />

            <h2 className="font-heading font-extrabold text-foreground">
              All notifications
            </h2>
          </div>

          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand-dark dark:bg-orange-500/15 dark:text-brand">
            {pagination.total} total
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted">
            <Loader2 size={28} className="animate-spin text-brand-dark dark:text-brand" />
            <p className="text-sm">Loading notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-brand-dark dark:bg-orange-500/10 dark:text-brand">
              <Bell size={28} />
            </div>

            <h3 className="font-heading text-lg font-extrabold text-foreground">
              You're all caught up!
            </h3>

            <p className="mt-2 max-w-sm text-sm text-muted">
              You don't have any notifications yet. Your reminders will
              appear here when they're ready.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`flex gap-3 px-5 py-5 transition hover:bg-surface-secondary sm:gap-4 sm:px-6 ${
                  !notification.isRead
                    ? "bg-orange-50/50 dark:bg-orange-500/5"
                    : ""
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getNotificationColor(
                    notification.type
                  )}`}
                >
                  {getNotificationIcon(notification.type)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-foreground">
                      {notification.title}
                    </h3>

                    {!notification.isRead && (
                      <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-brand-dark dark:bg-orange-500/15 dark:text-brand">
                        NEW
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm leading-6 text-muted">
                    {notification.message}
                  </p>

                  <p className="mt-2 text-xs text-muted">
                    {formatDate(notification.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1 self-center">
                  {!notification.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkAsRead(notification._id)}
                      disabled={updating || clearing}
                      title="Mark as read"
                      aria-label="Mark notification as read"
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-green-50 hover:text-green-600 disabled:opacity-50 dark:hover:bg-green-500/10 dark:hover:text-green-400"
                    >
                      <Check size={18} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteNotification(notification._id)
                    }
                    disabled={deletingId !== null || clearing}
                    title="Delete notification"
                    aria-label="Delete notification"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                  >
                    {deletingId === notification._id ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Trash2 size={17} />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page - 1,
                }))
              }
              disabled={pagination.page <= 1 || clearing}
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-muted transition hover:bg-surface-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-muted">
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page + 1,
                }))
              }
              disabled={
                pagination.page >= pagination.totalPages || clearing
              }
              className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-muted transition hover:bg-surface-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

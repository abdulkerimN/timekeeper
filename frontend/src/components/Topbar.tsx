
import { useEffect, useState } from "react";
import {
  Bell,
  Menu,
  Search,
  Sun,
  Moon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import LogoutButton from "./LogoutButton";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import api from "../services/api";
import socket from "../services/socket";

interface TopbarProps {
  onMenuClick: () => void;
}

interface NotificationPayload {
  _id?: string;
  title?: string;
  message?: string;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const response = await api.get("/notifications/unread-count");
        setUnreadCount(response.data.count);
      } catch (error) {
        console.error("Failed to fetch unread notifications:", error);
      }
    };

    const handleNewNotification = (data: unknown) => {
      fetchUnreadCount();

      if (!document.hidden) {
        return;
      }

      if (
        !user ||
        !user.preferences ||
        !user.preferences.pushNotifications
      ) {
        return;
      }

      if (!("Notification" in window)) {
        return;
      }

      if (Notification.permission !== "granted") {
        return;
      }

      if (typeof data !== "object" || data === null) {
        return;
      }

      const notificationData = data as NotificationPayload;

      const notificationTitle =
        typeof notificationData.title === "string"
          ? notificationData.title
          : "TimeKeeper Reminder";

      const notificationMessage =
        typeof notificationData.message === "string"
          ? notificationData.message
          : "You have a new notification.";

      const desktopNotification = new Notification(
        notificationTitle,
        {
          body: notificationMessage,
          tag:
            typeof notificationData._id === "string"
              ? notificationData._id
              : "timekeeper-notification",
        }
      );

      desktopNotification.onclick = () => {
        window.focus();
        navigate("/notifications");
        desktopNotification.close();
      };
    };

    const handleNotificationsUpdated = () => {
      fetchUnreadCount();
    };

    fetchUnreadCount();

    socket.on("notification:new", handleNewNotification);

    window.addEventListener(
      "timekeeper:notifications-updated",
      handleNotificationsUpdated
    );

    socket.connect();

    return () => {
      socket.off("notification:new", handleNewNotification);

      window.removeEventListener(
        "timekeeper:notifications-updated",
        handleNotificationsUpdated
      );

      socket.disconnect();
    };
  }, [user, navigate]);

  const getInitials = () => {
    if (!user) return "U";

    return user.displayName
      .split(" ")
      .map((part) => part.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const isDark = theme === "dark";

  return (
    <header className="sticky top-0 z-30 flex h-19 items-center justify-between border-b border-border bg-background/95 px-5 backdrop-blur-md transition-colors duration-200 sm:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-xl p-2 text-muted transition hover:bg-surface-secondary lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <p className="text-xs text-muted">Your personal space</p>
          <h2 className="font-heading text-lg font-extrabold text-foreground">
            Let's make today count
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button
          aria-label="Search"
          title="Search"
          className="rounded-xl p-2.5 text-muted transition hover:bg-surface-secondary"
        >
          <Search size={20} />
        </button>

        <button
          onClick={() => navigate("/notifications")}
          aria-label={
            unreadCount > 0
              ? `${unreadCount} unread notifications`
              : "Notifications"
          }
          title="Notifications"
          className="relative rounded-xl p-2.5 text-muted transition hover:bg-surface-secondary"
        >
          <Bell size={20} />

          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white ring-2 ring-background">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        <button
          onClick={toggleTheme}
          aria-label={
            isDark ? "Switch to light mode" : "Switch to dark mode"
          }
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="rounded-xl p-2.5 text-muted transition hover:bg-surface-secondary"
        >
          {isDark ? (
            <Sun size={20} className="text-amber-400" />
          ) : (
            <Moon size={20} />
          )}
        </button>

        <button
          onClick={() => navigate("/profile")}
          aria-label="Open user profile"
          title="My Profile"
          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E8DDF8] text-sm font-bold text-[#8065A5] ring-2 ring-transparent transition hover:ring-brand"
        >
          {user && user.profileImage ? (
            <img
              src={user.profileImage}
              alt="Profile"
              className="h-full w-full object-cover"
            />
          ) : (
            getInitials()
          )}
        </button>

        <LogoutButton />
      </div>
    </header>
  );
}

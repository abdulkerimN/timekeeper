
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  Clock3,
  Loader2,
  RefreshCw,
  CalendarDays,
  Flame,
  Zap,
  Pin,
  Sparkles,
  Sun,
  Leaf,
  CalendarCheck,
} from "lucide-react";

import { getSchedules } from "../services/scheduleService";
import { getDeadlines } from "../services/deadlineService";
import api, { getApiErrorMessage } from "../services/api";

import type { Schedule } from "../types/schedule";
import type { Deadline } from "../types/deadline";

import { useAuth } from "../context/AuthContext";

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

function SectionHeading({
  title,
  subtitle,
  link,
  linkText,
}: {
  title: string;
  subtitle: string;
  link: string;
  linkText: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <h2 className="font-heading text-lg font-extrabold text-gray-900 dark:text-white">
          {title}
        </h2>

        <p className="mt-1 text-xs font-medium text-gray-600 dark:text-gray-300">
          {subtitle}
        </p>
      </div>

      <Link
        to={link}
        className="shrink-0 text-xs font-bold text-brand-dark transition hover:underline dark:text-orange-300"
      >
        {linkText}
      </Link>
    </div>
  );
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getDeadlineStatus(dueAt: string) {
  const dueDate = new Date(dueAt);

  if (dueDate.getTime() < Date.now()) {
    return {
      label: "Overdue",
      color: "text-red-700 dark:text-red-300",
      background: "bg-red-50 dark:bg-red-950/50",
    };
  }

  return {
    label: "Upcoming",
    color: "text-green-700 dark:text-green-300",
    background: "bg-green-50 dark:bg-green-950/50",
  };
}

function getPriorityIcon(priority: string) {
  if (priority === "urgent") {
    return Flame;
  }

  if (priority === "high") {
    return Zap;
  }

  return Pin;
}

export default function Dashboard() {
  const { user } = useAuth();

  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = new Date().toDateString();

  const todaysSchedules = schedules
    .filter((schedule) => {
      return new Date(schedule.startAt).toDateString() === today;
    })
    .sort(
      (a, b) =>
        new Date(a.startAt).getTime() -
        new Date(b.startAt).getTime()
    );

  const upcomingDeadlines = deadlines
    .filter((deadline) => deadline.status === "pending")
    .sort(
      (a, b) =>
        new Date(a.dueAt).getTime() -
        new Date(b.dueAt).getTime()
    )
    .slice(0, 4);

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        getSchedules().catch((error) => {
          setError(
            getApiErrorMessage(error, "Could not load schedules.")
          );
          return [];
        }),

        getDeadlines().catch((error) => {
          setError(
            getApiErrorMessage(error, "Could not load deadlines.")
          );
          return [];
        }),

        api.get("/notifications", {
          params: {
            page: 1,
            limit: 4,
          },
        }).catch((error) => {
          setError(
            getApiErrorMessage(error, "Could not load notifications.")
          );
          return null;
        }),
      ]);

      setSchedules(results[0] as Schedule[]);
      setDeadlines(results[1] as Deadline[]);

      if (results[2] !== null) {
        setNotifications(
          results[2].data.notifications as NotificationItem[]
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <div className="min-h-screen w-full space-y-8 bg-background px-1 pb-8 text-foreground transition-colors duration-200">

      {/* Welcome section */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[28px] border border-[#F4DDCE] bg-gradient-to-r from-[#FFF0E5] to-[#FCEFEF] p-6 transition-colors duration-200 dark:border-[#51413D] dark:from-[#382C2A] dark:to-[#302B35] sm:p-9"
      >
        <div className="relative z-10 max-w-[600px]">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-[#925B3D] dark:bg-white/10 dark:text-[#FFD0AE]">
            <Sparkles size={14} />
            Welcome to your TimeKeeper space
          </div>

          <h1 className="font-heading text-3xl font-extrabold leading-tight text-[#302F35] dark:text-white sm:text-4xl">
            Hello, {user ? user.displayName : "there"}!
          </h1>

          <p className="mt-3 max-w-md text-sm font-medium leading-6 text-[#655957] dark:text-[#E0D4D2]">
            Every little step counts. Let's make today organized,
            productive, and meaningful.
          </p>

          <Link
            to="/schedule"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200/50 transition hover:-translate-y-0.5 hover:bg-brand-dark dark:shadow-none"
          >
            Explore today's schedule
            <ArrowRight size={17} />
          </Link>
        </div>

        <div className="pointer-events-none absolute -right-4 -top-4 flex h-48 w-48 items-center justify-center rounded-full bg-white/40 dark:bg-white/5 sm:right-12 sm:h-60 sm:w-60">
          <Clock3
            size={130}
            strokeWidth={1}
            className="text-[#D88C5F]/80 dark:text-[#F49B61]/60 sm:h-40 sm:w-40"
          />
        </div>

        <Sparkles
          size={25}
          className="absolute bottom-7 right-32 text-[#C77E51] dark:text-[#F49B61]"
        />

        <Sun
          size={30}
          className="absolute right-8 top-8 text-[#C77E51] dark:text-[#F49B61]"
        />
      </motion.section>

      {/* Refresh and description */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
          Here's what's happening today.
        </p>

        <button
          onClick={loadDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-bold text-gray-700 transition hover:bg-surface-secondary dark:text-gray-200 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface py-20 text-gray-600 dark:text-gray-300">
          <Loader2 size={30} className="animate-spin" />
          <p className="text-sm">Loading your dashboard...</p>
        </div>
      ) : (
        <>
          {/* Main dashboard columns */}
          <section className="grid grid-cols-1 gap-7 xl:grid-cols-[1.5fr_1fr]">

            {/* Upcoming deadlines */}
            <div className="space-y-5">
              <SectionHeading
                title="Upcoming deadlines"
                subtitle="Keep track of what needs your attention."
                link="/deadlines"
                linkText="View all"
              />

              <div className="space-y-3">
                {upcomingDeadlines.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-surface px-5 py-10 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300">
                      <Leaf size={25} />
                    </div>

                    <p className="mt-3 text-sm font-bold text-foreground">
                      No pending deadlines
                    </p>

                    <p className="mt-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                      You're all caught up!
                    </p>
                  </div>
                ) : (
                  upcomingDeadlines.map((deadline, index) => {
                    const status = getDeadlineStatus(deadline.dueAt);
                    const PriorityIcon = getPriorityIcon(deadline.priority);

                    return (
                      <motion.div
                        key={deadline._id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.08 }}
                        className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition hover:border-brand/50"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand-dark dark:text-brand">
                          <PriorityIcon size={23} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-foreground">
                            {deadline.title}
                          </p>

                          <p className="mt-1 text-[11px] font-medium capitalize text-gray-600 dark:text-gray-300">
                            {deadline.category} · {deadline.priority} priority
                          </p>

                          <span
                            className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${status.background} ${status.color}`}
                          >
                            {status.label}
                          </span>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-xs font-extrabold text-foreground">
                            {formatDate(deadline.dueAt)}
                          </p>

                          <p className="mt-1 text-[10px] font-medium text-gray-600 dark:text-gray-300">
                            Due date
                          </p>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Today's schedule */}
            <div className="space-y-5">
              <SectionHeading
                title="Today's schedule"
                subtitle="Your activities for today."
                link="/schedule"
                linkText="View all"
              />

              <div className="rounded-2xl border border-border bg-surface p-5">
                <div className="mb-5 flex items-center justify-between">
                  <p className="text-sm font-bold text-foreground">
                    {new Date().toLocaleDateString([], {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>

                  <span className="rounded-full bg-brand/10 px-3 py-1 text-[10px] font-bold text-brand-dark dark:text-brand">
                    {todaysSchedules.length} activities
                  </span>
                </div>

                {todaysSchedules.length === 0 ? (
                  <div className="py-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                      <Sun size={25} />
                    </div>

                    <p className="mt-3 text-sm font-bold text-foreground">
                      Nothing scheduled today
                    </p>

                    <p className="mt-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                      Enjoy your free time or plan something new.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {todaysSchedules.map((schedule) => (
                      <div key={schedule._id} className="flex gap-3">
                        <div className="w-[75px] shrink-0 pt-1">
                          <p className="text-[10px] font-bold text-gray-600 dark:text-gray-300">
                            {schedule.isAllDay
                              ? "All day"
                              : formatTime(schedule.startAt)}
                          </p>
                        </div>

                        <div className="relative flex flex-1 gap-3 border-l border-dashed border-border pb-1 pl-4">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                            <CalendarDays size={18} />
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-bold text-foreground">
                              {schedule.title}
                            </p>

                            <p className="mt-1 text-[10px] font-medium capitalize text-gray-600 dark:text-gray-300">
                              {schedule.category}
                            </p>

                            {!schedule.isAllDay && (
                              <p className="mt-1 text-[10px] font-medium text-gray-600 dark:text-gray-300">
                                Until {formatTime(schedule.endAt)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Recent notifications */}
          <section className="space-y-5">
            <SectionHeading
              title="Recent notifications"
              subtitle="Your latest reminders and updates."
              link="/notifications"
              linkText="View all"
            />

            <div className="rounded-2xl border border-border bg-surface">
              {notifications.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand-dark dark:text-brand">
                    <Bell size={25} />
                  </div>

                  <p className="mt-3 text-sm font-bold text-foreground">
                    No notifications yet
                  </p>

                  <p className="mt-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                    Your reminders and updates will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {notifications.map((notification) => (
                    <div
                      key={notification._id}
                      className="flex items-start gap-3 px-5 py-4"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand-dark dark:text-brand">
                        <Bell size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-foreground">
                            {notification.title}
                          </p>

                          {!notification.isRead && (
                            <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[9px] font-bold text-brand-dark dark:text-brand">
                              NEW
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs font-medium leading-5 text-gray-600 dark:text-gray-300">
                          {notification.message}
                        </p>

                        <p className="mt-2 text-[10px] font-medium text-gray-600 dark:text-gray-300">
                          {formatDate(notification.createdAt)} ·{" "}
                          {formatTime(notification.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* Dashboard footer */}
      <div className="flex items-center justify-center gap-2 pb-4 text-[11px] font-medium text-gray-600 dark:text-gray-300">
        <CalendarCheck size={14} />
        <span>Small steps. Big dreams. Keep going!</span>
      </div>
    </div>
  );
}

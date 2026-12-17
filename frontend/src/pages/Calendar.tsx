
import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  MapPin,
  X,
} from "lucide-react";

import type { Schedule } from "../types/schedule";
import type { Deadline } from "../types/deadline";

import { getSchedules } from "../services/scheduleService";
import { getDeadlines } from "../services/deadlineService";
import { useAuth } from "../context/AuthContext";

type CalendarView = "month" | "week" | "day";

interface CalendarEvent {
  id: string;
  type: "schedule" | "deadline";
  title: string;
  description?: string;
  dateKey: string;
  timeLabel: string;
  dateLabel: string;
  color: string;
  status?: string;
  priority?: string;
  location?: string;
  allDay?: boolean;
}

const getLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDateKey = (value: string, timezone: string): string => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
};

const formatEventTime = (
  value: string,
  timezone: string,
  allDay = false
): string => {
  if (allDay) return "All day";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Time unavailable";

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
  }).format(date);
};

const formatDate = (date: Date): string => {
  return date.toLocaleDateString("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

const addDays = (date: Date, amount: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
};

const getWeekStart = (date: Date): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() - result.getDay());
  result.setHours(0, 0, 0, 0);
  return result;
};

export default function CalendarPage() {
  const { user } = useAuth();

  const timezone = user?.timezone || "Africa/Addis_Ababa";

  const [view, setView] = useState<CalendarView>("month");
  const [selectedDate, setSelectedDate] = useState(new Date());

  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedEvent, setSelectedEvent] =
    useState<CalendarEvent | null>(null);

  useEffect(() => {
    const loadCalendarData = async () => {
      setLoading(true);
      setError("");

      try {
        const [scheduleData, deadlineData] = await Promise.all([
          getSchedules(),
          getDeadlines(),
        ]);

        setSchedules(scheduleData);
        setDeadlines(deadlineData);
      } catch {
        setError("Unable to load your calendar. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadCalendarData();
  }, []);

  const events = useMemo(() => {
    const scheduleEvents: CalendarEvent[] = schedules.map((schedule) => ({
      id: `schedule-${schedule._id}`,
      type: "schedule",
      title: schedule.title,
      description: schedule.description,
      dateKey: getDateKey(schedule.startAt, timezone),
      timeLabel: formatEventTime(
        schedule.startAt,
        timezone,
        schedule.isAllDay
      ),
      dateLabel: formatDate(new Date(schedule.startAt)),
      color:
        "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300",
      location: schedule.location,
      allDay: schedule.isAllDay,
    }));

    const deadlineEvents: CalendarEvent[] = deadlines
      .filter((deadline) => deadline.status !== "archived")
      .map((deadline) => ({
        id: `deadline-${deadline._id}`,
        type: "deadline",
        title: deadline.title,
        description: deadline.description,
        dateKey: getDateKey(deadline.dueAt, timezone),
        timeLabel: formatEventTime(deadline.dueAt, timezone),
        dateLabel: formatDate(new Date(deadline.dueAt)),
        color:
          deadline.status === "completed"
            ? "border-green-200 bg-green-50 text-green-700 dark:border-green-400/30 dark:bg-green-400/10 dark:text-green-300"
            : "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-400/30 dark:bg-orange-400/10 dark:text-orange-300",
        status: deadline.status,
        priority: deadline.priority,
      }));

    return [...scheduleEvents, ...deadlineEvents].filter(
      (event) => event.dateKey
    );
  }, [schedules, deadlines, timezone]);

  const getEventsForDate = (date: Date) => {
    const dateKey = getLocalDateKey(date);

    return events
      .filter((event) => event.dateKey === dateKey)
      .sort((a, b) => a.timeLabel.localeCompare(b.timeLabel));
  };

  const monthDays = useMemo(() => {
    const firstDay = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      1
    );

    const start = new Date(firstDay);
    start.setDate(firstDay.getDate() - firstDay.getDay());

    return Array.from({ length: 42 }, (_, index) =>
      addDays(start, index)
    );
  }, [selectedDate]);

  const weekDays = useMemo(() => {
    const start = getWeekStart(selectedDate);

    return Array.from({ length: 7 }, (_, index) =>
      addDays(start, index)
    );
  }, [selectedDate]);

  const changeDate = (direction: number) => {
    setSelectedEvent(null);

    if (view === "month") {
      setSelectedDate(
        new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth() + direction,
          1
        )
      );
    } else if (view === "week") {
      setSelectedDate(addDays(selectedDate, direction * 7));
    } else {
      setSelectedDate(addDays(selectedDate, direction));
    }
  };

  const goToToday = () => {
    setSelectedDate(new Date());
    setSelectedEvent(null);
  };

  const getHeading = () => {
    if (view === "day") {
      return formatDate(selectedDate);
    }

    if (view === "week") {
      const start = weekDays[0];
      const end = weekDays[6];

      return `${start.toLocaleDateString("en", {
        month: "short",
        day: "numeric",
      })} - ${end.toLocaleDateString("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    }

    return selectedDate.toLocaleDateString("en", {
      month: "long",
      year: "numeric",
    });
  };

  const renderEvent = (event: CalendarEvent) => (
    <button
      key={event.id}
      type="button"
      onClick={() => setSelectedEvent(event)}
      className={`w-full truncate rounded-lg border px-2 py-1.5 text-left text-xs font-semibold transition hover:opacity-75 ${event.color}`}
      title={event.title}
    >
      <span className="mr-1">
        {event.type === "schedule" ? "●" : "◆"}
      </span>
      {event.title}
    </button>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10 text-foreground">
      {/* Page heading */}
      <div>
        <p className="text-sm font-medium text-muted">
          Plan your time
        </p>

        <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground">
          Calendar
        </h1>

        <p className="mt-2 text-sm text-muted">
          Keep track of your schedules and important deadlines.
        </p>
      </div>

      {/* Calendar */}
      <section className="rounded-3xl border border-border bg-surface p-4 shadow-sm transition-colors duration-200 sm:p-6">
        {/* Calendar navigation */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={goToToday}
              className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-surface-secondary"
            >
              Today
            </button>

            <div className="flex items-center gap-1">
              <button
                onClick={() => changeDate(-1)}
                className="rounded-lg p-2 text-muted transition hover:bg-surface-secondary hover:text-foreground"
                aria-label="Previous date"
              >
                <ChevronLeft size={20} />
              </button>

              <button
                onClick={() => changeDate(1)}
                className="rounded-lg p-2 text-muted transition hover:bg-surface-secondary hover:text-foreground"
                aria-label="Next date"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            <h2 className="font-heading text-lg font-extrabold text-foreground">
              {getHeading()}
            </h2>
          </div>

          {/* View selector */}
          <div className="flex rounded-xl bg-surface-secondary p-1">
            {(["month", "week", "day"] as CalendarView[]).map(
              (item) => (
                <button
                  key={item}
                  onClick={() => {
                    setView(item);
                    setSelectedEvent(null);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${
                    view === item
                      ? "bg-surface text-brand-dark shadow-sm dark:text-brand"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>
        </div>

        {/* Calendar legend */}
        <div className="mt-6 flex flex-wrap gap-4 border-b border-border pb-4 text-xs font-semibold text-muted">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
            Schedules
          </span>

          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
            Pending deadlines
          </span>

          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
            Completed deadlines
          </span>
        </div>

        {/* Loading and error states */}
        {loading ? (
          <div className="py-20 text-center text-sm text-muted">
            Loading your calendar...
          </div>
        ) : error ? (
          <div className="py-20 text-center text-sm text-red-500">
            {error}
          </div>
        ) : (
          <>
            {/* Month view */}
            {view === "month" && (
              <div className="mt-5">
                <div className="grid grid-cols-7 border-b border-border pb-3">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                    (day) => (
                      <div
                        key={day}
                        className="text-center text-xs font-bold text-muted"
                      >
                        {day}
                      </div>
                    )
                  )}
                </div>

                <div className="grid grid-cols-7">
                  {monthDays.map((date) => {
                    const dayEvents = getEventsForDate(date);
                    const isCurrentMonth =
                      date.getMonth() === selectedDate.getMonth();
                    const isToday =
                      getLocalDateKey(date) ===
                      getLocalDateKey(new Date());

                    return (
                      <button
                        key={getLocalDateKey(date)}
                        type="button"
                        onClick={() => {
                          setSelectedDate(date);
                          setSelectedEvent(null);
                        }}
                        className={`min-h-[105px] border-b border-r border-border p-1.5 text-left transition hover:bg-surface-secondary sm:min-h-[125px] sm:p-2 ${
                          !isCurrentMonth ? "bg-surface-secondary/50" : ""
                        }`}
                      >
                        <span
                          className={`mb-2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                            isToday
                              ? "bg-brand text-white"
                              : isCurrentMonth
                                ? "text-foreground"
                                : "text-muted/60"
                          }`}
                        >
                          {date.getDate()}
                        </span>

                        <div className="space-y-1">
                          {dayEvents.slice(0, 2).map(renderEvent)}

                          {dayEvents.length > 2 && (
                            <p className="px-1 text-[10px] font-semibold text-muted">
                              +{dayEvents.length - 2} more
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 text-xs text-muted">
                  Select a date to view its events below.
                </p>
              </div>
            )}

            {/* Week view */}
            {view === "week" && (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
                {weekDays.map((date) => {
                  const isToday =
                    getLocalDateKey(date) ===
                    getLocalDateKey(new Date());

                  return (
                    <div
                      key={getLocalDateKey(date)}
                      className="min-h-[180px] rounded-2xl border border-border bg-surface p-3"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted">
                          {date.toLocaleDateString("en", {
                            weekday: "short",
                          })}
                        </span>

                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                            isToday
                              ? "bg-brand text-white"
                              : "text-foreground"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {getEventsForDate(date).map(renderEvent)}

                        {getEventsForDate(date).length === 0 && (
                          <p className="pt-3 text-center text-[11px] text-muted">
                            No events
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Day view */}
            {view === "day" && (
              <div className="mt-5 space-y-3">
                {getEventsForDate(selectedDate).length === 0 ? (
                  <div className="rounded-2xl bg-surface-secondary py-12 text-center">
                    <CalendarDays
                      size={32}
                      className="mx-auto text-muted"
                    />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                      No events for this day
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Your schedules and deadlines will appear here.
                    </p>
                  </div>
                ) : (
                  getEventsForDate(selectedDate).map((event) => (
                    <div
                      key={event.id}
                      className="flex items-center gap-4 rounded-2xl border border-border p-4"
                    >
                      <div className="min-w-[85px] text-xs font-semibold text-muted">
                        {event.timeLabel}
                      </div>

                      <div className="h-10 w-1 rounded-full bg-brand" />

                      <div className="min-w-0 flex-1">
                        {renderEvent(event)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* Selected date events */}
      {view === "month" && (
        <section className="rounded-3xl border border-border bg-surface p-5 shadow-sm transition-colors duration-200">
          <h3 className="mb-4 font-heading text-lg font-extrabold text-foreground">
            Events for {formatDate(selectedDate)}
          </h3>

          {getEventsForDate(selectedDate).length === 0 ? (
            <p className="text-sm text-muted">
              No schedules or deadlines for this date.
            </p>
          ) : (
            <div className="space-y-2">
              {getEventsForDate(selectedDate).map(renderEvent)}
            </div>
          )}
        </section>
      )}

      {/* Selected event details */}
      {selectedEvent && (
        <section className="rounded-3xl border border-border bg-surface p-5 shadow-sm transition-colors duration-200 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                {selectedEvent.type === "schedule"
                  ? "Schedule details"
                  : "Deadline details"}
              </p>

              <h3 className="mt-2 font-heading text-xl font-extrabold text-foreground">
                {selectedEvent.title}
              </h3>
            </div>

            <button
              onClick={() => setSelectedEvent(null)}
              className="rounded-lg p-2 text-muted transition hover:bg-surface-secondary hover:text-foreground"
              aria-label="Close event details"
            >
              <X size={19} />
            </button>
          </div>

          <div className="mt-4 space-y-3 text-sm text-muted">
            <p className="flex items-center gap-2">
              <CalendarDays size={17} />
              {selectedEvent.dateLabel}
            </p>

            <p className="flex items-center gap-2">
              <Clock size={17} />
              {selectedEvent.timeLabel}
            </p>

            {selectedEvent.location && (
              <p className="flex items-center gap-2">
                <MapPin size={17} />
                {selectedEvent.location}
              </p>
            )}

            {selectedEvent.description && (
              <p className="rounded-xl bg-surface-secondary p-3 leading-6 text-foreground">
                {selectedEvent.description}
              </p>
            )}

            {selectedEvent.status && (
              <p>
                Status:{" "}
                <span className="font-semibold capitalize text-foreground">
                  {selectedEvent.status}
                </span>
              </p>
            )}

            {selectedEvent.priority && (
              <p>
                Priority:{" "}
                <span className="font-semibold capitalize text-foreground">
                  {selectedEvent.priority}
                </span>
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

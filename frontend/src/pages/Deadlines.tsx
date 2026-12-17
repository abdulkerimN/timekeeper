
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  AlarmClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flag,
  LoaderCircle,
  Plus,
  Pencil,
  Trash2,
  X,
  ClipboardList,
} from "lucide-react";

import {
  getDeadlines,
  createDeadline,
  updateDeadline,
  deleteDeadline,
} from "../services/deadlineService";

import { getApiErrorMessage } from "../services/api";

import type {
  Deadline,
  DeadlineFormData,
  DeadlinePriority,
  DeadlineStatus,
} from "../types/deadline";

const DEFAULT_REMINDER_OFFSETS = [7200, 4320, 2880, 1440, 60];

const REMINDER_PRESETS = [
  { label: "5 days before", minutes: 7200 },
  { label: "3 days before", minutes: 4320 },
  { label: "2 days before", minutes: 2880 },
  { label: "1 day before", minutes: 1440 },
  { label: "12 hours before", minutes: 720 },
  { label: "6 hours before", minutes: 360 },
  { label: "1 hour before", minutes: 60 },
  { label: "30 minutes before", minutes: 30 },
  { label: "15 minutes before", minutes: 15 },
];

const emptyForm: DeadlineFormData = {
  title: "",
  description: "",
  category: "personal",
  dueAt: "",
  timezone: "Africa/Addis_Ababa",
  priority: "medium",
  reminderSettings: {
    enabled: true,
    offsetsMinutes: [...DEFAULT_REMINDER_OFFSETS],
  },
};

const inputClass =
  "w-full rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20";

const labelClass =
  "mb-2 block text-sm font-semibold text-foreground";

const formatDateTime = (date: string): string => {
  return new Date(date).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const getCountdown = (dueAt: string, now: number): string => {
  const difference = new Date(dueAt).getTime() - now;

  if (difference <= 0) {
    const overdue = Math.abs(difference);
    const days = Math.floor(overdue / (1000 * 60 * 60 * 24));
    const hours = Math.floor(
      (overdue / (1000 * 60 * 60)) % 24
    );
    const minutes = Math.ceil(
      (overdue / (1000 * 60)) % 60
    );

    if (days > 0) {
      return `Overdue by ${days}d ${hours}h`;
    }

    if (hours > 0) {
      return `Overdue by ${hours}h ${minutes}m`;
    }

    return `Overdue by ${Math.max(minutes, 1)}m`;
  }

  const days = Math.floor(difference / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (difference / (1000 * 60 * 60)) % 24
  );
  const minutes = Math.ceil(
    (difference / (1000 * 60)) % 60
  );

  if (days > 0) {
    return `${days}d ${hours}h left`;
  }

  if (hours > 0) {
    return `Due in ${hours}h ${minutes}m`;
  }

  if (minutes >= 60) {
    return "Due in 1h";
  }

  return `Due in ${Math.max(minutes, 1)}m`;
};

const getUrgency = (deadline: Deadline, now: number): string => {
  if (deadline.status === "completed") {
    return "completed";
  }

  if (deadline.status === "archived") {
    return "archived";
  }

  const difference =
    new Date(deadline.dueAt).getTime() - now;

  if (difference <= 0) {
    return "overdue";
  }

  const hours = difference / (1000 * 60 * 60);

  if (hours <= 24) {
    return "due soon";
  }

  if (hours <= 72) {
    return "approaching";
  }

  if (hours <= 168) {
    return "coming up";
  }

  return "on track";
};

const priorityStyles: Record<DeadlinePriority, string> = {
  low: "bg-gray-100 text-gray-600 dark:bg-gray-700/60 dark:text-gray-300",
  medium: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300",
  high: "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300",
  urgent: "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300",
};

const urgencyStyles: Record<string, string> = {
  completed: "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  archived: "bg-gray-100 text-gray-500 dark:bg-gray-700/60 dark:text-gray-400",
  overdue: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  "due soon": "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300",
  approaching: "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  "coming up": "bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  "on track": "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300",
};

const DeadlinesPage = () => {
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState<DeadlineFormData>(emptyForm);
  const [filter, setFilter] = useState<"all" | DeadlineStatus>("all");
  const [customReminderValue, setCustomReminderValue] = useState("");
  const [customReminderUnit, setCustomReminderUnit] =
    useState<"minutes" | "hours" | "days">("minutes");

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => window.clearInterval(interval);
  }, []);

  const loadDeadlines = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getDeadlines();
      setDeadlines(data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to load your deadlines.")
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeadlines();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      reminderSettings: {
        ...emptyForm.reminderSettings,
        offsetsMinutes: [...DEFAULT_REMINDER_OFFSETS],
      },
    });
    setCustomReminderValue("");
    setCustomReminderUnit("minutes");
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (deadline: Deadline) => {
    setEditingId(deadline._id);

    const dueDate = new Date(deadline.dueAt);
    const offset = dueDate.getTimezoneOffset() * 60000;

    setForm({
      title: deadline.title,
      description: deadline.description || "",
      category: deadline.category,
      dueAt: new Date(dueDate.getTime() - offset)
        .toISOString()
        .slice(0, 16),
      timezone: deadline.timezone,
      priority: deadline.priority,
      reminderSettings: deadline.reminderSettings
        ? {
            enabled: deadline.reminderSettings.enabled,
            offsetsMinutes: Array.isArray(
              deadline.reminderSettings.offsetsMinutes
            )
              ? [...deadline.reminderSettings.offsetsMinutes]
              : [...DEFAULT_REMINDER_OFFSETS],
          }
        : {
            enabled: true,
            offsetsMinutes: [...DEFAULT_REMINDER_OFFSETS],
          },
    });

    setCustomReminderValue("");
    setCustomReminderUnit("minutes");
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm({
      ...emptyForm,
      reminderSettings: {
        ...emptyForm.reminderSettings,
        offsetsMinutes: [...DEFAULT_REMINDER_OFFSETS],
      },
    });
    setCustomReminderValue("");
    setCustomReminderUnit("minutes");
    setError("");
  };

  const toggleReminderOffset = (
    minutes: number,
    checked: boolean
  ) => {
    const currentOffsets = form.reminderSettings.offsetsMinutes;
    let nextOffsets: number[];

    if (checked) {
      if (currentOffsets.length >= 10) {
        setError("You can select a maximum of 10 reminder times.");
        return;
      }

      nextOffsets = [...currentOffsets, minutes];
    } else {
      nextOffsets = currentOffsets.filter(
        (value) => value !== minutes
      );
    }

    setError("");

    setForm({
      ...form,
      reminderSettings: {
        ...form.reminderSettings,
        offsetsMinutes: nextOffsets.sort((a, b) => b - a),
      },
    });
  };

  const addCustomReminder = () => {
    const amount = Number(customReminderValue);

    if (!Number.isInteger(amount) || amount <= 0) {
      setError(
        "Enter a positive whole number for the custom reminder."
      );
      return;
    }

    const multiplier =
      customReminderUnit === "days"
        ? 1440
        : customReminderUnit === "hours"
          ? 60
          : 1;

    const minutes = amount * multiplier;

    if (minutes > 525600) {
      setError(
        "A reminder cannot be more than 365 days before the deadline."
      );
      return;
    }

    if (
      form.reminderSettings.offsetsMinutes.includes(minutes)
    ) {
      setError("That reminder time has already been selected.");
      return;
    }

    if (form.reminderSettings.offsetsMinutes.length >= 10) {
      setError("You can add a maximum of 10 reminder times.");
      return;
    }

    setError("");

    setForm({
      ...form,
      reminderSettings: {
        ...form.reminderSettings,
        offsetsMinutes: [
          ...form.reminderSettings.offsetsMinutes,
          minutes,
        ].sort((a, b) => b - a),
      },
    });

    setCustomReminderValue("");
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (!form.dueAt) {
      setError("Please select a due date and time.");
      return;
    }

    const payload: DeadlineFormData = {
      ...form,
      dueAt: new Date(form.dueAt).toISOString(),
    };

    setSaving(true);

    try {
      if (editingId) {
        const updated = await updateDeadline(editingId, payload);

        setDeadlines((current) =>
          current.map((deadline) =>
            deadline._id === editingId ? updated : deadline
          )
        );
      } else {
        const created = await createDeadline(payload);

        setDeadlines((current) =>
          [...current, created].sort(
            (a, b) =>
              new Date(a.dueAt).getTime() -
              new Date(b.dueAt).getTime()
          )
        );
      }

      closeModal();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to save your deadline.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (deadline: Deadline) => {
    try {
      const updated = await updateDeadline(deadline._id, {
        status:
          deadline.status === "completed" ? "pending" : "completed",
      });

      setDeadlines((current) =>
        current.map((item) =>
          item._id === deadline._id ? updated : item
        )
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to update deadline status.")
      );
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this deadline?"
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteDeadline(id);

      setDeadlines((current) =>
        current.filter((deadline) => deadline._id !== id)
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to delete this deadline.")
      );
    }
  };

  const filteredDeadlines = deadlines.filter((deadline) => {
    if (filter === "all") {
      return deadline.status !== "archived";
    }

    return deadline.status === filter;
  });

  const pendingCount = deadlines.filter(
    (deadline) => deadline.status === "pending"
  ).length;

  const completedCount = deadlines.filter(
    (deadline) => deadline.status === "completed"
  ).length;

  const overdueCount = deadlines.filter(
    (deadline) => getUrgency(deadline, now) === "overdue"
  ).length;

  return (
    <div className="space-y-7 text-foreground">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-brand-dark dark:text-brand">
            Stay ahead of your goals
          </p>

          <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground">
            My Deadlines
          </h1>

          <p className="mt-2 text-sm text-muted">
            Keep track of important tasks and never miss a deadline.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          <Plus size={18} />
          New Deadline
        </button>
      </div>

      {error && !modalOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition-colors">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted">Pending</p>
            <AlarmClock className="text-orange-500" size={20} />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-foreground">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition-colors">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted">Completed</p>
            <CheckCircle2 className="text-green-500" size={20} />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-foreground">
            {completedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition-colors">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted">Overdue</p>
            <Flag className="text-red-500" size={20} />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-foreground">
            {overdueCount}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["all", "pending", "completed", "archived"] as const).map(
          (item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition ${
                filter === item
                  ? "bg-brand text-white"
                  : "border border-border bg-surface text-muted hover:bg-surface-secondary hover:text-foreground"
              }`}
            >
              {item === "all" ? "All deadlines" : item}
            </button>
          )
        )}
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <div className="text-center">
            <LoaderCircle
              className="mx-auto animate-spin text-brand-dark dark:text-brand"
              size={32}
            />
            <p className="mt-3 text-sm text-muted">
              Loading your deadlines...
            </p>
          </div>
        </div>
      ) : filteredDeadlines.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-brand-dark dark:bg-orange-500/10 dark:text-brand">
            <ClipboardList size={30} />
          </div>

          <h2 className="mt-5 font-heading text-xl font-bold text-foreground">
            No deadlines here!
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Add a deadline to keep your important tasks on track.
          </p>

          <button
            type="button"
            onClick={openCreateModal}
            className="mt-6 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Create your first deadline
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDeadlines.map((deadline) => {
            const urgency = getUrgency(deadline, now);

            return (
              <div
                key={deadline._id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:shadow-md sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div className="flex min-w-0 gap-4">
                    <button
                      type="button"
                      onClick={() => handleComplete(deadline)}
                      title={
                        deadline.status === "completed"
                          ? "Mark as pending"
                          : "Mark as completed"
                      }
                      className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                        deadline.status === "completed"
                          ? "bg-green-100 text-green-600 dark:bg-green-500/15 dark:text-green-300"
                          : "bg-orange-50 text-brand-dark hover:bg-orange-100 dark:bg-orange-500/10 dark:text-brand dark:hover:bg-orange-500/20"
                      }`}
                    >
                      <CheckCircle2 size={21} />
                    </button>

                    <div className="min-w-0">
                      <h2
                        className={`font-heading text-lg font-bold ${
                          deadline.status === "completed"
                            ? "text-muted line-through"
                            : "text-foreground"
                        }`}
                      >
                        {deadline.title}
                      </h2>

                      {deadline.description && (
                        <p className="mt-2 text-sm text-muted">
                          {deadline.description}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-full bg-surface-secondary px-3 py-1 text-xs font-semibold capitalize text-muted">
                          {deadline.category}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${priorityStyles[deadline.priority]}`}
                        >
                          {deadline.priority} priority
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${urgencyStyles[urgency]}`}
                        >
                          {urgency}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                        <span className="flex items-center gap-2">
                          <CalendarDays size={15} />
                          {formatDateTime(deadline.dueAt)}
                        </span>

                        {deadline.status === "pending" && (
                          <span
                            className={`flex items-center gap-2 font-semibold ${
                              urgency === "overdue"
                                ? "text-red-600 dark:text-red-400"
                                : urgency === "due soon"
                                  ? "text-orange-600 dark:text-orange-400"
                                  : "text-foreground"
                            }`}
                          >
                            <Clock3 size={15} />
                            {getCountdown(deadline.dueAt, now)}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                        <AlarmClock size={14} />
                        {deadline.reminderSettings &&
                        deadline.reminderSettings.enabled === false
                          ? "Reminders disabled"
                          : `${
                              deadline.reminderSettings &&
                              Array.isArray(
                                deadline.reminderSettings.offsetsMinutes
                              )
                                ? deadline.reminderSettings.offsetsMinutes.length
                                : DEFAULT_REMINDER_OFFSETS.length
                            } reminders enabled`}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:self-start">
                    <button
                      type="button"
                      onClick={() => openEditModal(deadline)}
                      aria-label="Edit deadline"
                      className="rounded-lg p-2 text-muted transition hover:bg-orange-50 hover:text-brand-dark dark:hover:bg-orange-500/10 dark:hover:text-brand"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(deadline._id)}
                      aria-label="Delete deadline"
                      className="rounded-lg p-2 text-muted transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-3xl border border-border bg-surface p-6 text-foreground shadow-xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-2xl font-extrabold text-foreground">
                  {editingId ? "Edit Deadline" : "Create Deadline"}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Add details about your upcoming task.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Close form"
                className="rounded-lg p-2 text-muted transition hover:bg-surface-secondary hover:text-foreground"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={labelClass}>
                  Title *
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="e.g. Submit university project"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Add some details..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        category: event.target.value as DeadlineFormData["category"],
                      })
                    }
                    className={inputClass}
                  >
                    <option value="personal">Personal</option>
                    <option value="study">Study</option>
                    <option value="work">Work</option>
                    <option value="application">Application</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        priority: event.target.value as DeadlineFormData["priority"],
                      })
                    }
                    className={inputClass}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Due date and time *
                </label>
                <input
                  required
                  type="datetime-local"
                  value={form.dueAt}
                  onChange={(event) =>
                    setForm({ ...form, dueAt: event.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-4 dark:border-orange-500/20 dark:bg-orange-500/5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Reminder settings
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      Choose when you want to be reminded before this deadline.
                    </p>
                  </div>

                  <label className="flex shrink-0 items-center gap-2 text-sm font-semibold text-foreground">
                    <input
                      type="checkbox"
                      checked={form.reminderSettings.enabled}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          reminderSettings: {
                            ...form.reminderSettings,
                            enabled: event.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 accent-[#E78348]"
                    />
                    Enable
                  </label>
                </div>

                {form.reminderSettings.enabled && (
                  <div className="mt-4 space-y-4">
                    <div>
                      <p className="mb-2 text-xs font-semibold text-foreground">
                        Preset reminder times
                      </p>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {REMINDER_PRESETS.map((preset) => (
                          <label
                            key={preset.minutes}
                            className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground transition hover:border-orange-300 dark:hover:border-orange-500/40"
                          >
                            <input
                              type="checkbox"
                              checked={form.reminderSettings.offsetsMinutes.includes(
                                preset.minutes
                              )}
                              onChange={(event) =>
                                toggleReminderOffset(
                                  preset.minutes,
                                  event.target.checked
                                )
                              }
                              className="h-4 w-4 accent-[#E78348]"
                            />
                            {preset.label}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold text-foreground">
                        Add a custom reminder
                      </p>

                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={customReminderValue}
                          onChange={(event) =>
                            setCustomReminderValue(event.target.value)
                          }
                          placeholder="Enter amount"
                          className={`${inputClass} min-w-0 flex-1`}
                        />

                        <select
                          value={customReminderUnit}
                          onChange={(event) =>
                            setCustomReminderUnit(
                              event.target.value as "minutes" | "hours" | "days"
                            )
                          }
                          className={inputClass}
                        >
                          <option value="minutes">Minutes</option>
                          <option value="hours">Hours</option>
                          <option value="days">Days</option>
                        </select>

                        <button
                          type="button"
                          onClick={addCustomReminder}
                          className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    {form.reminderSettings.offsetsMinutes.length > 0 ? (
                      <div>
                        <p className="mb-2 text-xs font-semibold text-foreground">
                          Selected reminders
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {form.reminderSettings.offsetsMinutes.map(
                            (minutes) => {
                              const days = minutes / 1440;
                              const hours = minutes / 60;

                              const label =
                                minutes % 1440 === 0
                                  ? `${days} day${days === 1 ? "" : "s"} before`
                                  : minutes % 60 === 0
                                    ? `${hours} hour${hours === 1 ? "" : "s"} before`
                                    : `${minutes} minute${minutes === 1 ? "" : "s"} before`;

                              return (
                                <span
                                  key={minutes}
                                  className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-surface px-3 py-1.5 text-xs font-medium text-foreground dark:border-orange-500/20"
                                >
                                  {label}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleReminderOffset(minutes, false)
                                    }
                                    aria-label={`Remove ${label}`}
                                    className="font-bold text-muted transition hover:text-red-500"
                                  >
                                    ×
                                  </button>
                                </span>
                              );
                            }
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-muted">
                        No reminder times selected. Add at least one time or disable reminders.
                      </p>
                    )}

                    <p className="text-xs text-muted">
                      You can select up to 10 reminder times. Reminders are delivered through the currently configured in-app notification system.
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-muted transition hover:bg-surface-secondary hover:text-foreground"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Deadline"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeadlinesPage;

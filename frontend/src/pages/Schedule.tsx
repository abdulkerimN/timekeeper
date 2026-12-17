
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  CalendarDays,
  Clock3,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Bell,
  BellOff,
} from "lucide-react";

import {
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
} from "../services/scheduleService";

import { getApiErrorMessage } from "../services/api";
import type { Schedule, ScheduleFormData } from "../types/schedule";

const DEFAULT_REMINDER_OFFSETS = [1440, 60];

const PRESET_REMINDERS = [
  { label: "1 day before", value: 1440 },
  { label: "12 hours before", value: 720 },
  { label: "6 hours before", value: 360 },
  { label: "1 hour before", value: 60 },
  { label: "30 minutes before", value: 30 },
  { label: "15 minutes before", value: 15 },
];

const emptyForm: ScheduleFormData = {
  title: "",
  description: "",
  category: "Personal",
  location: "",
  startAt: "",
  endAt: "",
  timezone: "Africa/Addis_Ababa",
  isAllDay: false,
  reminderSettings: {
    enabled: true,
    offsetsMinutes: DEFAULT_REMINDER_OFFSETS,
  },
};

const toLocalDateTime = (date: string): string => {
  const value = new Date(date);
  const offset = value.getTimezoneOffset() * 60000;

  return new Date(value.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const formatDate = (date: string): string => {
  return new Date(date).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatTime = (date: string): string => {
  return new Date(date).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatReminderOffset = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} before`;
  }

  if (minutes < 1440 && minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? "hour" : "hours"} before`;
  }

  if (minutes % 1440 === 0) {
    const days = minutes / 1440;
    return `${days} ${days === 1 ? "day" : "days"} before`;
  }

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const remainingMinutes = minutes % 60;

  const parts = [];

  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (remainingMinutes > 0) parts.push(`${remainingMinutes}m`);

  return `${parts.join(" ")} before`;
};

const SchedulePage = () => {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ScheduleFormData>(emptyForm);
  const [customMinutes, setCustomMinutes] = useState("");

  const loadSchedules = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getSchedules();
      setSchedules(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your schedules."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedules();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      reminderSettings: {
        enabled: true,
        offsetsMinutes: [...DEFAULT_REMINDER_OFFSETS],
      },
    });
    setCustomMinutes("");
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (schedule: Schedule) => {
    const settings = schedule.reminderSettings;

    setEditingId(schedule._id);

    setForm({
      title: schedule.title,
      description: schedule.description || "",
      category: schedule.category || "Personal",
      location: schedule.location || "",
      startAt: toLocalDateTime(schedule.startAt),
      endAt: toLocalDateTime(schedule.endAt),
      timezone: schedule.timezone || "Africa/Addis_Ababa",
      isAllDay: schedule.isAllDay,
      reminderSettings: {
        enabled: settings ? settings.enabled : true,
        offsetsMinutes:
          settings && Array.isArray(settings.offsetsMinutes)
            ? [...settings.offsetsMinutes]
            : [...DEFAULT_REMINDER_OFFSETS],
      },
    });

    setCustomMinutes("");
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setCustomMinutes("");
  };

  const toggleReminderOffset = (minutes: number) => {
    const current = form.reminderSettings.offsetsMinutes;

    const updated = current.includes(minutes)
      ? current.filter((value) => value !== minutes)
      : [...current, minutes].sort((a, b) => b - a);

    setForm({
      ...form,
      reminderSettings: {
        ...form.reminderSettings,
        offsetsMinutes: updated,
      },
    });
  };

  const addCustomReminder = () => {
    const minutes = Number(customMinutes);

    if (
      !Number.isInteger(minutes) ||
      minutes <= 0 ||
      minutes > 525600
    ) {
      setError("Enter a whole number of minutes between 1 and 525600.");
      return;
    }

    const current = form.reminderSettings.offsetsMinutes;

    if (current.includes(minutes)) {
      setError("That reminder interval has already been added.");
      return;
    }

    if (current.length >= 10) {
      setError("You can select a maximum of 10 reminder intervals.");
      return;
    }

    setForm({
      ...form,
      reminderSettings: {
        ...form.reminderSettings,
        offsetsMinutes: [...current, minutes].sort(
          (a, b) => b - a
        ),
      },
    });

    setCustomMinutes("");
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!form.startAt || !form.endAt) {
      setError("Please select both a start and end time.");
      return;
    }

    if (new Date(form.endAt) <= new Date(form.startAt)) {
      setError("End time must be after start time.");
      return;
    }

    const payload: ScheduleFormData = {
      ...form,
      startAt: new Date(form.startAt).toISOString(),
      endAt: new Date(form.endAt).toISOString(),
      reminderSettings: {
        enabled: form.reminderSettings.enabled,
        offsetsMinutes: form.reminderSettings.offsetsMinutes,
      },
    };

    setSaving(true);

    try {
      if (editingId) {
        const updated = await updateSchedule(editingId, payload);

        setSchedules((current) =>
          current.map((schedule) =>
            schedule._id === editingId ? updated : schedule
          )
        );
      } else {
        const created = await createSchedule(payload);

        setSchedules((current) =>
          [...current, created].sort(
            (a, b) =>
              new Date(a.startAt).getTime() -
              new Date(b.startAt).getTime()
          )
        );
      }

      closeModal();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to save your schedule.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this schedule?"
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteSchedule(id);

      setSchedules((current) =>
        current.filter((schedule) => schedule._id !== id)
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Unable to delete this schedule.")
      );
    }
  };

  const inputClass =
    "w-full rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20";

  const labelClass =
    "mb-2 block text-sm font-semibold text-foreground";

  return (
    <div className="space-y-7 text-foreground">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-brand-dark dark:text-brand">
            Plan your time
          </p>

          <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground">
            My Schedule
          </h1>

          <p className="mt-2 text-sm text-muted">
            Keep your plans organized and make every moment count.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
        >
          <Plus size={18} />
          New Schedule
        </button>
      </div>

      {/* Error message */}
      {error && !modalOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <div className="text-center">
            <LoaderCircle
              className="mx-auto animate-spin text-brand-dark dark:text-brand"
              size={32}
            />
            <p className="mt-3 text-sm text-muted">
              Loading your schedules...
            </p>
          </div>
        </div>
      ) : schedules.length === 0 ? (
        /* Empty state */
        <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-brand-dark dark:bg-orange-400/10 dark:text-brand">
            <CalendarDays size={30} />
          </div>

          <h2 className="mt-5 font-heading text-xl font-bold text-foreground">
            Your schedule is waiting!
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            You haven't added any plans yet. Create your first schedule
            and start organizing your day.
          </p>

          <button
            type="button"
            onClick={openCreateModal}
            className="mt-6 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            Create your first schedule
          </button>
        </div>
      ) : (
        /* Schedule list */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-muted">
              {schedules.length} {schedules.length === 1 ? "schedule" : "schedules"}
            </p>
          </div>

          {schedules.map((schedule) => (
            <div
              key={schedule._id}
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition duration-200 hover:shadow-md sm:p-6"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row">
                <div className="flex gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-brand-dark dark:bg-orange-400/10 dark:text-brand">
                    <CalendarDays size={22} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-bold text-foreground">
                        {schedule.title}
                      </h2>

                      <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-400/10 dark:text-orange-300">
                        {schedule.category}
                      </span>
                    </div>

                    {schedule.description && (
                      <p className="mt-2 text-sm text-muted">
                        {schedule.description}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={15} />
                        {formatDate(schedule.startAt)}
                      </span>

                      <span className="flex items-center gap-2">
                        <Clock3 size={15} />
                        {schedule.isAllDay
                          ? "All day"
                          : `${formatTime(schedule.startAt)} – ${formatTime(schedule.endAt)}`}
                      </span>

                      {schedule.location && (
                        <span className="flex items-center gap-2">
                          <MapPin size={15} />
                          {schedule.location}
                        </span>
                      )}

                      {schedule.reminderSettings &&
                      !schedule.reminderSettings.enabled ? (
                        <span className="flex items-center gap-2 text-muted">
                          <BellOff size={15} />
                          Reminders off
                        </span>
                      ) : (
                        <span className="flex items-center gap-2 text-muted">
                          <Bell size={15} />
                          Reminders on
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:self-start">
                  <button
                    type="button"
                    onClick={() => openEditModal(schedule)}
                    aria-label="Edit schedule"
                    className="rounded-lg p-2 text-muted transition hover:bg-orange-100 hover:text-brand-dark dark:hover:bg-orange-400/10 dark:hover:text-brand"
                  >
                    <Pencil size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(schedule._id)}
                    aria-label="Delete schedule"
                    className="rounded-lg p-2 text-muted transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-400/10 dark:hover:text-red-300"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-3xl border border-border bg-surface p-6 text-foreground shadow-xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-2xl font-extrabold text-foreground">
                  {editingId ? "Edit Schedule" : "Create Schedule"}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Add the details of your plan.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-muted transition hover:bg-surface-secondary hover:text-foreground"
                aria-label="Close form"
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
                  placeholder="e.g. Software Engineering Study"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Description
                </label>

                <textarea
                  rows={2}
                  maxLength={500}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="What are you planning to do?"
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
                      setForm({ ...form, category: event.target.value })
                    }
                    className={inputClass}
                  >
                    <option>Personal</option>
                    <option>Study</option>
                    <option>Work</option>
                    <option>Health</option>
                    <option>Meeting</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Location
                  </label>

                  <input
                    maxLength={150}
                    value={form.location}
                    onChange={(event) =>
                      setForm({ ...form, location: event.target.value })
                    }
                    placeholder="e.g. Home or AAU"
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-border bg-surface-secondary p-3 text-sm font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.isAllDay}
                  onChange={(event) =>
                    setForm({ ...form, isAllDay: event.target.checked })
                  }
                  className="h-4 w-4 accent-[#E78348]"
                />
                This is an all-day event
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Start *
                  </label>

                  <input
                    required
                    type="datetime-local"
                    value={form.startAt}
                    onChange={(event) =>
                      setForm({ ...form, startAt: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    End *
                  </label>

                  <input
                    required
                    type="datetime-local"
                    value={form.endAt}
                    onChange={(event) =>
                      setForm({ ...form, endAt: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Reminder settings */}
              <div className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {form.reminderSettings.enabled ? (
                      <Bell size={18} className="text-brand-dark dark:text-brand" />
                    ) : (
                      <BellOff size={18} className="text-muted" />
                    )}

                    <div>
                      <p className="text-sm font-bold text-foreground">
                        Reminders
                      </p>
                      <p className="text-xs text-muted">
                        Get notified before this schedule.
                      </p>
                    </div>
                  </div>

                  <label className="relative inline-flex cursor-pointer items-center">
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
                      className="peer sr-only"
                    />

                    <div className="h-6 w-11 rounded-full bg-surface-secondary transition peer-checked:bg-brand after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
                  </label>
                </div>

                {form.reminderSettings.enabled && (
                  <div className="mt-4 border-t border-border pt-4">
                    <p className="mb-3 text-sm font-semibold text-foreground">
                      Remind me before
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      {PRESET_REMINDERS.map((reminder) => (
                        <label
                          key={reminder.value}
                          className="flex cursor-pointer items-center gap-2 text-sm text-muted"
                        >
                          <input
                            type="checkbox"
                            checked={form.reminderSettings.offsetsMinutes.includes(
                              reminder.value
                            )}
                            onChange={() =>
                              toggleReminderOffset(reminder.value)
                            }
                            className="h-4 w-4 accent-[#E78348]"
                          />
                          {reminder.label}
                        </label>
                      ))}
                    </div>

                    <div className="mt-4">
                      <label className={labelClass}>
                        Custom interval (minutes)
                      </label>

                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="1"
                          max="525600"
                          step="1"
                          value={customMinutes}
                          onChange={(event) =>
                            setCustomMinutes(event.target.value)
                          }
                          placeholder="e.g. 45"
                          className="min-w-0 flex-1 rounded-xl border border-border bg-surface-secondary px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted focus:border-brand"
                        />

                        <button
                          type="button"
                          onClick={addCustomReminder}
                          className="rounded-xl bg-orange-100 px-4 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-200 dark:bg-orange-400/10 dark:text-orange-300 dark:hover:bg-orange-400/20"
                        >
                          Add
                        </button>
                      </div>

                      <p className="mt-1 text-xs text-muted">
                        Enter any whole number from 1 to 525600 minutes.
                      </p>
                    </div>

                    {form.reminderSettings.offsetsMinutes.length > 0 ? (
                      <div className="mt-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                          Selected reminders
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {form.reminderSettings.offsetsMinutes.map(
                            (minutes) => (
                              <span
                                key={minutes}
                                className="flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:bg-orange-400/10 dark:text-orange-300"
                              >
                                {formatReminderOffset(minutes)}

                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleReminderOffset(minutes)
                                  }
                                  aria-label={`Remove ${minutes} minute reminder`}
                                  className="rounded-full transition hover:text-red-600 dark:hover:text-red-300"
                                >
                                  <X size={13} />
                                </button>
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-muted">
                        No reminder intervals selected. No reminders will be
                        scheduled.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-foreground transition hover:bg-surface-secondary"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && <LoaderCircle size={17} className="animate-spin" />}
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchedulePage;

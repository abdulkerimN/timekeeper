export type DeadlineCategory =
  | "study"
  | "work"
  | "personal"
  | "application"
  | "other";

export type DeadlinePriority =
  | "low"
  | "medium"
  | "high"
  | "urgent";

export type DeadlineStatus =
  | "pending"
  | "completed"
  | "archived";

export interface ReminderSettings {
  enabled: boolean;
  offsetsMinutes: number[];
}

export interface Deadline {
  _id: string;
  title: string;
  description?: string;
  category: DeadlineCategory;
  dueAt: string;
  timezone: string;
  priority: DeadlinePriority;
  status: DeadlineStatus;
  reminderSettings?: ReminderSettings;
  completedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface DeadlineFormData {
  title: string;
  description: string;
  category: DeadlineCategory;
  dueAt: string;
  timezone: string;
  priority: DeadlinePriority;
  reminderSettings: ReminderSettings;
}


export interface ReminderSettings {
  enabled: boolean;
  offsetsMinutes: number[];
}

export interface Schedule {
  _id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  startAt: string;
  endAt: string;
  timezone: string;
  isAllDay: boolean;
  reminderSettings?: ReminderSettings;
}

export interface ScheduleFormData {
  title: string;
  description: string;
  category: string;
  location: string;
  startAt: string;
  endAt: string;
  timezone: string;
  isAllDay: boolean;
  reminderSettings: ReminderSettings;
}

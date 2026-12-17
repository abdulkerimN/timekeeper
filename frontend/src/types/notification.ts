
export interface Notification {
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
  relatedEntityType?: "deadline" | "schedule";
  relatedEntityId?: string;
  reminder?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface NotificationResponse {
  success: boolean;
  notifications: Notification[];
  pagination: NotificationPagination;
}

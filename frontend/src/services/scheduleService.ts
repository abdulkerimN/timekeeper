
import api from "./api";
import type { Schedule, ScheduleFormData } from "../types/schedule";

interface ScheduleResponse {
  success: boolean;
  schedule: Schedule;
}

interface SchedulesResponse {
  success: boolean;
  schedules: Schedule[];
}

export const getSchedules = async (): Promise<Schedule[]> => {
  const response = await api.get<SchedulesResponse>("/schedules");
  return response.data.schedules;
};

export const createSchedule = async (
  data: ScheduleFormData
): Promise<Schedule> => {
  const response = await api.post<ScheduleResponse>("/schedules", data);
  return response.data.schedule;
};

export const updateSchedule = async (
  id: string,
  data: Partial<ScheduleFormData>
): Promise<Schedule> => {
  const response = await api.patch<ScheduleResponse>(
    `/schedules/${id}`,
    data
  );

  return response.data.schedule;
};

export const deleteSchedule = async (id: string): Promise<void> => {
  await api.delete(`/schedules/${id}`);
};

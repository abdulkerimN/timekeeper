
import api from "./api";

import type {
  Deadline,
  DeadlineFormData,
  DeadlineStatus,
} from "../types/deadline";

interface DeadlineResponse {
  success: boolean;
  deadline: Deadline;
}

interface DeadlinesResponse {
  success: boolean;
  deadlines: Deadline[];
}

export const getDeadlines = async (): Promise<Deadline[]> => {
  const response = await api.get<DeadlinesResponse>("/deadlines");

  return response.data.deadlines;
};

export const createDeadline = async (
  data: DeadlineFormData
): Promise<Deadline> => {
  const response = await api.post<DeadlineResponse>(
    "/deadlines",
    data
  );

  return response.data.deadline;
};

export const updateDeadline = async (
  id: string,
  data: Partial<DeadlineFormData> & { status?: DeadlineStatus }
): Promise<Deadline> => {
  const response = await api.patch<DeadlineResponse>(
    `/deadlines/${id}`,
    data
  );

  return response.data.deadline;
};

export const deleteDeadline = async (id: string): Promise<void> => {
  await api.delete(`/deadlines/${id}`);
};

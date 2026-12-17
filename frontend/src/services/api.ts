
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
});

export default api;

export const getApiErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  if (axios.isAxiosError(error)) {
    const responseData = error.response
      ? error.response.data
      : null;

    if (responseData && typeof responseData.message === "string") {
      return responseData.message;
    }
  }

  return fallback;
};

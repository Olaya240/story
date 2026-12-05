import axios from "axios";

const rawApiUrl = (import.meta as any).env?.VITE_API_URL;
const baseURL = rawApiUrl
  ? `${rawApiUrl.replace(/\/$/, "")}/api`
  : "/api";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" }
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("story-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && window.localStorage.getItem("story-token")) {
      window.dispatchEvent(new Event("story-connect:session-expired"));
    }
    return Promise.reject(error);
  }
);

export const fetcher = async <T>(url: string) => {
  const { data } = await api.get<T>(url);
  return data;
};

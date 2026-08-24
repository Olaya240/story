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

export const fetcher = async <T>(url: string) => {
  const { data } = await api.get<T>(url);
  return data;
};

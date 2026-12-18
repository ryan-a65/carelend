import axios from "axios";

export const SERVER_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://carelend.onrender.com"
    : "http://localhost:3000");

export const api = axios.create({
  baseURL: SERVER_URL,
});

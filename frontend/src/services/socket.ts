
import { io } from "socket.io-client";
import api from "./api";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.DEV
    ? "http://localhost:5000"
    : "https://timekeeper-yjyg.onrender.com");

const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ["websocket", "polling"],
  withCredentials: false,

  auth: (callback) => {
    api
      .get("/auth/socket-token")
      .then((response) => {
        callback({
          token: response.data.token,
        });
      })
      .catch((error) => {
        console.error(
          "Unable to authenticate notification socket:",
          error
        );

        callback({
          token: "",
        });
      });
  },
});

export default socket;

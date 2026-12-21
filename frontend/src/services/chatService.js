import { io } from "socket.io-client";
import { API_BASE_URL, getToken } from "./http";
import {
  addChatRoomMembers,
  createChatRoom,
  leaveChatRoom,
  listChatMessages,
  listChatRooms,
  sendChatMessage,
} from "./hagarApi";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || API_BASE_URL.replace(/\/api\/?$/, "");

export function createChatSocket(token = getToken()) {
  return io(SOCKET_URL, {
    withCredentials: true,
    autoConnect: false,
    auth: token ? { token } : undefined,
  });
}

export {
  listChatRooms,
  createChatRoom,
  addChatRoomMembers,
  leaveChatRoom,
  listChatMessages,
  sendChatMessage,
};

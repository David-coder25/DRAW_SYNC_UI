import { io, type Socket } from "socket.io-client";

export interface JoinRoomPayload {
  roomId: string;
  displayName: string;
  participantId?: string;
}

export interface DrawingPayload {
  roomId: string;
  tool: string;
  color?: string;
  size?: number;
  points?: Array<{ x: number; y: number }>;
  shape?: unknown;
  drawingData?: unknown;
}

export interface CursorPayload {
  roomId: string;
  socketId: string;
  x: number;
  y: number;
  displayName: string;
}

export interface ParticipantUpdate {
  participant: unknown;
  participants: unknown[];
}

const SOCKET_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/api$/, "")
  : "http://localhost:9000";

let socket: Socket | null = null;

export function getSocket() {
  return socket;
}

export function connectSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ["websocket"],
    });
  }

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

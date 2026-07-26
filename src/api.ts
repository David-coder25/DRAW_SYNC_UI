import type { Nofication } from "./types";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:9000/api";

export interface ApiRoom {
  id: string;
  name: string;
  code: string;
  is_public?: boolean;
  isPublic?: boolean;
  created_at?: string;
  updated_at?: string;
  participants?: ApiParticipant[];
}

export interface ApiParticipant {
  participant_id: string;
  room_id: string;
  socket_id: string;
  display_name: string;
  joined_at: string;
  left_at: string | null;
  is_online: boolean;
}

export interface ApiBoard {
  board_id: string;
  room_id: string;
  drawing_objects?: unknown;
  drawing_data?: unknown;
  created_at: string;
  updated_at: string;
}

export interface ApiError {
  error: string;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data?.error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

export const roomApi = {
  createRoom: async (payload: { name: string; isPublic?: boolean }) =>
    request<ApiRoom>("/rooms", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateRoom: async (
    roomId: string,
    payload: { name: string; isPublic?: boolean },
  ) =>
    request<ApiRoom>(`/rooms/${roomId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getRoomByCode: async (code: string) =>
    request<ApiRoom>(`/rooms/byCode/${code}`),
  joinRoom: async (roomId: string, payload: { userName: string }) =>
    request<ApiParticipant>(`/rooms/join/${roomId}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getRoom: async (roomId: string) => request<ApiRoom>(`/rooms/${roomId}`),

  getParticipant: async (roomId: string, participantId: string) =>
    request<ApiParticipant>(`/rooms/${roomId}/participant/${participantId}`),

  getParticipants: async (roomId: string) =>
    request<ApiParticipant[]>(`/rooms/${roomId}/participants`),

  getBoard: async (roomId: string) =>
    request<ApiBoard>(`/rooms/${roomId}/board`),

  saveBoard: async (roomId: string, shapes: unknown) =>
    request<ApiBoard>(`/rooms/${roomId}/board`, {
      method: "POST",
      body: JSON.stringify({ shapes }),
    }),

  clearBoard: async (roomId: string) =>
    request<ApiBoard>(`/rooms/${roomId}/board/clear`, {
      method: "POST",
    }),

  getNotifications: async (roomId: string, page = 1, limit = 20) =>
    request<Nofication[]>(`/rooms/${roomId}/notifications?page=${page}&limit=${limit}`),

  markNotificationRead: async (notificationId: string) =>
    request<Nofication>(`/notifications/${notificationId}/read`, {
      method: "PATCH",
    }),

  markAllNotificationsRead: async (roomId: string) =>
    request<Nofication[]>(`/notifications/read-all`, {
      method: "PATCH",
      body: JSON.stringify({ roomId }),
    }),

  deleteNotification: async (notificationId: string) =>
    request<Nofication>(`/notifications/${notificationId}`, {
      method: "DELETE",
    }),

  deleteRoomNotifications: async (roomId: string) =>
    request<Nofication[]>(`/rooms/${roomId}/notifications`, {
      method: "DELETE",
    }),
};

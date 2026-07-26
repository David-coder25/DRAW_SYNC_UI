import type { ApiParticipant, ApiRoom, ApiBoard } from "../api";

export interface Participant {
  id: string;
  name: string;
  status:
    | "active"
    | "inactive"
    | "disconnected"
    | "connecting"
    | "reconnecting";
  isCurrentUser: boolean;
  type: "host" | "guest" | "observer" | "presenter";
}

export interface RoomDetail {
  id: string;
  name: string;
  code: string;
  isPublic: boolean;
}

export interface BoardState {
  drawingData: unknown;
}

export function mapApiParticipant(participant: ApiParticipant): Participant {
  return {
    id: participant.participant_id,
    name: participant.display_name,
    status: participant.is_online ? "active" : "disconnected",
    isCurrentUser: false,
    type: "guest",
  };
}

export function mapApiRoom(room: ApiRoom): RoomDetail {
  return {
    id: room.id,
    name: room.name,
    code: room.code,
    isPublic: room.is_public ?? room.isPublic ?? false,
  };
}

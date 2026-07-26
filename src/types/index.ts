export type Tool =
  | "select"
  | "pen"
  | "eraser"
  | "rectangle"
  | "ellipse"
  | "text";

export interface Nofication {
  notification_id: string;
  room_id: string;
  participant_id?: string | null;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
  updated_at?: string | null;
}

export interface Participant {
  name: string;
  id: string;
  isCurrentUser: boolean;
  type: "host" | "guest" | "observer" | "presenter";
  status:
    | "active"
    | "inactive"
    | "disconnected"
    | "connecting"
    | "reconnecting";
}

export interface RoomDetail {
  id: string;
  name: string;
  code: string;
  isPublic: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface PenShape {
  id: string;
  type: "pen";
  color: string;
  size: number;
  points: Point[];
}

export interface EraserShape {
  id: string;
  type: "eraser";
  color: "transparent";
  size: number;
  points: Point[];
}

export interface RectangleShape {
  id: string;
  type: "rectangle";
  start: Point;
  end: Point;
  color: string;
  size: number;
}

export interface EllipseShape {
  id: string;
  type: "ellipse";
  start: Point;
  end: Point;
  color: string;
  size: number;
}

export interface TextShape {
  id: string;
  type: "text";
  x: number;
  y: number;
  text: string;
  font: string;
  color: string;
}

export type BoardShape =
  | PenShape
  | EraserShape
  | RectangleShape
  | EllipseShape
  | TextShape;

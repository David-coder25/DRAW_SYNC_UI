import { Circle, Eraser, MousePointer2, Pen, Square } from "lucide-react";
import type { Tool } from "../types";

export const avatorColors = [
  "#7855f5",
  "#34d399",
  "#fb923c",
  "#60a5fa",
  "#f43f5e",
  "#facc15",
  "#22d3ee",
  "#a855f7",
];

export const PALETTE = [
  "#ffffff",
  "#7855f5",
  "#9f7aea",
  "#34d399",
  "#fb923c",
  "#f87171",
  "#60a5fa",
  "#fbbf24",
  "#e879f9",
  "#2dd4bf",
  "#f8fafc",
  "#1a1a30",
];

export const TOOLS: { id: Tool; icon: React.ElementType; label: string }[] = [
  { id: "select", icon: MousePointer2, label: "Select (V)" },
  { id: "pen", icon: Pen, label: "Pen (P)" },
  { id: "eraser", icon: Eraser, label: "Eraser (E)" },
  { id: "rectangle", icon: Square, label: "Rectangle (R)" },
  { id: "ellipse", icon: Circle, label: "Ellipse (O)" },
  // { id: "text", icon: Type, label: "Text (T)" },
];

export const BRUSH_SIZES = [2, 4, 8, 16];

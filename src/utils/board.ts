import type { BoardShape, Camera, Point } from "../types";

export const clampZoom = (zoom: number) => Math.min(4, Math.max(0.2, zoom));

export const createShapeId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `shape-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const screenToWorld = (screenPoint: Point, camera: Camera): Point => ({
  x: (screenPoint.x - camera.x) / camera.zoom,
  y: (screenPoint.y - camera.y) / camera.zoom,
});

export const worldToScreen = (worldPoint: Point, camera: Camera): Point => ({
  x: worldPoint.x * camera.zoom + camera.x,
  y: worldPoint.y * camera.zoom + camera.y,
});

const isPoint = (value: unknown): value is Point => {
  if (!value || typeof value !== "object") return false;
  const point = value as Record<string, unknown>;
  return typeof point.x === "number" && typeof point.y === "number";
};

const isBoardShape = (value: unknown): value is BoardShape => {
  if (!value || typeof value !== "object") return false;
  const shape = value as Record<string, unknown>;
  if (typeof shape.type !== "string") return false;

  switch (shape.type) {
    case "pen":
    case "eraser":
      return Array.isArray(shape.points) && shape.points.every(isPoint);
    case "rectangle":
    case "ellipse":
      return isPoint(shape.start) && isPoint(shape.end);
    case "text":
      return typeof shape.text === "string" && isPoint(shape);
    default:
      return false;
  }
};

export const normalizeBoardData = (value: unknown): BoardShape[] => {
  if (!Array.isArray(value)) return [];
  return value.filter(isBoardShape);
};

const drawStroke = (
  ctx: CanvasRenderingContext2D,
  shape: Extract<BoardShape, { type: "pen" | "eraser" }>,
) => {
  if (shape.points.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(shape.points[0].x, shape.points[0].y);
  shape.points.slice(1).forEach((point) => ctx.lineTo(point.x, point.y));

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (shape.type === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
    ctx.lineWidth = shape.size * 6;
  } else {
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = shape.size;
  }

  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
};

const renderRectangle = (
  ctx: CanvasRenderingContext2D,
  shape: Extract<BoardShape, { type: "rectangle" }>,
) => {
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = shape.color;
  ctx.lineWidth = shape.size;
  ctx.strokeRect(
    shape.start.x,
    shape.start.y,
    shape.end.x - shape.start.x,
    shape.end.y - shape.start.y,
  );
};

const renderEllipse = (
  ctx: CanvasRenderingContext2D,
  shape: Extract<BoardShape, { type: "ellipse" }>,
) => {
  const centerX = (shape.start.x + shape.end.x) / 2;
  const centerY = (shape.start.y + shape.end.y) / 2;
  const radiusX = Math.abs(shape.end.x - shape.start.x) / 2;
  const radiusY = Math.abs(shape.end.y - shape.start.y) / 2;

  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = shape.color;
  ctx.lineWidth = shape.size;
  ctx.stroke();
};

const renderText = (
  ctx: CanvasRenderingContext2D,
  shape: Extract<BoardShape, { type: "text" }>,
) => {
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = shape.color;
  ctx.font = shape.font;
  ctx.textBaseline = "top";
  ctx.fillText(shape.text, shape.x, shape.y);
};

export const renderShape = (ctx: CanvasRenderingContext2D, shape: BoardShape) => {
  switch (shape.type) {
    case "pen":
    case "eraser":
      drawStroke(ctx, shape);
      return;
    case "rectangle":
      renderRectangle(ctx, shape);
      return;
    case "ellipse":
      renderEllipse(ctx, shape);
      return;
    case "text":
      renderText(ctx, shape);
      return;
  }
};

export const renderBoard = (
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  shapes: BoardShape[],
  draftShape?: BoardShape | null,
) => {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  ctx.save();
  ctx.setTransform(camera.zoom, 0, 0, camera.zoom, camera.x, camera.y);
  ctx.clearRect(-10000, -10000, 20000 + ctx.canvas.width, 20000 + ctx.canvas.height);

  shapes.forEach((shape) => renderShape(ctx, shape));
  if (draftShape) {
    renderShape(ctx, draftShape);
  }

  ctx.restore();
  ctx.restore();
};

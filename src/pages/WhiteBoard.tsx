import {
  Bell,
  Check,
  Copy,
  Download,
  Globe,
  Layers,
  Link2,
  LogOut,
  Minus,
  MoreHorizontal,
  Settings,
  Sparkles,
  Trash2,
  Users,
  X,
  ZoomIn,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type WheelEvent,
} from "react";
import { useNavigate, useParams } from "react-router";
import Avatar from "../components/Avatar";
import Tip from "../components/Tip";
import { AnimatePresence, motion } from "motion/react";
import type { ApiParticipant } from "../api";
import { roomApi } from "../api";
import {
  connectSocket,
  disconnectSocket,
  getSocket,
} from "../services/socketService";
import { mapApiParticipant, mapApiRoom } from "../types/api";
import type {
  BoardShape,
  Camera,
  Nofication,
  Participant,
  Point,
  RoomDetail,
  Tool,
} from "../types";
import { avatorColors, BRUSH_SIZES, PALETTE, TOOLS } from "../contants";
import {
  clampZoom,
  createShapeId,
  normalizeBoardData,
  renderBoard,
  screenToWorld,
} from "../utils/board";

const WhiteBoard = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
  const isDrawingRef = useRef(false);
  const isPanningRef = useRef(false);
  const isSpacePanningRef = useRef(false);
  const lastPanRef = useRef({ x: 0, y: 0 });
  const startPointRef = useRef<Point | null>(null);
  const penPointsRef = useRef<Point[]>([]);
  const draftShapeRef = useRef<BoardShape | null>(null);
  const shapesRef = useRef<BoardShape[]>([]);
  const historyRef = useRef<BoardShape[][]>([]);
  const redoRef = useRef<BoardShape[][]>([]);

  const { roomId } = useParams<{ roomId: string }>();
  const [roomDetail, setRoomDetail] = useState<RoomDetail | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [notifications, setNotifications] = useState<Nofication[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [activePanel, setActivePanel] = useState<"notifications" | "users" | null>(null);
  const [activeModal, setActiveModal] = useState<"download" | "settings" | null>(null);
  const [activeTool, setActiveTool] = useState<Tool>("select");
  const [activeColor, setActiveColor] = useState<string>(PALETTE[1]);
  const [brushSize, setBrushSize] = useState<number>(BRUSH_SIZES[1]);
  const [editName, setEditName] = useState<string>("");
  const [settingsCopied, setSettingsCopied] = useState(false);
  const [editIsPublic, setEditIsPublic] = useState(false);
  const [textInputPos, setTextInputPos] = useState<Point | null>(null);
  const [textInputValue, setTextInputValue] = useState<string>("");
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  const getParticipantId = (roomId: string): string | null => sessionStorage.getItem(roomId);
  const navigate = useNavigate();
  const link = roomDetail?.id ? `${window.location.origin}/${roomDetail.id}` : window.location.href;
  const unreadCount = notifications.filter((item) => !item.is_read).length;

  const cloneShape = useCallback((shape: BoardShape): BoardShape => {
    if (shape.type === "pen" || shape.type === "eraser") {
      return {
        ...shape,
        points: shape.points.map((point) => ({ ...point })),
      };
    }

    return { ...shape };
  }, []);

  const cloneShapes = useCallback(
    (shapes: BoardShape[]) => shapes.map((shape) => cloneShape(shape)),
    [cloneShape],
  );

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    renderBoard(ctx, cameraRef.current, shapesRef.current, draftShapeRef.current);
  }, []);

  const pushHistory = useCallback(() => {
    historyRef.current.push(cloneShapes(shapesRef.current));
    if (historyRef.current.length > 50) historyRef.current.shift();
    redoRef.current = [];
  }, [cloneShapes]);

  const setShapes = useCallback(
    (nextShapes: BoardShape[]) => {
      shapesRef.current = nextShapes;
      render();
    },
    [render],
  );

  const persistBoard = useCallback(
    async (nextShapes: BoardShape[]) => {
      if (!roomId) return;
      try {
        await roomApi.saveBoard(roomId, nextShapes);
      } catch (error) {
        console.error("Failed to persist board state:", error);
        setError("Unable to sync the board with the server.");
      }
    },
    [roomId],
  );

  const clearCanvas = useCallback(
    (broadcast = true) => {
      draftShapeRef.current = null;
      shapesRef.current = [];
      render();
      if (broadcast && roomId) {
        const socket = getSocket();
        if (socket?.connected) {
          socket.emit("board-cleared", { roomId });
        }
      }
      void persistBoard([]);
    },
    [persistBoard, render, roomId],
  );

  const updateRoom = async () => {
    if (!roomId) return;
    try {
      const updatedRoom = await roomApi.updateRoom(roomId, {
        name: editName,
        isPublic: editIsPublic,
      });
      setRoomDetail(mapApiRoom(updatedRoom));
      setActiveModal(null);
    } catch (err) {
      console.error("Failed to update room:", err);
      setError("Failed to update room. Please try again.");
    }
  };

  const copySettingsLink = () => {
    navigator.clipboard.writeText(link).catch(() => {});
    setSettingsCopied(true);
    setTimeout(() => setSettingsCopied(false), 2000);
  };

  const cursorStyle = ["pen", "eraser", "rectangle", "ellipse"].includes(activeTool)
    ? "crosshair"
    : activeTool === "text"
      ? "pointer"
      : "default";

  const hydrateBoardFromData = useCallback(
    (value: unknown) => {
      const nextShapes = normalizeBoardData(value);
      setShapes(nextShapes);
    },
    [setShapes],
  );

  const updateParticipantsFromApi = useCallback((apiParticipants: ApiParticipant[]) => {
    setParticipants(apiParticipants.map(mapApiParticipant));
  }, []);

  const normalizeNotification = useCallback((value: unknown): Nofication | null => {
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    const notificationId =
      (typeof record.notification_id === "string" && record.notification_id) ||
      (typeof record.notificationId === "string" && record.notificationId) ||
      "";
    const roomId =
      (typeof record.room_id === "string" && record.room_id) ||
      (typeof record.roomId === "string" && record.roomId) ||
      "";

    if (!notificationId || !roomId) return null;

    return {
      notification_id: notificationId,
      room_id: roomId,
      participant_id:
        typeof record.participant_id === "string"
          ? record.participant_id
          : typeof record.participantId === "string"
            ? record.participantId
            : null,
      type: typeof record.type === "string" ? record.type : "SYSTEM",
      title: typeof record.title === "string" ? record.title : "Notification",
      message: typeof record.message === "string" ? record.message : "",
      metadata: record.metadata && typeof record.metadata === "object" ? (record.metadata as Record<string, unknown>) : undefined,
      is_read: Boolean(record.is_read),
      created_at: typeof record.created_at === "string" ? record.created_at : new Date().toISOString(),
      updated_at: typeof record.updated_at === "string" ? record.updated_at : null,
    };
  }, []);

  const loadNotifications = useCallback(async (activeRoomId: string) => {
    try {
      setNotificationsLoading(true);
      setNotificationsError(null);
      const nextNotifications = await roomApi.getNotifications(activeRoomId);
      setNotifications(nextNotifications);
    } catch (err) {
      console.error("Failed to load notifications:", err);
      setNotificationsError(err instanceof Error ? err.message : "Unable to load notifications");
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  const markNotificationAsRead = useCallback(
    async (notificationId: string) => {
      if (!roomId) return;
      try {
        const nextNotification = await roomApi.markNotificationRead(notificationId);
        setNotifications((current) =>
          current.map((item) => (item.notification_id === nextNotification.notification_id ? nextNotification : item)),
        );
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    },
    [roomId],
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!roomId) return;
    try {
      const nextNotifications = await roomApi.markAllNotificationsRead(roomId);
      setNotifications(nextNotifications);
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    }
  }, [roomId]);

  const syncSocketEvents = useCallback(
    (socket: ReturnType<typeof getSocket>) => {
      if (!socket) return;

      socket.on("connect", () => setIsSocketConnected(true));
      socket.on("disconnect", () => setIsSocketConnected(false));
      socket.on("board-sync", (payload: { shapes?: unknown; drawingData?: unknown; drawing_objects?: unknown }) => {
        hydrateBoardFromData(payload.shapes ?? payload.drawing_objects ?? payload.drawingData);
      });

      socket.on(
        "participant-joined",
        (payload: { participant: unknown; participants: ApiParticipant[] }) => {
          updateParticipantsFromApi(payload.participants);
        },
      );

      socket.on(
        "participant-left",
        (payload: { socketId: string; participants: ApiParticipant[] }) => {
          updateParticipantsFromApi(payload.participants);
        },
      );

      socket.on("notification-created", (payload: unknown) => {
        const nextNotification = normalizeNotification(payload);
        if (!nextNotification) return;
        setNotifications((current) => [nextNotification, ...current]);
      });

      socket.on("notification-updated", (payload: unknown) => {
        const nextNotification = normalizeNotification(payload);
        if (!nextNotification) return;
        setNotifications((current) =>
          current.map((item) => (item.notification_id === nextNotification.notification_id ? nextNotification : item)),
        );
      });

      socket.on("notification-read", (payload: unknown) => {
        if (!payload || typeof payload !== "object") return;
        const record = payload as Record<string, unknown>;
        const incomingNotifications = Array.isArray(record.notifications)
          ? record.notifications
          : [];
        setNotifications((current) =>
          current.map((item) => {
            const shouldUpdate = incomingNotifications.some(
              (candidate) =>
                normalizeNotification(candidate)?.notification_id === item.notification_id,
            );
            return shouldUpdate ? { ...item, is_read: true } : item;
          }),
        );
      });

      socket.on("notification-deleted", (payload: unknown) => {
        if (!payload || typeof payload !== "object") return;
        const record = payload as Record<string, unknown>;
        const notificationId =
          (typeof record.notification_id === "string" && record.notification_id) ||
          (typeof record.notificationId === "string" && record.notificationId) ||
          "";
        const notificationsPayload = Array.isArray(record.notifications)
          ? record.notifications
          : notificationId
            ? [record]
            : [];

        if (notificationsPayload.length === 0) return;
        setNotifications((current) =>
          current.filter((item) => {
            const candidate = notificationsPayload.find(
              (entry) => normalizeNotification(entry)?.notification_id === item.notification_id,
            );
            return !candidate;
          }),
        );
      });

      socket.on("board-cleared", () => {
        draftShapeRef.current = null;
        setShapes([]);
      });

      socket.on("shape-created", (payload: { shape?: BoardShape; shapes?: unknown }) => {
        if (!payload.shape) return;
        const nextShapes = normalizeBoardData(payload.shapes ?? [...shapesRef.current, payload.shape]);
        setShapes(nextShapes);
      });

      socket.on("shape-updated", (payload: { shape?: BoardShape; shapes?: unknown }) => {
        if (!payload.shape) return;
        const nextShapes = normalizeBoardData(payload.shapes ?? shapesRef.current.map((shape) => (shape.id === payload.shape?.id ? payload.shape : shape)));
        setShapes(nextShapes);
      });

      socket.on("shape-finished", (payload: { shape?: BoardShape; shapes?: unknown }) => {
        if (!payload.shape) return;
        const nextShapes = normalizeBoardData(payload.shapes ?? shapesRef.current.map((shape) => (shape.id === payload.shape?.id ? payload.shape : shape)));
        setShapes(nextShapes);
      });

      socket.on("shape-deleted", (payload: { shapeId?: string; shapes?: unknown }) => {
        if (!payload.shapeId) return;
        const nextShapes = normalizeBoardData(payload.shapes ?? shapesRef.current.filter((shape) => shape.id !== payload.shapeId));
        setShapes(nextShapes);
      });
    },
    [hydrateBoardFromData, normalizeNotification, setShapes, updateParticipantsFromApi],
  );

  useEffect(() => {
    const socket = connectSocket();
    syncSocketEvents(socket);

    const loadRoom = async () => {
      try {
        setLoading(true);
        if (!roomId) {
          setError("Invalid room ID");
          setLoading(false);
          return;
        }

        const participantId = getParticipantId(roomId);
        if (!participantId) {
          setError("Invalid Participant ID");
          return;
        }

        const participant = await roomApi.getParticipant(roomId, participantId);
        if (!participant) {
          setError("Participant Not found");
          return;
        }

        const room = await roomApi.getRoom(roomId);
        socket.emit("join-room", { roomId, participantId });

        setRoomDetail(mapApiRoom(room));
        setEditName(room.name);
        setEditIsPublic(room.is_public ?? room.isPublic ?? false);
        updateParticipantsFromApi(room.participants ?? []);

        try {
          const board = await roomApi.getBoard(roomId);
          const boardShapes = board?.drawing_objects ?? board?.drawing_data;
          if (boardShapes) {
            hydrateBoardFromData(boardShapes);
          }
        } catch {
          // ignore missing board state on first load
        }

        await loadNotifications(roomId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load room");
      } finally {
        setLoading(false);
      }
    };

    loadRoom();

    return () => {
      socket.emit("leave-room", { roomId });
      socket.off("connect");
      socket.off("disconnect");
      socket.off("board-sync");
      socket.off("participant-joined");
      socket.off("participant-left");
      socket.off("board-cleared");
      socket.off("shape-created");
      socket.off("shape-updated");
      socket.off("shape-finished");
      socket.off("shape-deleted");
      socket.off("notification-created");
      socket.off("notification-updated");
      socket.off("notification-read");
      socket.off("notification-deleted");
      disconnectSocket();
    };
  }, [hydrateBoardFromData, loadNotifications, roomId, syncSocketEvents, updateParticipantsFromApi]);

  useEffect(() => {
    render();
  }, [render]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        isSpacePanningRef.current = true;
        event.preventDefault();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          const previous = redoRef.current.pop();
          if (previous) {
            historyRef.current.push(cloneShapes(shapesRef.current));
            setShapes(previous);
          }
          return;
        }

        const previous = historyRef.current.pop();
        if (previous) {
          redoRef.current.push(cloneShapes(shapesRef.current));
          setShapes(previous);
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        isSpacePanningRef.current = false;
      }
    };

    window.addEventListener("keydown", onKeyDown as unknown as EventListener);
    window.addEventListener("keyup", onKeyUp as unknown as EventListener);

    return () => {
      window.removeEventListener("keydown", onKeyDown as unknown as EventListener);
      window.removeEventListener("keyup", onKeyUp as unknown as EventListener);
    };
  }, [cloneShapes, setShapes]);

  const onLeave = () => {
    navigate("/");
  };

  const getPos = useCallback((e: { clientX: number; clientY: number }) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return screenToWorld(
      { x: e.clientX - rect.left, y: e.clientY - rect.top },
      cameraRef.current,
    );
  }, []);

  const zoomAtPoint = useCallback(
    (nextZoom: number, anchor: Point) => {
      const current = cameraRef.current;
      const worldPoint = screenToWorld(anchor, current);
      const clamped = clampZoom(nextZoom);
      cameraRef.current = {
        ...current,
        zoom: clamped,
        x: anchor.x - worldPoint.x * clamped,
        y: anchor.y - worldPoint.y * clamped,
      };
      setZoomDisplay(Math.round(cameraRef.current.zoom * 100));
      render();
    },
    [render],
  );

  const setTextShape = useCallback(() => {
    if (!textInputPos || !textInputValue.trim()) {
      setTextInputPos(null);
      setTextInputValue("");
      return;
    }

    const shape: BoardShape = {
      id: createShapeId(),
      type: "text",
      x: textInputPos.x,
      y: textInputPos.y,
      text: textInputValue,
      font: "16px sans-serif",
      color: activeColor,
    };

    pushHistory();
    const nextShapes = [...shapesRef.current, shape];
    setShapes(nextShapes);
    void persistBoard(nextShapes);

    const socket = getSocket();
    if (socket?.connected && roomId) {
      socket.emit("shape-created", { roomId, shape });
    }

    setTextInputPos(null);
    setTextInputValue("");
  }, [activeColor, persistBoard, pushHistory, roomId, setShapes, textInputPos, textInputValue]);

  const startDraw = useCallback(
    (e: MouseEvent<HTMLCanvasElement>) => {
      const pos = getPos(e);

      if (activeTool === "select" || isSpacePanningRef.current) {
        isPanningRef.current = true;
        lastPanRef.current = { x: e.clientX, y: e.clientY };
        return;
      }

      if (activeTool === "text") {
        setTextInputPos(pos);
        setTextInputValue("");
        draftShapeRef.current = null;
        return;
      }

      if (activeTool === "pen" || activeTool === "eraser") {
        isDrawingRef.current = true;
        penPointsRef.current = [pos];

        const draftShape: BoardShape =
          activeTool === "eraser"
            ? {
                id: createShapeId(),
                type: "eraser",
                color: "transparent",
                size: brushSize,
                points: [pos],
              }
            : {
                id: createShapeId(),
                type: "pen",
                color: activeColor,
                size: brushSize,
                points: [pos],
              };
        draftShapeRef.current = draftShape;

        const socket = getSocket();
        if (socket?.connected && roomId) {
          socket.emit("shape-created", { roomId, shape: draftShapeRef.current });
        }

        render();
        return;
      }

      if (activeTool === "rectangle" || activeTool === "ellipse") {
        startPointRef.current = pos;
        draftShapeRef.current = {
          id: createShapeId(),
          type: activeTool,
          start: pos,
          end: pos,
          color: activeColor,
          size: brushSize,
        } as BoardShape;
        render();
      }
    },
    [activeColor, activeTool, brushSize, getPos, render, roomId],
  );

  const draw = useCallback(
    (e: MouseEvent<HTMLCanvasElement>) => {
      if (isPanningRef.current) {
        const dx = e.clientX - lastPanRef.current.x;
        const dy = e.clientY - lastPanRef.current.y;
        cameraRef.current = {
          ...cameraRef.current,
          x: cameraRef.current.x + dx,
          y: cameraRef.current.y + dy,
        };
        lastPanRef.current = { x: e.clientX, y: e.clientY };
        render();
        return;
      }

      if (activeTool === "pen" || activeTool === "eraser") {
        if (!isDrawingRef.current || !draftShapeRef.current) return;
        const pos = getPos(e);
        if (draftShapeRef.current.type === "pen" || draftShapeRef.current.type === "eraser") {
          penPointsRef.current = [...penPointsRef.current, pos];
          draftShapeRef.current = {
            ...draftShapeRef.current,
            points: penPointsRef.current,
          };
          render();

          const socket = getSocket();
          if (socket?.connected && roomId) {
            socket.emit("shape-updated", { roomId, shape: draftShapeRef.current });
          }
        }
        return;
      }

      if (activeTool === "rectangle" || activeTool === "ellipse") {
        if (!startPointRef.current || !draftShapeRef.current) return;
        const pos = getPos(e);
        draftShapeRef.current = {
          ...draftShapeRef.current,
          start: startPointRef.current,
          end: pos,
        } as BoardShape;
        render();

        const socket = getSocket();
        if (socket?.connected && roomId) {
          socket.emit("shape-updated", { roomId, shape: draftShapeRef.current });
        }
      }
    },
    [activeTool, getPos, render, roomId],
  );

  const stopDraw = useCallback(
    (e: MouseEvent<HTMLCanvasElement>) => {
      if (isPanningRef.current) {
        isPanningRef.current = false;
      }

      if (!isDrawingRef.current && !startPointRef.current && !draftShapeRef.current) {
        return;
      }

      const endPos = getPos(e);
      const socket = getSocket();

      if (activeTool === "pen" || activeTool === "eraser") {
        if (draftShapeRef.current?.type === "pen" || draftShapeRef.current?.type === "eraser") {
          const finalized = {
            ...draftShapeRef.current,
            points: penPointsRef.current,
          };
          if (finalized.points.length > 1) {
            pushHistory();
            const nextShapes = [...shapesRef.current, finalized];
            setShapes(nextShapes);
            void persistBoard(nextShapes);
            if (socket?.connected && roomId) {
              socket.emit("shape-finished", { roomId, shape: finalized });
            }
          }
        }
      } else if ((activeTool === "rectangle" || activeTool === "ellipse") && draftShapeRef.current) {
        const draft = draftShapeRef.current;
        if (draft.type === "rectangle" || draft.type === "ellipse") {
          const finalized: BoardShape = {
            ...draft,
            start: startPointRef.current ?? draft.start,
            end: endPos,
          };
          pushHistory();
          const nextShapes = [...shapesRef.current, finalized];
          setShapes(nextShapes);
          void persistBoard(nextShapes);
          if (socket?.connected && roomId) {
            socket.emit("shape-created", { roomId, shape: finalized });
          }
        }
      }

      isDrawingRef.current = false;
      startPointRef.current = null;
      penPointsRef.current = [];
      draftShapeRef.current = null;
      render();
    },
    [activeTool, getPos, persistBoard, pushHistory, render, roomId, setShapes],
  );

  const handleWheel = useCallback(
    (event: WheelEvent<HTMLCanvasElement>) => {
      event.preventDefault();
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const anchor = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      const delta = event.deltaY > 0 ? -0.1 : 0.1;
      zoomAtPoint(cameraRef.current.zoom + delta, anchor);
    },
    [zoomAtPoint],
  );

  const downloadCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const tmp = document.createElement("canvas");
    tmp.width = canvas.width;
    tmp.height = canvas.height;
    const ctx = tmp.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0d0d20";
    ctx.fillRect(0, 0, tmp.width, tmp.height);
    ctx.drawImage(canvas, 0, 0);
    const a = document.createElement("a");
    a.download = `${(roomDetail?.name || `Room-${Date.now()}`).replace(/\s+/g, "-")}.png`;
    a.href = tmp.toDataURL("image/png");
    a.click();
    setActiveModal(null);
  };

  return (
    <div className="fixed inset-0 overflow-hidden select-none" style={{ background: "#0d0d20" }}>
      <div ref={containerRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          className="absolute inset-0"
          style={{ cursor: cursorStyle }}
          width={4000}
          height={4000}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={stopDraw}
          onMouseLeave={stopDraw}
          onWheel={handleWheel}
        />
      </div>

      {activeTool === "text" && textInputPos && (
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto">
          <textarea
            placeholder="Type here..."
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-white/10 text-white placeholder:text-white/50 backdrop-blur-sm border border-white/20"
            style={{ width: 200, height: 100, resize: "none", outline: "none" }}
            value={textInputValue}
            onChange={(event) => setTextInputValue(event.target.value)}
            onBlur={setTextShape}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                setTextShape();
              }
            }}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}

      <div className="absolute top-0 left-0 right-0 h-13 z-30 flex items-center px-4 gap-3" style={{ background: "rgba(8,8,26,0.88)", backdropFilter: "blur(14px)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #7855f5, #9f7aea)" }}>
            <Layers size={13} className="text-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold" style={{ color: "#e8e8f4", fontFamily: "'Outfit', sans-serif" }}>
              {roomDetail?.name}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "rgba(255,255,255,0.06)", color: "#6666a0", fontFamily: "'Geist Mono', monospace" }}>
              {roomDetail?.code}
            </span>
          </div>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <div className="flex -space-x-1.5">
            {participants.map((user, index) => (
              <Avatar key={user.name} name={user.name} color={avatorColors[index % avatorColors.length]} size="xs" />
            ))}
          </div>
          <span className="text-xs" style={{ color: "#6666a0" }}>
            {participants.length} online
          </span>
        </div>

        <div className="w-px h-5" style={{ background: "rgba(255,255,255,0.08)" }} />

        <div className="flex items-center gap-1">
          <button onClick={() => zoomAtPoint(Math.max(0.2, cameraRef.current.zoom - 0.1), { x: window.innerWidth / 2, y: window.innerHeight / 2 })} className="p-1.5 rounded-lg hover:bg-white/5 transition-colors" style={{ color: "#6666a0" }}>
            <Minus size={13} />
          </button>
          <span className="text-xs w-11 text-center font-medium" style={{ color: "#6666a0", fontFamily: "'Geist Mono', monospace" }}>
            {zoomDisplay}%
          </span>
          <button onClick={() => zoomAtPoint(Math.min(4, cameraRef.current.zoom + 0.1), { x: window.innerWidth / 2, y: window.innerHeight / 2 })} className="p-1.5 rounded-lg hover:bg-white/5 transition-colors" style={{ color: "#6666a0" }}>
            <ZoomIn size={13} />
          </button>
        </div>

        <div className="w-px h-5" style={{ background: "rgba(255,255,255,0.08)" }} />

        <button onClick={() => setActivePanel(activePanel === "notifications" ? null : "notifications")} className="relative p-2 rounded-lg transition-all" style={{ color: activePanel === "notifications" ? "#9f7aea" : "#6666a0", background: activePanel === "notifications" ? "rgba(120,85,245,0.15)" : "transparent" }}>
          <Bell size={15} />
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full text-[10px] flex items-center justify-center" style={{ background: "#f87171", color: "#fff" }}>
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full" style={{ background: "#f87171" }} />
          )}
        </button>

        <button onClick={() => setActivePanel(activePanel === "users" ? null : "users")} className="p-2 rounded-lg transition-all" style={{ color: activePanel === "users" ? "#9f7aea" : "#6666a0", background: activePanel === "users" ? "rgba(120,85,245,0.15)" : "transparent" }}>
          <Users size={15} />
        </button>

        <button onClick={() => setActiveModal("download")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all" style={{ background: "rgba(255,255,255,0.06)", color: "#9090b8", border: "1px solid rgba(255,255,255,0.07)" }}>
          <Download size={13} /> Export
        </button>

        <button onClick={() => setActiveModal("settings")} className="p-2 rounded-lg transition-all hover:bg-white/5" style={{ color: "#6666a0" }}>
          <Settings size={15} />
        </button>

        <button onClick={onLeave} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all" style={{ background: "rgba(239,68,68,0.1)", color: "#f87171", border: "1px solid rgba(239,68,68,0.18)" }}>
          <LogOut size={13} /> Leave
        </button>
      </div>

      <div className="absolute left-4 top-1/2 -translate-y-1/2 z-30 rounded-2xl py-3 px-2.5 flex flex-col gap-0.5" style={{ background: "rgba(12,12,28,0.94)", backdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,0.07)", boxShadow: "0 8px 32px rgba(0,0,0,0.5)" }}>
        {TOOLS.map(({ id, icon: Icon, label }) => (
          <Tip key={id} label={label}>
            <button onClick={() => setActiveTool(id)} className="w-9 h-9 flex items-center justify-center rounded-xl transition-all" style={{ background: activeTool === id ? "rgba(120,85,245,0.2)" : "transparent", color: activeTool === id ? "#9f7aea" : "#6666a0", border: activeTool === id ? "1px solid rgba(120,85,245,0.35)" : "1px solid transparent" }}>
              <Icon size={15} />
            </button>
          </Tip>
        ))}

        <div className="my-2 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />

        <div className="grid grid-cols-2 gap-1 px-0.5">
          {PALETTE.slice(0, 8).map((color) => (
            <button key={color} onClick={() => setActiveColor(color)} className="w-4 h-4 rounded-full transition-all" style={{ background: color, outline: activeColor === color ? `2px solid ${color}` : "2px solid transparent", outlineOffset: "2px", boxShadow: color === "#ffffff" ? "inset 0 0 0 1px rgba(255,255,255,0.15)" : "none" }} />
          ))}
        </div>

        <div className="my-2 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />

        {BRUSH_SIZES.map((size) => (
          <Tip key={size} label={`Size ${size}`}>
            <button onClick={() => setBrushSize(size)} className="w-9 h-9 flex items-center justify-center rounded-xl transition-all" style={{ background: brushSize === size ? "rgba(120,85,245,0.15)" : "transparent" }}>
              <div className="rounded-full" style={{ width: Math.min(size * 1.6, 20), height: Math.min(size * 1.6, 20), background: activeColor, opacity: brushSize === size ? 1 : 0.35 }} />
            </button>
          </Tip>
        ))}

        <div className="my-2 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />

        <Tip label="Clear canvas">
          <button onClick={() => clearCanvas(true)} className="w-9 h-9 flex items-center justify-center rounded-xl transition-all hover:bg-red-500/10" style={{ color: "#6666a0" }}>
            <Trash2 size={14} />
          </button>
        </Tip>
      </div>

      <AnimatePresence>
        {activePanel && (
          <motion.div initial={{ x: 288, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 288, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 38 }} className="absolute right-0 top-13 bottom-0 w-72 z-20 flex flex-col" style={{ background: "rgba(9,9,22,0.96)", backdropFilter: "blur(16px)", borderLeft: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <span className="text-sm font-bold" style={{ color: "#e8e8f4", fontFamily: "'Outfit', sans-serif" }}>
                {activePanel === "users" ? "Participants" : "Notifications"}
              </span>
              <div className="flex items-center gap-2">
                {activePanel === "notifications" && unreadCount > 0 && (
                  <button onClick={markAllNotificationsRead} className="px-2.5 py-1 rounded-lg text-[11px] font-semibold" style={{ background: "rgba(120,85,245,0.15)", color: "#9f7aea" }}>
                    Mark all read
                  </button>
                )}
                <button onClick={() => setActivePanel(null)} className="p-1 rounded-lg hover:bg-white/5 transition-colors" style={{ color: "#6666a0" }}>
                  <X size={14} />
                </button>
              </div>
            </div>

            {activePanel === "users" && (
              <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
                {participants.map((user, index) => (
                  <div key={user.name} className="flex items-center gap-3 px-3 py-2.5 rounded-xl group" style={{ background: "rgba(255,255,255,0.025)" }}>
                    <div className="relative shrink-0">
                      <Avatar name={user.name} color={avatorColors[index % avatorColors.length]} size="sm" />
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2" style={{ background: user.status === "inactive" ? "#4b5563" : user.status === "connecting" ? "#fbbf24" : "#34d399", borderColor: "#09091a" }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium truncate" style={{ color: "#d8d8f0" }}>
                          {user.name}
                        </span>
                        {user.isCurrentUser && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold" style={{ background: "rgba(120,85,245,0.2)", color: "#9f7aea" }}>
                            you
                          </span>
                        )}
                      </div>
                      <span className="text-[11px]" style={{ color: "#6666a0" }}>
                        {user.status}
                      </span>
                    </div>
                    <button className="opacity-0 group-hover:opacity-100 p-1 rounded transition-opacity" style={{ color: "#6666a0" }}>
                      <MoreHorizontal size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activePanel === "notifications" && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {notificationsLoading ? (
                  <div className="px-3 py-3 text-sm" style={{ color: "#6666a0" }}>Loading notifications…</div>
                ) : notificationsError ? (
                  <div className="px-3 py-3 text-sm" style={{ color: "#f87171" }}>{notificationsError}</div>
                ) : notifications.length > 0 ? (
                  ["Today", "Yesterday", "Older"].map((section) => {
                    const sectionItems = notifications.filter((item) => {
                      const createdAt = new Date(item.created_at);
                      const now = new Date();
                      const diffHours = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
                      if (section === "Today") return diffHours <= 24;
                      if (section === "Yesterday") return diffHours > 24 && diffHours <= 48;
                      return diffHours > 48;
                    });

                    if (sectionItems.length === 0) return null;

                    return (
                      <div key={section} className="space-y-2">
                        <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: "#6666a0" }}>
                          {section}
                        </p>
                        {sectionItems.map((item) => (
                          <button
                            key={item.notification_id}
                            onClick={() => {
                              if (!item.is_read) {
                                void markNotificationAsRead(item.notification_id);
                              }
                            }}
                            className="w-full flex gap-3 px-3 py-3 rounded-xl text-left transition-colors"
                            style={{ background: item.is_read ? "rgba(255,255,255,0.025)" : "rgba(120,85,245,0.12)" }}
                          >
                            <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5" style={{ background: "rgba(120,85,245,0.12)" }}>
                              <Sparkles size={12} style={{ color: "#9f7aea" }} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold truncate" style={{ color: "#e8e8f4" }}>
                                  {item.title}
                                </p>
                                {!item.is_read && <span className="w-2 h-2 rounded-full" style={{ background: "#f87171" }} />}
                              </div>
                              <p className="text-xs leading-relaxed mt-1" style={{ color: "#b0b0d0" }}>
                                {item.message}
                              </p>
                              <div className="flex items-center justify-between mt-1.5">
                                <p className="text-[11px]" style={{ color: "#6666a0" }}>
                                  {new Date(item.created_at).toLocaleString()}
                                </p>
                                {item.is_read && <Check size={11} style={{ color: "#34d399" }} />}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    );
                  })
                ) : (
                  <div className="px-3 py-3 text-sm" style={{ color: "#6666a0" }}>No activity yet.</div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeModal === "download" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-6" style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }} onClick={() => setActiveModal(null)}>
            <motion.div initial={{ scale: 0.94, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.94, opacity: 0 }} transition={{ type: "spring", stiffness: 400, damping: 40 }} className="w-full max-w-sm rounded-2xl overflow-hidden" style={{ background: "#111126", border: "1px solid rgba(255,255,255,0.09)" }} onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-5" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <h3 className="font-bold text-base" style={{ color: "#e8e8f4", fontFamily: "'Outfit', sans-serif" }}>
                  Export canvas
                </h3>
                <button onClick={() => setActiveModal(null)} className="p-1.5 rounded-lg hover:bg-white/5" style={{ color: "#6666a0" }}>
                  <X size={15} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="rounded-xl overflow-hidden" style={{ background: "#0d0d20", border: "1px solid rgba(255,255,255,0.06)", height: 110 }}>
                  <div className="w-full h-full flex items-center justify-center" style={{ backgroundImage: "radial-gradient(circle, rgba(120,85,245,0.2) 1px, transparent 1px)", backgroundSize: "16px 16px" }}>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium" style={{ background: "rgba(15,15,36,0.9)", color: "#9090b8", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <Layers size={11} style={{ color: "#7855f5" }} /> {roomDetail?.name || "Room"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(120,85,245,0.2)" }}>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: "#e8e8f4" }}>
                      PNG Image
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "#6666a0" }}>
                      Full resolution · transparent bg
                    </p>
                  </div>
                  <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: "#7855f5" }}>
                    <Check size={11} className="text-white" />
                  </div>
                </div>

                <button onClick={downloadCanvas} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold shadow-lg" style={{ background: "linear-gradient(135deg, #7855f5, #9f7aea)", color: "#fff", boxShadow: "0 6px 24px rgba(120,85,245,0.35)" }}>
                  <Download size={15} /> Download PNG
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeModal === "settings" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-6" style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }} onClick={() => setActiveModal(null)}>
            <motion.div initial={{ scale: 0.94, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.94, opacity: 0, y: 8 }} transition={{ type: "spring", stiffness: 400, damping: 40 }} className="w-full max-w-md rounded-2xl overflow-hidden" style={{ background: "#111126", border: "1px solid rgba(255,255,255,0.09)" }} onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-5" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <h3 className="font-bold text-base" style={{ color: "#e8e8f4", fontFamily: "'Outfit', sans-serif" }}>
                  Room Settings
                </h3>
                <button onClick={() => setActiveModal(null)} className="p-1.5 rounded-lg hover:bg-white/5" style={{ color: "#6666a0" }}>
                  <X size={15} />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "#6666a0" }}>
                    Room name
                  </label>
                  <div className="flex gap-2">
                    <input type="text" value={editName} onChange={(event) => setEditName(event.target.value)} className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#e8e8f4" }} />
                    <button onClick={updateRoom} className="px-4 py-2.5 rounded-xl text-sm font-semibold" style={{ background: "#7855f5", color: "#fff" }}>
                      Save
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "#6666a0" }}>
                    Invite link
                  </label>
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <Link2 size={12} style={{ color: "#6666a0" }} />
                    <span className="flex-1 text-xs truncate" style={{ color: "#8888b0", fontFamily: "'Geist Mono', monospace" }}>
                      {link}
                    </span>
                    <button onClick={copySettingsLink} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold" style={{ background: settingsCopied ? "rgba(52,211,153,0.15)" : "rgba(255,255,255,0.07)", color: settingsCopied ? "#34d399" : "#9090b8" }}>
                      {settingsCopied ? <Check size={11} /> : <Copy size={11} />}
                      {settingsCopied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 py-3 rounded-xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div className="flex items-center gap-2.5">
                    <Globe size={14} style={{ color: "#6666a0" }} />
                    <span className="text-sm" style={{ color: "#b0b0d0" }}>
                      Public room
                    </span>
                  </div>
                  <div onClick={() => setEditIsPublic((prev) => !prev)} className={`relative w-11 h-6 rounded-full cursor-pointer transition-all duration-300 ease-in-out ${editIsPublic ? "bg-violet-600" : "bg-slate-700"}`}>
                    <div className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 ease-in-out ${editIsPublic ? "translate-x-5" : ""}`} />
                  </div>
                </div>

                <div className="pt-1" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                  <button onClick={onLeave} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all" style={{ background: "rgba(239,68,68,0.08)", color: "#f87171", border: "1px solid rgba(239,68,68,0.18)" }}>
                    <Trash2 size={14} /> Delete room
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="absolute inset-x-4 bottom-4 z-40 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="rounded-full border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-slate-200">
            Loading room…
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 z-40 rounded-full border border-white/10 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-300">
        {isSocketConnected ? "Live sync connected" : "Connecting…"}
      </div>
    </div>
  );
};

export default WhiteBoard;

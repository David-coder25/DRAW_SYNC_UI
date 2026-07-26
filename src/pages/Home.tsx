import {
  ChevronRight,
  Globe,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import Input from "../components/Input";
import Label from "../components/Label";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useNavigate, useParams } from "react-router";
import { roomApi } from "../api";

const Home = () => {
  const [tab, setTab] = useState<"create" | "join">("create");
  const [userName, setUserName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [roomName, setRoomName] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const { roomId } = useParams<{ roomId: string }>();

  useEffect(() => {
    const getRoomDetail = async () => {
      if (!roomId) {
        setInitialLoading(false);
        sessionStorage.clear();
        return;
      }
      try {
        const roomDetail = await roomApi.getRoom(roomId);
        setJoinCode(roomDetail.code);
        setTab("join");
      } catch (err) {
        console.log(err);
        setError("Expired or invalid link");
      } finally {
        setInitialLoading(false);
      }
    };
    getRoomDetail();
  }, [roomId]);

  const saveDisplayName = (roomId: string, name: string) => {
    sessionStorage.setItem(roomId, name);
  };

  const parseJoinCode = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return "";
    const parts = trimmed.split("/").filter(Boolean);
    return parts.length ? parts[parts.length - 1] : trimmed;
  };

  const handleCreate = async () => {
    if (loading || !roomName.trim() || !userName.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const room = await roomApi.createRoom({
        name: roomName.trim(),
        isPublic: false,
      });
      saveDisplayName(room.id, userName.trim());
      navigate(`/lobby/${room.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create room");
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (loading || !userName.trim() || !joinCode.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const code = parseJoinCode(joinCode);
      const room = await roomApi.getRoomByCode(code);
      saveDisplayName(room.id, userName.trim());
      navigate(`/lobby/${room.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to join room");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-4"
        style={{ background: "#08081a" }}
      >
        <Loader2
          size={36}
          className="animate-spin"
          style={{ color: "#9f7aea" }}
        />

        <p className="text-white text-sm">Loading ...</p>
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen"
      style={{ background: "#08081a", fontFamily: "'Inter', sans-serif" }}
    >
      <div className="flex flex-col justify-between w-[46%] p-14 relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-4">
          <div
            className="rounded-2xl p-2.5"
            style={{
              background: "linear-gradient(135deg, #7855f5 0%, #9f7aea 100%)",
            }}
          >
            <Layers size={17} className="text-white" />
          </div>
          <div>
            <h3
              className="text-lg font-bold tracking-tight"
              style={{ color: "#e8e8f4", fontFamily: "'Outfit', sans-serif" }}
            >
              CollabBoard
            </h3>
            <div className="flex items-center gap-2">
              <div
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: "#34d399" }}
              />
              <p
                className="text-[10px] font-medium"
                style={{ color: "#7777a0" }}
              >
                12,480 teams online now
              </p>
            </div>
          </div>
        </div>
        <div className="relative z-10">
          <h1
            className="text-[52px] font-bold tracking-tight mb-5 leading-[1.1]"
            style={{ color: "#e8e8f4", fontFamily: "'Outfit', sans-serif" }}
          >
            <span style={{ color: "#e8e8f4" }}>Think together, </span>
            <br />
            <span
              style={{
                background:
                  "linear-gradient(95deg, #7855f5, #9f7aea 50%, #e879f9)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              build anything
            </span>
          </h1>
          <p
            className="text-base leading-relaxed mb-10"
            style={{ color: "#6666a0", maxWidth: 380 }}
          >
            Real-time collaborative whiteboards for modern teams. Draw, plan,
            and brainstorm — all in one infinite canvas.
          </p>
          <div className="space-y-3.5">
            {[
              {
                icon: Globe,
                label: "Works in any browser — no install needed",
              },
              {
                icon: Users,
                label: "Invite unlimited collaborators instantly",
              },
              {
                icon: Sparkles,
                label: "Live cursors, real-time sync, zero lag",
              },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 mb-4">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: "rgba(120,85,245,0.12)",
                    border: "1px solid rgba(120,85,245,0.2)",
                  }}
                >
                  <Icon size={14} style={{ color: "#9f7aea" }} />
                </div>
                <p className="text-sm font-medium" style={{ color: "#7777a0" }}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex gap-10">
          {[
            ["12k+", "Teams"],
            ["480k+", "Sessions"],
            ["99.9%", "Uptime"],
          ].map(([val, lbl]) => (
            <div key={lbl}>
              <div
                className="text-2xl font-bold"
                style={{ color: "#e8e8f4", fontFamily: "'Outfit', sans-serif" }}
              >
                {val}
              </div>
              <div className="text-xs mt-0.5" style={{ color: "#6666a0" }}>
                {lbl}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        className="flex-1 flex flex-col items-center justify-center px-6 py-12"
        style={{ borderLeft: "1px solid rgba(255,255,255,0.04)" }}
      >
        <div className="w-full max-w-105">
          <div className="mb-7">
            <h3
              className="text-xl font-bold tracking-tight"
              style={{ color: "#e8e8f4", fontFamily: "'Outfit', sans-serif" }}
            >
              Get Started
            </h3>
            <p className="text-sm" style={{ color: "#6666a0" }}>
              Create a room or join an existing one
            </p>
          </div>
          <div className="mb-5">
            <Label
              htmlFor="name"
              className="block text-xs font-semibold mb-2 uppercase tracking-wider"
              style={{ color: "#6666a0" }}
            >
              YOUR NAME
            </Label>
            <Input
              id="name"
              placeholder="e.g. Alex Chen"
              className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all placeholder:opacity-40"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#e8e8f4",
              }}
              onChange={(e) => setUserName(e.target.value)}
            />
          </div>
          <div
            className="rounded-2xl overflow-hidden mb-6"
            style={{
              background: "#0f0f24",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <div
              className="flex p-1.5 gap-1"
              style={{ background: "rgba(255,255,255,0.02)" }}
            >
              {(["create", "join"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="flex-1 py-2 rounded-xl text-sm font-semibold transition-all"
                  style={{
                    background: tab === t ? "#7855f5" : "transparent",
                    color: tab === t ? "#fff" : "#6666a0",
                  }}
                >
                  {t === "create" ? "Create Room" : "Join Room"}
                </button>
              ))}
            </div>
            <div className="p-5">
              <AnimatePresence mode="wait">
                {tab === "create" ? (
                  <motion.div
                    key="create"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-4"
                  >
                    <div>
                      <label
                        className="block text-xs font-semibold mb-2 uppercase tracking-wider"
                        style={{ color: "#6666a0" }}
                      >
                        Room Name
                      </label>
                      <input
                        type="text"
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        placeholder="e.g. Brainstorming Session"
                        onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all placeholder:opacity-40"
                        style={{
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          color: "#e8e8f4",
                          fontFamily: "'Geist Mono', monospace",
                        }}
                      />
                    </div>
                    <button
                      onClick={handleCreate}
                      disabled={loading || !userName.trim() || !roomName.trim()}
                      className="w-full py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-35 disabled:cursor-not-allowed"
                      style={{
                        background: "linear-gradient(135deg, #7855f5, #9f7aea)",
                        color: "#fff",
                      }}
                    >
                      <span className="flex items-center justify-center gap-2">
                        <Plus size={15} />{" "}
                        {loading ? "Creating…" : "Create new room"}
                      </span>
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="join"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-4"
                  >
                    <div>
                      <label
                        className="block text-xs font-semibold mb-2 uppercase tracking-wider"
                        style={{ color: "#6666a0" }}
                      >
                        Room code or link
                      </label>
                      <input
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value)}
                        placeholder="rm-PRD231 or paste link"
                        onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all placeholder:opacity-40"
                        style={{
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          color: "#e8e8f4",
                          fontFamily: "'Geist Mono', monospace",
                        }}
                      />
                    </div>
                    <button
                      onClick={handleJoin}
                      disabled={loading || !userName.trim() || !joinCode.trim()}
                      className="w-full py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-35 disabled:cursor-not-allowed"
                      style={{ background: "#7855f5", color: "#fff" }}
                    >
                      <span className="flex items-center justify-center gap-2">
                        <ChevronRight size={15} />{" "}
                        {loading ? "Joining…" : "Join room"}
                      </span>
                    </button>
                    {error && (
                      <p className="text-sm mt-2" style={{ color: "#f87171" }}>
                        {error}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;

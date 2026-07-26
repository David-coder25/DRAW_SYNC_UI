import {
  ArrowLeft,
  Check,
  Copy,
  Hash,
  Layers,
  Link2,
  Pill,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import Avatar from "../components/Avatar";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { Participant, RoomDetail } from "../types";
import { avatorColors } from "../contants";
import { useNavigate, useParams } from "react-router";
import { roomApi } from "../api";
import { mapApiParticipant, mapApiRoom } from "../types/api";

function LobbyScreen() {
  const [copied, setCopied] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [roomDetail, setRoomDetail] = useState<RoomDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId: string }>();

  const link = `${window.location.origin}/${roomDetail?.id}`;

  const getUserName = (roomId: string): string | null => {
    return sessionStorage.getItem(roomId) ?? null;
  };

  const setParticipantId = (roomId: string, participantId: string) => {
    sessionStorage.setItem(roomId, participantId);
  };

  const onStart = async () => {
    try {
      setLoading(true);
      if (!roomId) {
        setError("Invalid Room");
        return;
      }
      const userName = getUserName(roomId);
      if (!userName) {
        setError("Invalid Required");
        return;
      }
      const join = await roomApi.joinRoom(roomId, {
        userName,
      });
      setParticipantId(roomId, join.participant_id);
    } catch (err) {
      console.log(err);
      setError("Not able to join the room .  Try again !");
    } finally {
      navigate(`/room/${roomDetail?.id}`);
      setLoading(false);
    }
  };

  const onLeave = () => {
    navigate("/");
  };

  const copyLink = () => {
    if (!link) return;
    navigator.clipboard.writeText(link).catch(() => {
      setError("Unable to copy invite link");
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const loadRoom = async () => {
      if (!roomId) {
        setError("Invalid room ID");
        setLoading(false);
        return;
      }
      const payload = sessionStorage.getItem(roomId);
      if (!payload) {
        setError("Enter You Name before enter lobby");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const room = await roomApi.getRoom(roomId);

        setRoomDetail(mapApiRoom(room));
        setParticipants((room.participants ?? []).map(mapApiParticipant));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load room");
      } finally {
        setLoading(false);
      }
    };

    loadRoom();
  }, [roomId]);

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "#08081a" }}
      >
        <p className="text-white">Loading room…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "#08081a" }}
      >
        <div className="rounded-2xl p-8 bg-slate-950 border border-red-500">
          <p className="text-red-400">{error}</p>
          <button
            onClick={() => navigate("/")}
            className="mt-4 px-4 py-2 rounded-lg bg-slate-800 text-white"
          >
            Back home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: "#08081a" }}
    >
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-175 h-175 rounded-full opacity-[0.07]"
          style={{
            background: "radial-gradient(circle, #7855f5, transparent 65%)",
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          background: "#0f0f24",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        {/* Header */}
        <div
          className="px-7 py-6"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{
                    background: "linear-gradient(135deg, #7855f5, #9f7aea)",
                  }}
                >
                  <Layers size={15} className="text-white" />
                </div>
                <h2
                  className="text-base font-bold"
                  style={{
                    color: "#e8e8f4",
                    fontFamily: "'Outfit', sans-serif",
                  }}
                >
                  {roomDetail?.name}
                </h2>
              </div>
              <div className="flex items-center gap-2 ml-10">
                <Hash size={11} style={{ color: "#6666a0" }} />
                <span
                  className="text-xs"
                  style={{
                    color: "#6666a0",
                    fontFamily: "'Geist Mono', monospace",
                  }}
                >
                  {roomDetail?.code}
                </span>
                <Pill color="green">Live</Pill>
              </div>
            </div>
            <button
              onClick={onLeave}
              className="p-1.5 rounded-lg"
              style={{ color: "#6666a0" }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="p-7 space-y-6">
          {/* Participants */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "#6666a0" }}
              >
                Participants ({participants.length})
              </span>
              <Pill color="purple">Lobby open</Pill>
            </div>
            <div className="space-y-2">
              {participants.map((u, i) => (
                <div
                  key={u.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.04)",
                  }}
                >
                  <div className="relative">
                    <Avatar
                      name={u.name}
                      color={avatorColors[i % avatorColors.length]}
                      size="sm"
                    />
                    <div
                      className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
                      style={{ background: "#34d399", borderColor: "#0f0f24" }}
                    />
                  </div>
                  <div className="flex-1">
                    <span
                      className="text-sm font-medium"
                      style={{ color: "#e8e8f4" }}
                    >
                      {u.name}
                    </span>
                    {i === 0 && (
                      <span
                        className="ml-2 text-[10px] px-1.5 py-0.5 rounded"
                        style={{
                          background: "rgba(120,85,245,0.2)",
                          color: "#9f7aea",
                        }}
                      >
                        host
                        {/* you · host */}
                      </span>
                    )}
                  </div>
                  {i === 0 && (
                    <Settings size={13} style={{ color: "#6666a0" }} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Invite link */}
          <div>
            <label
              className="block text-xs font-semibold mb-2 uppercase tracking-wider"
              style={{ color: "#6666a0" }}
            >
              Invite link
            </label>
            <div
              className="flex items-center gap-2 px-4 py-3 rounded-xl"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.05)",
              }}
            >
              <Link2 size={13} style={{ color: "#6666a0" }} />
              <span
                className="flex-1 text-xs truncate"
                style={{
                  color: "#8888b0",
                  fontFamily: "'Geist Mono', monospace",
                }}
              >
                {link}
              </span>
              <button
                onClick={copyLink}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{
                  background: copied
                    ? "rgba(52,211,153,0.15)"
                    : "rgba(255,255,255,0.07)",
                  color: copied ? "#34d399" : "#9090b8",
                  border: `1px solid ${copied ? "rgba(52,211,153,0.3)" : "transparent"}`,
                }}
              >
                {copied ? <Check size={11} /> : <Copy size={11} />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={onLeave}
              className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium transition-all"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.07)",
                color: "#6666a0",
              }}
            >
              <ArrowLeft size={14} /> Back
            </button>
            <button
              onClick={onStart}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all shadow-lg"
              style={{
                background: "linear-gradient(135deg, #7855f5, #9f7aea)",
                color: "#fff",
                boxShadow: "0 8px 32px rgba(120,85,245,0.35)",
              }}
            >
              <Sparkles size={15} /> Start collaborating
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default LobbyScreen;

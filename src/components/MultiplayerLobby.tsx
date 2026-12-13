import { useState } from "react";
import type { MultiplayerGameState, QuizConfig } from "../types";
import { TRIVIA_CATEGORIES, QUIZ_LIMITS } from "../types";

interface MultiplayerLobbyProps {
  gameState: MultiplayerGameState;
  roomId: string;
  myId: string;
  isHost: boolean;
  isReconnecting: boolean;
  quizConfig: QuizConfig;
  isFetchingQuestions: boolean;
  error: string | null;
  onChangeConfig: (updater: (prev: QuizConfig) => QuizConfig) => void;
  onStartGame: () => void;
  onLeave: () => void;
}

export default function MultiplayerLobby({
  gameState,
  roomId,
  myId,
  isHost,
  isReconnecting,
  quizConfig,
  isFetchingQuestions,
  error,
  onChangeConfig,
  onStartGame,
  onLeave,
}: MultiplayerLobbyProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-[560px] mx-auto">
      <div className="card mb-4 text-center p-8">
        <p className="label mb-3">Room Code</p>
        <div className="room-code">{roomId}</div>
        <div className="mt-3 flex flex-col items-center gap-2">
          <p className="text-sm text-[var(--color-text-dim)]">
            Share this code with friends to join
          </p>
          <button
            type="button"
            onClick={handleCopyCode}
            className="btn-secondary !py-1.5 !px-3.5 !text-xs"
          >
            {copied ? "Copied!" : "Copy Code"}
          </button>
        </div>
      </div>

      <div className="card mb-4">
        <div className="flex justify-between items-center mb-4">
          <p className="label">Players ({gameState.players.length})</p>
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{
                background: isReconnecting
                  ? "var(--color-gold)"
                  : "var(--color-green)",
                boxShadow: isReconnecting
                  ? "0 0 8px var(--color-gold)"
                  : "0 0 8px var(--color-green)",
              }}
            />
            <span
              className="font-mono text-[0.7rem]"
              style={{
                color: isReconnecting
                  ? "var(--color-gold)"
                  : "var(--color-green)",
              }}
            >
              {isReconnecting ? "RECONNECTING..." : "LIVE"}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {gameState.players.map((player) => (
            <div
              key={player.id}
              className="player-chip"
              style={{
                ...(player.id === myId
                  ? {
                      borderColor: "var(--color-gold)",
                      color: "var(--color-gold)",
                    }
                  : {}),
                opacity: player.connected ? 1 : 0.5,
              }}
            >
              {player.isHost && <span className="text-xs">👑</span>}
              <span>{player.name}</span>
              {player.id === myId && (
                <span className="font-mono text-[0.6rem] text-[var(--color-text-dim)]">
                  (you)
                </span>
              )}
              {!player.connected && (
                <span className="font-mono text-[0.6rem] text-[var(--color-text-dim)]">
                  (away)
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {isHost && (
        <div className="card mb-4">
          <p className="label mb-4">Quiz Settings</p>
          <div className="flex flex-col gap-3">
            <div>
              <label className="label block mb-1.5 !text-[0.65rem]">
                Questions: {quizConfig.amount}
              </label>
              <input
                type="range"
                className="slider w-full h-1.5 rounded-full appearance-none cursor-pointer bg-[var(--color-border)]"
                min={QUIZ_LIMITS.MIN_QUESTIONS}
                max={Math.min(30, QUIZ_LIMITS.MAX_QUESTIONS)}
                value={quizConfig.amount}
                onChange={(e) =>
                  onChangeConfig((c) => ({
                    ...c,
                    amount: parseInt(e.target.value, 10),
                  }))
                }
              />
            </div>
            <div>
              <label className="label block mb-1.5 !text-[0.65rem]">
                Category
              </label>
              <select
                className="input-field"
                value={quizConfig.category ?? ""}
                onChange={(e) =>
                  onChangeConfig((c) => ({
                    ...c,
                    category: e.target.value
                      ? parseInt(e.target.value, 10)
                      : undefined,
                  }))
                }
              >
                <option value="">Any Category</option>
                {TRIVIA_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="label block mb-1.5 !text-[0.65rem]">
                  Difficulty
                </label>
                <select
                  className="input-field"
                  value={quizConfig.difficulty ?? ""}
                  onChange={(e) =>
                    onChangeConfig((c) => ({
                      ...c,
                      difficulty:
                        (e.target.value as QuizConfig["difficulty"]) ||
                        undefined,
                    }))
                  }
                >
                  <option value="">Any</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="label block mb-1.5 !text-[0.65rem]">
                  Type
                </label>
                <select
                  className="input-field"
                  value={quizConfig.type ?? ""}
                  onChange={(e) =>
                    onChangeConfig((c) => ({
                      ...c,
                      type:
                        (e.target.value as QuizConfig["type"]) || undefined,
                    }))
                  }
                >
                  <option value="">Any</option>
                  <option value="multiple">Multiple Choice</option>
                  <option value="boolean">True / False</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-[var(--color-red-dim)] border border-[var(--color-red)]">
          <p className="font-mono text-xs text-[var(--color-red)]">{error}</p>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onLeave} className="btn-secondary">
          Leave
        </button>
        {isHost ? (
          <button
            onClick={onStartGame}
            disabled={isFetchingQuestions || isReconnecting}
            className="btn-primary flex-1 text-center"
          >
            {isFetchingQuestions ? (
              <span className="flex items-center justify-center gap-3">
                <span className="spinner-sm" />
                LOADING...
              </span>
            ) : (
              "START GAME"
            )}
          </button>
        ) : (
          <p className="text-sm text-[var(--color-text-dim)] flex items-center">
            Waiting for host to start...
          </p>
        )}
      </div>
    </div>
  );
}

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
    <div className="page-medium stack">
      <div className="card card--hero stack" style={{ "--gap": "0.75rem" } as React.CSSProperties}>
        <p className="label">Room Code</p>
        <div className="room-code">{roomId}</div>
        <p className="muted">Share this code with friends to join</p>
        <div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="btn-secondary btn-sm"
          >
            {copied ? "Copied!" : "Copy Code"}
          </button>
        </div>
      </div>

      <div className="card stack">
        <div className="row-between">
          <p className="label">Players ({gameState.players.length})</p>
          <div
            className="status-indicator"
            data-state={isReconnecting ? "reconnecting" : "live"}
          >
            <span className="status-dot" />
            <span>{isReconnecting ? "RECONNECTING..." : "LIVE"}</span>
          </div>
        </div>
        <div className="row row-wrap" style={{ "--gap": "0.5rem" } as React.CSSProperties}>
          {gameState.players.map((player) => (
            <div
              key={player.id}
              className="player-chip"
              data-me={player.id === myId}
              data-connected={player.connected}
            >
              {player.isHost && <span>👑</span>}
              <span>{player.name}</span>
              {player.id === myId && <span className="mono-meta">(you)</span>}
              {!player.connected && <span className="mono-meta">(away)</span>}
            </div>
          ))}
        </div>
      </div>

      {isHost && (
        <div className="card stack">
          <p className="label">Quiz Settings</p>
          <div className="stack" style={{ "--gap": "0.85rem" } as React.CSSProperties}>
            <div>
              <label className="label field-label">
                Questions: {quizConfig.amount}
              </label>
              <input
                type="range"
                className="slider"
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
              <label className="label field-label">Category</label>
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
            <div className="row">
              <div className="flex-1">
                <label className="label field-label">Difficulty</label>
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
                <label className="label field-label">Type</label>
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
        <div className="alert-error">
          <p>{error}</p>
        </div>
      )}

      <div className="row">
        <button onClick={onLeave} className="btn-secondary">
          Leave
        </button>
        {isHost ? (
          <button
            onClick={onStartGame}
            disabled={isFetchingQuestions || isReconnecting}
            className="btn-primary flex-1"
          >
            {isFetchingQuestions ? (
              <>
                <span className="spinner-sm" />
                LOADING...
              </>
            ) : (
              "START GAME"
            )}
          </button>
        ) : (
          <p className="muted">Waiting for host to start...</p>
        )}
      </div>
    </div>
  );
}

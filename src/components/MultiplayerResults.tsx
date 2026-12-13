import type { Player } from "../types";

interface MultiplayerResultsProps {
  roomId: string;
  myId: string;
  isHost: boolean;
  isReconnecting: boolean;
  sortedPlayers: Player[];
  onPlayAgain: () => void;
  onLeave: () => void;
}

export default function MultiplayerResults({
  roomId,
  myId,
  isHost,
  isReconnecting,
  sortedPlayers,
  onPlayAgain,
  onLeave,
}: MultiplayerResultsProps) {
  return (
    <div className="max-w-[560px] mx-auto">
      <div className="card text-center p-10 mb-4">
        <div className="text-5xl mb-4">🏆</div>
        <h2
          className="text-5xl tracking-[0.04em] mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          GAME OVER!
        </h2>
        <p className="text-[var(--color-text-dim)]">
          Room:{" "}
          <span className="font-mono text-[var(--color-gold)]">{roomId}</span>
        </p>
      </div>

      <div className="card mb-4">
        <p className="label mb-4">Final Standings</p>
        <div className="flex flex-col gap-2">
          {sortedPlayers.map((player, rank) => (
            <div
              key={player.id}
              className="flex items-center gap-4 px-4 py-3 rounded-lg"
              style={{
                background:
                  rank === 0
                    ? "var(--color-gold-dim)"
                    : "var(--color-surface-2)",
                border: `1px solid ${rank === 0 ? "var(--color-gold)" : "var(--color-border)"}`,
              }}
            >
              <span
                className="font-mono text-base w-6"
                style={{
                  color:
                    rank === 0 ? "var(--color-gold)" : "var(--color-text-dim)",
                }}
              >
                {rank === 0
                  ? "🥇"
                  : rank === 1
                    ? "🥈"
                    : rank === 2
                      ? "🥉"
                      : `#${rank + 1}`}
              </span>
              <span
                className="flex-1 font-semibold"
                style={{
                  color:
                    player.id === myId
                      ? "var(--color-gold)"
                      : "var(--color-text)",
                }}
              >
                {player.name} {player.id === myId && "(you)"}
              </span>
              <span className="score-display text-lg">{player.score}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onLeave} className="btn-secondary flex-1">
          Leave Room
        </button>
        {isHost ? (
          <button
            onClick={onPlayAgain}
            disabled={isReconnecting}
            className="btn-primary flex-1"
          >
            PLAY AGAIN
          </button>
        ) : (
          <p className="flex items-center font-mono text-xs text-[var(--color-text-dim)] tracking-[0.08em]">
            WAITING FOR HOST...
          </p>
        )}
      </div>
    </div>
  );
}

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
    <div className="page-medium stack">
      <div className="card card--hero stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
        <div className="hero-icon">🏆</div>
        <h2 className="display-title display-title--lg">GAME OVER!</h2>
        <p className="muted">
          Room: <span className="mono-accent">{roomId}</span>
        </p>
      </div>

      <div className="card stack">
        <p className="label">Final Standings</p>
        <div className="stack" style={{ "--gap": "0.5rem" } as React.CSSProperties}>
          {sortedPlayers.map((player, rank) => (
            <div
              key={player.id}
              className="standing-row"
              data-leader={rank === 0}
              data-me={player.id === myId}
            >
              <span className="standing-rank">
                {rank === 0
                  ? "🥇"
                  : rank === 1
                    ? "🥈"
                    : rank === 2
                      ? "🥉"
                      : `#${rank + 1}`}
              </span>
              <span className="standing-name">
                {player.name} {player.id === myId && "(you)"}
              </span>
              <span className="score-display">{player.score}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="row">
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
          <p className="mono-meta">WAITING FOR HOST...</p>
        )}
      </div>
    </div>
  );
}

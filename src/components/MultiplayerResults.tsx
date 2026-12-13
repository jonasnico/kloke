import type { Player } from "../types";
import {
  formatOrdinal,
  getResultsHeadline,
  rankPlayers,
} from "../utils/rankings";
import { KlokeMarkIcon, TrophyIcon } from "./Icons";

interface MultiplayerResultsProps {
  roomId: string;
  myId: string;
  isHost: boolean;
  isReconnecting: boolean;
  players: Player[];
  totalQuestions: number;
  onPlayAgain: () => void;
  onLeave: () => void;
}

export default function MultiplayerResults({
  roomId,
  myId,
  isHost,
  isReconnecting,
  players,
  totalQuestions,
  onPlayAgain,
  onLeave,
}: MultiplayerResultsProps) {
  const ranked = rankPlayers(players);
  const headline = getResultsHeadline(ranked, totalQuestions);
  const podiumEntries = ranked.slice(0, 3);

  return (
    <div className="page-medium stack">
      <div className="card card--hero stack stack--md">
        <div className="hero-emblem">
          {headline.isTie || !headline.hasWinner ? (
            <KlokeMarkIcon size={30} />
          ) : (
            <TrophyIcon size={30} />
          )}
        </div>
        <h1 className="display-title display-title--lg">{headline.title}</h1>
        <p className="muted">{headline.subtitle}</p>
        <p className="mono-meta">
          ROOM <span className="mono-accent">{roomId}</span>
        </p>
      </div>

      {podiumEntries.length >= 2 && (
        <div className="podium">
          {podiumEntries.map(({ player, rank, isTied, isLeader }) => (
            <div
              key={player.id}
              className="podium-slot"
              data-leader={isLeader}
            >
              <span className="rank-badge" data-leader={isLeader}>
                {isTied ? `TIE ${formatOrdinal(rank)}` : formatOrdinal(rank)}
              </span>
              <span className="podium-name">
                {player.name}
                {player.id === myId && " (you)"}
              </span>
              <span className="score-display">
                {player.score}
                <span className="score-total">/{totalQuestions}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="card stack">
        <p className="label">Final Standings</p>
        <div className="stack stack--xs">
          {ranked.map(({ player, rank, isTied, isLeader }) => (
            <div
              key={player.id}
              className="standing-row"
              data-leader={isLeader}
              data-me={player.id === myId}
            >
              <span className="rank-badge" data-leader={isLeader}>
                {formatOrdinal(rank)}
              </span>
              <span className="standing-name">
                {player.name} {player.id === myId && "(you)"}
              </span>
              {isTied && <span className="tie-badge">TIE</span>}
              <span className="score-display">
                {player.score}
                <span className="score-total">/{totalQuestions}</span>
              </span>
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
          <p className="mono-meta">WAITING FOR HOST…</p>
        )}
      </div>
    </div>
  );
}

import { useEffect } from "react";
import type { MultiplayerGameState, Player } from "../types";
import { BUTTON_STYLES, getDifficultyClass } from "../utils/styles";
import { rankPlayers } from "../utils/rankings";
import { CheckIcon, XIcon } from "./Icons";

interface MultiplayerGameProps {
  gameState: MultiplayerGameState;
  myId: string;
  me: Player | undefined;
  isHost: boolean;
  isReconnecting: boolean;
  onAnswer: (answer: string) => void;
  onNextQuestion: () => void;
}

export default function MultiplayerGame({
  gameState,
  myId,
  me,
  isHost,
  isReconnecting,
  onAnswer,
  onNextQuestion,
}: MultiplayerGameProps) {
  const currentQuestion = gameState.questions[gameState.currentQuestionIndex];
  const options = gameState.shuffledOptions[gameState.currentQuestionIndex] ?? [];
  const myAnswer = gameState.answers[myId];
  const hasAnswered = !!myAnswer;
  const isRevealed = gameState.phase === "answer_revealed";

  useEffect(() => {
    if (!currentQuestion || isReconnecting) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!hasAnswered && !isRevealed) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx >= 0 && idx < options.length) {
          e.preventDefault();
          onAnswer(options[idx]);
        }
      } else if (isHost && isRevealed && e.key === "Enter") {
        e.preventDefault();
        onNextQuestion();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentQuestion,
    options,
    hasAnswered,
    isRevealed,
    isHost,
    isReconnecting,
    onAnswer,
    onNextQuestion,
  ]);

  if (!currentQuestion || options.length === 0) return null;

  const answeredCount = gameState.players.filter(
    (p) => p.answeredCurrentQuestion
  ).length;
  const remainingCount = gameState.players.length - answeredCount;
  const progressScale =
    (gameState.currentQuestionIndex + 1) / gameState.questions.length;
  const rankedPlayers = rankPlayers(gameState.players);
  const myCorrect = isRevealed && myAnswer === gameState.correctAnswer;

  const getOptionClass = (option: string): string => {
    if (!isRevealed) {
      if (!hasAnswered) return BUTTON_STYLES.DEFAULT;
      return option === myAnswer ? BUTTON_STYLES.DEFAULT : BUTTON_STYLES.DISABLED;
    }
    if (option === gameState.correctAnswer) return BUTTON_STYLES.CORRECT;
    if (option === myAnswer) return BUTTON_STYLES.INCORRECT;
    return BUTTON_STYLES.DISABLED;
  };

  return (
    <div className="page-wide stack">
      {isReconnecting && (
        <div className="alert-warning" role="status">
          <span className="spinner-sm" />
          <p>Reconnecting to room…</p>
        </div>
      )}

      <div className="card stack">
        <div className="row-between">
          <div className="stack" style={{ "--gap": "0.2rem" } as React.CSSProperties}>
            <p className="label">
              Question {gameState.currentQuestionIndex + 1}/
              {gameState.questions.length}
            </p>
            <p className="mono-meta">
              {answeredCount}/{gameState.players.length} answered
            </p>
          </div>
          <div className="row" style={{ "--gap": "1rem" } as React.CSSProperties}>
            <div className="text-right">
              <p className="label">My Score</p>
              <p
                key={me?.score ?? 0}
                className={`score-display ${(me?.score ?? 0) > 0 ? "score-pop" : ""}`}
              >
                {me?.score ?? 0}
              </p>
            </div>
            {!isRevealed && (
              <div
                className="timer-ring"
                data-urgent={gameState.timeLeft <= 5}
              >
                <svg viewBox="0 0 40 40" className="timer-svg" aria-hidden="true">
                  <circle cx="20" cy="20" r="17" className="timer-track" />
                  <circle
                    cx="20"
                    cy="20"
                    r="17"
                    className="timer-progress"
                    strokeDasharray={`${2 * Math.PI * 17}`}
                    strokeDashoffset={`${2 * Math.PI * 17 * (1 - gameState.timeLeft / 20)}`}
                  />
                </svg>
                <span className="timer-value">{gameState.timeLeft}</span>
              </div>
            )}
          </div>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ transform: `scaleX(${progressScale})` }}
          />
        </div>
      </div>

      <div className="card stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
        <div className="row row-wrap">
          <span className={`badge ${getDifficultyClass(currentQuestion.difficulty)}`}>
            {currentQuestion.difficulty}
          </span>
          <span className="mono-meta">{currentQuestion.category}</span>
        </div>

        <h1 className="question-text">{currentQuestion.question}</h1>

        <div className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
          {options.map((option, idx) => (
            <button
              key={option}
              onClick={() => !hasAnswered && !isRevealed && onAnswer(option)}
              disabled={hasAnswered || isRevealed || isReconnecting}
              className={getOptionClass(option)}
              data-locked={
                !isRevealed && hasAnswered && option === myAnswer
                  ? "true"
                  : undefined
              }
            >
              <span className="answer-option-main">
                <span className="answer-keycap">{idx + 1}</span>
                <span>{option}</span>
              </span>
              {!isRevealed && hasAnswered && option === myAnswer && (
                <span className="answer-tag answer-tag--gold">LOCKED IN</span>
              )}
              {isRevealed && option === gameState.correctAnswer && (
                <span className="answer-tag">
                  <CheckIcon size={14} />
                  CORRECT
                </span>
              )}
              {isRevealed &&
                option === myAnswer &&
                option !== gameState.correctAnswer && (
                  <span className="answer-tag">
                    <XIcon size={14} />
                    YOUR PICK
                  </span>
                )}
            </button>
          ))}
        </div>

        {!isRevealed && hasAnswered && (
          <div className="answer-status" data-tone="waiting" role="status">
            <span>
              Answer locked in — waiting for {remainingCount}{" "}
              {remainingCount === 1 ? "player" : "players"}…
            </span>
          </div>
        )}

        {isRevealed && (
          <div
            className="answer-status"
            data-tone={myCorrect ? "correct" : "wrong"}
            role="status"
          >
            {myCorrect ? <CheckIcon size={16} /> : <XIcon size={16} />}
            <span>
              {myCorrect ? (
                "Correct! +1"
              ) : !myAnswer ? (
                <>
                  Time's up —{" "}
                  <span className="answer-status-detail">
                    Answer: {gameState.correctAnswer}
                  </span>
                </>
              ) : (
                <>
                  Missed —{" "}
                  <span className="answer-status-detail">
                    Answer: {gameState.correctAnswer}
                  </span>
                </>
              )}
            </span>
          </div>
        )}
      </div>

      {isRevealed && (
        <div className="card stack">
          <p className="label">Scores</p>
          <div className="stack" style={{ "--gap": "0.4rem" } as React.CSSProperties}>
            {rankedPlayers.map(({ player, rank, isTied }) => {
              const gotItRight =
                gameState.answers[player.id] === gameState.correctAnswer;
              return (
                <div
                  key={player.id}
                  className="score-row"
                  data-me={player.id === myId}
                >
                  <span className="score-rank">
                    {isTied ? `T${rank}` : `#${rank}`}
                  </span>
                  <span className="score-name">{player.name}</span>
                  {gotItRight && <span className="delta-badge">+1</span>}
                  <span className="score-display">{player.score}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isHost && isRevealed && (
        <div className="row-end">
          <button
            onClick={onNextQuestion}
            disabled={isReconnecting}
            className="btn-primary"
          >
            {gameState.currentQuestionIndex >= gameState.questions.length - 1
              ? "SEE RESULTS"
              : "NEXT QUESTION →"}
          </button>
        </div>
      )}

      {!isHost && isRevealed && (
        <p className="mono-meta text-center">WAITING FOR HOST…</p>
      )}
    </div>
  );
}

import type { MultiplayerGameState, Player } from "../types";
import { BUTTON_STYLES, getDifficultyClass } from "../utils/styles";

interface MultiplayerGameProps {
  gameState: MultiplayerGameState;
  myId: string;
  me: Player | undefined;
  isHost: boolean;
  isReconnecting: boolean;
  sortedPlayers: Player[];
  onAnswer: (answer: string) => void;
  onNextQuestion: () => void;
}

export default function MultiplayerGame({
  gameState,
  myId,
  me,
  isHost,
  isReconnecting,
  sortedPlayers,
  onAnswer,
  onNextQuestion,
}: MultiplayerGameProps) {
  const currentQuestion = gameState.questions[gameState.currentQuestionIndex];
  const options = gameState.shuffledOptions[gameState.currentQuestionIndex];
  if (!currentQuestion || !options) return null;

  const myAnswer = gameState.answers[myId];
  const hasAnswered = !!myAnswer;
  const isRevealed = gameState.phase === "answer_revealed";
  const answeredCount = gameState.players.filter(
    (p) => p.answeredCurrentQuestion
  ).length;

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
        <div className="alert-warning">
          <span className="spinner-sm" />
          <p>Reconnecting to room...</p>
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
              <p className="score-display">{me?.score ?? 0}</p>
            </div>
            {!isRevealed && (
              <div
                className="timer-ring"
                data-urgent={gameState.timeLeft <= 5}
              >
                <svg viewBox="0 0 40 40" className="timer-svg">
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
            style={{
              width: `${((gameState.currentQuestionIndex + 1) / gameState.questions.length) * 100}%`,
            }}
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

        <h3 className="question-text">{currentQuestion.question}</h3>

        <div className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
          {options.map((option) => (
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
              {option}
              {!isRevealed && hasAnswered && option === myAnswer && (
                <span className="answer-tag answer-tag--gold">LOCKED IN</span>
              )}
              {isRevealed && option === gameState.correctAnswer && (
                <span className="answer-tag">✓ CORRECT</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {isRevealed && (
        <div className="card stack">
          <p className="label">Scores</p>
          <div className="stack" style={{ "--gap": "0.4rem" } as React.CSSProperties}>
            {sortedPlayers.map((player, rank) => (
              <div
                key={player.id}
                className="score-row"
                data-me={player.id === myId}
              >
                <span className="score-rank">#{rank + 1}</span>
                <span className="score-name">{player.name}</span>
                <span className="score-display">{player.score}</span>
              </div>
            ))}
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
        <p className="mono-meta text-center">WAITING FOR HOST...</p>
      )}
    </div>
  );
}

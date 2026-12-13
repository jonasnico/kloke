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
    <div className="max-w-[640px] mx-auto">
      {isReconnecting && (
        <div className="mb-4 px-4 py-2.5 rounded-lg bg-[var(--color-gold-dim)] border border-[var(--color-gold)] flex items-center gap-2.5">
          <span className="spinner-sm text-[var(--color-gold)]" />
          <p className="font-mono text-xs text-[var(--color-gold)]">
            Reconnecting to room...
          </p>
        </div>
      )}

      <div className="card mb-4">
        <div className="flex justify-between items-center mb-3">
          <div>
            <p className="label">
              Question {gameState.currentQuestionIndex + 1}/
              {gameState.questions.length}
            </p>
            <p className="font-mono text-[0.7rem] text-[var(--color-text-dim)] mt-0.5">
              {answeredCount}/{gameState.players.length} answered
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="label">My Score</p>
              <p className="score-display text-xl">{me?.score ?? 0}</p>
            </div>
            {!isRevealed && (
              <div className="relative w-10 h-10">
                <svg
                  viewBox="0 0 40 40"
                  className="w-10 h-10 -rotate-90"
                >
                  <circle
                    cx="20"
                    cy="20"
                    r="17"
                    fill="none"
                    stroke="var(--color-border)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="20"
                    cy="20"
                    r="17"
                    fill="none"
                    stroke={
                      gameState.timeLeft <= 5
                        ? "var(--color-red)"
                        : "var(--color-gold)"
                    }
                    strokeWidth="3"
                    strokeDasharray={`${2 * Math.PI * 17}`}
                    strokeDashoffset={`${2 * Math.PI * 17 * (1 - gameState.timeLeft / 20)}`}
                    style={{ transition: "stroke-dashoffset 1s linear" }}
                  />
                </svg>
                <span
                  className="absolute inset-0 flex items-center justify-center font-mono text-xs"
                  style={{
                    color:
                      gameState.timeLeft <= 5
                        ? "var(--color-red)"
                        : "var(--color-gold)",
                  }}
                >
                  {gameState.timeLeft}
                </span>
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

      <div className="card mb-4">
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <span
            className={`${getDifficultyClass(currentQuestion.difficulty)} px-3 py-1 rounded-full font-mono text-[0.65rem] tracking-[0.1em] uppercase`}
          >
            {currentQuestion.difficulty}
          </span>
          <span className="font-mono text-[0.65rem] text-[var(--color-text-dim)]">
            {currentQuestion.category}
          </span>
        </div>

        <h3 className="text-lg font-semibold leading-relaxed mb-6">
          {currentQuestion.question}
        </h3>

        <div className="flex flex-col gap-2.5">
          {options.map((option) => (
            <button
              key={option}
              onClick={() => !hasAnswered && !isRevealed && onAnswer(option)}
              disabled={hasAnswered || isRevealed || isReconnecting}
              className={getOptionClass(option)}
              style={
                !isRevealed && hasAnswered && option === myAnswer
                  ? {
                      borderColor: "var(--color-gold)",
                      background: "var(--color-gold-dim)",
                    }
                  : undefined
              }
            >
              {option}
              {!isRevealed && hasAnswered && option === myAnswer && (
                <span className="font-mono text-[0.65rem] ml-2 text-[var(--color-gold)]">
                  LOCKED IN
                </span>
              )}
              {isRevealed && option === gameState.correctAnswer && (
                <span className="font-mono text-[0.65rem] ml-2">
                  ✓ CORRECT
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {isRevealed && (
        <div className="card mb-4">
          <p className="label mb-3">Scores</p>
          <div className="flex flex-col gap-1.5">
            {sortedPlayers.map((player, rank) => (
              <div
                key={player.id}
                className="flex items-center gap-3 px-3 py-2 rounded-lg"
                style={{
                  background:
                    player.id === myId ? "var(--color-gold-dim)" : "transparent",
                  border: `1px solid ${player.id === myId ? "var(--color-gold)" : "transparent"}`,
                }}
              >
                <span className="font-mono text-[0.7rem] text-[var(--color-text-dim)] w-5">
                  #{rank + 1}
                </span>
                <span
                  className="flex-1 text-sm"
                  style={{
                    color:
                      player.id === myId
                        ? "var(--color-gold)"
                        : "var(--color-text)",
                  }}
                >
                  {player.name}
                </span>
                <span className="score-display text-base">{player.score}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {isHost && isRevealed && (
        <div className="flex justify-end">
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
        <p className="text-center font-mono text-xs text-[var(--color-text-dim)] tracking-[0.08em]">
          WAITING FOR HOST...
        </p>
      )}
    </div>
  );
}

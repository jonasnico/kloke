import { useState, useEffect } from "react";
import type { TriviaQuestion, QuizState } from "../types";
import { STORAGE_KEYS } from "../types";
import { getDifficultyClass } from "../utils/styles";

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");

interface QuizReviewData {
  questions: TriviaQuestion[];
  quizState: QuizState;
  shuffledOptions: string[][];
}

export default function QuizReview() {
  const [reviewData, setReviewData] = useState<QuizReviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEYS.QUIZ_REVIEW_DATA);
      if (!raw) {
        setHasError(true);
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed.questions || !parsed.quizState || parsed.questions.length === 0) {
        setHasError(true);
        return;
      }
      setReviewData(parsed);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const redirectToHome = () => {
    sessionStorage.removeItem(STORAGE_KEYS.TRIVIA_QUESTIONS);
    sessionStorage.removeItem(STORAGE_KEYS.QUIZ_CONFIG);
    sessionStorage.removeItem(STORAGE_KEYS.QUIZ_REVIEW_DATA);
    window.location.href = `${BASE_URL}/`;
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
        <div className="spinner" />
        <p className="font-mono text-xs text-[var(--color-text-dim)] tracking-[0.1em]">
          LOADING REVIEW...
        </p>
      </div>
    );
  }

  if (hasError || !reviewData) {
    return (
      <div className="text-center py-16 px-4">
        <div className="text-5xl mb-4">⚠️</div>
        <h3
          className="text-3xl tracking-[0.04em] mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          NO QUIZ DATA
        </h3>
        <p className="text-[var(--color-text-dim)] mb-8">
          Complete a quiz first to see the review.
        </p>
        <button onClick={redirectToHome} className="btn-primary">
          START NEW QUIZ
        </button>
      </div>
    );
  }

  const { questions, quizState, shuffledOptions } = reviewData;

  return (
    <div className="max-w-[680px] mx-auto">
      <div className="card mb-6">
        <div className="flex justify-between items-start mb-5">
          <div>
            <p className="label mb-1.5">Review</p>
            <h2
              className="text-3xl tracking-[0.04em] m-0"
              style={{ fontFamily: "var(--font-display)" }}
            >
              QUIZ ANSWERS
            </h2>
          </div>
          <div className="text-right">
            <p className="label">Final Score</p>
            <p className="score-display text-2xl font-bold">
              {quizState.score}/{quizState.userAnswers.length}
            </p>
          </div>
        </div>
        <div className="flex gap-3 flex-wrap">
          <a href={`${BASE_URL}/quiz`} className="btn-secondary">
            ← Back to Results
          </a>
          <button onClick={redirectToHome} className="btn-primary">
            PLAY AGAIN
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {questions.map((question, index) => {
          const userAnswer = quizState.userAnswers[index];
          const isCorrect = userAnswer === question.correct_answer;
          const options = shuffledOptions[index];

          return (
            <div key={index} className="card">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                    <span className="font-mono text-xs text-[var(--color-text-dim)]">
                      Q{index + 1}
                    </span>
                    <span
                      className={`${getDifficultyClass(question.difficulty)} px-2.5 py-0.5 rounded-full font-mono text-[0.6rem] tracking-[0.1em] uppercase`}
                    >
                      {question.difficulty}
                    </span>
                    <span className="font-mono text-[0.65rem] text-[var(--color-text-dim)]">
                      {question.category}
                    </span>
                  </div>
                  <p className="font-semibold leading-relaxed">
                    {question.question}
                  </p>
                </div>
                <div className="ml-4 shrink-0">
                  {isCorrect ? (
                    <span className="font-mono font-bold text-lg text-[var(--color-green)]">
                      ✓
                    </span>
                  ) : (
                    <span className="font-mono font-bold text-lg text-[var(--color-red)]">
                      ✗
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {options.map((option) => {
                  const isCorrectOption = option === question.correct_answer;
                  const isUserWrongAnswer = option === userAnswer && !isCorrect;

                  return (
                    <div
                      key={option}
                      className="py-3 px-4 rounded-lg text-sm flex justify-between items-center border"
                      style={
                        isCorrectOption
                          ? {
                              background: "var(--color-green-dim)",
                              borderColor: "var(--color-green)",
                              color: "var(--color-green)",
                            }
                          : isUserWrongAnswer
                            ? {
                                background: "var(--color-red-dim)",
                                borderColor: "var(--color-red)",
                                color: "var(--color-red)",
                              }
                            : {
                                background: "transparent",
                                borderColor: "var(--color-border)",
                                color: "var(--color-text-dim)",
                              }
                      }
                    >
                      <span>{option}</span>
                      {isCorrectOption && (
                        <span className="font-mono text-[0.65rem] tracking-[0.08em]">
                          CORRECT
                        </span>
                      )}
                      {isUserWrongAnswer && (
                        <span className="font-mono text-[0.65rem] tracking-[0.08em]">
                          YOUR ANSWER
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card mt-6 text-center">
        <button onClick={redirectToHome} className="btn-primary">
          START NEW QUIZ
        </button>
      </div>
    </div>
  );
}

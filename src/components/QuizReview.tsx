import { useState, useEffect } from "react";
import type { TriviaQuestion, QuizState } from "../types";
import { STORAGE_KEYS } from "../types";
import { getDifficultyClass } from "../utils/styles";
import { AlertIcon, CheckIcon, XIcon } from "./Icons";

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
      <div className="status-screen">
        <div className="spinner" />
        <p className="mono-meta">LOADING REVIEW…</p>
      </div>
    );
  }

  if (hasError || !reviewData) {
    return (
      <div className="status-screen">
        <div className="hero-emblem" data-tone="error">
          <AlertIcon size={28} />
        </div>
        <h1 className="display-title">NO QUIZ DATA</h1>
        <p className="muted">Complete a quiz first to see the review.</p>
        <button onClick={redirectToHome} className="btn-primary">
          START NEW QUIZ
        </button>
      </div>
    );
  }

  const { questions, quizState, shuffledOptions } = reviewData;

  return (
    <div className="page-review stack" style={{ "--gap": "1.5rem" } as React.CSSProperties}>
      <div className="card stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
        <div className="row-start">
          <h1 className="display-title">QUIZ ANSWERS</h1>
          <div className="text-right">
            <p className="label">Final Score</p>
            <p className="score-display score-display--lg">
              {quizState.score}/{quizState.userAnswers.length}
            </p>
          </div>
        </div>
        <div className="row row-wrap">
          <a href={`${BASE_URL}/quiz`} className="btn-secondary">
            ← Back to Results
          </a>
          <button onClick={redirectToHome} className="btn-primary">
            PLAY AGAIN
          </button>
        </div>
      </div>

      <div className="stack">
        {questions.map((question, index) => {
          const userAnswer = quizState.userAnswers[index];
          const isCorrect = userAnswer === question.correct_answer;
          const options = shuffledOptions[index];

          return (
            <div key={index} id={`q-${index + 1}`} className="card stack">
              <div className="row-start">
                <div className="flex-1 stack" style={{ "--gap": "0.5rem" } as React.CSSProperties}>
                  <div className="row row-wrap">
                    <span className="mono-meta">Q{index + 1}</span>
                    <span className={`badge ${getDifficultyClass(question.difficulty)}`}>
                      {question.difficulty}
                    </span>
                    <span className="mono-meta">{question.category}</span>
                  </div>
                  <p className="question-text">{question.question}</p>
                </div>
                <span className="review-mark" data-correct={isCorrect}>
                  {isCorrect ? <CheckIcon size={15} /> : <XIcon size={15} />}
                </span>
              </div>

              <div className="stack" style={{ "--gap": "0.5rem" } as React.CSSProperties}>
                {options.map((option) => {
                  const isCorrectOption = option === question.correct_answer;
                  const isUserWrongAnswer = option === userAnswer && !isCorrect;
                  const state = isCorrectOption
                    ? "correct"
                    : isUserWrongAnswer
                      ? "wrong"
                      : undefined;

                  return (
                    <div key={option} className="review-option" data-state={state}>
                      <span>{option}</span>
                      {isCorrectOption && (
                        <span className="answer-tag">CORRECT</span>
                      )}
                      {isUserWrongAnswer && (
                        <span className="answer-tag">YOUR ANSWER</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card text-center">
        <button onClick={redirectToHome} className="btn-primary">
          START NEW QUIZ
        </button>
      </div>
    </div>
  );
}

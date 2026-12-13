import { useState, useEffect, useCallback } from "react";
import ConfettiExplosion from "react-confetti-explosion";
import {
  shuffleArray,
  formatQuestionNumber,
  calculatePercentage,
} from "../utils/api";
import type { TriviaQuestion, QuizState } from "../types";
import { STORAGE_KEYS, SCORE_THRESHOLDS } from "../types";
import { BUTTON_STYLES, getDifficultyClass } from "../utils/styles";
import { calculateBestStreak, getPerformanceTier } from "../utils/rankings";
import { AlertIcon, CheckIcon, XIcon } from "./Icons";

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function QuizGame() {
  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [questions, setQuestions] = useState<TriviaQuestion[]>([]);
  const [shuffledOptions, setShuffledOptions] = useState<string[][]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    initializeQuiz();
  }, []);

  const initializeQuiz = () => {
    try {
      const questionsData = sessionStorage.getItem(STORAGE_KEYS.TRIVIA_QUESTIONS);
      if (!questionsData) {
        setHasError(true);
        return;
      }

      const parsedQuestions = JSON.parse(questionsData);
      if (!Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
        setHasError(true);
        return;
      }

      const reviewData = sessionStorage.getItem(STORAGE_KEYS.QUIZ_REVIEW_DATA);
      if (reviewData) {
        const parsed = JSON.parse(reviewData);
        setQuizState(parsed.quizState);
        setQuestions(parsed.questions);
        setShuffledOptions(parsed.shuffledOptions);
        setShowResults(true);
        return;
      }

      const initialQuizState: QuizState = {
        questions: parsedQuestions,
        currentQuestionIndex: 0,
        score: 0,
        userAnswers: new Array(parsedQuestions.length).fill(""),
      };

      const initialShuffledOptions = parsedQuestions.map((q: TriviaQuestion) =>
        q.type === "boolean"
          ? ["True", "False"]
          : shuffleArray([q.correct_answer, ...q.incorrect_answers])
      );

      setQuizState(initialQuizState);
      setQuestions(parsedQuestions);
      setShuffledOptions(initialShuffledOptions);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const selectAnswer = useCallback(
    (selectedAnswer: string) => {
      if (!quizState) return;
      if (quizState.userAnswers[quizState.currentQuestionIndex] !== "") return;
      const question = questions[quizState.currentQuestionIndex];
      const newUserAnswers = [...quizState.userAnswers];
      newUserAnswers[quizState.currentQuestionIndex] = selectedAnswer;
      const isCorrect = selectedAnswer === question.correct_answer;
      const newScore = quizState.score + (isCorrect ? 1 : 0);
      setQuizState({ ...quizState, score: newScore, userAnswers: newUserAnswers });
    },
    [quizState, questions]
  );

  const finishQuiz = useCallback(() => {
    if (!quizState) return;
    const percentage = calculatePercentage(quizState.score, questions.length);
    sessionStorage.setItem(
      STORAGE_KEYS.QUIZ_REVIEW_DATA,
      JSON.stringify({ questions, quizState, shuffledOptions })
    );
    setShowResults(true);
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!prefersReducedMotion && percentage >= SCORE_THRESHOLDS.GOOD) {
      setShowConfetti(true);
    }
  }, [quizState, questions, shuffledOptions]);

  const goToPreviousQuestion = useCallback(() => {
    if (!quizState || quizState.currentQuestionIndex === 0) return;
    setQuizState({
      ...quizState,
      currentQuestionIndex: quizState.currentQuestionIndex - 1,
    });
  }, [quizState]);

  const goToNextQuestion = useCallback(() => {
    if (!quizState) return;
    if (quizState.currentQuestionIndex < questions.length - 1) {
      setQuizState({
        ...quizState,
        currentQuestionIndex: quizState.currentQuestionIndex + 1,
      });
    } else {
      finishQuiz();
    }
  }, [quizState, questions.length, finishQuiz]);

  useEffect(() => {
    if (!quizState || showResults) return;
    const currentOptions = shuffledOptions[quizState.currentQuestionIndex] ?? [];
    const hasAnswered = quizState.userAnswers[quizState.currentQuestionIndex] !== "";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!hasAnswered) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx >= 0 && idx < currentOptions.length) {
          e.preventDefault();
          selectAnswer(currentOptions[idx]);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        goToNextQuestion();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [quizState, showResults, shuffledOptions, selectAnswer, goToNextQuestion]);

  const redirectToHome = () => {
    sessionStorage.removeItem(STORAGE_KEYS.TRIVIA_QUESTIONS);
    sessionStorage.removeItem(STORAGE_KEYS.QUIZ_CONFIG);
    sessionStorage.removeItem(STORAGE_KEYS.QUIZ_REVIEW_DATA);
    window.location.href = `${BASE_URL}/`;
  };

  const getButtonStyle = (
    option: string,
    question: TriviaQuestion,
    hasAnswered: boolean
  ) => {
    if (!quizState) return BUTTON_STYLES.DEFAULT;
    const userAnswer = quizState.userAnswers[quizState.currentQuestionIndex];
    if (userAnswer === option) {
      return option === question.correct_answer
        ? BUTTON_STYLES.CORRECT
        : BUTTON_STYLES.INCORRECT;
    }
    if (hasAnswered && option === question.correct_answer) {
      return BUTTON_STYLES.CORRECT;
    }
    if (hasAnswered) return BUTTON_STYLES.DISABLED;
    return BUTTON_STYLES.DEFAULT;
  };

  if (isLoading) {
    return (
      <div className="status-screen">
        <div className="spinner" />
        <p className="mono-meta">DRAWING QUESTIONS…</p>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="status-screen">
        <div className="hero-emblem" data-tone="error">
          <AlertIcon size={28} />
        </div>
        <h1 className="display-title">QUIZ NOT FOUND</h1>
        <p className="muted">No quiz data found. Start a new quiz to play.</p>
        <button onClick={redirectToHome} className="btn-primary">
          START NEW QUIZ
        </button>
      </div>
    );
  }

  if (!quizState) return null;

  if (showResults) {
    const percentage = calculatePercentage(quizState.score, questions.length);
    const bestStreak = calculateBestStreak(questions, quizState.userAnswers);
    const tierTitle = getPerformanceTier(percentage);
    const ringRadius = 56;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const ringOffset = ringCircumference * (1 - percentage / 100);

    return (
      <div className="page-wide stack">
        {showConfetti && (
          <div className="confetti-layer">
            <ConfettiExplosion
              force={percentage >= SCORE_THRESHOLDS.EXCELLENT ? 1.0 : 0.8}
              duration={percentage >= SCORE_THRESHOLDS.EXCELLENT ? 3600 : 2800}
              particleCount={percentage >= SCORE_THRESHOLDS.EXCELLENT ? 300 : 200}
              width={1600}
              onComplete={() => setShowConfetti(false)}
            />
          </div>
        )}

        <div className="card card--hero stack stack--xl">
          {percentage >= SCORE_THRESHOLDS.EXCELLENT && (
            <div className="results-crest" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6.2 15.2C3.2 12.1 3.1 6.8 6.8 3c-.6 3.7.8 6.7 3.2 8.4L6.2 15.2Z" />
                <path d="M17.8 15.2c3-3.1 3.1-8.4-.6-12.2.6 3.7-.8 6.7-3.2 8.4l3.8 3.8Z" />
                <path d="M12 8.5 15.2 14.8 12 21 8.8 14.8 12 8.5Z" />
              </svg>
            </div>
          )}
          <div className="score-ring">
            <svg viewBox="0 0 136 136" aria-hidden="true">
              <circle cx="68" cy="68" r={ringRadius} className="score-ring-track" />
              <circle
                cx="68"
                cy="68"
                r={ringRadius}
                className="score-ring-fill"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="score-ring-center">
              <span className="score-display score-display--lg">{percentage}%</span>
              <span className="mono-meta">ACCURACY</span>
            </div>
          </div>

          <div className="stack stack--xs">
            <h1 className="display-title display-title--lg">{tierTitle}</h1>
            <p className="muted">
              You answered {quizState.score} of {questions.length} questions correctly
            </p>
          </div>

          <div className="stat-grid">
            <div className="stat-tile">
              <p className="label">Score</p>
              <p className="stat-value">
                {quizState.score}/{questions.length}
              </p>
            </div>
            <div className="stat-tile">
              <p className="label">Best Streak</p>
              <p className="stat-value">{bestStreak}</p>
            </div>
            <div className="stat-tile">
              <p className="label">Missed</p>
              <p className="stat-value">{questions.length - quizState.score}</p>
            </div>
          </div>

          <div className="stack stack--xs">
            <p className="label">Question Breakdown</p>
            <div className="run-strip">
              {questions.map((q, idx) => {
                const isCorrect = quizState.userAnswers[idx] === q.correct_answer;
                return (
                  <a
                    key={idx}
                    href={`${BASE_URL}/review#q-${idx + 1}`}
                    className="run-pip"
                    data-correct={isCorrect}
                    aria-label={`Question ${idx + 1}: ${isCorrect ? "Correct" : "Incorrect"}`}
                  >
                    {idx + 1}
                  </a>
                );
              })}
            </div>
          </div>

          <div className="row-center row-wrap">
            <a href={`${BASE_URL}/review`} className="btn-secondary">
              Review Answers
            </a>
            <button onClick={redirectToHome} className="btn-primary">
              PLAY AGAIN
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[quizState.currentQuestionIndex];
  const totalQuestions = questions.length;
  const progressScale = (quizState.currentQuestionIndex + 1) / totalQuestions;
  const userAnswer = quizState.userAnswers[quizState.currentQuestionIndex];
  const hasAnswered = userAnswer !== "";
  const isCurrentCorrect = userAnswer === currentQuestion.correct_answer;
  const isLastQuestion = quizState.currentQuestionIndex === questions.length - 1;
  const options = shuffledOptions[quizState.currentQuestionIndex];

  return (
    <div className="page-wide stack">
      <div className="card stack">
        <div className="row-between">
          <div className="stack stack--2xs">
            <p className="label">
              {formatQuestionNumber(
                quizState.currentQuestionIndex,
                totalQuestions
              )}
            </p>
            <p className="muted">{currentQuestion.category}</p>
          </div>
          <div className="text-right">
            <p className="label">Score</p>
            <p
              key={quizState.score}
              className={`score-display score-display--lg ${quizState.score > 0 ? "score-pop" : ""}`}
            >
              {quizState.score}
              <span className="score-total">/{totalQuestions}</span>
            </p>
          </div>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ transform: `scaleX(${progressScale})` }}
          />
        </div>
      </div>

      <div
        key={quizState.currentQuestionIndex}
        className="card question-stage stack stack--lg"
      >
        <div className="row">
          <span className={`badge ${getDifficultyClass(currentQuestion.difficulty)}`}>
            {currentQuestion.difficulty}
          </span>
        </div>
        <h1 className="question-text">{currentQuestion.question}</h1>
        <div className="stack stack--sm">
          {options.map((option, idx) => {
            const isCorrectOption = option === currentQuestion.correct_answer;
            const isPickedWrong = hasAnswered && userAnswer === option && !isCorrectOption;
            return (
              <button
                key={option}
                onClick={() => selectAnswer(option)}
                disabled={hasAnswered}
                className={getButtonStyle(option, currentQuestion, hasAnswered)}
              >
                <span className="answer-option-main">
                  <span className="answer-keycap">{idx + 1}</span>
                  <span>{option}</span>
                </span>
                {hasAnswered && isCorrectOption && (
                  <span className="answer-tag">
                    <CheckIcon size={14} />
                    CORRECT
                  </span>
                )}
                {isPickedWrong && (
                  <span className="answer-tag">
                    <XIcon size={14} />
                    YOUR PICK
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {hasAnswered && (
          <div
            className="answer-status"
            data-tone={isCurrentCorrect ? "correct" : "wrong"}
            role="status"
          >
            {isCurrentCorrect ? <CheckIcon size={16} /> : <XIcon size={16} />}
            <span>
              {isCurrentCorrect ? (
                "Correct! +1"
              ) : (
                <>
                  Not quite —{" "}
                  <span className="answer-status-detail">
                    Answer: {currentQuestion.correct_answer}
                  </span>
                </>
              )}
            </span>
          </div>
        )}
      </div>

      <div className="row-between">
        <button
          onClick={goToPreviousQuestion}
          disabled={quizState.currentQuestionIndex === 0}
          className="btn-secondary"
        >
          ← Previous
        </button>
        <button
          onClick={goToNextQuestion}
          disabled={!hasAnswered}
          className="btn-primary"
        >
          {isLastQuestion ? "FINISH QUIZ" : "NEXT →"}
        </button>
      </div>
    </div>
  );
}

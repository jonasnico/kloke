import { useState, useEffect } from "react";
import ConfettiExplosion from "react-confetti-explosion";
import {
  shuffleArray,
  formatQuestionNumber,
  calculatePercentage,
} from "../utils/api";
import type { TriviaQuestion, QuizState } from "../types";
import { STORAGE_KEYS, SCORE_THRESHOLDS } from "../types";
import { BUTTON_STYLES, RESULT_ICONS, getDifficultyClass } from "../utils/styles";

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");

interface Feedback {
  isCorrect: boolean;
  correctAnswer: string;
}

export default function QuizGame() {
  const [quizState, setQuizState] = useState<QuizState | null>(null);
  const [questions, setQuestions] = useState<TriviaQuestion[]>([]);
  const [shuffledOptions, setShuffledOptions] = useState<string[][]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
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

  const selectAnswer = (selectedAnswer: string) => {
    if (!quizState) return;
    if (quizState.userAnswers[quizState.currentQuestionIndex] !== "") return;
    const question = questions[quizState.currentQuestionIndex];
    const newUserAnswers = [...quizState.userAnswers];
    newUserAnswers[quizState.currentQuestionIndex] = selectedAnswer;
    const isCorrect = selectedAnswer === question.correct_answer;
    const newScore = quizState.score + (isCorrect ? 1 : 0);
    setQuizState({ ...quizState, score: newScore, userAnswers: newUserAnswers });
    setFeedback({ isCorrect, correctAnswer: question.correct_answer });
  };

  const clearFeedback = () => setFeedback(null);

  const goToPreviousQuestion = () => {
    if (!quizState || quizState.currentQuestionIndex === 0) return;
    setFeedback(null);
    setQuizState({
      ...quizState,
      currentQuestionIndex: quizState.currentQuestionIndex - 1,
    });
  };

  const goToNextQuestion = () => {
    if (!quizState) return;
    setFeedback(null);
    if (quizState.currentQuestionIndex < questions.length - 1) {
      setQuizState({
        ...quizState,
        currentQuestionIndex: quizState.currentQuestionIndex + 1,
      });
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = () => {
    if (!quizState) return;
    const percentage = calculatePercentage(quizState.score, questions.length);
    sessionStorage.setItem(
      STORAGE_KEYS.QUIZ_REVIEW_DATA,
      JSON.stringify({ questions, quizState, shuffledOptions })
    );
    setShowResults(true);
    if (percentage >= SCORE_THRESHOLDS.GOOD) setShowConfetti(true);
  };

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
        <p className="mono-meta">LOADING QUIZ...</p>
      </div>
    );
  }

  if (hasError) {
    return (
      <div className="status-screen">
        <div className="hero-icon">⚠️</div>
        <h3 className="display-title">QUIZ NOT FOUND</h3>
        <p className="muted">No quiz data found. Please start a new quiz.</p>
        <button onClick={redirectToHome} className="btn-primary">
          START NEW QUIZ
        </button>
      </div>
    );
  }

  if (!quizState) return null;

  if (showResults) {
    const percentage = calculatePercentage(quizState.score, questions.length);
    const resultIcon =
      percentage >= SCORE_THRESHOLDS.EXCELLENT
        ? RESULT_ICONS.EXCELLENT
        : percentage >= SCORE_THRESHOLDS.GOOD
          ? RESULT_ICONS.GOOD
          : RESULT_ICONS.NEEDS_IMPROVEMENT;

    return (
      <div className="page-wide stack">
        {showConfetti && (
          <div className="confetti-layer">
            <ConfettiExplosion
              force={percentage >= SCORE_THRESHOLDS.EXCELLENT ? 1.0 : 0.8}
              duration={percentage >= SCORE_THRESHOLDS.EXCELLENT ? 4000 : 3000}
              particleCount={percentage >= SCORE_THRESHOLDS.EXCELLENT ? 350 : 250}
              width={1600}
              onComplete={() => setShowConfetti(false)}
            />
          </div>
        )}
        <div className="card stack">
          <div className="row-between">
            <div className="stack" style={{ "--gap": "0.2rem" } as React.CSSProperties}>
              <p className="label">Quiz Complete</p>
              <p className="muted">{questions.length} questions</p>
            </div>
            <div className="text-right">
              <p className="label">Final Score</p>
              <p className="score-display score-display--lg">
                {quizState.score}/{questions.length}
              </p>
            </div>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: "100%" }} />
          </div>
        </div>

        <div className="card card--hero stack">
          <div className="hero-icon">{resultIcon}</div>
          <h2 className="display-title display-title--lg">QUIZ COMPLETE!</h2>
          <p className="muted">
            You scored {quizState.score} out of {questions.length}
          </p>
          <p className="score-display score-display--xl">{percentage}%</p>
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
  const progressPercentage =
    ((quizState.currentQuestionIndex + 1) / totalQuestions) * 100;
  const hasAnswered = quizState.userAnswers[quizState.currentQuestionIndex] !== "";
  const isLastQuestion = quizState.currentQuestionIndex === questions.length - 1;
  const options = shuffledOptions[quizState.currentQuestionIndex];

  return (
    <div className="page-wide stack">
      <div className="card stack">
        <div className="row-between">
          <div className="stack" style={{ "--gap": "0.2rem" } as React.CSSProperties}>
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
            <p className="score-display score-display--lg">
              {quizState.score}
              <span className="score-total">/{totalQuestions}</span>
            </p>
          </div>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      <div className="card stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
        <div className="row">
          <span className={`badge ${getDifficultyClass(currentQuestion.difficulty)}`}>
            {currentQuestion.difficulty}
          </span>
        </div>
        <h3 className="question-text">{currentQuestion.question}</h3>
        <div className="stack" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
          {options.map((option) => (
            <button
              key={option}
              onClick={() => selectAnswer(option)}
              disabled={hasAnswered}
              className={getButtonStyle(option, currentQuestion, hasAnswered)}
            >
              {option}
            </button>
          ))}
        </div>

        {feedback && (
          <div className="feedback-banner" data-correct={feedback.isCorrect}>
            <div className="row" style={{ "--gap": "0.6rem" } as React.CSSProperties}>
              <span>{feedback.isCorrect ? "✅" : "❌"}</span>
              <div>
                <p className="feedback-title">
                  {feedback.isCorrect ? "Correct!" : "Incorrect"}
                </p>
                {!feedback.isCorrect && (
                  <p className="feedback-detail">
                    Correct answer: <strong>{feedback.correctAnswer}</strong>
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={clearFeedback}
              className="feedback-close"
              aria-label="Dismiss feedback"
            >
              ×
            </button>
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

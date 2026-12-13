export const BUTTON_STYLES = {
  DEFAULT: "answer-btn",
  CORRECT: "answer-btn-correct",
  INCORRECT: "answer-btn-wrong",
  DISABLED: "answer-btn-disabled",
} as const;

export const RESULT_ICONS = {
  EXCELLENT: "🏆",
  GOOD: "🎉",
  NEEDS_IMPROVEMENT: "📚",
} as const;

export const getDifficultyClass = (difficulty: string): string => {
  if (difficulty === "easy") return "difficulty-easy";
  if (difficulty === "hard") return "difficulty-hard";
  return "difficulty-medium";
};

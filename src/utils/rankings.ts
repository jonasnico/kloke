import type { Player, TriviaQuestion } from "../types";

export interface RankedPlayer {
  player: Player;
  rank: number;
  isTied: boolean;
  isLeader: boolean;
}

export interface ResultsHeadline {
  title: string;
  subtitle: string;
  isTie: boolean;
  hasWinner: boolean;
}

export const rankPlayers = (players: Player[]): RankedPlayer[] => {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const topScore = sorted[0]?.score ?? 0;

  const scoreCounts = new Map<number, number>();
  for (const p of sorted) {
    scoreCounts.set(p.score, (scoreCounts.get(p.score) ?? 0) + 1);
  }

  let currentRank = 1;
  return sorted.map((player, index) => {
    if (index > 0 && player.score < sorted[index - 1].score) {
      currentRank = index + 1;
    }
    const isTied = (scoreCounts.get(player.score) ?? 0) > 1;
    const isLeader = topScore > 0 && player.score === topScore;
    return { player, rank: currentRank, isTied, isLeader };
  });
};

export const formatOrdinal = (rank: number): string => {
  if (rank === 1) return "1ST";
  if (rank === 2) return "2ND";
  if (rank === 3) return "3RD";
  return `#${rank}`;
};

const formatNameList = (names: string[]): string => {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
};

export const getResultsHeadline = (
  ranked: RankedPlayer[],
  totalQuestions: number
): ResultsHeadline => {
  const topScore = ranked[0]?.player.score ?? 0;
  if (ranked.length === 0 || topScore === 0) {
    return {
      title: "LOKE WINS",
      subtitle: `Everyone fell for it — 0/${totalQuestions}`,
      isTie: ranked.length > 1,
      hasWinner: false,
    };
  }

  const leaders = ranked.filter((entry) => entry.isLeader);
  if (leaders.length > 1) {
    return {
      title: "IT'S A TIE!",
      subtitle: `Loke smiles — ${formatNameList(leaders.map((l) => l.player.name))} tied at ${topScore}/${totalQuestions}`,
      isTie: true,
      hasWinner: true,
    };
  }

  const winner = leaders[0].player;
  return {
    title: `${winner.name.toUpperCase()} WINS!`,
    subtitle: `Finished with ${winner.score}/${totalQuestions}`,
    isTie: false,
    hasWinner: true,
  };
};

export const calculateBestStreak = (
  questions: TriviaQuestion[],
  userAnswers: string[]
): number => {
  let best = 0;
  let current = 0;
  questions.forEach((q, i) => {
    if (userAnswers[i] === q.correct_answer) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 0;
    }
  });
  return best;
};

export const getPerformanceTier = (percentage: number): string => {
  if (percentage === 100) return "OUTSMARTED LOKE";
  if (percentage >= 80) return "SHARP MIND";
  if (percentage >= 60) return "CLEVER ENOUGH";
  return "TRICKED";
};

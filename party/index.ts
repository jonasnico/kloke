import { routePartykitRequest, Server } from "partyserver";
import type { Connection, WSMessage } from "partyserver";
import type {
  Player,
  MultiplayerGameState,
  ClientMessage,
  ServerMessage,
} from "../src/types";

const QUESTION_TIME = 20;
const DISCONNECT_GRACE_MS = 30_000;

interface Env {
  Main: DurableObjectNamespace<QuizzerServer>;
}

const createInitialState = (roomId: string): MultiplayerGameState => ({
  phase: "lobby",
  currentQuestionIndex: 0,
  questions: [],
  shuffledOptions: [],
  correctAnswer: null,
  players: [],
  timeLeft: QUESTION_TIME,
  answers: {},
  hostId: "",
  roomId,
});

export class QuizzerServer extends Server<Env> {
  private state: MultiplayerGameState = createInitialState("");
  private correctAnswers: string[] = [];
  private questionTimer: ReturnType<typeof setInterval> | null = null;
  private disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();

  onStart() {
    this.state.roomId = this.name;
  }

  private broadcastState() {
    const payload: ServerMessage = { type: "state", state: this.state };
    this.broadcast(JSON.stringify(payload));
  }

  private sendError(connection: Connection, message: string) {
    const payload: ServerMessage = { type: "error", message };
    connection.send(JSON.stringify(payload));
  }

  private clearQuestionTimer() {
    if (this.questionTimer) {
      clearInterval(this.questionTimer);
      this.questionTimer = null;
    }
  }

  private clearDisconnectTimer(playerId: string) {
    const timer = this.disconnectTimers.get(playerId);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(playerId);
    }
  }

  private startQuestionTimer() {
    this.clearQuestionTimer();
    this.state.timeLeft = QUESTION_TIME;
    this.questionTimer = setInterval(() => {
      this.state.timeLeft -= 1;
      if (this.state.timeLeft <= 0) {
        this.clearQuestionTimer();
        this.revealAnswer();
      } else {
        this.broadcastState();
      }
    }, 1000);
  }

  private revealAnswer() {
    const correctAnswer = this.correctAnswers[this.state.currentQuestionIndex];
    if (!correctAnswer) return;

    this.state.phase = "answer_revealed";
    this.state.correctAnswer = correctAnswer;
    this.state.players = this.state.players.map((player) => ({
      ...player,
      score:
        player.score + (this.state.answers[player.id] === correctAnswer ? 1 : 0),
    }));
    this.broadcastState();
  }

  private checkAllAnswered() {
    if (this.state.phase !== "question") return;
    const activePlayers = this.state.players.filter((p) => p.connected);
    if (
      activePlayers.length > 0 &&
      activePlayers.every((p) => p.answeredCurrentQuestion)
    ) {
      this.clearQuestionTimer();
      this.revealAnswer();
    }
  }

  private removePlayer(playerId: string) {
    this.clearDisconnectTimer(playerId);
    this.state.players = this.state.players.filter((p) => p.id !== playerId);

    if (this.state.players.length === 0) {
      this.clearQuestionTimer();
      this.correctAnswers = [];
      this.state = createInitialState(this.name);
      return;
    }

    if (this.state.hostId === playerId) {
      const nextHost =
        this.state.players.find((p) => p.connected) ?? this.state.players[0];
      this.state.hostId = nextHost.id;
      this.state.players = this.state.players.map((p) => ({
        ...p,
        isHost: p.id === nextHost.id,
      }));
    }

    this.checkAllAnswered();
    this.broadcastState();
  }

  onConnect(connection: Connection) {
    this.state.roomId = this.name;
    this.clearDisconnectTimer(connection.id);

    const existing = this.state.players.find((p) => p.id === connection.id);
    if (existing) {
      this.state.players = this.state.players.map((p) =>
        p.id === connection.id ? { ...p, connected: true } : p
      );
      this.broadcastState();
      return;
    }

    const payload: ServerMessage = { type: "state", state: this.state };
    connection.send(JSON.stringify(payload));
  }

  onClose(connection: Connection) {
    const player = this.state.players.find((p) => p.id === connection.id);
    if (!player) return;

    this.state.players = this.state.players.map((p) =>
      p.id === connection.id ? { ...p, connected: false } : p
    );
    this.broadcastState();

    this.clearDisconnectTimer(connection.id);
    const timer = setTimeout(() => {
      this.removePlayer(connection.id);
    }, DISCONNECT_GRACE_MS);
    this.disconnectTimers.set(connection.id, timer);
  }

  onMessage(sender: Connection, message: WSMessage) {
    if (typeof message !== "string") return;

    let msg: ClientMessage;
    try {
      msg = JSON.parse(message) as ClientMessage;
    } catch {
      this.sendError(sender, "Invalid message format.");
      return;
    }

    if (msg.type === "join") {
      const name = msg.name?.trim();
      if (!name) {
        this.sendError(sender, "Name is required.");
        return;
      }

      this.clearDisconnectTimer(sender.id);
      const existing = this.state.players.find((p) => p.id === sender.id);

      if (existing) {
        this.state.players = this.state.players.map((p) =>
          p.id === sender.id ? { ...p, name, connected: true } : p
        );
        this.broadcastState();
        return;
      }

      const isFirst = this.state.players.length === 0;
      if (isFirst) this.state.hostId = sender.id;

      const player: Player = {
        id: sender.id,
        name,
        score: 0,
        answeredCurrentQuestion: false,
        isHost: isFirst,
        connected: true,
      };
      this.state.players = [...this.state.players, player];
      this.broadcastState();
      return;
    }

    if (msg.type === "leave") {
      this.removePlayer(sender.id);
      return;
    }

    if (msg.type === "start" && sender.id === this.state.hostId) {
      if (
        !Array.isArray(msg.questions) ||
        msg.questions.length === 0 ||
        !Array.isArray(msg.shuffledOptions) ||
        msg.shuffledOptions.length !== msg.questions.length
      ) {
        this.sendError(sender, "Invalid questions payload.");
        return;
      }

      this.correctAnswers = msg.questions.map((q) => q.correct_answer);
      this.state.questions = msg.questions.map(
        ({ category, type, difficulty, question }) => ({
          category,
          type,
          difficulty,
          question,
        })
      );
      this.state.shuffledOptions = msg.shuffledOptions;
      this.state.correctAnswer = null;
      this.state.currentQuestionIndex = 0;
      this.state.phase = "question";
      this.state.answers = {};
      this.state.players = this.state.players.map((p) => ({
        ...p,
        score: 0,
        answeredCurrentQuestion: false,
      }));
      this.broadcastState();
      this.startQuestionTimer();
      return;
    }

    if (msg.type === "answer" && this.state.phase === "question") {
      const player = this.state.players.find((p) => p.id === sender.id);
      if (!player || player.answeredCurrentQuestion) return;

      this.state.answers[sender.id] = msg.answer;
      this.state.players = this.state.players.map((p) =>
        p.id === sender.id ? { ...p, answeredCurrentQuestion: true } : p
      );

      this.checkAllAnswered();
      if (this.state.phase === "question") {
        this.broadcastState();
      }
      return;
    }

    if (msg.type === "play_again" && sender.id === this.state.hostId) {
      this.clearQuestionTimer();
      this.correctAnswers = [];
      this.state.phase = "lobby";
      this.state.currentQuestionIndex = 0;
      this.state.questions = [];
      this.state.shuffledOptions = [];
      this.state.correctAnswer = null;
      this.state.answers = {};
      this.state.timeLeft = QUESTION_TIME;
      this.state.players = this.state.players.map((p) => ({
        ...p,
        score: 0,
        answeredCurrentQuestion: false,
      }));
      this.broadcastState();
      return;
    }

    if (msg.type === "next_question" && sender.id === this.state.hostId) {
      const isLast =
        this.state.currentQuestionIndex >= this.state.questions.length - 1;

      if (isLast) {
        this.clearQuestionTimer();
        this.state.phase = "ended";
        this.broadcastState();
        return;
      }

      this.state.currentQuestionIndex += 1;
      this.state.phase = "question";
      this.state.correctAnswer = null;
      this.state.answers = {};
      this.state.players = this.state.players.map((p) => ({
        ...p,
        answeredCurrentQuestion: false,
      }));
      this.broadcastState();
      this.startQuestionTimer();
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return (
      (await routePartykitRequest(request, env)) ||
      new Response("Not Found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;

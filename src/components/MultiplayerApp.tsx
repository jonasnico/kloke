import { useState, useEffect, useRef, useCallback } from "react";
import PartySocket from "partysocket";
import { TriviaAPI, shuffleArray } from "../utils/api";
import type {
  MultiplayerGameState,
  ServerMessage,
  ClientMessage,
  QuizConfig,
} from "../types";
import { STORAGE_KEYS } from "../types";
import MultiplayerLobby from "./MultiplayerLobby";
import MultiplayerGame from "./MultiplayerGame";
import MultiplayerResults from "./MultiplayerResults";

type ConnectionStatus = "idle" | "connecting" | "connected" | "reconnecting";

const PARTYKIT_HOST =
  (import.meta.env.PUBLIC_PARTYKIT_HOST as string | undefined) ||
  (import.meta.env.DEV ? "localhost:1999" : "");

const MAX_INITIAL_ATTEMPTS = 3;

const generateRoomId = () =>
  Math.random().toString(36).substring(2, 8).toUpperCase();

const getOrCreatePlayerId = () => {
  const existing = sessionStorage.getItem(STORAGE_KEYS.MULTIPLAYER_PLAYER_ID);
  if (existing) return existing;
  const created = crypto.randomUUID();
  sessionStorage.setItem(STORAGE_KEYS.MULTIPLAYER_PLAYER_ID, created);
  return created;
};

export default function MultiplayerApp() {
  const [gameState, setGameState] = useState<MultiplayerGameState | null>(null);
  const [myId, setMyId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [joinMode, setJoinMode] = useState<"create" | "join">("create");
  const [nameInput, setNameInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("idle");
  const [isFetchingQuestions, setIsFetchingQuestions] = useState(false);
  const [quizConfig, setQuizConfig] = useState<QuizConfig>({
    amount: 10,
    category: undefined,
    difficulty: undefined,
    type: undefined,
  });

  const socketRef = useRef<PartySocket | null>(null);
  const intentionalCloseRef = useRef(false);
  const hasConnectedRef = useRef(false);
  const initialAttemptsRef = useRef(0);

  const sendMessage = useCallback((msg: ClientMessage) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const closeCurrentSocket = useCallback(() => {
    if (!socketRef.current) return;
    intentionalCloseRef.current = true;
    socketRef.current.close();
    socketRef.current = null;
  }, []);

  const connect = useCallback(
    (room: string, name: string) => {
      if (!PARTYKIT_HOST) {
        setError("Multiplayer server is not configured.");
        setConnectionStatus("idle");
        return;
      }

      closeCurrentSocket();

      const playerId = getOrCreatePlayerId();
      setMyId(playerId);
      intentionalCloseRef.current = false;
      hasConnectedRef.current = false;
      initialAttemptsRef.current = 0;
      setConnectionStatus("connecting");
      setError(null);

      const socket = new PartySocket({
        host: PARTYKIT_HOST,
        party: "main",
        room,
        id: playerId,
      });
      socketRef.current = socket;

      socket.addEventListener("open", () => {
        hasConnectedRef.current = true;
        initialAttemptsRef.current = 0;
        setConnectionStatus("connected");
        setError(null);
        socket.send(JSON.stringify({ type: "join", name } satisfies ClientMessage));
      });

      socket.addEventListener("message", (event: MessageEvent) => {
        try {
          const msg = JSON.parse(event.data) as ServerMessage;
          if (msg.type === "state") {
            setGameState(msg.state);
          } else if (msg.type === "error") {
            setError(msg.message);
          }
        } catch {
          setError("Received an unexpected response from the server.");
        }
      });

      socket.addEventListener("close", () => {
        if (intentionalCloseRef.current) return;

        if (!hasConnectedRef.current) {
          initialAttemptsRef.current += 1;
          if (initialAttemptsRef.current >= MAX_INITIAL_ATTEMPTS) {
            intentionalCloseRef.current = true;
            socket.close();
            socketRef.current = null;
            setConnectionStatus("idle");
            setError("Could not connect to multiplayer server. Please try again.");
          }
          return;
        }

        setConnectionStatus("reconnecting");
      });
    },
    [closeCurrentSocket]
  );

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        socketRef.current &&
        socketRef.current.readyState !== WebSocket.OPEN &&
        !intentionalCloseRef.current
      ) {
        socketRef.current.reconnect();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      closeCurrentSocket();
    };
  }, [closeCurrentSocket]);

  const handleCreate = () => {
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setError("Please enter your name.");
      return;
    }
    const room = generateRoomId();
    setRoomId(room);
    connect(room, trimmedName);
  };

  const handleJoin = () => {
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setError("Please enter your name.");
      return;
    }
    const room = codeInput.trim().toUpperCase();
    if (!room) {
      setError("Please enter a room code.");
      return;
    }
    setRoomId(room);
    connect(room, trimmedName);
  };

  const handleStartGame = async () => {
    setIsFetchingQuestions(true);
    setError(null);
    try {
      const questions = await TriviaAPI.fetchQuestions(quizConfig);
      const shuffledOptions = questions.map((q) =>
        q.type === "boolean"
          ? ["True", "False"]
          : shuffleArray([q.correct_answer, ...q.incorrect_answers])
      );
      sendMessage({ type: "start", questions, shuffledOptions });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load questions."
      );
    } finally {
      setIsFetchingQuestions(false);
    }
  };

  const handleLeave = () => {
    sendMessage({ type: "leave" });
    closeCurrentSocket();
    setGameState(null);
    setConnectionStatus("idle");
    setError(null);
    setCodeInput("");
    setRoomId("");
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get("room")?.trim().toUpperCase();
    if (inviteCode) {
      setJoinMode("join");
      setCodeInput(inviteCode.slice(0, 6));
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinMode === "create") {
      handleCreate();
    } else {
      handleJoin();
    }
  };

  const me = gameState?.players.find((p) => p.id === myId);
  const isHost = me?.isHost ?? false;
  const isConnecting = connectionStatus === "connecting";
  const isReconnecting = connectionStatus === "reconnecting";

  if (!gameState) {
    return (
      <div className="page-narrow">
        <div className="card card--padded">
          <div className="section-header stack stack--xs">
            <h1 className="display-title">MULTIPLAYER</h1>
            <p className="muted">Outwit your friends — don't fall for the bait.</p>
          </div>

          <div className="mode-tabs" role="tablist">
            {(["create", "join"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={joinMode === mode}
                onClick={() => {
                  setJoinMode(mode);
                  setError(null);
                }}
                className="mode-tab"
                data-active={joinMode === mode}
              >
                {mode === "create" ? "Create Room" : "Join Room"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="stack">
            <div>
              <label htmlFor="player-name" className="label field-label">
                Your Name
              </label>
              <input
                id="player-name"
                className="input-field"
                type="text"
                placeholder="Enter your name…"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={20}
                autoComplete="nickname"
                enterKeyHint={joinMode === "create" ? "go" : "next"}
              />
            </div>

            {joinMode === "join" && (
              <div>
                <label htmlFor="room-code" className="label field-label">
                  Room Code
                </label>
                <input
                  id="room-code"
                  className="input-field input-code"
                  type="text"
                  placeholder="ABC123"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  maxLength={6}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                />
              </div>
            )}

            {error && (
              <div className="alert-error" role="alert">
                <p>{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isConnecting}
              className="btn-primary btn-full"
            >
              {isConnecting ? (
                <>
                  <span className="spinner-sm" />
                  CONNECTING…
                </>
              ) : joinMode === "create" ? (
                "CREATE ROOM"
              ) : (
                "JOIN ROOM"
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (gameState.phase === "lobby") {
    return (
      <MultiplayerLobby
        gameState={gameState}
        roomId={roomId || gameState.roomId}
        myId={myId}
        isHost={isHost}
        isReconnecting={isReconnecting}
        quizConfig={quizConfig}
        isFetchingQuestions={isFetchingQuestions}
        error={error}
        onChangeConfig={setQuizConfig}
        onStartGame={handleStartGame}
        onLeave={handleLeave}
      />
    );
  }

  if (gameState.phase === "ended") {
    return (
      <MultiplayerResults
        roomId={roomId || gameState.roomId}
        myId={myId}
        isHost={isHost}
        isReconnecting={isReconnecting}
        players={gameState.players}
        totalQuestions={gameState.questions.length}
        onPlayAgain={() => sendMessage({ type: "play_again" })}
        onLeave={handleLeave}
      />
    );
  }

  return (
    <MultiplayerGame
      gameState={gameState}
      myId={myId}
      me={me}
      isHost={isHost}
      isReconnecting={isReconnecting}
      onAnswer={(answer) => sendMessage({ type: "answer", answer })}
      onNextQuestion={() => sendMessage({ type: "next_question" })}
    />
  );
}

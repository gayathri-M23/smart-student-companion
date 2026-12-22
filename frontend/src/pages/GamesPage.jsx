import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  Clock,
  Gamepad2,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchGamesOverview, submitGameResult } from "../services/api";

const MEMORY_SYMBOLS = [
  { id: "atom", label: "Atom" },
  { id: "dna", label: "DNA" },
  { id: "pi", label: "Pi (π)" },
  { id: "globe", label: "Earth" },
  { id: "bulb", label: "Idea" },
  { id: "code", label: "Code" },
];

function createShuffledMemoryDeck() {
  const deck = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].map((item, idx) => ({
    uid: `${item.id}-${idx}`,
    pairId: item.id,
    label: item.label,
    matched: false,
  }));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function createShuffledPuzzleTiles() {
  const tiles = [1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = tiles.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  // Ensure not already sorted
  if (tiles.every((v, idx) => v === idx + 1)) {
    [tiles[0], tiles[1]] = [tiles[1], tiles[0]];
  }
  return tiles;
}

export default function GamesPage() {
  const { loadProfile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resultBanner, setResultBanner] = useState(null);

  // Active game session state
  const [activeGame, setActiveGame] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Quiz-style games
  const [answers, setAnswers] = useState([]);

  // Memory game
  const [memoryDeck, setMemoryDeck] = useState([]);
  const [flippedIndices, setFlippedIndices] = useState([]);
  const [movesCount, setMovesCount] = useState(0);

  // Number sequence puzzle game
  const [puzzleTiles, setPuzzleTiles] = useState([]);
  const [selectedTileIdx, setSelectedTileIdx] = useState(null);
  const [puzzleSwaps, setPuzzleSwaps] = useState(0);

  const loadGames = useCallback(async () => {
    try {
      const res = await fetchGamesOverview();
      setData(res);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const finishActiveGame = useCallback(
    async (gameObj, customPayload = null) => {
      if (!gameObj || submitting) return;
      setSubmitting(true);
      const elapsed = Math.max(1, gameObj.time_limit_seconds - timeLeft);

      let payload = customPayload;
      if (!payload) {
        if (gameObj.questions) {
          payload = { answers, duration_seconds: elapsed };
        } else if (gameObj.id === "memory_challenge") {
          const matchedPairs = memoryDeck.filter((c) => c.matched).length / 2;
          payload = {
            score: matchedPairs,
            max_score: 6,
            duration_seconds: elapsed,
          };
        } else {
          const inOrderCount = puzzleTiles.filter((val, idx) => val === idx + 1).length;
          payload = {
            score: inOrderCount,
            max_score: 8,
            duration_seconds: elapsed,
          };
        }
      }

      try {
        const res = await submitGameResult(gameObj.id, payload);
        setResultBanner(res);
        setActiveGame(null);
        await Promise.all([loadGames(), loadProfile()]);
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
    },
    [answers, loadGames, loadProfile, memoryDeck, puzzleTiles, submitting, timeLeft]
  );

  // Countdown timer for active game
  useEffect(() => {
    if (!activeGame) return undefined;
    if (timeLeft <= 0) {
      finishActiveGame(activeGame);
      return undefined;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeGame, finishActiveGame, timeLeft]);

  const startGame = (game) => {
    setError("");
    setResultBanner(null);
    setActiveGame(game);
    setTimeLeft(game.time_limit_seconds);

    if (game.questions) {
      setAnswers(new Array(game.questions.length).fill(-1));
    } else if (game.id === "memory_challenge") {
      setMemoryDeck(createShuffledMemoryDeck());
      setFlippedIndices([]);
      setMovesCount(0);
    } else if (game.id === "puzzle_game") {
      setPuzzleTiles(createShuffledPuzzleTiles());
      setSelectedTileIdx(null);
      setPuzzleSwaps(0);
    }
  };

  const handleFlipCard = (idx) => {
    if (submitting || flippedIndices.length >= 2) return;
    if (memoryDeck[idx].matched || flippedIndices.includes(idx)) return;

    const nextFlipped = [...flippedIndices, idx];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setMovesCount((m) => m + 1);
      const [firstIdx, secondIdx] = nextFlipped;
      if (memoryDeck[firstIdx].pairId === memoryDeck[secondIdx].pairId) {
        const updatedDeck = memoryDeck.map((card, i) =>
          i === firstIdx || i === secondIdx ? { ...card, matched: true } : card
        );
        setMemoryDeck(updatedDeck);
        setFlippedIndices([]);

        const matchedPairs = updatedDeck.filter((c) => c.matched).length / 2;
        if (matchedPairs === 6) {
          finishActiveGame(activeGame, {
            score: 6,
            max_score: 6,
            duration_seconds: Math.max(1, activeGame.time_limit_seconds - timeLeft),
          });
        }
      } else {
        setTimeout(() => {
          setFlippedIndices([]);
        }, 650);
      }
    }
  };

  const handlePuzzleTileClick = (idx) => {
    if (submitting) return;
    if (selectedTileIdx === null) {
      setSelectedTileIdx(idx);
      return;
    }
    if (selectedTileIdx === idx) {
      setSelectedTileIdx(null);
      return;
    }

    const nextTiles = [...puzzleTiles];
    [nextTiles[selectedTileIdx], nextTiles[idx]] = [
      nextTiles[idx],
      nextTiles[selectedTileIdx],
    ];
    setPuzzleTiles(nextTiles);
    setSelectedTileIdx(null);
    setPuzzleSwaps((s) => s + 1);

    const correctCount = nextTiles.filter((val, i) => val === i + 1).length;
    if (correctCount === 8) {
      finishActiveGame(activeGame, {
        score: 8,
        max_score: 8,
        duration_seconds: Math.max(1, activeGame.time_limit_seconds - timeLeft),
      });
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading educational games...
          </span>
        </div>
      </div>
    );
  }

  const balance = data?.balance || {};
  const games = data?.games || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <Gamepad2 className="h-3.5 w-3.5" />
              Educational Brain Games
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Learn Through Timed Challenges &amp; Puzzles
            </h1>
            <p className="mt-1 text-sm text-slate-200 max-w-2xl">
              Age-appropriate games for general knowledge, memory, vocabulary, math, science, logic, and puzzles—with built-in timers for healthy study-play balance.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-xs space-y-1 shrink-0">
            <p className="text-sky-200 font-bold">Healthy Daily Balance</p>
            <p className="text-lg font-extrabold text-white">
              {balance.rewarded_today ?? 0} / {balance.daily_reward_cap ?? 3} Rewarded Rounds
            </p>
            <p className="text-[11px] text-slate-200">
              Played today: {balance.played_today ?? 0} round(s)
            </p>
          </div>
        </div>
      </section>

      {/* Balance Reminder */}
      <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs sm:text-sm text-navy-900">
        <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <p>{balance.reminder}</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {resultBanner && (
        <section className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-6 w-6 text-amber-500" />
              <div>
                <h2 className="text-base font-extrabold text-navy-900">
                  {resultBanner.message}
                </h2>
                <p className="text-xs text-slate-600">
                  Verified Score: {resultBanner.score} / {resultBanner.max_score}
                </p>
              </div>
            </div>
          </div>

          {resultBanner.review?.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {resultBanner.review.map((r, i) => (
                <div
                  key={i}
                  className={`rounded-xl border p-3 text-xs ${
                    r.is_correct
                      ? "border-emerald-200 bg-white"
                      : "border-red-200 bg-red-50/50"
                  }`}
                >
                  <p className="font-bold text-navy-900">{r.question}</p>
                  <p className="mt-1 text-slate-600">
                    Correct Answer: <strong className="text-emerald-700">{r.correct_text}</strong>
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ACTIVE GAME ARENA */}
      {activeGame ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-purple">
                {activeGame.category}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
                {activeGame.title}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-sm font-extrabold ${
                  timeLeft <= 15
                    ? "bg-red-100 text-red-700"
                    : "bg-indigo-50 text-navy-900"
                }`}
              >
                <Clock className="h-4 w-4" />
                {timeLeft}s left
              </span>
              <button
                type="button"
                onClick={() => setActiveGame(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Exit Round
              </button>
            </div>
          </div>

          {/* 1. Question-based games (GK, Vocabulary, Math, Science, Logical Reasoning) */}
          {activeGame.questions && (
            <div className="space-y-4">
              {activeGame.questions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <p className="text-sm font-bold text-navy-900">
                    {qIdx + 1}. {q.q}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const checked = answers[qIdx] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => {
                              const next = [...prev];
                              next[qIdx] = optIdx;
                              return next;
                            })
                          }
                          className={`rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition-all ${
                            checked
                              ? "border-brand-purple bg-brand-purple text-white shadow-sm"
                              : "border-slate-200 bg-white text-navy-900 hover:border-brand-purple/50"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <button
                type="button"
                disabled={submitting || answers.some((a) => a === -1)}
                onClick={() => finishActiveGame(activeGame)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-7 py-3 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Submit Round
              </button>
            </div>
          )}

          {/* 2. Memory Challenge */}
          {activeGame.id === "memory_challenge" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>
                  Matched Pairs: {memoryDeck.filter((c) => c.matched).length / 2} / 6
                </span>
                <span>Moves: {movesCount}</span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
                {memoryDeck.map((card, idx) => {
                  const revealed = card.matched || flippedIndices.includes(idx);
                  return (
                    <button
                      key={card.uid}
                      type="button"
                      onClick={() => handleFlipCard(idx)}
                      className={`h-24 rounded-2xl border text-sm font-extrabold transition-all ${
                        card.matched
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : revealed
                          ? "border-brand-purple bg-purple-50 text-brand-purple"
                          : "border-navy-800 bg-gradient-to-br from-navy-900 to-indigo-900 text-sky-200 hover:opacity-95"
                      }`}
                    >
                      {revealed ? card.label : "?"}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Number Sequence Puzzle */}
          {activeGame.id === "puzzle_game" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Click any two tiles to swap them until numbers read <strong>1 to 8</strong> in order!
                </span>
                <span>Swaps: {puzzleSwaps}</span>
              </div>

              <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
                {puzzleTiles.map((num, idx) => {
                  const isCorrectSpot = num === idx + 1;
                  const isSelected = selectedTileIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePuzzleTileClick(idx)}
                      className={`h-20 rounded-2xl border text-2xl font-extrabold transition-all ${
                        isSelected
                          ? "border-brand-purple bg-brand-purple text-white scale-105 shadow-glow"
                          : isCorrectSpot
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : "border-slate-300 bg-slate-50 text-navy-900 hover:bg-indigo-50"
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPuzzleTiles(createShuffledPuzzleTiles());
                    setSelectedTileIdx(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-navy-900 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reshuffle
                </button>
                <button
                  type="button"
                  onClick={() => finishActiveGame(activeGame)}
                  className="rounded-xl bg-navy-900 px-5 py-2 text-xs font-bold text-white hover:bg-navy-800"
                >
                  Finish Puzzle Round
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        /* GAME CATALOG GRID */
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <article
              key={game.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-card"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-purple-50 border border-purple-200 px-3 py-1 text-[11px] font-bold text-brand-purple">
                    {game.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {game.time_limit_seconds}s
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-navy-900">{game.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {game.description}
                </p>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-blue-700">
                  <Brain className="h-3.5 w-3.5" />
                  {game.age_note}
                </p>
              </div>

              <button
                type="button"
                onClick={() => startGame(game)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
              >
                <Sparkles className="h-4 w-4" />
                Play Timed Round (+10 pts)
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Recent Game Sessions */}
      {(data?.recent_sessions || []).length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-navy-900">Recent Game Sessions</h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {data.recent_sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-navy-900">{s.game_title}</p>
                  <p className="text-slate-500">
                    Score {s.score}/{s.max_score} • {s.duration_seconds}s
                  </p>
                </div>
                <span className="font-extrabold text-emerald-700">
                  {s.points_awarded > 0 ? `+${s.points_awarded} pts` : "Practice"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

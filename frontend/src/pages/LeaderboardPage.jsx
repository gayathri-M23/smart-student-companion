import { useEffect, useState } from "react";
import { Flame, Loader2, Lock, Medal, Trophy } from "lucide-react";
import { fetchLeaderboards } from "../services/api";

export default function LeaderboardPage() {
  const [boards, setBoards] = useState(null);
  const [tab, setTab] = useState("class");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchLeaderboards()
      .then((res) => {
        setBoards(res);
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading verified leaderboards...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const activeRows =
    tab === "class" ? boards?.class_leaderboard || [] : boards?.city_leaderboard || [];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-200 border border-white/15">
              <Medal className="h-3.5 w-3.5" />
              Verified Learning Rankings
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Class &amp; City Leaderboards
            </h1>
            <p className="mt-1 text-sm text-slate-200">
              Rankings are calculated directly from verified learning tasks, chapter tests, challenges, and streaks.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 border border-emerald-400/30 px-4 py-2 text-xs font-bold text-emerald-200 shrink-0">
            <Lock className="h-3.5 w-3.5" />
            Zero Private Contact Info Shown
          </span>
        </div>
      </section>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1 w-full sm:w-80">
            <button
              type="button"
              onClick={() => setTab("class")}
              className={`rounded-xl py-2 text-xs font-bold transition-all ${
                tab === "class"
                  ? "bg-white text-navy-900 shadow-sm"
                  : "text-slate-600 hover:text-navy-900"
              }`}
            >
              Class / Learning Group
            </button>
            <button
              type="button"
              onClick={() => setTab("city")}
              className={`rounded-xl py-2 text-xs font-bold transition-all ${
                tab === "city"
                  ? "bg-white text-navy-900 shadow-sm"
                  : "text-slate-600 hover:text-navy-900"
              }`}
            >
              City ({boards?.city})
            </button>
          </div>
          <p className="text-xs font-semibold text-slate-500">
            {tab === "class" ? boards?.learning_group : `Learners in ${boards?.city}`}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-3">Rank</th>
                <th className="py-3 px-3">Learner</th>
                <th className="py-3 px-3">Class / Group</th>
                <th className="py-3 px-3">Streak</th>
                <th className="py-3 px-3 text-right">Verified Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeRows.map((row) => (
                <tr
                  key={`${tab}-${row.username}`}
                  className={row.is_current_user ? "bg-purple-50/70 font-semibold" : "hover:bg-slate-50"}
                >
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold ${
                        row.rank === 1
                          ? "bg-amber-400 text-navy-950"
                          : row.rank === 2
                          ? "bg-slate-300 text-navy-950"
                          : row.rank === 3
                          ? "bg-amber-700 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      #{row.rank}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <p className="text-navy-900 font-bold">
                      {row.full_name} {row.is_current_user ? "(You)" : ""}
                    </p>
                    <p className="text-xs text-slate-500">@{row.username}</p>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">
                    {row.current_class_or_year} • {row.learning_group}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-orange-500" />
                      {row.current_streak}d
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-extrabold text-navy-900">
                    <span className="inline-flex items-center gap-1">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" />
                      {row.total_points}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

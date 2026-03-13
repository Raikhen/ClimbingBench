'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { LeaderboardEntry } from '@/lib/types';

interface HumanBaseline {
  total_responses: number;
  total_sessions: number;
  overall_percentage: number;
  avg_session_score: number;
}

interface LeaderboardData {
  leaderboard: LeaderboardEntry[];
  human_baseline: HumanBaseline | null;
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span className="rank-badge gold">1</span>;
  if (rank === 2) return <span className="rank-badge silver">2</span>;
  if (rank === 3) return <span className="rank-badge bronze">3</span>;
  return <span className="text-muted font-mono text-sm">{rank}</span>;
}

export default function Leaderboard() {
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'rank' | 'score'>('rank');
  const [sortAsc, setSortAsc] = useState(true);
  // Score is the only sortable column; rank is always default

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  async function fetchLeaderboard() {
    try {
      const response = await fetch('/api/results');
      if (!response.ok) {
        throw new Error('Failed to fetch leaderboard');
      }
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }

  function handleSort(field: 'rank' | 'score') {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === 'rank');
    }
  }

  function getSortedEntries(): LeaderboardEntry[] {
    if (!data?.leaderboard) return [];

    return [...data.leaderboard].sort((a, b) => {
      const multiplier = sortAsc ? 1 : -1;
      if (sortField === 'rank') {
        return (a.rank - b.rank) * multiplier;
      } else {
        return (a.score_avg3 - b.score_avg3) * multiplier;
      }
    });
  }

  function getScoreBadgeClass(score: number): string {
    if (score >= 70) return 'score-badge high';
    if (score >= 40) return 'score-badge medium';
    return 'score-badge low';
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12" role="status" aria-label="Loading leaderboard">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-error mb-4">{error}</p>
        <button
          onClick={fetchLeaderboard}
          className="btn-primary"
        >
          Retry
        </button>
      </div>
    );
  }

  const entries = getSortedEntries();

  return (
    <div className="w-full">
      {/* Human Baseline Card */}
      {data?.human_baseline && (
        <div className="card mb-8 p-4 sm:p-6 border-l-4 border-l-primary">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-primary" aria-hidden="true">
                  <path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <h3 className="text-lg font-semibold">
                  Human Baseline
                </h3>
              </div>
              <p className="text-sm text-muted mt-1">
                {data.human_baseline.total_sessions} participants, {data.human_baseline.total_responses} responses
              </p>
            </div>
            <div className="sm:text-right">
              <div className={getScoreBadgeClass(data.human_baseline.overall_percentage)}>
                {data.human_baseline.overall_percentage.toFixed(1)}%
              </div>
              <p className="text-sm text-muted mt-1">
                Overall accuracy
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard Table */}
      {entries.length > 0 ? (
        <div className="overflow-x-auto" role="region" aria-label="Leaderboard results" tabIndex={0}>
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Model</th>
                <th className="hidden sm:table-cell">Organization</th>
                <th
                  role="columnheader"
                  aria-sort={sortField === 'score' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="text-right"
                >
                  <button
                    className="cursor-pointer hover:text-primary transition-colors w-full text-right"
                    onClick={() => handleSort('score')}
                  >
                    Score (AVG@3) {sortField === 'score' && (
                      <span className="text-primary">{sortAsc ? '\u25B2' : '\u25BC'}</span>
                    )}
                  </button>
                </th>
                <th className="text-right">Runs</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.model_id}>
                  <td>
                    <RankBadge rank={entry.rank} />
                  </td>
                  <td>
                    <Link
                      href={`/results/${encodeURIComponent(entry.model_id)}`}
                      className="text-accent hover:underline font-medium"
                    >
                      {entry.model_name}
                    </Link>
                  </td>
                  <td className="text-muted hidden sm:table-cell">
                    {entry.provider}
                  </td>
                  <td className="text-right">
                    <span className={getScoreBadgeClass(entry.score_avg3)}>
                      {entry.score_avg3.toFixed(1)}%
                    </span>

                  </td>
                  <td className="text-right text-muted">
                    {entry.scores.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-muted font-medium">No benchmark results yet.</p>
          <p className="mt-1 text-sm text-muted opacity-70">
            Run the benchmark to see results here.
          </p>
        </div>
      )}
    </div>
  );
}

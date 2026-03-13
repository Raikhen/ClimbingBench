'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';

interface ModelResults {
  model_id: string;
  model_name: string;
  provider: string;
  avg_score: number;
  runs: Array<{
    id: string;
    run_number: number;
    score_percentage: number;
    correct_answers: number;
    total_questions: number;
    created_at: string;
  }>;
}

export default function ModelResultsPage({ params }: { params: Promise<{ model: string }> }) {
  const { model } = use(params);
  const [results, setResults] = useState<ModelResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchResults() {
      try {
        const response = await fetch(`/api/results?model=${encodeURIComponent(model)}`);
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('No results found for this model');
          }
          throw new Error('Failed to fetch results');
        }
        const data = await response.json();
        setResults(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchResults();
  }, [model]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12" role="status" aria-label="Loading results">
        <div className="spinner" />
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="text-center py-12">
        <p className="text-error mb-4">{error || 'No results found'}</p>
        <Link href="/" className="text-accent hover:underline">
          Back to Leaderboard
        </Link>
      </div>
    );
  }

  const getScoreColor = (percentage: number) => {
    if (percentage >= 70) return 'text-success';
    if (percentage >= 40) return 'text-warning';
    return 'text-error';
  };

  return (
    <div>
      <Link href="/" className="inline-flex items-center gap-1 text-accent hover:underline mb-6 text-sm font-medium">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M15.75 19.5L8.25 12l7.5-7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        Back to Leaderboard
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">{results.model_name}</h1>
        <span className="text-sm text-muted">
          {results.provider}
        </span>
      </div>

      {/* Overall Score */}
      <div className="card p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Overall Performance</h2>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
          <div className="flex items-center gap-4 sm:block">
            <div className={`text-4xl font-bold ${getScoreColor(results.avg_score)}`}>
              {results.avg_score.toFixed(1)}%
            </div>
            <p className="text-sm text-muted">AVG@{results.runs.length}</p>
          </div>
          <div className="flex-1">
            <div className="progress-track h-3">
              <div
                className="progress-fill h-full"
                style={{ width: `${Math.min(results.avg_score, 100)}%` }}
              />
            </div>
          </div>
          <div className="text-sm text-muted">
            {results.runs.length} run{results.runs.length !== 1 ? 's' : ''} completed
          </div>
        </div>
      </div>

      {/* Run History */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-4">Run History</h2>
        <div className="overflow-x-auto" role="region" aria-label="Run history" tabIndex={0}>
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Run</th>
                <th>Score</th>
                <th>Correct</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {results.runs.map((run) => (
                <tr key={run.id}>
                  <td className="font-mono text-sm">#{run.run_number}</td>
                  <td>
                    <span className={`font-medium ${getScoreColor(run.score_percentage)}`}>
                      {run.score_percentage.toFixed(1)}%
                    </span>
                    <span className="score-bar-track ml-2">
                      <span
                        className="score-bar-fill"
                        style={{ width: `${Math.min(run.score_percentage, 100)}%` }}
                      />
                    </span>
                  </td>
                  <td className="text-muted">
                    {run.correct_answers}/{run.total_questions}
                  </td>
                  <td className="text-muted">
                    {new Date(run.created_at).toLocaleDateString()}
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

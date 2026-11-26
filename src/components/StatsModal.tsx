import { Award, RotateCcw, Trophy, X } from 'lucide-react';
import type { PlayerStats, TimerPreset } from '../game/types';

interface StatsModalProps {
  stats: PlayerStats;
  onClose: () => void;
  onReset: () => void;
}

const TIMERS: TimerPreset[] = [60, 90, 120];

export function StatsModal({ stats, onClose, onReset }: StatsModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title-wrap">
            <Trophy size={20} className="modal-icon" />
            <h2 id="stats-modal-title">Pack Records</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close stats">
            <X size={18} />
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-tile stat-tile-accent">
            <span className="stat-value">{stats.bestScore.toLocaleString()}</span>
            <span className="stat-label">Best Score</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{stats.bestPercent}%</span>
            <span className="stat-label">Best Clear</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{stats.roundsPlayed}</span>
            <span className="stat-label">Rounds</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{stats.totalWordsFound.toLocaleString()}</span>
            <span className="stat-label">Words Found</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{stats.pangramFinds}</span>
            <span className="stat-label">Pangram Rounds</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{stats.topDogRounds}</span>
            <span className="stat-label">Top Dog Ranks</span>
          </div>
        </div>

        <div className="timer-records">
          <h3>Best Score by Timer</h3>
          <div className="timer-records-row">
            {TIMERS.map((t) => (
              <div key={t} className="timer-record-pill">
                <span className="timer-record-key">{t}s</span>
                <span className="timer-record-val">
                  {(stats.bestScoreByTimer[t] ?? 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {stats.longestWordFound && (
          <div className="longest-word-row">
            <Award size={16} />
            <span>
              Longest word fetched: <strong>{stats.longestWordFound}</strong>
            </span>
          </div>
        )}

        <div className="modal-footer">
          <button type="button" className="btn-ghost-danger" onClick={onReset}>
            <RotateCcw size={14} />
            Reset local stats
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            Back to game
          </button>
        </div>
      </div>
    </div>
  );
}

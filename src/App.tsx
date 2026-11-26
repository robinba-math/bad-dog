import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerDownLeft,
  Delete,
  Flag,
  Play,
  Repeat,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import { DogMascot } from './components/DogMascot';
import { StatsModal } from './components/StatsModal';
import { WordBoard } from './components/WordBoard';
import {
  createPuzzle,
  DOG_QUIPS,
  evaluateGuess,
  getDogRank,
  pickQuip,
  scrambleLetters,
} from './game/engine';
import {
  DEFAULT_STATS,
  loadPrefs,
  loadStats,
  recordRoundStats,
  savePrefs,
  saveStats,
} from './game/storage';
import type {
  DogMood,
  GamePhase,
  PlayerStats,
  Puzzle,
  RackSizeOption,
  RoundRecords,
  TimerPreset,
} from './game/types';

const TIMER_PRESETS: TimerPreset[] = [60, 90, 120];
const RACK_OPTIONS: { value: RackSizeOption; label: string }[] = [
  { value: 'mixed', label: '4–5' },
  { value: 4, label: '4L' },
  { value: 5, label: '5L' },
];

function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [timerPreset, setTimerPreset] = useState<TimerPreset>(initialPrefs.timerPreset);
  const [rackSize, setRackSize] = useState<RackSizeOption>(initialPrefs.rackSize);

  const recentRacksRef = useRef<Set<string>>(new Set());

  const [puzzle, setPuzzle] = useState<Puzzle>(() => {
    const first = createPuzzle(initialPrefs.rackSize);
    recentRacksRef.current.add(first.rackKey);
    return first;
  });

  const [rackLetters, setRackLetters] = useState<string[]>(() => puzzle.letters);
  // Reusable letters: store the typed/clicked letter sequence directly
  const [guessLetters, setGuessLetters] = useState<string[]>([]);
  const [pressedTileIdx, setPressedTileIdx] = useState<number | null>(null);
  const [foundWords, setFoundWords] = useState<Set<string>>(() => new Set());
  const [lastFoundWord, setLastFoundWord] = useState<string | null>(null);
  const [score, setScore] = useState<number>(0);
  const [phase, setPhase] = useState<GamePhase>('playing');
  const [timeLeft, setTimeLeft] = useState<number>(initialPrefs.timerPreset);

  const [dogMood, setDogMood] = useState<DogMood>('idle');
  const [dogMessage, setDogMessage] = useState<string>(() => pickQuip(DOG_QUIPS.idle));
  const [scorePopup, setScorePopup] = useState<{ id: number; text: string; big: boolean } | null>(
    null,
  );
  const [shakeGuess, setShakeGuess] = useState<boolean>(false);
  const [wobbleRack, setWobbleRack] = useState<boolean>(false);

  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const [roundRecords, setRoundRecords] = useState<RoundRecords | null>(null);
  const [showStats, setShowStats] = useState<boolean>(false);

  const moodTimerRef = useRef<number | null>(null);
  const popupTimerRef = useRef<number | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const roundRecordedRef = useRef<boolean>(false);
  const endTimeRef = useRef<number>(Date.now() + initialPrefs.timerPreset * 1000);

  const validWordSet = useMemo(() => new Set(puzzle.words), [puzzle.words]);
  const pangramSet = useMemo(() => new Set(puzzle.pangrams), [puzzle.pangrams]);

  const currentGuess = useMemo(() => guessLetters.join(''), [guessLetters]);

  const maxGuessLen = Math.max(puzzle.maxLength + 2, 14);

  const foundPangram = useMemo(() => {
    for (const w of foundWords) {
      if (pangramSet.has(w)) return true;
    }
    return false;
  }, [foundWords, pangramSet]);

  const featuredPangram = useMemo(() => {
    if (puzzle.pangrams.length === 0) return puzzle.words[puzzle.words.length - 1] ?? '';
    return [...puzzle.pangrams].sort((a, b) => b.length - a.length || a.localeCompare(b))[0];
  }, [puzzle.pangrams, puzzle.words]);

  const roundRank = useMemo(
    () => getDogRank(foundWords.size, puzzle.words.length, foundPangram),
    [foundWords.size, puzzle.words.length, foundPangram],
  );

  const clearMoodTimeout = useCallback(() => {
    if (moodTimerRef.current !== null) {
      window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = null;
    }
  }, []);

  const flashMood = useCallback(
    (mood: DogMood, message: string, durationMs = 1500) => {
      clearMoodTimeout();
      setDogMood(mood);
      setDogMessage(message);
      moodTimerRef.current = window.setTimeout(() => {
        setDogMood((prev) => {
          if (prev === 'roundOver' || prev === 'sad') return prev;
          return 'idle';
        });
      }, durationMs);
    },
    [clearMoodTimeout],
  );

  const pulseRackTile = useCallback((idx: number) => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
    }
    setPressedTileIdx(idx);
    pressTimerRef.current = window.setTimeout(() => {
      setPressedTileIdx(null);
    }, 130);
  }, []);

  const finishRound = useCallback(
    (reason: 'timeout' | 'giveup' | 'cleared') => {
      if (roundRecordedRef.current) return;
      roundRecordedRef.current = true;
      clearMoodTimeout();
      setPhase('ended');
      setGuessLetters([]);

      const foundList = Array.from(foundWords);
      const hasPan = foundList.some((w) => pangramSet.has(w));
      const rank = getDogRank(foundList.length, puzzle.words.length, hasPan);

      if (reason === 'cleared') {
        setDogMood('roundOver');
        setDogMessage('EVERY SINGLE WORD!! Certified legendary hound!');
      } else if (reason === 'giveup') {
        setDogMood('roundOver');
        setDogMessage(`Called it early — ${rank.title}! Check the missed words below.`);
      } else {
        setDogMood('sad');
        setDogMessage(`*whimper* Time's up! ${rank.title} — ${foundList.length}/${puzzle.words.length} fetched.`);
      }

      setStats((prev) => {
        const { nextStats, records } = recordRoundStats(prev, {
          score,
          timerPreset,
          foundWords: foundList,
          totalWords: puzzle.words.length,
          foundPangram: hasPan,
          rank,
        });
        saveStats(nextStats);
        setRoundRecords(records);
        return nextStats;
      });
    },
    [clearMoodTimeout, foundWords, pangramSet, puzzle.words.length, score, timerPreset],
  );

  const startNewRound = useCallback(
    (nextTimer: TimerPreset = timerPreset, nextSize: RackSizeOption = rackSize) => {
      clearMoodTimeout();
      if (recentRacksRef.current.size > 40) {
        recentRacksRef.current.clear();
      }
      const nextPuzzle = createPuzzle(nextSize, recentRacksRef.current);
      recentRacksRef.current.add(nextPuzzle.rackKey);

      roundRecordedRef.current = false;
      endTimeRef.current = Date.now() + nextTimer * 1000;

      setPuzzle(nextPuzzle);
      setRackLetters(nextPuzzle.letters);
      setGuessLetters([]);
      setFoundWords(new Set());
      setLastFoundWord(null);
      setScore(0);
      setPhase('playing');
      setTimeLeft(nextTimer);
      setRoundRecords(null);
      setScorePopup(null);
      setDogMood('idle');
      setDogMessage(pickQuip(DOG_QUIPS.idle));
    },
    [clearMoodTimeout, rackSize, timerPreset],
  );

  // Accurate countdown loop
  useEffect(() => {
    if (phase !== 'playing') return;

    const tick = () => {
      const remaining = (endTimeRef.current - Date.now()) / 1000;
      if (remaining <= 0) {
        setTimeLeft(0);
        finishRound('timeout');
      } else {
        setTimeLeft(remaining);
      }
    };

    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [phase, finishRound]);

  // Trigger hurry mood when timer enters final 15s (only if idle)
  useEffect(() => {
    if (phase === 'playing' && timeLeft <= 15 && timeLeft > 0 && dogMood === 'idle') {
      setDogMood('hurry');
      setDogMessage(pickQuip(DOG_QUIPS.hurry));
    }
  }, [phase, timeLeft, dogMood]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      clearMoodTimeout();
      if (popupTimerRef.current !== null) window.clearTimeout(popupTimerRef.current);
      if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current);
    };
  }, [clearMoodTimeout]);

  const handlePickLetter = useCallback(
    (rackIdx: number) => {
      if (phase !== 'playing') return;
      const letter = rackLetters[rackIdx];
      if (!letter) return;
      pulseRackTile(rackIdx);
      setGuessLetters((prev) => {
        if (prev.length >= maxGuessLen) return prev;
        return [...prev, letter];
      });
      if (dogMood === 'idle' || dogMood === 'hurry') {
        setDogMood('typing');
      }
    },
    [phase, rackLetters, pulseRackTile, maxGuessLen, dogMood],
  );

  const handleRemoveGuessIndex = useCallback(
    (posInGuess: number) => {
      if (phase !== 'playing') return;
      setGuessLetters((prev) => prev.filter((_, i) => i !== posInGuess));
    },
    [phase],
  );

  const handleBackspace = useCallback(() => {
    if (phase !== 'playing') return;
    setGuessLetters((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
  }, [phase]);

  const handleClear = useCallback(() => {
    if (phase !== 'playing') return;
    setGuessLetters([]);
  }, [phase]);

  const handleShuffle = useCallback(() => {
    if (phase !== 'playing') return;
    setRackLetters((prev) => scrambleLetters(prev));
  }, [phase]);

  const triggerShake = useCallback(() => {
    setShakeGuess(false);
    window.requestAnimationFrame(() => {
      setShakeGuess(true);
      window.setTimeout(() => setShakeGuess(false), 380);
    });
  }, []);

  const triggerRackWobble = useCallback(() => {
    setWobbleRack(false);
    window.requestAnimationFrame(() => {
      setWobbleRack(true);
      window.setTimeout(() => setWobbleRack(false), 320);
    });
  }, []);

  const handleSubmit = useCallback(() => {
    if (phase !== 'playing') return;
    if (currentGuess.length === 0) return;

    const result = evaluateGuess(currentGuess, rackLetters, validWordSet, foundWords);

    if (result.status === 'found') {
      const nextFound = new Set(foundWords);
      nextFound.add(result.word);
      const nextScore = score + result.points;
      setFoundWords(nextFound);
      setLastFoundWord(result.word);
      setScore(nextScore);
      setGuessLetters([]);

      const isBig = result.isPangram || result.word.length >= 6;
      flashMood(
        isBig ? 'big' : 'good',
        result.isPangram
          ? `${result.word}! ${pickQuip(DOG_QUIPS.big)}`
          : `${result.word}! ${pickQuip(DOG_QUIPS.good)}`,
        isBig ? 2200 : 1400,
      );

      if (popupTimerRef.current !== null) window.clearTimeout(popupTimerRef.current);
      setScorePopup({
        id: Date.now(),
        text: `+${result.points}${result.isPangram ? ' ★' : ''}`,
        big: result.isPangram,
      });
      popupTimerRef.current = window.setTimeout(() => setScorePopup(null), 1100);

      // Instant victory if player cleared every single word!
      if (nextFound.size === puzzle.words.length && !roundRecordedRef.current) {
        roundRecordedRef.current = true;
        window.setTimeout(() => {
          clearMoodTimeout();
          setPhase('ended');
          const foundList = Array.from(nextFound);
          const rank = getDogRank(foundList.length, puzzle.words.length, true);
          setDogMood('roundOver');
          setDogMessage('EVERY SINGLE WORD!! Certified legendary hound!');
          setStats((prev) => {
            const { nextStats, records } = recordRoundStats(prev, {
              score: nextScore,
              timerPreset,
              foundWords: foundList,
              totalWords: puzzle.words.length,
              foundPangram: true,
              rank,
            });
            saveStats(nextStats);
            setRoundRecords(records);
            return nextStats;
          });
        }, 250);
      }
      return;
    }

    // Invalid / duplicate feedback
    triggerShake();
    setGuessLetters([]);

    if (result.status === 'duplicate') {
      flashMood('duplicate', `${result.word} — ${pickQuip(DOG_QUIPS.duplicate)}`, 1400);
    } else if (result.status === 'too_short') {
      flashMood('bad', pickQuip(DOG_QUIPS.tooShort), 1300);
    } else if (result.status === 'invalid_letters') {
      flashMood('bad', pickQuip(DOG_QUIPS.invalidLetters), 1400);
    } else {
      flashMood('bad', `"${result.word}"? ${pickQuip(DOG_QUIPS.bad)}`, 1500);
    }
  }, [
    clearMoodTimeout,
    currentGuess,
    flashMood,
    foundWords,
    phase,
    puzzle.words.length,
    rackLetters,
    score,
    timerPreset,
    triggerShake,
    validWordSet,
  ]);

  // Global keyboard handler — play immediately without focusing an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showStats) {
        if (e.key === 'Escape') setShowStats(false);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (phase === 'ended') {
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        handleShuffle();
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        const ch = e.key.toUpperCase();
        const matchingIdx = rackLetters.indexOf(ch);
        if (matchingIdx !== -1) {
          handlePickLetter(matchingIdx);
        } else {
          triggerRackWobble();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleBackspace,
    handleClear,
    handlePickLetter,
    handleShuffle,
    handleSubmit,
    phase,
    rackLetters,
    showStats,
    triggerRackWobble,
  ]);

  const handleTimerChange = (next: TimerPreset) => {
    if (next === timerPreset) return;
    setTimerPreset(next);
    savePrefs({ timerPreset: next, rackSize });
    startNewRound(next, rackSize);
  };

  const handleRackSizeChange = (next: RackSizeOption) => {
    if (next === rackSize) return;
    setRackSize(next);
    savePrefs({ timerPreset, rackSize: next });
    startNewRound(timerPreset, next);
  };

  const handleResetStats = () => {
    const fresh = { ...DEFAULT_STATS, bestScoreByTimer: { ...DEFAULT_STATS.bestScoreByTimer } };
    setStats(fresh);
    saveStats(fresh);
  };

  const timeProgress = Math.max(0, Math.min(100, (timeLeft / timerPreset) * 100));
  const timerStateClass =
    phase === 'ended'
      ? 'timer-ended'
      : timeLeft <= 15
        ? 'timer-urgent'
        : timeLeft <= 30
          ? 'timer-warn'
          : 'timer-calm';

  const foundPercent =
    puzzle.words.length > 0 ? Math.round((foundWords.size / puzzle.words.length) * 100) : 0;

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="top-bar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="19" height="19" fill="currentColor">
              <circle cx="9.5" cy="11.5" r="3.2" />
              <circle cx="16" cy="8.2" r="3.2" />
              <circle cx="22.5" cy="11.5" r="3.2" />
              <path d="M8.5 21.5c0-4 3.4-7 7.5-7s7.5 3 7.5 7c0 2.8-2.2 4.5-4.6 4.5-1.3 0-2-.5-2.9-.5s-1.6.5-2.9.5c-2.4 0-4.6-1.7-4.6-4.5z" />
            </svg>
          </div>
          <div className="brand-copy">
            <h1 className="brand-title">Bad Dog</h1>
            <span className="brand-tag">Reuse letters freely</span>
          </div>
        </div>

        <div className="top-controls">
          <div className="segmented" role="group" aria-label="Timer preset">
            {TIMER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`seg-btn ${timerPreset === preset ? 'seg-btn-active' : ''}`}
                onClick={() => handleTimerChange(preset)}
                title={`Start a ${preset}-second round`}
              >
                {preset}s
              </button>
            ))}
          </div>

          <div className="segmented" role="group" aria-label="Letter count">
            {RACK_OPTIONS.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                className={`seg-btn ${rackSize === opt.value ? 'seg-btn-active' : ''}`}
                onClick={() => handleRackSizeChange(opt.value)}
                title={
                  opt.value === 'mixed'
                    ? 'Mix of 4- and 5-letter racks'
                    : `${opt.value} distinct reusable letters`
                }
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="stats-trigger"
            onClick={() => setShowStats(true)}
            title="View high scores and stats"
          >
            <Trophy size={16} />
            <span>{stats.bestScore > 0 ? stats.bestScore.toLocaleString() : 'Stats'}</span>
          </button>
        </div>
      </header>

      {/* Main Play Deck */}
      <main className="main-content">
        <section className="play-deck" aria-label="Active letters and timer">
          {/* Timer bar across top edge of play deck */}
          <div className="timer-bar-track" aria-hidden="true">
            <div
              className={`timer-bar-fill ${timerStateClass}`}
              style={{ width: `${timeProgress}%` }}
            />
          </div>

          {/* Mascot + HUD row */}
          <div className="deck-hud">
            <div className="mascot-area">
              <DogMascot
                mood={dogMood}
                rankId={phase === 'ended' ? roundRank.id : undefined}
                size={58}
              />
              <div className="speech-bubble" role="status" aria-live="polite">
                <span>{dogMessage}</span>
              </div>
            </div>

            <div className="hud-metrics">
              <div className="metric-box">
                <span className="metric-label">Score</span>
                <div className="metric-value-wrap">
                  <span className="metric-value">{score.toLocaleString()}</span>
                  {scorePopup && (
                    <span
                      key={scorePopup.id}
                      className={`score-popup ${scorePopup.big ? 'score-popup-big' : ''}`}
                    >
                      {scorePopup.text}
                    </span>
                  )}
                </div>
              </div>

              <div className="metric-box">
                <span className="metric-label">Found</span>
                <span className="metric-value">
                  {foundWords.size}
                  <span className="metric-denom">/{puzzle.words.length}</span>
                </span>
              </div>

              <div className={`timer-pill ${timerStateClass}`} aria-label="Time remaining">
                <Timer size={16} />
                <span>{formatTime(timeLeft)}</span>
              </div>
            </div>
          </div>

          {phase === 'playing' ? (
            <>
              {/* Side-by-side Letter Rack + Active Guess Tray */}
              <div className="play-stage">
                <div
                  className={`letter-rack ${wobbleRack ? 'anim-wobble' : ''}`}
                  role="group"
                  aria-label="Reusable letters"
                >
                  {rackLetters.map((letter, idx) => (
                    <button
                      key={`${puzzle.id}-${letter}`}
                      type="button"
                      className={`rack-tile rack-tile-reusable ${
                        pressedTileIdx === idx ? 'rack-tile-pressed' : ''
                      }`}
                      onClick={() => handlePickLetter(idx)}
                      aria-label={`Letter ${letter}, reusable`}
                    >
                      {letter}
                    </button>
                  ))}
                </div>

                <div className={`guess-tray ${shakeGuess ? 'anim-shake' : ''}`}>
                  {guessLetters.length === 0 ? (
                    <span className="guess-placeholder">
                      Type a 3+ letter word or tap tiles — repeat freely!
                    </span>
                  ) : (
                    <div className="guess-tiles" aria-label={`Current guess: ${currentGuess}`}>
                      {guessLetters.map((letter, pos) => (
                        <button
                          key={`${pos}-${letter}`}
                          type="button"
                          className="guess-tile"
                          onClick={() => handleRemoveGuessIndex(pos)}
                          title="Click to remove letter"
                        >
                          {letter}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons + Compact Rule Hint */}
              <div className="deck-actions-bar">
                <div className="deck-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleShuffle}
                    title="Shuffle letters (Space)"
                  >
                    <Shuffle size={15} />
                    <span>Shuffle</span>
                    <kbd>Space</kbd>
                  </button>

                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleClear}
                    disabled={guessLetters.length === 0}
                    title="Clear current word (Esc)"
                  >
                    <Delete size={15} />
                    <span>Clear</span>
                    <kbd>Esc</kbd>
                  </button>

                  <button
                    type="button"
                    className="btn-primary btn-submit"
                    onClick={handleSubmit}
                    disabled={guessLetters.length < 3}
                    title="Submit word (Enter)"
                  >
                    <CornerDownLeft size={15} />
                    <span>Fetch Word</span>
                    <kbd>Enter</kbd>
                  </button>

                  <button
                    type="button"
                    className="btn-giveup"
                    onClick={() => finishRound('giveup')}
                    title="End round early and reveal missed words"
                  >
                    <Flag size={14} />
                    <span>End Round</span>
                  </button>
                </div>

                <p className="rack-hint">
                  <Repeat size={12} />
                  <span>
                    Unlimited reuse · All {rackLetters.length} = <strong>★ Top Dog</strong>
                  </span>
                </p>
              </div>
            </>
          ) : (
            /* Compact Round Over Summary Strip */
            <div className="round-summary">
              <div className="summary-rank">
                <div className="summary-rank-top">
                  <span className={`rank-badge rank-${roundRank.id}`}>
                    <Sparkles size={13} />
                    {roundRank.title}
                  </span>
                  {roundRecords?.isNewBestScore && (
                    <span className="record-ribbon">New High Score!</span>
                  )}
                  {!roundRecords?.isNewBestScore && roundRecords?.isNewTimerBest && (
                    <span className="record-ribbon">New {timerPreset}s Record!</span>
                  )}
                </div>
                <p className="rank-subtitle">{roundRank.subtitle}</p>
              </div>

              <div className="summary-pills">
                <div className="summary-pill">
                  <strong>{foundPercent}%</strong>
                  <span>cleared</span>
                </div>
                <div className="summary-pill">
                  <strong>
                    {foundWords.size}/{puzzle.words.length}
                  </strong>
                  <span>words</span>
                </div>
                <div className="summary-pill">
                  <strong>{featuredPangram}</strong>
                  <span>top pangram</span>
                </div>
              </div>

              <div className="summary-cta">
                <button
                  type="button"
                  className="btn-primary btn-play-again"
                  onClick={() => startNewRound()}
                >
                  <Play size={15} />
                  <span>Next Round</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Ascending-Length Word Blanks Board */}
        <WordBoard
          puzzle={puzzle}
          foundWords={foundWords}
          pangramSet={pangramSet}
          lastFoundWord={lastFoundWord}
          phase={phase}
        />
      </main>

      {showStats && (
        <StatsModal
          stats={stats}
          onClose={() => setShowStats(false)}
          onReset={handleResetStats}
        />
      )}
    </div>
  );
}

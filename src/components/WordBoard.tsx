import type { GamePhase, Puzzle } from '../game/types';

interface WordBoardProps {
  puzzle: Puzzle;
  foundWords: ReadonlySet<string>;
  pangramSet: ReadonlySet<string>;
  lastFoundWord: string | null;
  phase: GamePhase;
}

function getDefinitionUrl(word: string): string {
  return `https://en.wiktionary.org/wiki/${encodeURIComponent(word.toLowerCase())}#English`;
}

export function WordBoard({
  puzzle,
  foundWords,
  pangramSet,
  lastFoundWord,
  phase,
}: WordBoardProps) {
  const isEnded = phase === 'ended';
  const foundPangrams = puzzle.pangrams.reduce((acc, w) => acc + (foundWords.has(w) ? 1 : 0), 0);

  return (
    <section className="board-panel" aria-label="Word blanks">
      <div className="board-header">
        <div className="board-title-group">
          <h2 className="board-heading">Word Yard</h2>
          <span className="board-sub">
            {isEnded
              ? 'Click any word to look up its definition'
              : 'Ascending length · A–Z within each group'}
          </span>
        </div>

        <div className="board-right-meta">
          <span
            className={`pangram-counter ${
              foundPangrams > 0 ? 'pangram-counter-active' : ''
            }`}
            title="Words using every letter on the rack at least once"
          >
            ★ Pangrams: {foundPangrams}/{puzzle.pangrams.length}
          </span>

          {isEnded && (
            <div className="board-legend" aria-label="Color key">
              <span className="legend-pill legend-found">Found</span>
              <span className="legend-pill legend-missed">Missed</span>
            </div>
          )}
        </div>
      </div>

      <div className="length-groups">
        {puzzle.lengths.map((len) => {
          const words = puzzle.wordsByLength[len];
          const foundInGroup = words.reduce((acc, w) => acc + (foundWords.has(w) ? 1 : 0), 0);
          const allFound = foundInGroup === words.length;
          const isMaxGroup = len === puzzle.maxLength;
          const isCompactTail = words.length <= 4;

          return (
            <div
              key={len}
              className={`length-group ${isCompactTail ? 'length-group-inline' : 'length-group-full'} ${
                isMaxGroup ? 'length-group-max' : ''
              }`}
            >
              <div className="length-group-badge" title={`${len}-letter words`}>
                <span className="length-label">{len}L</span>
                <span className={`length-count ${allFound ? 'length-count-done' : ''}`}>
                  {foundInGroup}/{words.length}
                </span>
              </div>

              <div className="word-grid" data-length={len}>
                {words.map((word) => {
                  const isFound = foundWords.has(word);
                  const isMissed = isEnded && !isFound;
                  const isRecent = isFound && word === lastFoundWord;
                  const isPangram = pangramSet.has(word);

                  const slotClass = isFound
                    ? isPangram
                      ? 'word-slot word-slot-jackpot'
                      : 'word-slot word-slot-found'
                    : isMissed
                      ? isPangram
                        ? 'word-slot word-slot-missed word-slot-missed-pangram'
                        : 'word-slot word-slot-missed'
                      : 'word-slot word-slot-hidden';

                  const cells = word.split('').map((letter, idx) => (
                    <span key={idx} className="letter-cell">
                      {isFound || isMissed ? letter : ''}
                    </span>
                  ));

                  if (isEnded) {
                    const tip = isPangram
                      ? `Top Dog Pangram — look up ${word} on Wiktionary`
                      : `Look up ${word} on Wiktionary`;
                    return (
                      <a
                        key={word}
                        href={getDefinitionUrl(word)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${slotClass} word-slot-link ${
                          isRecent ? 'word-slot-recent' : ''
                        }`}
                        title={tip}
                        aria-label={`${word}, ${isFound ? 'found' : 'missed'}${
                          isPangram ? ', pangram' : ''
                        } — view definition`}
                      >
                        {cells}
                      </a>
                    );
                  }

                  return (
                    <div
                      key={word}
                      className={`${slotClass} ${isRecent ? 'word-slot-recent' : ''}`}
                      title={
                        isFound && isPangram
                          ? 'Top Dog Pangram (uses every rack letter!)'
                          : undefined
                      }
                      aria-label={
                        isFound
                          ? `${word}, found${isPangram ? ', pangram' : ''}`
                          : `${word.length}-letter unsolved word`
                      }
                    >
                      {cells}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

import type { DogMood, DogRankId } from '../game/types';

interface DogMascotProps {
  mood: DogMood;
  rankId?: DogRankId;
  size?: number;
}

export function DogMascot({ mood, rankId, size = 84 }: DogMascotProps) {
  const effectiveMood =
    mood === 'roundOver' && rankId
      ? rankId === 'top-dog' || rankId === 'best-friend'
        ? 'big'
        : rankId === 'good-boy'
          ? 'good'
          : 'bad'
      : mood;

  const isSad = effectiveMood === 'sad';
  const isHappy = effectiveMood === 'good' || effectiveMood === 'big';
  const isBig = effectiveMood === 'big';
  const isBad = effectiveMood === 'bad';
  const isDuplicate = effectiveMood === 'duplicate';
  const isHurry = effectiveMood === 'hurry';
  const isTyping = effectiveMood === 'typing';
  const showCrown = mood === 'roundOver' && rankId === 'top-dog';

  const animClass = isSad
    ? 'dog-anim-sad'
    : isBig
      ? 'dog-anim-zoomies'
      : isHappy
        ? 'dog-anim-bounce'
        : isBad
          ? 'dog-anim-shake'
          : isHurry
            ? 'dog-anim-pant'
            : 'dog-anim-idle';

  return (
    <div
      className={`dog-mascot ${animClass}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" width="100%" height="100%" fill="none">
        {/* Soft shadow underneath */}
        <ellipse cx="60" cy="110" rx="34" ry="6" fill="rgba(43, 33, 27, 0.12)" />

        {/* Tail: tucked & droopy when sad, wagging otherwise */}
        {isSad ? (
          <path
            className="dog-tail-droop"
            d="M84 96 C 95 101, 99 106, 94 109"
            stroke="#C88246"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
        ) : (
          <path
            className={isBig || isHappy ? 'dog-tail-fast' : isBad ? 'dog-tail-still' : 'dog-tail'}
            d="M90 88 C 106 82, 111 66, 102 58"
            stroke="#C88246"
            strokeWidth="9"
            strokeLinecap="round"
          />
        )}

        {/* Body */}
        <path
          d="M34 94 C 34 73, 44 65, 60 65 C 76 65, 86 73, 86 94 C 86 105, 76 108, 60 108 C 44 108, 34 105, 34 94 Z"
          fill="#D99455"
          stroke="#2B211B"
          strokeWidth="3.2"
        />
        {/* Belly patch */}
        <ellipse cx="60" cy="92" rx="15" ry="13" fill="#F8E7CE" />

        {/* Collar */}
        <path
          d="M40 73 Q 60 82 80 73"
          stroke="#D95D39"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M40 73 Q 60 82 80 73"
          stroke="#2B211B"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.25"
        />
        {/* Gold collar tag */}
        <circle cx="60" cy="83" r="5.5" fill="#F2BE42" stroke="#2B211B" strokeWidth="2.4" />

        {/* Paws */}
        <ellipse cx="45" cy="105" rx="9" ry="5.5" fill="#F8E7CE" stroke="#2B211B" strokeWidth="2.8" />
        <ellipse cx="75" cy="105" rx="9" ry="5.5" fill="#F8E7CE" stroke="#2B211B" strokeWidth="2.8" />

        {/* Head group */}
        <g
          style={{
            transformOrigin: '60px 55px',
            transform: isSad
              ? 'translateY(4px) rotate(-4deg)'
              : isTyping
                ? 'rotate(-5deg)'
                : isDuplicate
                  ? 'rotate(7deg)'
                  : isBad
                    ? 'rotate(-3deg)'
                    : 'none',
            transition: 'transform 220ms ease',
          }}
        >
          {/* Left floppy ear */}
          <path
            d={
              isSad
                ? 'M31 45 C 18 55, 16 80, 26 84 C 33 86, 36 70, 35 55 Z'
                : isHappy || isTyping
                  ? 'M32 39 C 16 32, 14 54, 24 63 C 30 68, 36 58, 35 49 Z'
                  : 'M32 42 C 18 46, 15 69, 25 74 C 32 77, 36 65, 36 52 Z'
            }
            fill="#8D4F28"
            stroke="#2B211B"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Right floppy ear */}
          <path
            d={
              isSad
                ? 'M89 45 C 102 55, 104 80, 94 84 C 87 86, 84 70, 85 55 Z'
                : isHappy || isTyping
                  ? 'M88 39 C 104 32, 106 54, 96 63 C 90 68, 84 58, 85 49 Z'
                  : 'M88 42 C 102 46, 105 69, 95 74 C 88 77, 84 65, 84 52 Z'
            }
            fill="#8D4F28"
            stroke="#2B211B"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Head */}
          <rect
            x="29"
            y="24"
            width="62"
            height="50"
            rx="25"
            fill="#E3A162"
            stroke="#2B211B"
            strokeWidth="3.2"
          />

          {/* Mischievous eye patch */}
          <ellipse cx="45" cy="45" rx="12" ry="11" fill="#A45E32" opacity="0.85" />

          {/* Muzzle */}
          <ellipse cx="60" cy="59" rx="17" ry="12.5" fill="#FBF0DE" />

          {/* Eyes */}
          {isSad ? (
            <>
              {/* Big shimmering cartoony puppy-dog eyes */}
              <circle cx="45" cy="46" r="6.8" fill="#2B211B" />
              <circle cx="75" cy="46" r="6.8" fill="#2B211B" />
              {/* Glossy watery lower-rim shimmer */}
              <path
                d="M40.5 50 Q 45 53 49.5 50"
                stroke="#8FD0F8"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <path
                d="M70.5 50 Q 75 53 79.5 50"
                stroke="#8FD0F8"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              {/* Big sparkly puppy catchlights */}
              <circle cx="42.8" cy="43.4" r="2.6" fill="#FFFFFF" />
              <circle cx="47.3" cy="47.6" r="1.2" fill="#FFFFFF" opacity="0.9" />
              <circle cx="72.8" cy="43.4" r="2.6" fill="#FFFFFF" />
              <circle cx="77.3" cy="47.6" r="1.2" fill="#FFFFFF" opacity="0.9" />
              {/* Cute upturned worried eyebrows */}
              <path
                d="M38 38 Q 44 37 49 34"
                stroke="#2B211B"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M82 38 Q 76 37 71 34"
                stroke="#2B211B"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {/* Soft rosy sad cheeks */}
              <ellipse cx="36" cy="54" rx="4.2" ry="2.4" fill="#E88578" opacity="0.45" />
              <ellipse cx="84" cy="54" rx="4.2" ry="2.4" fill="#E88578" opacity="0.45" />
              {/* Animated cartoony teardrop sliding down cheek */}
              <path
                className="dog-tear"
                d="M81 51 C 81 51, 84.6 56, 84.6 58.2 C 84.6 60.2, 83 61.6, 81 61.6 C 79 61.6, 77.4 60.2, 77.4 58.2 C 77.4 56, 81 51, 81 51 Z"
                fill="#7EC8F8"
                stroke="#2B211B"
                strokeWidth="1.7"
              />
            </>
          ) : isBig ? (
            <>
              {/* Happy crescent eyes */}
              <path
                d="M40 46 Q 45 39 50 46"
                stroke="#2B211B"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
              <path
                d="M70 46 Q 75 39 80 46"
                stroke="#2B211B"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            </>
          ) : isBad ? (
            <>
              {/* Cheeky side-eye / furrowed mischievous brow */}
              <circle cx="45" cy="46" r="4.8" fill="#FFFDF8" stroke="#2B211B" strokeWidth="2.2" />
              <circle cx="47.2" cy="46.4" r="2.5" fill="#2B211B" />
              <circle cx="75" cy="46" r="4.8" fill="#FFFDF8" stroke="#2B211B" strokeWidth="2.2" />
              <circle cx="77.2" cy="46.4" r="2.5" fill="#2B211B" />
              <path d="M39 39 L 51 42" stroke="#2B211B" strokeWidth="3" strokeLinecap="round" />
              <path d="M81 39 L 69 42" stroke="#2B211B" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : isHurry ? (
            <>
              {/* Wide urgent eyes */}
              <circle cx="45" cy="46" r="6" fill="#FFFDF8" stroke="#2B211B" strokeWidth="2.4" />
              <circle cx="45" cy="46" r="2.6" fill="#2B211B" />
              <circle cx="75" cy="46" r="6" fill="#FFFDF8" stroke="#2B211B" strokeWidth="2.4" />
              <circle cx="75" cy="46" r="2.6" fill="#2B211B" />
            </>
          ) : (
            <>
              {/* Friendly bright eyes */}
              <circle cx="45" cy="45" r="4.5" fill="#2B211B" />
              <circle cx="46.5" cy="43.5" r="1.6" fill="#FFFFFF" />
              <circle cx="75" cy="45" r="4.5" fill="#2B211B" />
              <circle cx="76.5" cy="43.5" r="1.6" fill="#FFFFFF" />
              {isDuplicate && (
                <>
                  <path d="M40 38 L 50 39" stroke="#2B211B" strokeWidth="2.4" strokeLinecap="round" />
                  <path
                    d="M70 36 Q 75 33 80 37"
                    stroke="#2B211B"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </>
              )}
            </>
          )}

          {/* Nose */}
          <ellipse cx="60" cy="54" rx="6.2" ry="4.5" fill="#2B211B" />
          <ellipse cx="58.2" cy="52.7" rx="1.8" ry="1.1" fill="#FFFFFF" opacity="0.5" />

          {/* Mouth & Tongue */}
          {isSad ? (
            /* Cute quivering cartoony frown */
            <path
              d="M52 65.5 Q 60 58.5 68 65.5"
              stroke="#2B211B"
              strokeWidth="2.9"
              strokeLinecap="round"
            />
          ) : isBad ? (
            <path
              d="M52 64 Q 60 60 68 65"
              stroke="#2B211B"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          ) : isHappy || isHurry ? (
            <>
              <path
                d="M51 61 Q 60 67 69 61"
                stroke="#2B211B"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {/* Happy panting tongue */}
              <path
                d="M56 64 C 56 72, 64 72, 64 64 Z"
                fill="#EE6C6C"
                stroke="#2B211B"
                strokeWidth="2.2"
              />
            </>
          ) : (
            <path
              d="M53 62 Q 56.5 65.5 60 62 Q 63.5 65.5 67 62"
              stroke="#2B211B"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}

          {/* Top Dog Crown */}
          {showCrown && (
            <path
              d="M44 25 L 48 11 L 56 18 L 60 8 L 64 18 L 72 11 L 76 25 Z"
              fill="#F5BE41"
              stroke="#2B211B"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          )}
        </g>

        {/* Floating accent badges */}
        {isSad && (
          /* Tiny cartoony raincloud floating above */
          <g className="dog-cloud" opacity="0.9">
            <path
              d="M91 20 C 88 20, 86 18, 86 15.5 C 86 13.3, 87.6 11.5, 89.7 11.2 C 90.6 8.8, 93 7.2, 95.8 7.2 C 99.1 7.2, 101.8 9.6, 102.3 12.7 C 104.2 13, 105.7 14.6, 105.7 16.5 C 105.7 18.5, 104 20, 102 20 Z"
              fill="#C7E3F6"
              stroke="#2B211B"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="92" y1="23.5" x2="91" y2="27" stroke="#62B2E8" strokeWidth="2" strokeLinecap="round" />
            <line x1="97" y1="23.5" x2="96" y2="27" stroke="#62B2E8" strokeWidth="2" strokeLinecap="round" />
            <line x1="102" y1="23.5" x2="101" y2="27" stroke="#62B2E8" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {isBig && !showCrown && (
          <>
            <path
              d="M17 22 L 19 15 L 21 22 L 28 24 L 21 26 L 19 33 L 17 26 L 10 24 Z"
              fill="#F2B632"
            />
            <path
              d="M99 18 L 100.5 13 L 102 18 L 107 19.5 L 102 21 L 100.5 26 L 99 21 L 94 19.5 Z"
              fill="#D95D39"
            />
          </>
        )}
        {isHurry && (
          <path
            d="M99 24 C 99 24, 104 31, 104 34 C 104 37, 101.8 39, 99 39 C 96.2 39, 94 37, 94 34 C 94 31, 99 24, 99 24 Z"
            fill="#57A9E2"
            stroke="#2B211B"
            strokeWidth="2"
          />
        )}
      </svg>
    </div>
  );
}

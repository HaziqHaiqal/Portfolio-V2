import type { CSSProperties } from 'react';

const DIGITS = Array.from({ length: 20 }, (_, i) => i % 10);

const offset = (index: number) =>
  `translateY(-${index * (100 / DIGITS.length)}%)`;

/** Rolls the digits from one year to the next while its contributions load. */
export default function ActivityLoading({
  from,
  year,
}: {
  from: string;
  year: string;
}) {
  return (
    <div className="flex min-h-[255px] w-full flex-col items-center justify-center gap-5 rounded-2xl border border-white/50 bg-white/90 p-4 shadow-2xl backdrop-blur-sm dark:border-gray-700/50 dark:bg-gray-800/90 md:min-h-[356px] md:rounded-3xl md:p-8">
      <div
        aria-hidden
        className="flex gap-1.5 text-[40px] font-extrabold tabular-nums text-gray-800 dark:text-gray-100 md:gap-2 md:text-[50px]"
      >
        {[...year].map((digit, i) => (
          <div
            key={i}
            className="h-[1.56em] w-[1.16em] rounded-[0.28em] bg-gray-100 text-center leading-[1.56em] dark:bg-gray-700"
          >
            <div className="h-full overflow-hidden [mask-image:linear-gradient(transparent,black_24%,black_76%,transparent)]">
              <div
                className="year-roll"
                style={
                  {
                    '--from': offset(Number(from[i])),
                    transform: offset(Number(digit) + 10),
                    animationDuration: `${0.4 + i * 0.1}s`,
                  } as CSSProperties
                }
              >
                {DIGITS.map((n, index) => (
                  <div key={index}>{n}</div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      <p
        role="status"
        className="animate-pulse text-sm font-semibold text-gray-700 motion-reduce:animate-none dark:text-gray-200 md:text-base"
      >
        Loading {year}...
      </p>
    </div>
  );
}

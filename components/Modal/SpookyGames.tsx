'use client';

import { useState, type ComponentType, type ReactNode } from 'react';
import SpookyBot from '@components/Common/SpookyBot';
import Peekaboo from './games/Peekaboo';
import CatchBugs from './games/CatchBugs';
import CopyFaces from './games/CopyFaces';
import { Bug, GameHud, type GameProps } from './games/shared';

interface Game {
  id: string;
  name: string;
  line: string;
  art: ReactNode;
  Play: ComponentType<GameProps>;
}

const GAMES: Game[] = [
  {
    id: 'peekaboo',
    name: 'Peekaboo',
    line: 'Tap me when I peek out',
    art: (
      <span className="absolute inset-0 overflow-hidden border-b-2 border-gray-300 dark:border-gray-600">
        <SpookyBot
          mood="wink"
          ground={false}
          className="absolute inset-x-0 top-[32%] h-full w-full"
        />
      </span>
    ),
    Play: Peekaboo,
  },
  {
    id: 'catch',
    name: 'Catch the bugs',
    line: 'Move me under them',
    art: (
      <>
        <SpookyBot
          mood="surprised"
          className="absolute bottom-0 left-0 h-[80%] w-[80%]"
        />
        <Bug
          color="#f87171"
          className="absolute right-0 top-0 h-[36%] w-[36%]"
        />
      </>
    ),
    Play: CatchBugs,
  },
  {
    id: 'faces',
    name: 'Copy my faces',
    line: 'Tap them back in order',
    art: (
      <SpookyBot
        moods={['wink', 'surprised', 'shy', 'laughing']}
        className="absolute inset-[4%]"
      />
    ),
    Play: CopyFaces,
  },
];

export default function SpookyGames({
  className = '',
  onExit,
}: {
  className?: string;
  onExit: () => void;
}) {
  const [picked, setPicked] = useState<Game | null>(null);
  const [run, setRun] = useState(0);

  const play = (game: Game) => {
    setPicked(game);
    setRun((count) => count + 1);
  };

  return (
    <div
      className={`relative select-none overflow-hidden font-mono text-sm ${className}`}
    >
      {picked ? (
        <picked.Play
          key={run}
          onAgain={() => setRun((count) => count + 1)}
          onMenu={() => setPicked(null)}
          onExit={onExit}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col px-3 pb-3 pt-11 sm:px-4 sm:pt-12">
          <GameHud left="pick a game" onExit={onExit} />
          <div className="mx-auto grid w-full max-w-2xl flex-1 content-center gap-2 sm:grid-cols-3 sm:gap-3">
            {GAMES.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => play(game)}
                className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-2.5 text-left transition-colors hover:border-emerald-500/50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/60 dark:hover:border-emerald-400/50 dark:hover:bg-gray-800 sm:flex-col sm:gap-2 sm:p-4 sm:text-center"
              >
                <span className="relative block h-12 w-12 shrink-0 sm:h-[72px] sm:w-[72px]">
                  {game.art}
                </span>
                <span className="min-w-0">
                  <span className="block font-sans text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {game.name}
                  </span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">
                    {game.line}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

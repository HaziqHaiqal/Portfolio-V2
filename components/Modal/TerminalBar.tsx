import type { ReactNode } from 'react';

export default function TerminalBar({ children }: { children?: ReactNode }) {
  return (
    <header className="flex h-12 flex-shrink-0 items-center gap-3 border-b border-gray-200 px-4 dark:border-gray-700/60 sm:px-6 lg:px-8">
      <div className="flex w-20 items-center gap-2" aria-hidden="true">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
      </div>
      <span className="flex-1 text-center text-sm text-gray-400">
        Say hello
      </span>
      <div className="flex w-20 justify-end">{children}</div>
    </header>
  );
}

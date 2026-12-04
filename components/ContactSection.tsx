'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { Mail, Eraser, Trash2, Gamepad2 } from 'lucide-react';
import { SiGithub, SiLinkedin, SiWhatsapp } from 'react-icons/si';
import { DEFAULT_CONTACT } from '@constants/contact';
import type { Profile } from '@lib/supabase';
import SpookyBot, { type SpookyMood } from '@components/Common/SpookyBot';
import TerminalBar from '@components/Modal/TerminalBar';
import SpookyPeekaboo from '@components/Modal/SpookyPeekaboo';

interface ContactSectionProps {
  profile: Partial<Profile> | null;
  /** The pointer is on the close button, so Spooky looks sad. */
  leaving?: boolean;
}

interface Entry {
  id: number;
  kind: 'command' | 'note' | 'error' | 'help' | 'answer';
  text?: string;
  pending?: boolean;
}

interface Turn {
  role: 'user' | 'assistant';
  text: string;
}

const SPOOKY_FALLBACK =
  "Oops, I couldn't answer that right now 😅 Type whatsapp to chat with Haziq!";
const LIST_ITEM = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/;

const GREETING = "Hi, I'm Spooky.";

const GUTTER = 'px-4 sm:px-6 lg:px-8';
// Inside the chat a random sad or shy face would read as a reaction.
const IDLE_MOODS: SpookyMood[] = ['wink', 'sleepy', 'surprised'];
const GIGGLES = ['hehe', 'haha!', 'hihi'];

const COMMANDS = [
  { name: 'email', hint: 'open your mail app', icon: Mail },
  { name: 'whatsapp', hint: 'chat on WhatsApp', icon: SiWhatsapp },
  { name: 'linkedin', hint: 'open my LinkedIn', icon: SiLinkedin },
  { name: 'github', hint: 'open my GitHub', icon: SiGithub },
  { name: 'play', hint: 'play peekaboo with Spooky', icon: Gamepad2 },
  { name: 'clear', hint: 'clear the screen', icon: Eraser },
];

const ContactSection = ({ profile, leaving = false }: ContactSectionProps) => {
  const [input, setInput] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [asking, setAsking] = useState(false);
  const turnsRef = useRef<Turn[]>([]);
  const [reaction, setReaction] = useState<SpookyMood | null>('excited');
  const [spookyHovered, setSpookyHovered] = useState(false);
  const [tickles, setTickles] = useState(0);
  const [giggle, setGiggle] = useState<string | null>(null);
  const giggleTimer = useRef(0);
  const wiggleRef = useRef<HTMLSpanElement>(null);
  const reactionTimer = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [game, setGame] = useState(0);

  const react = useCallback((mood: SpookyMood, ms: number) => {
    window.clearTimeout(reactionTimer.current);
    setReaction(mood);
    reactionTimer.current = window.setTimeout(() => setReaction(null), ms);
  }, []);

  const startGame = useCallback(() => {
    setPlaying(true);
    setGame((count) => count + 1);
  }, []);

  const stopGame = useCallback(() => {
    setPlaying(false);
    react('excited', 1600);
  }, [react]);

  useEffect(() => {
    const timers = reactionTimer;
    timers.current = window.setTimeout(() => setReaction(null), 2400);
    return () => window.clearTimeout(timers.current);
  }, []);

  const [typedLen, setTypedLen] = useState(0);
  const greetingDone = typedLen >= GREETING.length;

  const idRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typedLen >= GREETING.length) return;
    const id = setTimeout(() => setTypedLen((n) => n + 1), 55);
    return () => clearTimeout(id);
  }, [typedLen]);

  useEffect(() => {
    if (screenRef.current) {
      screenRef.current.scrollTop = screenRef.current.scrollHeight;
    }
  }, [entries, playing]);

  const t = {
    panel: 'bg-white dark:bg-gray-800',
    border: 'border-gray-200 dark:border-gray-700/60',
    heading: 'text-gray-900 dark:text-gray-100',
    body: 'text-gray-600 dark:text-gray-400',
    screen:
      'bg-gray-50 border-gray-200 dark:bg-gray-900/60 dark:border-gray-700/60',
    screenMuted: 'text-gray-400 dark:text-gray-600',
    helpBadge:
      'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
    helpRow: 'hover:bg-gray-100 dark:hover:bg-gray-800/70',
    clearBtn:
      'border-gray-200 bg-white text-gray-400 hover:bg-gray-100 hover:text-rose-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-rose-400',
    bubble:
      'border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 hover:border-emerald-500/50 hover:text-emerald-600 dark:border-gray-700 dark:bg-gray-700/40 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:border-emerald-400/50 dark:hover:text-emerald-300',
    accent: 'text-emerald-600 dark:text-emerald-400',
    input:
      'text-gray-900 placeholder:text-gray-400 dark:text-gray-100 dark:placeholder:text-gray-500',
    entryCommand: 'text-gray-700 dark:text-gray-200',
    entryNote: 'text-gray-500 dark:text-gray-400',
    entryError: 'text-amber-600 dark:text-amber-300',
    entryAnswer: 'text-gray-700 dark:text-gray-200',
  };

  const email = profile?.email || DEFAULT_CONTACT.email;
  const linkedinUrl = profile?.linkedin_url || DEFAULT_CONTACT.linkedin;
  const githubUrl = profile?.github_url || DEFAULT_CONTACT.github;
  const whatsappUrl = profile?.whatsapp_url || DEFAULT_CONTACT.whatsapp;

  const push = useCallback((...bodies: Omit<Entry, 'id'>[]) => {
    setEntries((prev) => [
      ...prev,
      ...bodies.map((body) => ({ ...body, id: ++idRef.current })),
    ]);
  }, []);

  const openEmail = useCallback(() => {
    window.open(`mailto:${email}`, '_blank', 'noopener,noreferrer');
  }, [email]);

  const tickle = () => {
    react('laughing', 1400);
    setGiggle(GIGGLES[tickles % GIGGLES.length]);
    setTickles((count) => count + 1);
    window.clearTimeout(giggleTimer.current);
    giggleTimer.current = window.setTimeout(() => setGiggle(null), 1200);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    wiggleRef.current?.animate(
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(-12deg) scale(1.06)' },
        { transform: 'rotate(10deg)' },
        { transform: 'rotate(-8deg)' },
        { transform: 'rotate(5deg)' },
        { transform: 'rotate(-2deg)' },
        { transform: 'rotate(0)' },
      ],
      { duration: 700, easing: 'ease-in-out' }
    );
  };

  const ask = useCallback(
    async (question: string) => {
      const history = turnsRef.current.slice(-6);
      const questionId = ++idRef.current;
      const id = ++idRef.current;
      setEntries((prev) => [
        ...prev,
        { id: questionId, kind: 'command', text: question },
        { id, kind: 'answer', text: '', pending: true },
      ]);
      setAsking(true);
      const show = (text: string, pending: boolean) =>
        setEntries((prev) =>
          prev.map((entry) =>
            entry.id === id ? { ...entry, text, pending } : entry
          )
        );

      let answer = '';
      let mood: SpookyMood = 'excited';
      try {
        const response = await fetch('/api/spooky', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: question, history }),
        });
        if (!response.ok) mood = 'sad';
        if (!response.body) throw new Error('No reply');
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          answer += decoder.decode(value, { stream: true });
          show(answer, true);
        }
      } catch {
        mood = 'sad';
      }
      if (!answer) {
        answer = SPOOKY_FALLBACK;
        mood = 'sad';
      }
      if (answer.startsWith("Oops, that's outside")) mood = 'shy';
      else if (answer.includes("can't answer that right now")) mood = 'sad';
      show(answer, false);
      turnsRef.current.push(
        { role: 'user', text: question },
        { role: 'assistant', text: answer }
      );
      setAsking(false);
      react(mood, mood === 'excited' ? 2000 : 3000);
    },
    [react]
  );

  const run = useCallback(
    (raw: string) => {
      const command = raw.trim().toLowerCase();
      setInput('');
      if (!command) return;

      if (command === 'play') {
        startGame();
        return;
      }
      setPlaying(false);

      if (command === 'clear') {
        setEntries([]);
        turnsRef.current = [];
        react('surprised', 1500);
        return;
      }

      if (['email', 'whatsapp', 'linkedin', 'github'].includes(command)) {
        react('wink', 1800);
      }

      switch (command) {
        case 'email':
          openEmail();
          push(
            { kind: 'command', text: command },
            { kind: 'note', text: 'Opening your mail app…' }
          );
          break;
        case 'whatsapp':
          window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
          push(
            { kind: 'command', text: command },
            { kind: 'note', text: 'Opening WhatsApp…' }
          );
          break;
        case 'linkedin':
          window.open(linkedinUrl, '_blank', 'noopener,noreferrer');
          push(
            { kind: 'command', text: command },
            { kind: 'note', text: 'Opening LinkedIn…' }
          );
          break;
        case 'github':
          window.open(githubUrl, '_blank', 'noopener,noreferrer');
          push(
            { kind: 'command', text: command },
            { kind: 'note', text: 'Opening GitHub…' }
          );
          break;
        case 'help':
          push({ kind: 'command', text: command }, { kind: 'help' });
          break;
        default:
          if (!asking) ask(raw.trim());
      }
    },
    [
      push,
      openEmail,
      ask,
      asking,
      react,
      startGame,
      whatsappUrl,
      linkedinUrl,
      githubUrl,
    ]
  );

  const actions = [
    {
      key: 'play',
      icon: Gamepad2,
      label: 'Play with Spooky',
      detail: 'Peekaboo game',
      onClick: startGame,
    },
    {
      key: 'email',
      icon: Mail,
      label: 'Email',
      detail: email,
      onClick: openEmail,
    },
    {
      key: 'whatsapp',
      icon: SiWhatsapp,
      label: 'WhatsApp',
      detail: 'Chat now',
      onClick: () => window.open(whatsappUrl, '_blank', 'noopener,noreferrer'),
    },
    {
      key: 'linkedin',
      icon: SiLinkedin,
      label: 'LinkedIn',
      detail: "Let's connect",
      onClick: () => window.open(linkedinUrl, '_blank', 'noopener,noreferrer'),
    },
    {
      key: 'github',
      icon: SiGithub,
      label: 'GitHub',
      detail: 'See my code',
      onClick: () => window.open(githubUrl, '_blank', 'noopener,noreferrer'),
    },
  ];

  const renderEntry = (entry: Entry) => {
    switch (entry.kind) {
      case 'command':
        return (
          <div className="flex items-baseline gap-2">
            <span className={t.accent}>❯</span>
            <span className={t.entryCommand}>{entry.text}</span>
          </div>
        );
      case 'note':
        return (
          <div className={`flex items-baseline gap-2 pl-5 ${t.entryNote}`}>
            <span className={t.accent}>→</span>
            <span className="italic">{entry.text}</span>
          </div>
        );
      case 'error':
        return (
          <div className={`flex items-baseline gap-2 pl-5 ${t.entryError}`}>
            <span>!</span>
            <span className="italic">{entry.text}</span>
          </div>
        );
      case 'answer': {
        const lines = (entry.text ?? '')
          .replace(/\*\*/g, '')
          .replace(/\n{2,}/g, '\n')
          .split('\n');
        return (
          <div
            className={`flex flex-col gap-0.5 pl-5 sm:flex-row sm:items-baseline sm:gap-2 ${t.entryAnswer}`}
          >
            <span className={`shrink-0 ${t.accent}`}>spooky ›</span>
            <span className="flex min-w-0 flex-col gap-1 break-words">
              {lines.map((line, index) => {
                const item = LIST_ITEM.exec(line);
                const cursor = entry.pending && index === lines.length - 1 && (
                  <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-emerald-500 align-middle" />
                );
                return item ? (
                  <span key={index} className="flex gap-2">
                    <span className={`shrink-0 ${t.accent}`}>
                      {item[1] ? `${item[1]}.` : '•'}
                    </span>
                    <span className="min-w-0">
                      {item[2]}
                      {cursor}
                    </span>
                  </span>
                ) : (
                  <span key={index} className={line.trim() ? '' : 'h-1'}>
                    {line}
                    {cursor}
                  </span>
                );
              })}
            </span>
          </div>
        );
      }
      case 'help':
        return (
          <div className="mt-1 space-y-1.5 pl-5">
            <div className={`text-xs italic ${t.screenMuted}`}>
              {COMMANDS.length} commands · click one to run it · or just ask
              Spooky a question, like &ldquo;how much is a website?&rdquo;
            </div>
            <div className="space-y-0.5">
              {COMMANDS.map(({ name, hint, icon: Icon }) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => run(name)}
                  className={`group -mx-2 flex w-full items-center gap-3 rounded-md px-2 py-1 text-left transition-colors ${t.helpRow}`}
                >
                  <Icon size={13} className={t.screenMuted} />
                  <span className="w-[5rem] shrink-0">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-xs ${t.helpBadge}`}
                    >
                      {name}
                    </span>
                  </span>
                  <span className={`truncate italic ${t.entryNote}`}>
                    {hint}
                  </span>
                  <span
                    className={`ml-auto shrink-0 pl-2 text-xs opacity-0 transition-opacity group-hover:opacity-100 ${t.accent}`}
                  >
                    &crarr;
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
    }
  };

  return (
    <div className={`flex h-full flex-col ${t.panel}`}>
      <TerminalBar>
        {entries.length > 0 && !playing && (
          <button
            type="button"
            onClick={() => {
              setEntries([]);
              turnsRef.current = [];
              react('surprised', 1500);
              inputRef.current?.focus();
            }}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors ${t.clearBtn}`}
            aria-label="Clear the screen"
            title="Clear the screen"
          >
            <Trash2 size={13} />
            <span className="hidden sm:inline">Clear</span>
          </button>
        )}
      </TerminalBar>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <div className={`flex-shrink-0 ${GUTTER} pb-6 pt-8`}>
          <div className="flex items-baseline gap-3 lg:gap-4">
            <span className={`font-mono text-xl lg:text-3xl ${t.accent}`}>
              ❯
            </span>
            <h2
              className={`text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl ${t.heading}`}
            >
              {GREETING.slice(0, typedLen)}
              {!greetingDone && (
                <span className="-mb-0.5 ml-1 inline-block h-7 w-[3px] animate-pulse bg-emerald-500 lg:h-10" />
              )}
            </h2>
          </div>

          <m.p
            className={`mt-4 max-w-xl pl-8 pr-16 sm:pr-0 lg:pl-11 lg:text-lg ${t.body}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: greetingDone ? 1 : 0 }}
            transition={{ duration: 0.4 }}
          >
            Haziq&apos;s assistant. Ask me anything.
          </m.p>
        </div>

        <div
          className={`relative flex flex-1 flex-col ${GUTTER} pb-6`}
          style={{ minHeight: 160 }}
        >
          {playing ? (
            <SpookyPeekaboo
              key={game}
              onExit={stopGame}
              className={`min-h-[220px] flex-1 rounded-xl border ${t.screen}`}
            />
          ) : (
            <>
              <button
                type="button"
                aria-label="Tickle Spooky"
                onClick={tickle}
                onMouseEnter={() => setSpookyHovered(true)}
                onMouseLeave={() => setSpookyHovered(false)}
                className="absolute right-6 top-[8px] z-10 -translate-y-full cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/40 sm:right-10 lg:right-12"
              >
                <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2">
                  <AnimatePresence>
                    {giggle && (
                      <m.span
                        key={tickles}
                        className="block whitespace-nowrap font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400"
                        initial={{ opacity: 0, y: 4, scale: 0.8 }}
                        animate={{ opacity: 1, y: -2, scale: 1 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.25 }}
                      >
                        {giggle}
                      </m.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className="spooky-bob">
                  <span ref={wiggleRef} className="block origin-bottom">
                    <SpookyBot
                      moods={IDLE_MOODS}
                      mood={
                        leaving
                          ? 'sad'
                          : reaction === 'laughing'
                            ? reaction
                            : asking
                              ? 'thinking'
                              : (reaction ??
                                (spookyHovered
                                  ? 'excited'
                                  : input.trim()
                                    ? 'typing'
                                    : undefined))
                      }
                      className="block h-12 w-12 sm:h-14 sm:w-14"
                    />
                  </span>
                </span>
              </button>
              <div
                ref={screenRef}
                onClick={() => inputRef.current?.focus()}
                className={`min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl border p-3 font-mono text-sm leading-6 sm:p-4 ${t.screen}`}
              >
                {entries.length === 0 ? (
                  <div className={`space-y-1 italic ${t.screenMuted}`}>
                    <div># ask Spooky about my work, services or prices</div>
                    <div>
                      # type <span className={t.accent}>help</span> for a list
                      of commands
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <AnimatePresence initial={false}>
                      {entries.map((entry) => (
                        <m.div
                          key={entry.id}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.18 }}
                        >
                          {renderEntry(entry)}
                        </m.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className={`flex-shrink-0 border-t ${t.border}`}>
        <div
          className={`scrollbar-hide flex items-center gap-2 overflow-x-auto overscroll-x-contain ${GUTTER} pb-3 pt-3`}
        >
          {actions.map(({ key, icon: Icon, label, detail, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              aria-label={`${label} — ${detail}`}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs transition-colors ${t.bubble}`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(input);
          }}
          className={`flex items-center gap-3 ${GUTTER} pb-3`}
        >
          <span className={`font-mono ${t.accent}`} aria-hidden="true">
            ❯
          </span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Spooky anything, or type help"
            aria-label="Ask Spooky or type a command"
            className={`min-w-0 flex-1 border-none bg-transparent font-mono text-sm caret-emerald-500 outline-none ${t.input}`}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </form>
      </div>
    </div>
  );
};

export default ContactSection;

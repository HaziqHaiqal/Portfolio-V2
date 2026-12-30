'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { m, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Menu, X } from 'lucide-react';
import { useNewYear } from '@components/Provider/HeaderEffectProvider';
import { useTheme } from '@components/Provider/ThemeProvider';
import { themeClasses } from '@constants/theme';
import { PAGE_ACCENTS } from '@constants/colors';
import { useUIStore } from '@lib/stores';
import { useAtTop, useCurrentTime } from '@hooks/useCommon';
import HeaderOccasion from '@components/Layout/HeaderOccasion';

const HeaderCountdown = dynamic(() => import('./HeaderCountdown'));

const mobileMenuVariants = {
  closed: {
    opacity: 0,
    height: 0,
    transition: {
      duration: 0.3,
      staggerChildren: 0.035,
      staggerDirection: -1,
    },
  },
  open: {
    opacity: 1,
    height: 'auto',
    transition: {
      duration: 0.3,
      delayChildren: 0.02,
      staggerChildren: 0.035,
    },
  },
};

const mobileItemVariants = {
  closed: { opacity: 0, y: -8, transition: { duration: 0.15 } },
  open: { opacity: 1, y: 0, transition: { duration: 0.15 } },
};

const NAV_ITEMS = [
  {
    href: '/',
    label: 'About',
    accent: 'blue',
  },
  {
    href: '/projects',
    label: 'Projects',
    accent: 'purple',
  },
  {
    href: '/services',
    label: 'Services',
    accent: 'green',
  },
  {
    href: '/contact',
    label: 'Contact',
    accent: 'yellow',
  },
] as const;

function Brand() {
  return (
    <span
      className={`whitespace-nowrap font-bold tracking-tight ${themeClasses.text.primary}`}
    >
      Haziq<span className="text-green-600">.</span>
    </span>
  );
}

const NavBar = () => {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { isMobileMenuOpen, toggleMobileMenu, closeMobileMenu } = useUIStore();

  const { currentTime, mounted } = useCurrentTime();
  const pathname = usePathname();
  const newYear = useNewYear();
  const atTop = useAtTop();
  const countdown = pathname === '/' ? newYear : null;
  const countdownOpen = atTop && !isMobileMenuOpen;
  // Solid over the Contact painting, which would show through.
  const barClass =
    pathname === '/contact' ? themeClasses.navbarSolid : themeClasses.navbar;
  const isActive = (href: string) =>
    href === '/'
      ? pathname === '/'
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <HeaderOccasion />
      <nav className="fixed left-1/2 top-6 z-50 hidden -translate-x-1/2 transform md:block">
        <div
          data-nav-bar
          className={`enter-down relative border px-6 py-4 shadow-2xl backdrop-blur-xl transition-all duration-300 lg:px-8 ${countdown ? 'overflow-hidden rounded-[35px]' : 'rounded-full'} ${barClass}`}
        >
          <div className="flex items-center gap-5 lg:gap-8">
            <Brand />
            <div className={`h-6 w-px ${themeClasses.border.muted}`} />
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`${PAGE_ACCENTS[item.accent].hoverText} group relative whitespace-nowrap font-medium transition-all duration-300 ${themeClasses.text.secondary}`}
                >
                  {item.label}
                  <span
                    className={`absolute -bottom-1 left-0 h-0.5 ${active ? 'w-full' : 'w-0'} ${PAGE_ACCENTS[item.accent].underline} transition-all duration-300 group-hover:w-full`}
                  />
                </Link>
              );
            })}
            <div className={`h-6 w-px ${themeClasses.border.muted}`} />
            <div
              className={`whitespace-nowrap font-mono text-xs ${themeClasses.text.muted}`}
              suppressHydrationWarning
            >
              {mounted ? currentTime.toLocaleTimeString() : '--:--:--'}
            </div>
            <m.button
              onClick={toggleDarkMode}
              className={`rounded-full p-2 text-gray-700 transition-all duration-300 hover:bg-orange-500/10 hover:text-orange-500 dark:text-yellow-400 dark:hover:bg-yellow-400/10 dark:hover:text-yellow-300`}
              whileHover={{ rotate: 180, scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              title={
                isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'
              }
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </m.button>
          </div>
          {countdown && <HeaderCountdown {...countdown} open={countdownOpen} />}
        </div>
      </nav>

      <nav className="fixed left-4 right-4 top-4 z-50 md:hidden">
        <div
          data-nav-bar
          className={`enter-down relative border px-4 py-3 shadow-2xl backdrop-blur-xl transition-all duration-300 ${countdown ? 'overflow-hidden' : ''} ${countdown && countdownOpen ? 'rounded-3xl' : 'rounded-2xl'} ${barClass}`}
        >
          <div className="flex items-center justify-between">
            <Brand />

            <div className="flex items-center gap-3">
              <m.button
                onClick={toggleDarkMode}
                className={`rounded-full p-2 text-gray-700 transition-all duration-300 hover:bg-orange-500/10 hover:text-orange-500 dark:text-yellow-400 dark:hover:bg-yellow-400/10 dark:hover:text-yellow-300`}
                whileHover={{ rotate: 180, scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                title={
                  isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'
                }
              >
                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
              </m.button>

              <m.button
                onClick={toggleMobileMenu}
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
                className={`rounded-full p-2 transition-all duration-300 ${themeClasses.text.secondary} ${themeClasses.hover.bg}`}
                whileTap={{ scale: 0.9 }}
              >
                {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </m.button>
            </div>
          </div>

          {countdown && <HeaderCountdown {...countdown} open={countdownOpen} />}

          <AnimatePresence initial={false}>
            {isMobileMenuOpen && (
              <m.div
                className="mt-4 overflow-hidden border-t border-gray-200/20 pt-3"
                variants={mobileMenuVariants}
                initial="closed"
                animate="open"
                exit="closed"
              >
                <div className="flex flex-col gap-1">
                  {NAV_ITEMS.map((item) => {
                    const active = isActive(item.href);
                    return (
                      <m.div key={item.href} variants={mobileItemVariants}>
                        <Link
                          href={item.href}
                          onClick={closeMobileMenu}
                          aria-current={active ? 'page' : undefined}
                          className={`block rounded-lg px-3 py-2.5 font-medium transition-all duration-300 ${themeClasses.text.secondary} ${themeClasses.hover.bg}`}
                        >
                          <span
                            className={
                              active
                                ? `underline decoration-2 underline-offset-[6px] ${PAGE_ACCENTS[item.accent].decoration}`
                                : undefined
                            }
                          >
                            {item.label}
                          </span>
                        </Link>
                      </m.div>
                    );
                  })}
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </>
  );
};

export default NavBar;

'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, ExternalLink, Menu } from 'lucide-react';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@components/ui/breadcrumb';
import { useSidebar } from '@components/ui/sidebar';
import { cn } from '@lib/utils';

const pageTitles: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/profile': 'Profile',
  '/admin/projects': 'Projects',
  '/admin/companies': 'Companies',
  '/admin/experience': 'Experience',
  '/admin/education': 'Education',
  '/admin/skills': 'Skills',
  '/admin/interests': 'Interests',
  '/admin/festive': 'Festive',
  '/admin/devices': 'Devices',
  '/admin/promo-codes': 'Promo codes',
  '/admin/templates': 'Templates',
};

type Subpage = { parent: string; title: string; onBack: () => void };

const SubpageContext = createContext<Subpage | null>(null);
const SetSubpageContext = createContext<
  Dispatch<SetStateAction<Subpage | null>>
>(() => {});

export function AdminHeaderProvider({ children }: { children: ReactNode }) {
  const [subpage, setSubpage] = useState<Subpage | null>(null);

  return (
    <SetSubpageContext.Provider value={setSubpage}>
      <SubpageContext.Provider value={subpage}>
        {children}
      </SubpageContext.Provider>
    </SetSubpageContext.Provider>
  );
}

/** Shows a back button and "parent > title" in the header while the caller is mounted. */
export function useSubpage({ parent, title, onBack }: Subpage) {
  const setSubpage = useContext(SetSubpageContext);
  const latestOnBack = useRef(onBack);

  useEffect(() => {
    latestOnBack.current = onBack;
  }, [onBack]);

  useEffect(() => {
    setSubpage({ parent, title, onBack: () => latestOnBack.current() });
    return () => setSubpage(null);
  }, [setSubpage, parent, title]);
}

const roundButton =
  'flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring';

export function AdminHeader() {
  const pathname = usePathname();
  const subpage = useContext(SubpageContext);
  const { setOpenMobile } = useSidebar();

  return (
    <header className="pointer-events-none sticky top-0 z-20 px-2 pb-3 pt-2 md:pl-0">
      <div className="admin-raised pointer-events-auto flex h-12 items-center gap-2 rounded-full border border-sidebar-border bg-sidebar px-1.5">
        {subpage ? (
          <>
            <button
              type="button"
              onClick={subpage.onBack}
              aria-label={`Back to ${subpage.parent}`}
              title={`Back to ${subpage.parent}`}
              className={cn(roundButton, 'bg-sidebar-accent hover:bg-accent')}
            >
              <ArrowLeft className="size-[18px]" />
            </button>
            <Breadcrumb className="admin-display min-w-0 flex-1 pl-1">
              <BreadcrumbList className="flex-nowrap gap-2 text-base sm:gap-2">
                <BreadcrumbItem className="shrink-0">
                  <button
                    type="button"
                    onClick={subpage.onBack}
                    className="rounded font-medium outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {subpage.parent}
                  </button>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="shrink-0" />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate font-semibold">
                    {subpage.title}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setOpenMobile(true)}
              aria-label="Open menu"
              className={cn(roundButton, 'md:hidden')}
            >
              <Menu className="size-5" />
            </button>
            <span className="admin-display min-w-0 flex-1 truncate text-base font-semibold text-foreground md:pl-3.5">
              {pageTitles[pathname] ?? 'Admin'}
            </span>
          </>
        )}

        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-sidebar-accent px-4 text-[13px] font-medium text-sidebar-accent-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring',
            subpage && 'max-sm:hidden'
          )}
        >
          View site
          <ExternalLink className="size-3.5 text-muted-foreground" />
        </Link>
      </div>
    </header>
  );
}

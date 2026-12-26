'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createBrowserSupabase } from '@lib/supabase/browser';
import type { Profile } from '@lib/supabase/types';
import {
  Building2,
  Briefcase,
  FolderKanban,
  GraduationCap,
  Heart,
  LayoutDashboard,
  LogOut,
  LayoutTemplate,
  MonitorSmartphone,
  Snowflake,
  Sparkles,
  TicketPercent,
  User as UserIcon,
  X,
  type LucideIcon,
} from 'lucide-react';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@components/ui/sidebar';
import { Skeleton } from '@components/ui/skeleton';
import { cn } from '@lib/utils';

type NavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const navigation: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        title: 'Dashboard',
        url: '/admin',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: 'Content',
    items: [
      {
        title: 'Profile',
        url: '/admin/profile',
        icon: UserIcon,
      },
      {
        title: 'Projects',
        url: '/admin/projects',
        icon: FolderKanban,
      },
      {
        title: 'Skills',
        url: '/admin/skills',
        icon: Sparkles,
      },
      {
        title: 'Interests',
        url: '/admin/interests',
        icon: Heart,
      },
      {
        title: 'Festive',
        url: '/admin/festive',
        icon: Snowflake,
      },
    ],
  },
  {
    label: 'Career',
    items: [
      {
        title: 'Experience',
        url: '/admin/experience',
        icon: Briefcase,
      },
      {
        title: 'Education',
        url: '/admin/education',
        icon: GraduationCap,
      },
      {
        title: 'Companies',
        url: '/admin/companies',
        icon: Building2,
      },
    ],
  },
  {
    label: 'Business',
    items: [
      {
        title: 'Promo codes',
        url: '/admin/promo-codes',
        icon: TicketPercent,
      },
      {
        title: 'Templates',
        url: '/admin/templates',
        icon: LayoutTemplate,
      },
    ],
  },
  {
    label: 'Account',
    items: [
      {
        title: 'Devices',
        url: '/admin/devices',
        icon: MonitorSmartphone,
      },
    ],
  },
];

type SidebarProfile = Pick<
  Profile,
  'display_name' | 'full_name' | 'title' | 'profile_image_url'
>;

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const router = useRouter();
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const supabase = createBrowserSupabase();
  const [profile, setProfile] = useState<SidebarProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const { error } = await supabase.auth.getUser();
      if (error) {
        await supabase.auth.signOut({ scope: 'local' });
        router.push('/login');
      }
    };
    checkUser();
  }, [supabase.auth, router]);

  // Runs on every page change so a new photo or name from Profile shows up here.
  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      const { data } = await supabase
        .from('profile')
        .select('display_name, full_name, title, profile_image_url')
        .single();
      if (!active) return;
      if (data) setProfile(data);
      setLoadingProfile(false);
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [supabase, pathname]);

  const isActive = (url: string) =>
    url === '/admin' ? pathname === '/admin' : pathname.startsWith(url);

  const closeDrawer = () => setOpenMobile(false);

  const handleSignOut = async () => {
    await supabase.auth.signOut({ scope: 'local' });
    router.push('/login');
  };

  const name = profile?.display_name || profile?.full_name || 'Portfolio';

  return (
    <Sidebar
      collapsible="icon"
      variant="floating"
      className="admin-theme font-inter antialiased max-md:overflow-hidden max-md:rounded-r-3xl max-md:border-r-0"
      {...props}
    >
      <SidebarHeader className="flex-row items-center px-4 pb-9 pt-4 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:pb-2 group-data-[collapsible=icon]:pt-3">
        <Link
          href="/admin"
          onClick={closeDrawer}
          aria-label={`${name}, go to dashboard`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:flex-none"
        >
          {loadingProfile ? (
            <Skeleton className="size-11 shrink-0 rounded-full group-data-[collapsible=icon]:size-8" />
          ) : profile?.profile_image_url ? (
            <Image
              src={profile.profile_image_url}
              alt=""
              width={96}
              height={96}
              className="size-11 shrink-0 rounded-full object-cover group-data-[collapsible=icon]:size-8"
            />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sidebar-primary font-semibold text-sidebar-primary-foreground group-data-[collapsible=icon]:size-8">
              {name.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
            {loadingProfile ? (
              <>
                <Skeleton className="h-4 w-20" />
                <Skeleton className="mt-2 h-3 w-32" />
              </>
            ) : (
              <>
                <span className="admin-display truncate text-lg font-semibold leading-6 text-sidebar-accent-foreground">
                  {name}
                </span>
                {profile?.title && (
                  <span
                    title={profile.title}
                    className="truncate text-xs leading-4 tracking-tight text-muted-foreground"
                  >
                    {profile.title}
                  </span>
                )}
              </>
            )}
          </span>
        </Link>
        <button
          type="button"
          onClick={closeDrawer}
          aria-label="Close menu"
          className="-mr-1 flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring md:hidden"
        >
          <X className="size-5" />
        </button>
      </SidebarHeader>

      <SidebarContent
        role="navigation"
        aria-label="Admin"
        className="admin-scroll gap-3 py-1 group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:overflow-y-auto group-data-[collapsible=icon]:[scrollbar-width:none]"
      >
        {navigation.map((group, index) => (
          <SidebarGroup
            key={group.label}
            role="group"
            aria-label={group.label}
            className={cn(
              'mx-3 w-auto p-0 group-data-[collapsible=icon]:mx-2',
              index === 0 && 'pb-2 group-data-[collapsible=icon]:pb-0',
              index > 0 &&
                'border-t border-sidebar-border pt-3 group-data-[collapsible=icon]:pt-2',
              index === 1 && 'pt-5'
            )}
          >
            <SidebarMenu className="gap-0.5">
              {group.items.map((item) => {
                const active = isActive(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={{
                        children: item.title,
                        sideOffset: 6,
                        className:
                          'admin-theme font-inter [--primary:var(--surface-raised)]',
                      }}
                      className={cn(
                        'h-9 gap-3 rounded-full px-3.5 font-medium outline-none transition-colors max-md:h-11 max-md:px-4 max-md:text-[15px] [&>svg]:size-[18px] max-md:[&>svg]:size-5',
                        'data-[active=true]:bg-sidebar-primary data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary-foreground',
                        'group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-[10px] group-data-[collapsible=icon]:px-0'
                      )}
                    >
                      <Link
                        href={item.url}
                        onClick={closeDrawer}
                        aria-current={active ? 'page' : undefined}
                      >
                        <item.icon
                          className={cn(
                            'transition-colors',
                            !active &&
                              'text-muted-foreground group-hover/menu-item:text-sidebar-accent-foreground'
                          )}
                        />
                        <span className="group-data-[collapsible=icon]:hidden">
                          {item.title}
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3 group-data-[collapsible=icon]:px-2">
        <button
          type="button"
          onClick={handleSignOut}
          title="Sign out"
          aria-label="Sign out"
          className="flex h-9 w-full items-center justify-center gap-2 rounded-full bg-sidebar-accent text-sm font-medium text-sidebar-accent-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:h-8 max-md:h-11"
        >
          <LogOut className="size-4" />
          <span className="group-data-[collapsible=icon]:hidden">Sign out</span>
        </button>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

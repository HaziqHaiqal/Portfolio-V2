'use client';

import {
  AdminHeader,
  AdminHeaderProvider,
} from '@components/Admin/AdminHeader';
import { DeviceKeeper } from '@components/Admin/DeviceKeeper';
import { IdleLogout } from '@components/Admin/IdleLogout';
import { AppSidebar } from '@components/Layout/AppSidebar';
import { SidebarInset, SidebarProvider } from '@components/ui/sidebar';
import { Toaster } from '@components/ui/sonner';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-theme min-h-screen bg-background font-inter text-foreground antialiased">
      <DeviceKeeper />
      <IdleLogout />
      <div aria-hidden className="admin-backdrop fixed inset-0" />
      {/* Same backdrop again, above the page, so content fades out behind the header bar. */}
      <div
        aria-hidden
        className="admin-backdrop pointer-events-none fixed inset-x-0 top-0 z-[9] h-[68px] [mask-image:linear-gradient(black_60%,transparent)]"
      />
      <SidebarProvider>
        <AppSidebar />
        <AdminHeaderProvider>
          <SidebarInset className="min-w-0 bg-transparent">
            <AdminHeader />

            <main className="relative isolate flex-1 overflow-x-clip">
              <div className="relative mx-auto w-full max-w-6xl px-4 pb-8 pt-5 sm:px-6 lg:px-8">
                {children}
              </div>
            </main>
          </SidebarInset>
        </AdminHeaderProvider>
        <Toaster offset={{ top: 72 }} mobileOffset={{ top: 68 }} />
      </SidebarProvider>
    </div>
  );
}

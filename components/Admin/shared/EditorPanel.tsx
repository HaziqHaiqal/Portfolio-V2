'use client';

import * as React from 'react';
import { m } from 'framer-motion';
import { useSubpage } from '@components/Admin/AdminHeader';
import { cn } from '@lib/utils';
import { rise } from '@constants/motion';

interface EditorPanelProps {
  title: string;
  description?: string;
  onBack: () => void;
  backLabel: string;
  eyebrow?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function EditorPanel({
  title,
  description,
  onBack,
  backLabel,
  eyebrow = 'Editing',
  children,
  footer,
  className,
}: EditorPanelProps) {
  useSubpage({ parent: backLabel, title, onBack });

  return (
    <m.div {...rise} className={cn('space-y-6', className)}>
      <div className="space-y-2">
        {eyebrow !== title && (
          <div className="flex items-center gap-2">
            <span className="h-px w-6 bg-copper" />
            <p className="admin-eyebrow">{eyebrow}</p>
          </div>
        )}
        <h1 className="admin-display text-2xl font-semibold text-foreground">
          {title}
        </h1>
        {description && (
          <p className="max-w-xl text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      <div className="admin-raised overflow-hidden rounded-xl border border-border bg-card">
        <div className="space-y-8 p-6">{children}</div>
        {footer}
      </div>
    </m.div>
  );
}

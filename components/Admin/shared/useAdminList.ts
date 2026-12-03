'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@lib/supabase/browser';
import { errorText, unwrap, type ActionResult } from '@lib/actionResult';
import { useConfirm } from './ConfirmDialog';

type Action = () => Promise<ActionResult<unknown>>;

interface Messages {
  success?: string;
  failure: string;
}

interface Options<T> {
  /** Plural, used in "Could not load {name}". */
  name: string;
  load: (db: SupabaseClient) => Promise<T[]>;
}

/** List, form and write state shared by the admin list editors. */
export function useAdminList<T extends { id?: string }>({
  name,
  load,
}: Options<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<T | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const confirmDelete = useConfirm<T>();

  // Editors may pass a fresh loader each render; only reloadKey should refetch.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    let active = true;
    loadRef
      .current(createBrowserSupabase())
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error(`Error loading ${name}:`, error);
        toast.error(`Could not load ${name}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [name, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (item: T) => {
    setEditing(item);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const fail = (error: unknown, failure: string) => {
    console.error(failure, error);
    toast.error(errorText(error, failure));
  };

  /** Runs a create or update; closes the form and reloads when it works. */
  const save = async (action: Action, { success, failure }: Messages) => {
    setSaving(true);
    try {
      unwrap(await action());
      if (success) toast.success(success);
      closeForm();
      reload();
    } catch (error) {
      fail(error, failure);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (action: Action, { success, failure }: Messages) => {
    try {
      unwrap(await action());
      if (success) toast.success(success);
      reload();
    } catch (error) {
      fail(error, failure);
    }
  };

  /** Shows a quick change (like a visibility switch) at once, then saves it. */
  const update = async (
    item: T,
    changes: Partial<T>,
    action: Action,
    failure: string
  ) => {
    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, ...changes } : row))
    );
    try {
      unwrap(await action());
    } catch (error) {
      fail(error, failure);
    }
    reload();
  };

  return {
    items,
    setItems,
    loading,
    reload,
    query,
    setQuery,
    editing,
    formOpen,
    openCreate,
    openEdit,
    closeForm,
    saving,
    save,
    remove,
    update,
    confirmDelete,
  };
}

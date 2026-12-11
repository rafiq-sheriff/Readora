'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Lock, LogOut, Pencil, ShieldCheck, Sparkles } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { profileFormSchema, type ProfileFormInput } from '@/lib/validations/profile';
import { fetchMyProfile, updateMyProfile } from '@/services/profile.service';
import { formatDate } from '@/lib/utils/cn';
import type { Profile } from '@/types/api';
import { Alert } from '@/components/ui/alert';
import { PageTransition } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormInput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      full_name: '',
      avatar_url: '',
    },
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchMyProfile();
        if (!active) return;
        setProfile(data);
        reset({
          full_name: data.full_name ?? '',
          avatar_url: data.avatar_url ?? '',
        });
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load profile.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reset]);

  async function onSubmit(values: ProfileFormInput) {
    setError(null);
    setSuccessMsg(null);
    try {
      const updated = await updateMyProfile(values);
      setProfile(updated);
      reset({
        full_name: updated.full_name ?? '',
        avatar_url: updated.avatar_url ?? '',
      });
      setEditing(false);
      setSuccessMsg('Profile updated successfully.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    }
  }

  function handleCancel() {
    reset({
      full_name: profile?.full_name ?? '',
      avatar_url: profile?.avatar_url ?? '',
    });
    setEditing(false);
    setError(null);
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <PageTransition className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-white sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Manage your profile, preferences and privacy.
        </p>
      </div>

      {error ? (
        <Alert variant="error" title="Profile error">
          {error}
        </Alert>
      ) : null}

      {successMsg ? (
        <Alert variant="success" title="Saved">
          {successMsg}
        </Alert>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>Stored in your private Supabase profile record.</CardDescription>
          </div>
          {!editing && !loading && profile ? (
            <Button variant="outline" size="sm" className="rounded-full px-4" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : editing ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full name</Label>
                <Input id="full_name" {...register('full_name')} />
                {errors.full_name ? (
                  <p className="text-xs text-red-600">{errors.full_name.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="avatar_url">Avatar URL (optional)</Label>
                <Input
                  id="avatar_url"
                  placeholder="https://example.com/avatar.png"
                  {...register('avatar_url')}
                />
                {errors.avatar_url ? (
                  <p className="text-xs text-red-600">{errors.avatar_url.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={profile?.email ?? ''} disabled />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Button type="submit" className="rounded-full px-5" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save changes'
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full px-5"
                  onClick={handleCancel}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4 pb-2">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#800E8B]/40 bg-[#5424A8]/30 text-base font-semibold text-purple-200">
                  {(profile?.full_name || profile?.email || 'U').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {profile?.full_name || 'Not set'}
                  </p>
                  <p className="truncate text-xs text-zinc-400">{profile?.email || '—'}</p>
                </div>
              </div>
              <dl className="divide-y divide-white/[0.08] text-sm">
                <div className="flex justify-between py-3">
                  <dt className="text-zinc-400">Full name</dt>
                  <dd className="font-medium text-white">{profile?.full_name || 'Not set'}</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-zinc-400">Email</dt>
                  <dd className="font-medium text-white">{profile?.email || '—'}</dd>
                </div>
                <div className="flex justify-between py-3">
                  <dt className="text-zinc-400">Member since</dt>
                  <dd className="font-medium text-white">
                    {profile ? formatDate(profile.created_at) : '—'}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workspace &amp; Privacy</CardTitle>
          <CardDescription>
            Active security and RAG defaults enforced across your Readora workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-white/[0.08]">
          <div className="flex items-start gap-3 py-3 first:pt-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#5424A8]/25 text-purple-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Grounded citations enabled</p>
              <p className="text-xs text-zinc-400">
                Answers cite source document names and page numbers from retrieved chunks only.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/15 text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Active-version retrieval</p>
              <p className="text-xs text-zinc-400">
                Older document versions are excluded from search once a new version is activated.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 py-3 last:pb-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#800E8B]/30 bg-[#800E8B]/20 text-fuchsia-300">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Private storage &amp; RLS</p>
              <p className="text-xs text-zinc-400">
                Your PDFs, embeddings, and conversations are isolated to your authenticated account.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Session</CardTitle>
          <CardDescription>Sign out of your Readora session on this browser.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="rounded-full px-5" onClick={handleSignOut}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </CardContent>
      </Card>
    </PageTransition>
  );
}

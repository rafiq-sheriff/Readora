'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Crown,
  FileText,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquarePlus,
  MessageSquareText,
  PanelLeft,
  Plus,
  Search,
  Settings,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  assignConversationToProject,
  createChatProject,
  loadExpandedProjectIds,
  loadProjectAssignments,
  loadProjects,
  saveExpandedProjectIds,
  WORKSPACE_SYNC_EVENT,
  type ChatProject,
} from '@/lib/projects/project-store';
import { fetchConversations } from '@/services/conversations.service';
import { cn } from '@/lib/utils/cn';
import type { Conversation } from '@/types/api';
import { ReadoraLogo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import Orb from '@/components/ui/orb';

const CHAT_NAV_ITEM = { href: '/chat', label: 'Chat', icon: MessageSquareText };

const SECONDARY_NAV_ITEMS = [
  { href: '/documents', label: 'Library', icon: FileText },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/documents/upload', label: 'Upload', icon: Upload },
];

const FEATURE_NAV_ITEMS = [CHAT_NAV_ITEM, ...SECONDARY_NAV_ITEMS];

const PAGE_TITLES: Record<string, string> = {
  '/chat': 'Readora AI · Grounded Chat',
  '/dashboard': 'Workspace Overview',
  '/documents': 'Document Library',
  '/documents/upload': 'Upload PDF',
  '/history': 'Conversation Archive',
  '/settings': 'Configuration',
};

interface AppShellProps {
  userEmail: string;
  userName?: string | null;
  children: React.ReactNode;
}

function SidebarHistorySection({
  collapsed,
  isMobile,
  searchOpen,
  searchQuery,
  onSearchQueryChange,
  onCloseMobile,
  renderNavLink,
}: {
  collapsed: boolean;
  isMobile: boolean;
  searchOpen: boolean;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onCloseMobile: () => void;
  renderNavLink: (
    item: { href: string; label: string; icon: React.ComponentType<{ className?: string }> },
    isMobile: boolean,
    layoutGroup: string,
  ) => React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeConversationId = searchParams.get('conversationId') || undefined;
  const activeProjectId = searchParams.get('projectId') || undefined;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [projects, setProjects] = useState<ChatProject[]>([]);
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [creatingProject, setCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [assigningConvId, setAssigningConvId] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);

  const syncLocalState = useCallback(() => {
    setProjects(loadProjects());
    setAssignments(loadProjectAssignments());
    setExpandedIds(loadExpandedProjectIds());
  }, []);

  const loadConversationsList = useCallback(async () => {
    try {
      const res = await fetchConversations(1, 50);
      setConversations(res.items);
    } catch {
      // Non-fatal: sidebar remains usable
    }
  }, []);

  useEffect(() => {
    syncLocalState();
    loadConversationsList();

    function handleWorkspaceSync() {
      syncLocalState();
      loadConversationsList();
    }

    window.addEventListener(WORKSPACE_SYNC_EVENT, handleWorkspaceSync);
    return () => {
      window.removeEventListener(WORKSPACE_SYNC_EVENT, handleWorkspaceSync);
    };
  }, [syncLocalState, loadConversationsList]);

  useEffect(() => {
    if (searchOpen && !collapsed) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen, collapsed]);

  useEffect(() => {
    if (creatingProject) {
      projectInputRef.current?.focus();
    }
  }, [creatingProject]);

  // Auto-expand active project when navigated directly
  useEffect(() => {
    if (!activeProjectId) return;
    setExpandedIds((prev) => {
      if (prev.includes(activeProjectId)) return prev;
      const next = [...prev, activeProjectId];
      saveExpandedProjectIds(next);
      return next;
    });
  }, [activeProjectId]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const { filteredProjects, standaloneConversations, projectConversationsMap } = useMemo(() => {
    const map: Record<string, Conversation[]> = {};
    for (const p of projects) {
      map[p.id] = [];
    }

    const unassigned: Conversation[] = [];
    for (const conv of conversations) {
      const assignedProjId = assignments[conv.id];
      if (assignedProjId && map[assignedProjId]) {
        map[assignedProjId].push(conv);
      } else {
        unassigned.push(conv);
      }
    }

    if (!normalizedQuery) {
      return {
        filteredProjects: projects,
        standaloneConversations: unassigned,
        projectConversationsMap: map,
      };
    }

    const matchingProjects = projects.filter((proj) => {
      const nameMatches = proj.name.toLowerCase().includes(normalizedQuery);
      const hasMatchingChild = (map[proj.id] || []).some((c) =>
        (c.title || 'Untitled Conversation').toLowerCase().includes(normalizedQuery),
      );
      return nameMatches || hasMatchingChild;
    });

    const filteredMap: Record<string, Conversation[]> = {};
    for (const proj of matchingProjects) {
      const projMatches = proj.name.toLowerCase().includes(normalizedQuery);
      const children = map[proj.id] || [];
      filteredMap[proj.id] = projMatches
        ? children
        : children.filter((c) =>
            (c.title || 'Untitled Conversation').toLowerCase().includes(normalizedQuery),
          );
    }

    const matchingUnassigned = unassigned.filter((c) =>
      (c.title || 'Untitled Conversation').toLowerCase().includes(normalizedQuery),
    );

    return {
      filteredProjects: matchingProjects,
      standaloneConversations: matchingUnassigned,
      projectConversationsMap: filteredMap,
    };
  }, [projects, conversations, assignments, normalizedQuery]);

  function toggleProjectExpanded(projectId: string) {
    setExpandedIds((prev) => {
      const exists = prev.includes(projectId);
      const next = exists ? prev.filter((id) => id !== projectId) : [...prev, projectId];
      saveExpandedProjectIds(next);
      return next;
    });
  }

  function handleProjectClick(projectId: string) {
    toggleProjectExpanded(projectId);
    router.push(`/chat?projectId=${encodeURIComponent(projectId)}`);
    onCloseMobile();
  }

  function handleConversationClick(conversationId: string, projectId?: string) {
    const params = new URLSearchParams({ conversationId });
    if (projectId) params.set('projectId', projectId);
    router.push(`/chat?${params.toString()}`);
    onCloseMobile();
  }

  function handleCreateProjectSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newProjectName.trim();
    if (!trimmed) {
      setCreatingProject(false);
      return;
    }
    const created = createChatProject(trimmed);
    setNewProjectName('');
    setCreatingProject(false);
    syncLocalState();
    router.push(`/chat?projectId=${encodeURIComponent(created.id)}`);
    onCloseMobile();
  }

  if (collapsed && !isMobile) {
    return null;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Inline Search Bar */}
      <AnimatePresence initial={false}>
        {searchOpen ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden px-3 pb-2.5"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Search chats & projects..."
                aria-label="Search chats and projects"
                className="h-8 w-full rounded-xl border border-white/12 bg-white/[0.05] pl-8 pr-7 text-xs text-white placeholder:text-zinc-500 focus:border-[#800E8B]/70 focus:bg-white/[0.08] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Scrollable Navigation in Exact Order: Chat -> Recent Chats -> Library -> Dashboard -> Upload -> Projects */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        {/* 2. Chat */}
        <nav className="space-y-0.5" aria-label="Chat navigation">
          {renderNavLink(CHAT_NAV_ITEM, isMobile, 'sidebar-active')}
        </nav>

        {/* 3. Recent Chats (immediately below Chat, above Library) */}
        <div className="mt-3 mb-3">
          <div className="mb-1 flex items-center justify-between px-2.5">
            <span className="text-[11px] font-medium text-zinc-500">Recent Chats</span>
            <Link
              href="/history"
              onClick={onCloseMobile}
              className="text-[11px] text-zinc-400 transition-colors hover:text-white"
            >
              All
            </Link>
          </div>

          {standaloneConversations.length === 0 ? (
            <p className="px-2.5 py-1 text-[11px] text-zinc-500">
              {normalizedQuery ? 'No matching chats.' : 'No recent chats yet.'}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {standaloneConversations.slice(0, normalizedQuery ? 20 : 5).map((conv) => {
                const isActiveConv = pathname === '/chat' && activeConversationId === conv.id;
                const isAssigning = assigningConvId === conv.id;

                return (
                  <li key={conv.id} className="relative">
                    <div
                      className={cn(
                        'group flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[13px] transition-colors',
                        isActiveConv
                          ? 'border border-white/10 bg-white/[0.09] font-medium text-white'
                          : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleConversationClick(conv.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <MessageCircle
                          className={cn(
                            'h-4 w-4 shrink-0',
                            isActiveConv ? 'text-purple-300' : 'text-zinc-400 group-hover:text-zinc-200',
                          )}
                        />
                        <span className="truncate">{conv.title || 'Untitled Conversation'}</span>
                      </button>

                      {projects.length > 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAssigningConvId(isAssigning ? null : conv.id);
                          }}
                          title="Move to project"
                          aria-label={`Move ${conv.title || 'conversation'} to project`}
                          className="rounded-md p-1 text-zinc-500 opacity-0 transition-opacity hover:bg-white/10 hover:text-white group-hover:opacity-100"
                        >
                          <FolderInput className="h-3 w-3" />
                        </button>
                      ) : null}
                    </div>

                    {isAssigning ? (
                      <div className="mx-2 my-1 rounded-xl border border-white/12 bg-[#0e0b16] p-1.5 shadow-xl">
                        <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                          Move to project
                        </p>
                        {projects.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              assignConversationToProject(conv.id, p.id);
                              setAssigningConvId(null);
                              syncLocalState();
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-xs text-zinc-200 hover:bg-white/10"
                          >
                            <Folder className="h-3 w-3 text-purple-300" />
                            <span className="truncate">{p.name}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="mx-1 my-2.5 h-px bg-white/10" />

        {/* 4. Library, 5. Dashboard, 6. Upload */}
        <nav className="space-y-0.5" aria-label="Workspace navigation">
          {SECONDARY_NAV_ITEMS.map((item) => renderNavLink(item, isMobile, 'sidebar-active'))}
        </nav>

        <div className="mx-1 my-2.5 h-px bg-white/10" />

        {/* 7. Projects Section */}
        <div>
          <div className="mb-1 flex items-center justify-between px-2.5">
            <span className="text-[11px] font-medium text-zinc-500">Projects</span>
            <button
              type="button"
              onClick={() => setCreatingProject((prev) => !prev)}
              aria-label="New project"
              title="New project"
              className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>

          <AnimatePresence initial={false}>
            {creatingProject ? (
              <motion.form
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                onSubmit={handleCreateProjectSubmit}
                className="mb-1.5 overflow-hidden px-1"
              >
                <div className="flex items-center gap-1">
                  <input
                    ref={projectInputRef}
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setCreatingProject(false);
                        setNewProjectName('');
                      }
                    }}
                    placeholder="Project name..."
                    aria-label="New project name"
                    className="h-7 min-w-0 flex-1 rounded-lg border border-[#800E8B]/50 bg-white/[0.06] px-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex h-7 shrink-0 items-center justify-center rounded-lg bg-[#800E8B]/80 px-2 text-[11px] font-medium text-white hover:bg-[#800E8B]"
                  >
                    Add
                  </button>
                </div>
              </motion.form>
            ) : null}
          </AnimatePresence>

          {filteredProjects.length > 0 ? (
            <ul className="space-y-0.5">
              {filteredProjects.map((project) => {
                const nested = projectConversationsMap[project.id] || [];
                const isExpanded = Boolean(normalizedQuery) || expandedIds.includes(project.id);
                const isProjectActive =
                  pathname === '/chat' && activeProjectId === project.id && !activeConversationId;

                return (
                  <li key={project.id}>
                    <div
                      className={cn(
                        'group flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[13px] transition-colors',
                        isProjectActive
                          ? 'border border-white/10 bg-white/[0.09] font-medium text-white'
                          : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleProjectClick(project.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        {isExpanded ? (
                          <FolderOpen className="h-4 w-4 shrink-0 text-purple-300" />
                        ) : (
                          <Folder className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-zinc-200" />
                        )}
                        <span className="truncate">{project.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/chat?projectId=${encodeURIComponent(project.id)}`);
                          onCloseMobile();
                        }}
                        title={`New chat in ${project.name}`}
                        aria-label={`New chat in ${project.name}`}
                        className="rounded-md p-1 text-zinc-500 opacity-0 transition-opacity hover:bg-white/10 hover:text-white group-hover:opacity-100"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Nested Conversations */}
                    <AnimatePresence initial={false}>
                      {isExpanded ? (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          {nested.length === 0 ? (
                            <p className="py-1 pl-9 pr-2 text-[11px] text-zinc-500">
                              No chats yet
                            </p>
                          ) : (
                            <ul className="mt-0.5 space-y-0.5 pl-6">
                              {nested.map((conv) => {
                                const isActiveConv =
                                  pathname === '/chat' && activeConversationId === conv.id;
                                return (
                                  <li key={conv.id}>
                                    <button
                                      type="button"
                                      onClick={() => handleConversationClick(conv.id, project.id)}
                                      className={cn(
                                        'flex w-full items-center gap-2 truncate rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors',
                                        isActiveConv
                                          ? 'bg-white/[0.1] font-medium text-white'
                                          : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100',
                                      )}
                                    >
                                      <span className="truncate">
                                        {conv.title || 'Untitled Conversation'}
                                      </span>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          ) : !normalizedQuery ? (
            <p className="px-2.5 py-1 text-[11px] text-zinc-500">
              Click + to organize chats in folders
            </p>
          ) : (
            <p className="px-2.5 py-1 text-[11px] text-zinc-500">No matching projects.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function AppShell({ userEmail, userName, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push('/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function isActive(href: string) {
    if (href === '/documents') {
      return pathname === '/documents';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const isChatRoute = pathname === '/chat' || pathname.startsWith('/chat/');
  const currentHeaderLabel = PAGE_TITLES[pathname] || 'Readora AI';

  const renderNavLink = (
    item: { href: string; label: string; icon: React.ComponentType<{ className?: string }> },
    isMobile: boolean,
    layoutGroup: string,
  ) => {
    const Icon = item.icon;
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        title={collapsed && !isMobile ? item.label : undefined}
        className={cn(
          'relative flex items-center gap-3 rounded-xl px-3 py-1.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800E8B]',
          collapsed && !isMobile ? 'justify-center px-2' : '',
          active
            ? 'font-medium text-white'
            : 'font-normal text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100',
        )}
      >
        {active ? (
          <motion.span
            layoutId={`${layoutGroup}-${isMobile ? 'mobile' : 'desktop'}`}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="absolute inset-0 rounded-xl border border-white/10 bg-white/[0.08]"
            aria-hidden="true"
          />
        ) : null}
        <Icon
          className={cn(
            'relative z-10 h-4 w-4 shrink-0 transition-colors',
            active ? 'text-white' : 'text-zinc-500',
          )}
        />
        {!collapsed || isMobile ? <span className="relative z-10">{item.label}</span> : null}
      </Link>
    );
  };

  const sidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between bg-black text-white">
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Brand Header + Search Icon + Collapse Toggle */}
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          {!collapsed || isMobile ? (
            <ReadoraLogo href="/chat" />
          ) : (
            <Link
              href="/chat"
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-full"
              aria-label="Readora Chat"
            >
              <span className="h-8 w-8 shrink-0" aria-hidden="true">
                <Orb
                  colors={['#9c43fe', '#4cc2e9', '#101499']}
                  size={1.15}
                  glow={1.1}
                  speed={1.2}
                  backgroundColor="#000000"
                  followCursor={false}
                  clickPulse={false}
                  intro={false}
                />
              </span>
            </Link>
          )}

          <div className="flex items-center gap-1">
            {!collapsed || isMobile ? (
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                className={cn(
                  'rounded-lg p-1.5 transition-colors',
                  searchOpen
                    ? 'bg-white/10 text-white'
                    : 'text-zinc-400 hover:bg-white/10 hover:text-white',
                )}
                aria-label="Search chats and projects"
                title="Search chats & projects"
              >
                <Search className="h-4 w-4" />
              </button>
            ) : null}

            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                className="hidden rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                <PanelLeft className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Primary New Chat Pill */}
        <div className="shrink-0 px-3 pb-3">
          <Link
            href="/chat"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex h-9 w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.08] px-3.5 text-sm font-medium text-white transition-all hover:border-white/20 hover:bg-white/[0.12]',
              collapsed && !isMobile ? 'justify-center px-0' : '',
            )}
          >
            <MessageSquarePlus className="h-4 w-4 shrink-0 text-zinc-200" />
            {!collapsed || isMobile ? <span>New Chat</span> : null}
          </Link>
        </div>

        {/* Collapsed Icon-Only Navigation (when desktop sidebar is collapsed) */}
        {collapsed && !isMobile ? (
          <div className="shrink-0 px-3">
            <nav className="space-y-0.5" aria-label="Primary navigation">
              {FEATURE_NAV_ITEMS.map((item) => renderNavLink(item, isMobile, 'sidebar-active'))}
            </nav>
          </div>
        ) : null}

        {/* Exact Order Navigation: Chat -> Recent Chats -> Library -> Dashboard -> Upload -> Projects */}
        <Suspense fallback={null}>
          <SidebarHistorySection
            collapsed={collapsed}
            isMobile={isMobile}
            searchOpen={searchOpen}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onCloseMobile={() => setMobileOpen(false)}
            renderNavLink={renderNavLink}
          />
        </Suspense>
      </div>

      {/* Bottom Workspace / Account Card */}
      <div className="shrink-0 p-3 pt-2">
        {!collapsed || isMobile ? (
          <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.07]">
                  <Crown className="h-3.5 w-3.5 text-purple-300" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {userName || 'Readora Workspace'}
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">
                    {userEmail || 'Grounded PDF AI'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                title="Sign Out"
                aria-label="Sign Out"
                className="shrink-0 rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-zinc-400 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-black text-white">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 bg-black transition-all duration-200 lg:block',
          collapsed ? 'w-[76px]' : 'w-[260px]',
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            key="mobile-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -24, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-64 border-r border-white/10 bg-black shadow-2xl"
            >
              {sidebarContent(true)}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Main Workspace Panel */}
      <div className="flex min-w-0 flex-1 flex-col lg:py-2.5 lg:pr-2.5">
        <div className="readora-workspace-glow flex min-h-screen flex-1 flex-col overflow-hidden border-white/10 lg:min-h-[calc(100vh-1.25rem)] lg:rounded-3xl lg:border">
          {/* Top Navbar */}
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] bg-black/25 px-4 backdrop-blur-md sm:px-6">
            <div className="flex items-center gap-2.5">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </Button>

              <Link
                href="/chat"
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.09]"
              >
                <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                <span>{currentHeaderLabel}</span>
                <ChevronDown className="h-3 w-3 text-zinc-400" />
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.09]"
              >
                <span className="hidden sm:inline">Configuration</span>
                <Settings className="h-3.5 w-3.5 text-zinc-300" />
              </Link>
              <Link
                href="/documents/upload"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.09]"
              >
                <span className="hidden sm:inline">Upload</span>
                <Upload className="h-3.5 w-3.5 text-zinc-300" />
              </Link>
            </div>
          </header>

          {/* Page Content */}
          <main
            className={cn(
              'w-full flex-1',
              isChatRoute ? 'flex flex-col p-3 sm:p-5' : 'mx-auto max-w-6xl p-4 sm:p-6 lg:p-8',
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

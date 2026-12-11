'use client';

export interface ChatProject {
  id: string;
  name: string;
  createdAt: string;
}

const PROJECTS_KEY = 'readora.chat_projects.v1';
const ASSIGNMENTS_KEY = 'readora.project_assignments.v1';
const EXPANDED_KEY = 'readora.expanded_projects.v1';
export const WORKSPACE_SYNC_EVENT = 'readora:workspace-sync';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function notifyWorkspaceSync(): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(WORKSPACE_SYNC_EVENT));
}

export function loadProjects(): ChatProject[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjects(projects: ChatProject[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    notifyWorkspaceSync();
  } catch {
    // Ignore storage quota errors
  }
}

export function createChatProject(name: string): ChatProject {
  const trimmed = name.trim();
  const project: ChatProject = {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed || 'Untitled Project',
    createdAt: new Date().toISOString(),
  };
  const current = loadProjects();
  saveProjects([project, ...current]);
  const expanded = loadExpandedProjectIds();
  if (!expanded.includes(project.id)) {
    saveExpandedProjectIds([project.id, ...expanded]);
  }
  return project;
}

export function deleteChatProject(projectId: string): void {
  const current = loadProjects().filter((p) => p.id !== projectId);
  saveProjects(current);

  const assignments = loadProjectAssignments();
  let changed = false;
  for (const [convId, projId] of Object.entries(assignments)) {
    if (projId === projectId) {
      delete assignments[convId];
      changed = true;
    }
  }
  if (changed) {
    saveProjectAssignments(assignments);
  }
}

export function loadProjectAssignments(): Record<string, string> {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(ASSIGNMENTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProjectAssignments(assignments: Record<string, string>): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
    notifyWorkspaceSync();
  } catch {
    // Ignore storage quota errors
  }
}

export function assignConversationToProject(conversationId: string, projectId: string | null): void {
  const assignments = loadProjectAssignments();
  if (projectId) {
    assignments[conversationId] = projectId;
  } else {
    delete assignments[conversationId];
  }
  saveProjectAssignments(assignments);
}

export function loadExpandedProjectIds(): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(EXPANDED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExpandedProjectIds(ids: string[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(EXPANDED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

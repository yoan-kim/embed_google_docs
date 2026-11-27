export type DocViewMode = 'preview' | 'edit';

export interface DocItem {
  id: string;
  googleDocId: string;
  title: string;
  category: string;
  isStarred: boolean;
  defaultMode: DocViewMode;
  minimalToolbar: boolean;
  lastOpenedAt: string;
  source: 'manual' | 'google-drive';
  description?: string;
}

export interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
  priority: 'normal' | 'high';
}

export interface QuickLinkItem {
  id: string;
  title: string;
  url: string;
  category?: string;
}

export interface DocWorkspaceData {
  notes: string;
  tasks: TaskItem[];
  links: QuickLinkItem[];
  updatedAt: string;
}

export interface GoogleDriveDocFile {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink?: string;
  iconLink?: string;
  owners?: { displayName?: string; emailAddress?: string }[];
}

export interface GoogleDocContentSummary {
  title: string;
  documentId: string;
  revisionId?: string;
  headings: string[];
  plainTextExcerpt: string;
  characterCount: number;
}

export interface WorkspaceBackupPayload {
  version: string;
  exportedAt: string;
  categories: string[];
  docs: DocItem[];
  workspaceMap: Record<string, DocWorkspaceData>;
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Star,
  Plus,
  Search,
  Columns2,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Download,
  Upload,
  FolderOpen,
  ArrowLeftRight,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  DocItem,
  DocWorkspaceData,
  GoogleDriveDocFile,
  WorkspaceBackupPayload,
} from './types';
import {
  DEFAULT_CATEGORIES,
  INITIAL_DOCS,
  INITIAL_WORKSPACE_MAP,
} from './constants/initialData';
import { googleSignIn, initAuth, logout } from './services/googleAuth';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { DocViewerPane } from './components/DocViewerPane';
import { ContextWorkspacePanel } from './components/ContextWorkspacePanel';
import { AddDocModal } from './components/AddDocModal';
import { DriveBrowserModal } from './components/DriveBrowserModal';
import { DeployGuideModal } from './components/DeployGuideModal';

const STORAGE_KEYS = {
  DOCS: 'docuspace_docs_v1',
  CATEGORIES: 'docuspace_categories_v1',
  WORKSPACE_MAP: 'docuspace_workspace_map_v1',
  THEME: 'docuspace_theme_v1',
};

const EMPTY_WORKSPACE_DATA: DocWorkspaceData = {
  notes: '',
  tasks: [],
  links: [],
  updatedAt: new Date().toISOString(),
};

export default function App() {
  // Theme state
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem(STORAGE_KEYS.THEME, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(STORAGE_KEYS.THEME, 'light');
    }
  }, [isDark]);

  // Docs & Categories State
  const [docs, setDocs] = useState<DocItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DOCS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore parse error
    }
    return INITIAL_DOCS;
  });

  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_CATEGORIES;
  });

  const [workspaceMap, setWorkspaceMap] = useState<Record<string, DocWorkspaceData>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WORKSPACE_MAP);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_WORKSPACE_MAP;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DOCS, JSON.stringify(docs));
  }, [docs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WORKSPACE_MAP, JSON.stringify(workspaceMap));
  }, [workspaceMap]);

  // Active Document Selection & Dual Split View
  const [primaryDocId, setPrimaryDocId] = useState<string>(() => docs[0]?.id || '');
  const [secondaryDocId, setSecondaryDocId] = useState<string>(() => docs[1]?.id || docs[0]?.id || '');
  const [isSplitView, setIsSplitView] = useState<boolean>(false);
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);
  const [showLeftSidebar, setShowLeftSidebar] = useState<boolean>(true);
  const [showRightPanel, setShowRightPanel] = useState<boolean>(true);

  // Filters & Search
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Confirmation Dialogs
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState<boolean>(false);
  const [isDeployModalOpen, setIsDeployModalOpen] = useState<boolean>(false);
  const [docPendingDelete, setDocPendingDelete] = useState<DocItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Google OAuth State
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasGoogleToken, setHasGoogleToken] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setGoogleUser(user);
        setHasGoogleToken(true);
      },
      (user) => {
        setGoogleUser(user || null);
        setHasGoogleToken(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setHasGoogleToken(true);
        showToast('Google Drive 및 Google Docs 계정이 연결되었습니다.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Google 로그인 중 오류가 발생했습니다.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await logout();
    setGoogleUser(null);
    setHasGoogleToken(false);
    showToast('Google 계정 연결이 해제되었습니다.');
  };

  // Filtered Documents
  const filteredDocs = useMemo(() => {
    return docs.filter((doc) => {
      if (selectedFilter === 'STARRED' && !doc.isStarred) return false;
      if (
        selectedFilter !== 'ALL' &&
        selectedFilter !== 'STARRED' &&
        doc.category !== selectedFilter
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = doc.title.toLowerCase().includes(q);
        const matchCat = doc.category.toLowerCase().includes(q);
        const matchDesc = (doc.description || '').toLowerCase().includes(q);
        return matchTitle || matchCat || matchDesc;
      }
      return true;
    });
  }, [docs, selectedFilter, searchQuery]);

  const primaryDoc = useMemo(
    () => docs.find((d) => d.id === primaryDocId) || docs[0] || null,
    [docs, primaryDocId]
  );

  const secondaryDoc = useMemo(
    () => docs.find((d) => d.id === secondaryDocId) || docs[1] || docs[0] || null,
    [docs, secondaryDocId]
  );

  const activeWorkspaceKey = primaryDoc?.id || 'global';
  const currentWorkspaceData: DocWorkspaceData =
    workspaceMap[activeWorkspaceKey] || EMPTY_WORKSPACE_DATA;

  // Document Handlers
  const handleAddDoc = (newDocInput: Omit<DocItem, 'id' | 'lastOpenedAt'>) => {
    const newId = `doc-${Date.now()}`;
    const created: DocItem = {
      ...newDocInput,
      id: newId,
      lastOpenedAt: new Date().toISOString(),
    };
    setDocs((prev) => [created, ...prev]);
    setPrimaryDocId(newId);
    showToast(`'${created.title}' 문서가 워크스페이스에 추가되었습니다.`);
  };

  const handleImportDriveDoc = (
    file: GoogleDriveDocFile,
    category: string,
    openImmediately: boolean
  ) => {
    const existing = docs.find((d) => d.googleDocId === file.id);
    if (existing) {
      if (openImmediately) {
        setPrimaryDocId(existing.id);
      }
      showToast(`'${existing.title}' 문서를 열었습니다.`);
      return;
    }

    const newId = `doc-drive-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const created: DocItem = {
      id: newId,
      googleDocId: file.id,
      title: file.name,
      category,
      isStarred: false,
      defaultMode: 'preview',
      minimalToolbar: true,
      lastOpenedAt: new Date().toISOString(),
      source: 'google-drive',
      description: `Google Drive에서 불러온 문서 (소유자: ${
        file.owners?.[0]?.displayName || '내 드라이브'
      })`,
    };
    setDocs((prev) => [created, ...prev]);
    if (openImmediately) {
      setPrimaryDocId(newId);
    }
    showToast(`Google Drive에서 '${file.name}' 문서를 가져왔습니다.`);
  };

  const handleToggleStar = (docId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, isStarred: !d.isStarred } : d))
    );
  };

  const handleUpdateDocPreference = (
    docId: string,
    updates: Partial<Pick<DocItem, 'defaultMode' | 'minimalToolbar'>>
  ) => {
    setDocs((prev) =>
      prev.map((d) =>
        d.id === docId
          ? { ...d, ...updates, lastOpenedAt: new Date().toISOString() }
          : d
      )
    );
  };

  const handleConfirmDeleteDoc = () => {
    if (!docPendingDelete) return;
    const targetId = docPendingDelete.id;
    const targetTitle = docPendingDelete.title;
    setDocs((prev) => {
      const next = prev.filter((d) => d.id !== targetId);
      if (primaryDocId === targetId) {
        setPrimaryDocId(next[0]?.id || '');
      }
      if (secondaryDocId === targetId) {
        setSecondaryDocId(next[1]?.id || next[0]?.id || '');
      }
      return next;
    });
    setDocPendingDelete(null);
    showToast(`'${targetTitle}' 문서가 목록에서 삭제되었습니다.`);
  };

  const handleSwapSplitPanes = () => {
    const temp = primaryDocId;
    setPrimaryDocId(secondaryDocId);
    setSecondaryDocId(temp);
  };

  // Context Workspace Mutations (Notes, Tasks, Links)
  const mutateActiveWorkspace = (
    updater: (prev: DocWorkspaceData) => DocWorkspaceData
  ) => {
    setWorkspaceMap((prevMap) => {
      const current = prevMap[activeWorkspaceKey] || EMPTY_WORKSPACE_DATA;
      const updated = updater(current);
      return {
        ...prevMap,
        [activeWorkspaceKey]: {
          ...updated,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleUpdateNotes = (notes: string) => {
    mutateActiveWorkspace((prev) => ({ ...prev, notes }));
  };

  const handleAppendOutlineToNotes = (outlineText: string) => {
    mutateActiveWorkspace((prev) => ({
      ...prev,
      notes: prev.notes ? `${prev.notes}\n\n${outlineText}` : outlineText,
    }));
    if (!showRightPanel) setShowRightPanel(true);
    showToast('추출한 문서 목차를 우측 메모장에 추가했습니다.');
  };

  const handleAddTask = (text: string, priority: 'normal' | 'high') => {
    mutateActiveWorkspace((prev) => ({
      ...prev,
      tasks: [
        {
          id: `task-${Date.now()}`,
          text,
          completed: false,
          createdAt: new Date().toISOString(),
          priority,
        },
        ...prev.tasks,
      ],
    }));
  };

  const handleToggleTask = (taskId: string) => {
    mutateActiveWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    mutateActiveWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleAddLink = (title: string, url: string) => {
    mutateActiveWorkspace((prev) => ({
      ...prev,
      links: [
        ...prev.links,
        {
          id: `link-${Date.now()}`,
          title,
          url,
        },
      ],
    }));
  };

  const handleDeleteLink = (linkId: string) => {
    mutateActiveWorkspace((prev) => ({
      ...prev,
      links: prev.links.filter((l) => l.id !== linkId),
    }));
  };

  // JSON Export & Import
  const handleExportBackup = () => {
    const payload: WorkspaceBackupPayload = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      categories,
      docs,
      workspaceMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `docuspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('워크스페이스 JSON 백업 파일을 다운로드했습니다.');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || '{}')) as WorkspaceBackupPayload;
        if (!Array.isArray(parsed.docs)) {
          throw new Error('올바른 DocuSpace 백업 파일 형식이 아닙니다.');
        }
        setDocs(parsed.docs);
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          setCategories(parsed.categories);
        }
        if (parsed.workspaceMap && typeof parsed.workspaceMap === 'object') {
          setWorkspaceMap(parsed.workspaceMap);
        }
        if (parsed.docs[0]) {
          setPrimaryDocId(parsed.docs[0].id);
        }
        showToast(`총 ${parsed.docs.length}개의 문서와 워크스페이스 데이터를 복원했습니다.`);
      } catch (err: any) {
        showToast(err?.message || 'JSON 백업 파일을 읽는 중 오류가 발생했습니다.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Top Bar Contract: Strictly 3 Zones separated by gap-8 */}
      <header className="flex items-center justify-between gap-8 px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        {/* Zone 1: Brand Title (single text element, one line) */}
        <a
          href="#workspace"
          onClick={(e) => {
            e.preventDefault();
            setIsFocusMode(false);
          }}
          className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white font-display whitespace-nowrap shrink-0"
        >
          DocuSpace
        </a>

        {/* Zone 2: 4 Concise Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <a
            href="#workspace"
            onClick={(e) => {
              e.preventDefault();
              setIsFocusMode(false);
              setShowLeftSidebar(true);
            }}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            워크스페이스
          </a>
          <a
            href="#drive-sync"
            onClick={(e) => {
              e.preventDefault();
              setIsDriveModalOpen(true);
            }}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Drive 문서함
          </a>
          <a
            href="#split-compare"
            onClick={(e) => {
              e.preventDefault();
              setIsSplitView((prev) => !prev);
            }}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            분할 비교 뷰
          </a>
          <a
            href="#github-pages"
            onClick={(e) => {
              e.preventDefault();
              setIsDeployModalOpen(true);
            }}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            GitHub Pages 배포
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            + 문서 추가
          </button>
        </div>
      </header>

      {/* Secondary Workspace Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-slate-100/80 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 shrink-0">
        {/* Left Panel & Breadcrumb Info */}
        <div className="flex items-center gap-2 min-w-0">
          {!isFocusMode && (
            <button
              type="button"
              onClick={() => setShowLeftSidebar((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              title="좌측 문서 사이드바 접기/펼치기"
            >
              {showLeftSidebar ? (
                <PanelLeftClose className="w-3.5 h-3.5" />
              ) : (
                <PanelLeftOpen className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">문서 목록</span>
            </button>
          )}

          {/* Google Account OAuth Integration Button */}
          <GoogleSignInButton
            user={googleUser}
            hasToken={hasGoogleToken}
            isLoading={isSigningIn}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
          />

          <button
            type="button"
            onClick={() => setIsDriveModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>내 Drive 문서 불러오기</span>
          </button>
        </div>

        {/* Right Workspace View Mode & Theme Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Split View Toggle */}
          <button
            type="button"
            onClick={() => setIsSplitView((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              isSplitView
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
            title="두 개의 Google Docs 문서를 좌우 나란히 띄워 비교합니다"
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>{isSplitView ? '분할 화면 ON' : '분할 화면 비교'}</span>
          </button>

          {isSplitView && (
            <button
              type="button"
              onClick={handleSwapSplitPanes}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              title="좌우 문서 위치 바꾸기"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">좌우 전환</span>
            </button>
          )}

          {/* Focus Mode Toggle */}
          <button
            type="button"
            onClick={() => setIsFocusMode((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              isFocusMode
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
            title="양쪽 사이드바를 숨기고 문서 열람/편집에 집중합니다"
          >
            {isFocusMode ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>집중 모드 종료</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">집중 열람</span>
              </>
            )}
          </button>

          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="p-1.5 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
            title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Right Context Panel Toggle */}
          {!isFocusMode && (
            <button
              type="button"
              onClick={() => setShowRightPanel((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              title="우측 메모/할 일/링크 패널 접기/펼치기"
            >
              <span className="hidden sm:inline">메모·할일</span>
              {showRightPanel ? (
                <PanelRightClose className="w-3.5 h-3.5" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Column Workspace Layout */}
      <main className="flex-1 flex gap-3 p-3 min-h-0 overflow-hidden">
        {/* Left Navigation & Document Hub Sidebar */}
        {!isFocusMode && showLeftSidebar && (
          <aside className="w-68 xl:w-72 shrink-0 flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {/* Search & Add Header */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="문서 제목, 카테고리 검색..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedFilter('ALL')}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedFilter === 'ALL'
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  전체 ({docs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedFilter('STARRED')}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedFilter === 'STARRED'
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  즐겨찾기 ({docs.filter((d) => d.isStarred).length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedFilter(cat)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      selectedFilter === cat
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Document List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredDocs.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    조건에 맞는 문서가 없습니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>새 Google Docs 추가하기</span>
                  </button>
                </div>
              ) : (
                filteredDocs.map((doc) => {
                  const isPrimary = primaryDoc?.id === doc.id;
                  const isSecondary = isSplitView && secondaryDoc?.id === doc.id;
                  const docTasks = workspaceMap[doc.id]?.tasks || [];
                  const pendingTasks = docTasks.filter((t) => !t.completed).length;

                  return (
                    <div
                      key={doc.id}
                      onClick={() => setPrimaryDocId(doc.id)}
                      className={`p-3 cursor-pointer transition-colors group ${
                        isPrimary
                          ? 'bg-blue-50/80 dark:bg-blue-950/40'
                          : isSecondary
                          ? 'bg-slate-100/70 dark:bg-slate-800/60'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <FileText
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              isPrimary
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <h4
                              className={`text-xs font-semibold truncate ${
                                isPrimary
                                  ? 'text-blue-700 dark:text-blue-300'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {doc.title}
                            </h4>
                            {/* Unboxed clean metadata with middle-dot separators */}
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>{doc.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{doc.defaultMode === 'edit' ? '편집' : '뷰어'}</span>
                              {pendingTasks > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                                    할일 {pendingTasks}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleToggleStar(doc.id, e)}
                            className={`p-1 rounded transition-colors ${
                              doc.isStarred
                                ? 'text-amber-500'
                                : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 hover:text-amber-500'
                            }`}
                            title="즐겨찾기 토글"
                          >
                            <Star
                              className="w-3.5 h-3.5"
                              fill={doc.isStarred ? 'currentColor' : 'none'}
                            />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDocPendingDelete(doc);
                            }}
                            className="p-1 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 hover:text-rose-600 transition-opacity"
                            title="목록에서 문서 제거"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isSplitView && (
                        <div className="mt-2 pl-6 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPrimaryDocId(doc.id);
                            }}
                            className={`text-[10px] font-medium hover:underline ${
                              isPrimary
                                ? 'text-blue-600 dark:text-blue-400 font-semibold'
                                : 'text-slate-400'
                            }`}
                          >
                            좌측 창 열기
                          </button>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSecondaryDocId(doc.id);
                            }}
                            className={`text-[10px] font-medium hover:underline ${
                              isSecondary
                                ? 'text-blue-600 dark:text-blue-400 font-semibold'
                                : 'text-slate-400'
                            }`}
                          >
                            우측 비교 창 열기
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Sidebar Utilities: JSON Backup & GitHub Pages Deploy Guide */}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                  title="문서 목록과 메모/할 일을 JSON으로 백업"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON 백업</span>
                </button>
                <label className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>복원</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleImportBackup(file);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => setIsDeployModalOpen(true)}
                className="w-full py-1.5 px-3 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 transition-colors text-center"
              >
                GitHub Pages Actions 배포 가이드
              </button>
            </div>
          </aside>
        )}

        {/* Center Google Docs Embedded Canvas (Single or Dual Split-Screen) */}
        <section className="flex-1 flex gap-3 min-w-0 h-full overflow-hidden">
          <DocViewerPane
            paneLabel={isSplitView ? '좌측 문서 (Primary)' : undefined}
            doc={primaryDoc}
            allDocs={docs}
            onSelectDoc={isSplitView ? (id) => setPrimaryDocId(id) : undefined}
            onUpdateDocPreference={handleUpdateDocPreference}
            hasGoogleToken={hasGoogleToken}
            onRequestGoogleSignIn={handleGoogleSignIn}
            onAppendOutlineToNotes={handleAppendOutlineToNotes}
          />

          {isSplitView && (
            <DocViewerPane
              paneLabel="우측 비교 문서 (Secondary)"
              doc={secondaryDoc}
              allDocs={docs}
              onSelectDoc={(id) => setSecondaryDocId(id)}
              onUpdateDocPreference={handleUpdateDocPreference}
              hasGoogleToken={hasGoogleToken}
              onRequestGoogleSignIn={handleGoogleSignIn}
              onAppendOutlineToNotes={handleAppendOutlineToNotes}
            />
          )}
        </section>

        {/* Right Context Collaboration Panel (Tasks / Notes / Links) */}
        {!isFocusMode && showRightPanel && (
          <ContextWorkspacePanel
            activeDoc={primaryDoc}
            workspaceData={currentWorkspaceData}
            onUpdateNotes={handleUpdateNotes}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onAddLink={handleAddLink}
            onDeleteLink={handleDeleteLink}
          />
        )}
      </main>

      {/* Modals */}
      <AddDocModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        categories={categories}
        onAddDoc={handleAddDoc}
        onAddCategory={(newCat) => {
          if (!categories.includes(newCat)) {
            setCategories((prev) => [...prev, newCat]);
          }
        }}
      />

      <DriveBrowserModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        user={googleUser}
        hasToken={hasGoogleToken}
        isSigningIn={isSigningIn}
        onSignIn={handleGoogleSignIn}
        onSignOut={handleGoogleSignOut}
        existingDocs={docs}
        categories={categories}
        onImportDriveDoc={handleImportDriveDoc}
      />

      <DeployGuideModal
        isOpen={isDeployModalOpen}
        onClose={() => setIsDeployModalOpen(false)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      {/* Explicit Confirmation Modal for Deleting Document from Workspace */}
      {docPendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              워크스페이스 문서 목록에서 삭제하시겠습니까?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>'{docPendingDelete.title}'</strong> 문서를 현재 대시보드 목록에서 제거합니다. (Google Drive 원본 문서는 삭제되지 않으며 안전하게 유지됩니다.)
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDocPendingDelete(null)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteDoc}
                className="px-3.5 py-1.5 text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white rounded-lg"
              >
                목록에서 삭제
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-intrusive Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium rounded-lg shadow-lg border border-slate-700 dark:border-slate-200">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

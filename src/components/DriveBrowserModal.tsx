import React, { useEffect, useState } from 'react';
import {
  X,
  Search,
  RefreshCw,
  FileText,
  Plus,
  Check,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { DocItem, GoogleDriveDocFile } from '../types';
import { fetchDriveGoogleDocs } from '../services/googleAuth';
import { formatShortDate } from '../utils/googleDocs';
import { GoogleSignInButton } from './GoogleSignInButton';
import { User } from 'firebase/auth';

interface DriveBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  hasToken: boolean;
  isSigningIn: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  existingDocs: DocItem[];
  categories: string[];
  onImportDriveDoc: (file: GoogleDriveDocFile, category: string, openImmediately: boolean) => void;
}

export const DriveBrowserModal: React.FC<DriveBrowserModalProps> = ({
  isOpen,
  onClose,
  user,
  hasToken,
  isSigningIn,
  onSignIn,
  onSignOut,
  existingDocs,
  categories,
  onImportDriveDoc,
}) => {
  const [files, setFiles] = useState<GoogleDriveDocFile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(categories[0] || '기획/스펙');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFiles = async (query = '') => {
    if (!hasToken) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchDriveGoogleDocs(query);
      setFiles(result);
    } catch (err: any) {
      if (err?.message === 'NEEDS_AUTH') {
        setError('Google 인증 세션이 만료되었습니다. 다시 로그인해 주세요.');
      } else {
        setError(err?.message || 'Google Drive 문서 목록을 불러오지 못했습니다.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && hasToken) {
      loadFiles(searchQuery);
    }
  }, [isOpen, hasToken]);

  if (!isOpen) return null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadFiles(searchQuery);
  };

  const isAlreadyAdded = (googleDocId: string) =>
    existingDocs.some((d) => d.googleDocId === googleDocId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              내 Google Drive 문서 불러오기 (OAuth 연동)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              내 Google 계정의 Google Docs 문서를 실시간으로 검색하고 워크스페이스에 즉시 임베드합니다.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <GoogleSignInButton
              user={user}
              hasToken={hasToken}
              isLoading={isSigningIn}
              onSignIn={onSignIn}
              onSignOut={onSignOut}
            />
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!hasToken ? (
          <div className="p-10 flex flex-col items-center justify-center text-center">
            <FileText className="w-12 h-12 text-blue-600 dark:text-blue-400 mb-3" />
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
              Google 계정을 연결하여 내 드라이브의 Google Docs를 불러오세요
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mb-5 leading-relaxed">
              승인하신 읽기 전용 권한(<code>drive.metadata.readonly</code>, <code>documents.readonly</code>)을 사용하여 내 Google Drive의 문서 목록을 안전하게 조회합니다.
            </p>
            <GoogleSignInButton
              user={user}
              hasToken={hasToken}
              isLoading={isSigningIn}
              onSignIn={onSignIn}
              onSignOut={onSignOut}
            />
          </div>
        ) : (
          <>
            {/* Search and Category Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 min-w-[220px]">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="내 Google Drive 내 문서 제목 검색..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  검색
                </button>
                <button
                  type="button"
                  onClick={() => loadFiles(searchQuery)}
                  disabled={isLoading}
                  className="p-1.5 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100"
                  title="목록 새로고침"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </form>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  저장할 카테고리:
                </span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* File List Table */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {error && (
                <div className="m-4 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-2.5 py-1 bg-rose-600 text-white rounded-md font-medium whitespace-nowrap"
                  >
                    재인증
                  </button>
                </div>
              )}

              {isLoading ? (
                <div className="p-8 space-y-3">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="h-10 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse"
                    />
                  ))}
                </div>
              ) : files.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  조회된 Google Docs 문서가 없습니다.
                </div>
              ) : (
                files.map((file) => {
                  const added = isAlreadyAdded(file.id);
                  return (
                    <div
                      key={file.id}
                      className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {file.name}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pl-6">
                          <span className="font-mono tabular-nums">
                            수정일: {formatShortDate(file.modifiedTime)}
                          </span>
                          <span>·</span>
                          <span>
                            소유자: {file.owners?.[0]?.displayName || file.owners?.[0]?.emailAddress || '나'}
                          </span>
                          <span>·</span>
                          <span className="font-mono text-[10px]">ID: {file.id.slice(0, 12)}…</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg"
                            title="새 탭에서 열기"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => onImportDriveDoc(file, selectedCategory, false)}
                          className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                            added
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {added ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>추가됨</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>목록 추가</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onImportDriveDoc(file, selectedCategory, true);
                            onClose();
                          }}
                          className="px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap"
                        >
                          즉시 열람
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

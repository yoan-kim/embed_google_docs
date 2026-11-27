import React, { useState } from 'react';
import {
  Eye,
  Edit3,
  ExternalLink,
  RefreshCw,
  Download,
  FileText,
  Sparkles,
  Check,
  Copy,
  AlertCircle,
  ListTree,
  X,
} from 'lucide-react';
import { DocItem, DocViewMode, GoogleDocContentSummary } from '../types';
import {
  buildGoogleDocEmbedUrl,
  buildGoogleDocExportUrl,
  buildGoogleDocOriginalUrl,
} from '../utils/googleDocs';
import { fetchGoogleDocMetadataAndOutline } from '../services/googleAuth';

interface DocViewerPaneProps {
  paneLabel?: string;
  doc: DocItem | null;
  allDocs: DocItem[];
  onSelectDoc?: (docId: string) => void;
  onUpdateDocPreference: (
    docId: string,
    updates: Partial<Pick<DocItem, 'defaultMode' | 'minimalToolbar'>>
  ) => void;
  hasGoogleToken: boolean;
  onRequestGoogleSignIn: () => void;
  onAppendOutlineToNotes?: (text: string) => void;
}

export const DocViewerPane: React.FC<DocViewerPaneProps> = ({
  paneLabel,
  doc,
  allDocs,
  onSelectDoc,
  onUpdateDocPreference,
  hasGoogleToken,
  onRequestGoogleSignIn,
  onAppendOutlineToNotes,
}) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [isLoadingIframe, setIsLoadingIframe] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Google Docs API v1 Direct Outline / Summary inspection state
  const [showApiInspector, setShowApiInspector] = useState(false);
  const [apiSummary, setApiSummary] = useState<GoogleDocContentSummary | null>(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  if (!doc) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-center">
        <FileText className="w-10 h-10 text-slate-400 dark:text-slate-500 mb-3" />
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
          선택된 Google Docs 문서가 없습니다
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          좌측 사이드바에서 문서를 선택하거나, 상단의 문서 추가 버튼 또는 Google Drive 연동을 통해 새 문서를 불러오세요.
        </p>
      </div>
    );
  }

  const mode: DocViewMode = doc.defaultMode || 'preview';
  const minimalToolbar = doc.minimalToolbar ?? true;
  const embedUrl = buildGoogleDocEmbedUrl(doc.googleDocId, mode, minimalToolbar);
  const originalUrl = buildGoogleDocOriginalUrl(doc.googleDocId);

  const handleModeChange = (newMode: DocViewMode) => {
    setIsLoadingIframe(true);
    onUpdateDocPreference(doc.id, { defaultMode: newMode });
  };

  const handleToggleMinimal = () => {
    setIsLoadingIframe(true);
    onUpdateDocPreference(doc.id, { minimalToolbar: !minimalToolbar });
  };

  const handleReload = () => {
    setIsLoadingIframe(true);
    setReloadKey((prev) => prev + 1);
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(originalUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleFetchDocsApiOutline = async () => {
    setShowApiInspector(true);
    if (!hasGoogleToken) {
      setApiError('Google 계정 OAuth 로그인이 필요합니다.');
      return;
    }
    setApiLoading(true);
    setApiError(null);
    try {
      const summary = await fetchGoogleDocMetadataAndOutline(doc.googleDocId);
      setApiSummary(summary);
    } catch (err: any) {
      if (err?.message === 'NEEDS_AUTH_OR_PERMISSION' || err?.message === 'NEEDS_AUTH') {
        setApiError(
          '이 문서에 대한 Google Docs API 읽기 권한이 없거나 토큰이 만료되었습니다. 본인 드라이브 문서이거나 권한이 있는 계정으로 다시 로그인해 주세요.'
        );
      } else {
        setApiError(err?.message || 'Google Docs API로부터 문서 목차를 불러오지 못했습니다.');
      }
    } finally {
      setApiLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Pane Sub-Header & Embed Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/90 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {paneLabel && (
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
              {paneLabel} ·
            </span>
          )}

          {onSelectDoc ? (
            <select
              value={doc.id}
              onChange={(e) => {
                setIsLoadingIframe(true);
                setApiSummary(null);
                onSelectDoc(e.target.value);
              }}
              aria-label="문서 선택"
              className="text-xs font-semibold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 truncate max-w-[260px] focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {allDocs.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} ({item.category})
                </option>
              ))}
            </select>
          ) : (
            <h2
              className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate"
              title={doc.title}
            >
              {doc.title}
            </h2>
          )}

          <span className="hidden xl:inline-block text-xs text-slate-400 dark:text-slate-500 font-mono truncate max-w-[140px]">
            · ID: {doc.googleDocId.slice(0, 12)}…
          </span>
        </div>

        {/* Mode & Action Controls */}
        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          {/* Preview vs Edit Segmented Control */}
          <div className="flex items-center p-0.5 bg-slate-200/80 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => handleModeChange('preview')}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'preview'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="깔끔한 읽기 전용 뷰어 모드 (/preview)"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>읽기 뷰어</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('edit')}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'edit'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="실시간 구글 독스 편집 모드 (/edit)"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>실시간 편집</span>
            </button>
          </div>

          {/* Minimal Header Toggle (Only relevant in Edit mode) */}
          {mode === 'edit' && (
            <button
              type="button"
              onClick={handleToggleMinimal}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                minimalToolbar
                  ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
              title="구글 독스 상단 메뉴바 숨김/표시 (rm=minimal 파라미터)"
            >
              {minimalToolbar ? '간결 툴바 ON' : '전체 메뉴바'}
            </button>
          )}

          {/* Google Docs API Outline Inspector Button */}
          <button
            type="button"
            onClick={handleFetchDocsApiOutline}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            title="Google Docs API로 문서 목차 및 본문 요약 추출"
          >
            <ListTree className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="hidden sm:inline">문서 목차 추출</span>
          </button>

          {/* Export Format Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((prev) => !prev)}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              title="Google Docs 문서를 PDF, DOCX, Markdown으로 다운로드"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">내보내기</span>
            </button>
            {showExportMenu && (
              <div className="absolute right-0 mt-1.5 w-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg py-1 z-30">
                {(['pdf', 'docx', 'md', 'txt'] as const).map((fmt) => (
                  <a
                    key={fmt}
                    href={buildGoogleDocExportUrl(doc.googleDocId, fmt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setShowExportMenu(false)}
                    className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <span>{fmt.toUpperCase()} 다운로드</span>
                    <span className="font-mono text-[10px] text-slate-400">.{fmt}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Copy Link */}
          <button
            type="button"
            onClick={handleCopyUrl}
            className="p-1.5 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0"
            title="원본 Google Docs 링크 복사"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Reload Iframe */}
          <button
            type="button"
            onClick={handleReload}
            className="p-1.5 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0"
            title="임베드 문서 새로고침"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          {/* Open in New Tab */}
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            title="새 탭에서 Google Docs 원본 열기"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden md:inline">원본 열기</span>
          </a>
        </div>
      </div>

      {/* Optional Google Docs API v1 Direct Outline Drawer */}
      {showApiInspector && (
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Google Docs API 실시간 문서 구조 & 목차 분석</span>
            </div>
            <button
              type="button"
              onClick={() => setShowApiInspector(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {apiLoading ? (
            <div className="py-2 text-slate-500 dark:text-slate-400">
              Google Docs API (`docs.googleapis.com/v1/documents`)에서 문서 구조를 읽어오는 중...
            </div>
          ) : apiError ? (
            <div className="flex flex-wrap items-center justify-between gap-2 py-1 text-amber-700 dark:text-amber-300">
              <div className="flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{apiError}</span>
              </div>
              {!hasGoogleToken && (
                <button
                  type="button"
                  onClick={onRequestGoogleSignIn}
                  className="px-2.5 py-1 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  Google 계정 연동하기
                </button>
              )}
            </div>
          ) : apiSummary ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {apiSummary.title}
                  </span>
                  <span className="mx-1.5">·</span>
                  <span className="font-mono tabular-nums">
                    총 {apiSummary.characterCount.toLocaleString()}자
                  </span>
                  <span className="mx-1.5">·</span>
                  <span className="font-mono tabular-nums">
                    헤딩 {apiSummary.headings.length}개
                  </span>
                </div>
                {onAppendOutlineToNotes && (
                  <button
                    type="button"
                    onClick={() => {
                      const formatted = `[${apiSummary.title} 목차 요약]\n${
                        apiSummary.headings.length > 0
                          ? apiSummary.headings.map((h) => `- ${h}`).join('\n')
                          : apiSummary.plainTextExcerpt.slice(0, 300)
                      }`;
                      onAppendOutlineToNotes(formatted);
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-md hover:bg-blue-100 whitespace-nowrap shrink-0"
                  >
                    우측 메모장에 목차 복사
                  </button>
                )}
              </div>
              {apiSummary.headings.length > 0 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-slate-600 dark:text-slate-400">
                  {apiSummary.headings.map((h, idx) => (
                    <span key={idx} className="truncate max-w-[240px]">
                      {idx + 1}. {h}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Embedded Iframe Canvas */}
      <div className="relative flex-1 w-full h-full bg-slate-100 dark:bg-slate-950">
        {isLoadingIframe && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 dark:bg-slate-900/85 z-10 pointer-events-none">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Google Docs 문서 불러오는 중 ({mode === 'preview' ? '읽기 뷰어' : '실시간 편집'} 모드)...
            </span>
          </div>
        )}

        <iframe
          key={`${doc.googleDocId}-${mode}-${minimalToolbar}-${reloadKey}`}
          src={embedUrl}
          title={doc.title}
          onLoad={() => setIsLoadingIframe(false)}
          className="w-full h-full border-0 bg-white"
          allow="clipboard-read; clipboard-write; fullscreen"
        />
      </div>

      {/* Quiet Bottom Helper Bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="truncate">
          <span>임베드 URL: </span>
          <code className="font-mono text-slate-600 dark:text-slate-300">{embedUrl}</code>
        </div>
        <div className="whitespace-nowrap shrink-0">
          문서가 보이지 않는다면 Google Docs 우측 상단 <strong>공유</strong> 설정을 확인하세요.
        </div>
      </div>
    </div>
  );
};

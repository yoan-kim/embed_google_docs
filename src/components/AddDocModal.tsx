import React, { useState } from 'react';
import { X, Link as LinkIcon, CheckCircle2, AlertCircle } from 'lucide-react';
import { DocItem, DocViewMode } from '../types';
import { extractGoogleDocId } from '../utils/googleDocs';

interface AddDocModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  onAddDoc: (newDoc: Omit<DocItem, 'id' | 'lastOpenedAt'>) => void;
  onAddCategory: (category: string) => void;
}

export const AddDocModal: React.FC<AddDocModalProps> = ({
  isOpen,
  onClose,
  categories,
  onAddDoc,
  onAddCategory,
}) => {
  const [title, setTitle] = useState('');
  const [urlOrId, setUrlOrId] = useState('');
  const [category, setCategory] = useState(categories[0] || '기획/스펙');
  const [customCategory, setCustomCategory] = useState('');
  const [isAddingCustomCat, setIsAddingCustomCat] = useState(false);
  const [defaultMode, setDefaultMode] = useState<DocViewMode>('preview');
  const [minimalToolbar, setMinimalToolbar] = useState(true);
  const [isStarred, setIsStarred] = useState(false);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const parsedDocId = extractGoogleDocId(urlOrId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('문서 제목을 입력해 주세요.');
      return;
    }
    if (!parsedDocId) {
      setError(
        '유효한 Google Docs 공유 링크(https://docs.google.com/document/d/...) 또는 문서 ID를 입력해 주세요.'
      );
      return;
    }

    let finalCategory = category;
    if (isAddingCustomCat && customCategory.trim()) {
      finalCategory = customCategory.trim();
      onAddCategory(finalCategory);
    }

    onAddDoc({
      googleDocId: parsedDocId,
      title: title.trim(),
      category: finalCategory,
      isStarred,
      defaultMode,
      minimalToolbar,
      source: 'manual',
      description: description.trim() || undefined,
    });

    setTitle('');
    setUrlOrId('');
    setDescription('');
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            새 Google Docs 문서 등록 및 임베드
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Document Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              문서 제목 *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 2026 Q4 서비스 아키텍처 기획서"
              className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Google Docs URL or ID */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Google Docs 공유 URL 또는 문서 ID *
            </label>
            <div className="relative">
              <input
                type="text"
                value={urlOrId}
                onChange={(e) => {
                  setUrlOrId(e.target.value);
                  setError(null);
                }}
                placeholder="https://docs.google.com/document/d/1BxiMVs0XRA5nFMd.../edit?usp=sharing"
                className="w-full pl-9 pr-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>

            {urlOrId.trim() && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
                {parsedDocId ? (
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>인식된 문서 ID: {parsedDocId}</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>올바른 Google Docs URL 형식이 아닙니다.</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Category & Favorite */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  카테고리 분류
                </label>
                <button
                  type="button"
                  onClick={() => setIsAddingCustomCat((prev) => !prev)}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {isAddingCustomCat ? '기존 목록에서 선택' : '+ 새 카테고리'}
                </button>
              </div>
              {isAddingCustomCat ? (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="새 카테고리 이름 입력"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                기본 열람 모드
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setDefaultMode('preview')}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    defaultMode === 'preview'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  읽기 뷰어
                </button>
                <button
                  type="button"
                  onClick={() => setDefaultMode('edit')}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    defaultMode === 'edit'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  실시간 편집
                </button>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              간단한 설명 (선택)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="문서의 용도나 핵심 내용을 한 줄로 적어두세요"
              className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          {/* Checkboxes */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isStarred}
                onChange={(e) => setIsStarred(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>즐겨찾기 문서로 상단 고정</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={minimalToolbar}
                onChange={(e) => setMinimalToolbar(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>편집 시 상단 메뉴바 최소화 (`rm=minimal`)</span>
            </label>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              워크스페이스에 문서 임베드
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  CheckSquare,
  StickyNote,
  Link2,
  Plus,
  Trash2,
  ExternalLink,
  Check,
  Clock,
} from 'lucide-react';
import { DocItem, DocWorkspaceData, QuickLinkItem, TaskItem } from '../types';
import { formatShortDate } from '../utils/googleDocs';

interface ContextWorkspacePanelProps {
  activeDoc: DocItem | null;
  workspaceData: DocWorkspaceData;
  onUpdateNotes: (notes: string) => void;
  onAddTask: (text: string, priority: 'normal' | 'high') => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddLink: (title: string, url: string) => void;
  onDeleteLink: (linkId: string) => void;
}

export const ContextWorkspacePanel: React.FC<ContextWorkspacePanelProps> = ({
  activeDoc,
  workspaceData,
  onUpdateNotes,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddLink,
  onDeleteLink,
}) => {
  const [activeTab, setActiveTab] = useState<'tasks' | 'notes' | 'links'>('tasks');
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'normal' | 'high'>('normal');
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'done'>('all');

  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const completedCount = workspaceData.tasks.filter((t) => t.completed).length;
  const totalCount = workspaceData.tasks.length;

  const filteredTasks = workspaceData.tasks.filter((t) => {
    if (taskFilter === 'pending') return !t.completed;
    if (taskFilter === 'done') return t.completed;
    return true;
  });

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    onAddTask(trimmed, newTaskPriority);
    setNewTaskText('');
  };

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newLinkTitle.trim();
    let url = newLinkUrl.trim();
    if (!title || !url) return;
    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }
    try {
      new URL(url);
      setLinkError(null);
      onAddLink(title, url);
      setNewLinkTitle('');
      setNewLinkUrl('');
    } catch {
      setLinkError('올바른 URL 주소를 입력해 주세요.');
    }
  };

  return (
    <aside className="w-80 xl:w-88 shrink-0 flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Context Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            문서 연동 워크스페이스
          </span>
          <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
            할 일 {completedCount}/{totalCount}
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {activeDoc ? activeDoc.title : '공통 워크스페이스'}
        </p>
      </div>

      {/* Segmented Control Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('tasks')}
          className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'tasks'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span>할 일 ({totalCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('notes')}
          className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'notes'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <StickyNote className="w-3.5 h-3.5" />
          <span>메모장</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('links')}
          className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'links'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>링크 ({workspaceData.links.length})</span>
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'tasks' && (
          <div className="space-y-4">
            {/* Add Task Form */}
            <form onSubmit={handleTaskSubmit} className="space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder="이 문서의 새로운 할 일 추가..."
                  className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>추가</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <span>중요도:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewTaskPriority((p) => (p === 'normal' ? 'high' : 'normal'))
                    }
                    className={`font-medium underline-offset-2 hover:underline ${
                      newTaskPriority === 'high'
                        ? 'text-amber-600 dark:text-amber-400 font-semibold'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {newTaskPriority === 'high' ? '높음 (중요)' : '일반'}
                  </button>
                </div>

                {/* Filter buttons */}
                <div className="flex items-center gap-1.5">
                  {(['all', 'pending', 'done'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTaskFilter(f)}
                      className={`px-1.5 py-0.5 rounded ${
                        taskFilter === f
                          ? 'text-blue-600 dark:text-blue-400 font-semibold'
                          : 'hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {f === 'all' ? '전체' : f === 'pending' ? '진행중' : '완료'}
                    </button>
                  ))}
                </div>
              </div>
            </form>

            {/* Task List */}
            {filteredTasks.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  등록된 할 일이 없습니다. 문서를 검토하며 액션 아이템을 추가해 보세요.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTasks.map((task: TaskItem) => (
                  <li
                    key={task.id}
                    className="py-2.5 flex items-start justify-between gap-2.5 group"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                          task.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs leading-relaxed break-words ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {task.priority === 'high' && !task.completed && (
                            <span className="font-semibold text-amber-600 dark:text-amber-400 mr-1">
                              [중요]
                            </span>
                          )}
                          {task.text}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity shrink-0"
                      title="할 일 삭제"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="flex flex-col h-full min-h-[360px] space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>문서별 빠른 메모 (자동 저장)</span>
              <span className="font-mono tabular-nums">
                {workspaceData.notes.length.toLocaleString()}자
              </span>
            </div>
            <textarea
              value={workspaceData.notes}
              onChange={(e) => onUpdateNotes(e.target.value)}
              placeholder="Google Docs 문서를 읽거나 비교하면서 핵심 요약, 회의 코멘트, 임시 초안을 이곳에 자유롭게 메모하세요..."
              className="flex-1 w-full min-h-[320px] p-3 text-xs leading-relaxed bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        )}

        {activeTab === 'links' && (
          <div className="space-y-4">
            <form onSubmit={handleLinkSubmit} className="space-y-2">
              <input
                type="text"
                value={newLinkTitle}
                onChange={(e) => setNewLinkTitle(e.target.value)}
                placeholder="참조 링크 제목 (예: Figma 디자인 시안)"
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  등록
                </button>
              </div>
              {linkError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">{linkError}</p>
              )}
            </form>

            {workspaceData.links.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  관련 참조 링크가 없습니다. GitHub PR, Figma, 참고 자료 URL을 등록해 두세요.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {workspaceData.links.map((item: QuickLinkItem) => (
                  <li
                    key={item.id}
                    className="py-2.5 flex items-center justify-between gap-2 group"
                  >
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-2 min-w-0 flex-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate">
                          {item.url}
                        </p>
                      </div>
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeleteLink(item.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity shrink-0"
                      title="링크 삭제"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Footer Timestamp */}
      <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          <span>최근 저장</span>
        </span>
        <span className="font-mono tabular-nums">
          {formatShortDate(workspaceData.updatedAt)}
        </span>
      </div>
    </aside>
  );
};

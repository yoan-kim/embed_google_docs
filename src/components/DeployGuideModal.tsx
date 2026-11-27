import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Rocket,
  Download,
  Upload,
  CheckCircle2,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { GITHUB_ACTIONS_WORKFLOW_YAML } from '../constants/initialData';

interface DeployGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export const DeployGuideModal: React.FC<DeployGuideModalProps> = ({
  isOpen,
  onClose,
  onExportBackup,
  onImportBackup,
}) => {
  const [copiedYaml, setCopiedYaml] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  if (!isOpen) return null;

  const handleCopyYaml = () => {
    navigator.clipboard.writeText(GITHUB_ACTIONS_WORKFLOW_YAML);
    setCopiedYaml(true);
    setTimeout(() => setCopiedYaml(false), 2000);
  };

  const gitCommands = `git init
git add .
git commit -m "feat: initialize DocuSpace Google Docs embedded workspace"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main`;

  const handleCopyCmd = () => {
    navigator.clipboard.writeText(gitCommands);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Rocket className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                GitHub Pages Actions 자동 배포 & 워크스페이스 백업
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                상대 경로(<code>base: './'</code>) 및 <code>.github/workflows/deploy.yml</code>이 프로젝트에 사전 구성되어 있습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* Status Summary Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Vite 상대 경로 빌드 완료</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                <code>vite.config.ts</code>에 <code>base: './'</code>가 적용되어 루트 도메인이나 <code>/repo-name/</code> 서브경로 어디서든 자동으로 동작합니다.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>GitHub Actions 워크플로우 내장</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                <code>.github/workflows/deploy.yml</code> 파일이 생성되어 있어 <code>main</code> 브랜치 푸시 시 자동으로 빌드 및 배포됩니다.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400 mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>Google OAuth 도메인 안내</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                배포 후에도 OAuth 로그인을 쓰려면 Firebase 콘솔 <strong>Authorized domains</strong>에 <code>username.github.io</code>를 추가하세요.
              </p>
            </div>
          </div>

          {/* 3-Step Guide */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              01. GitHub 저장소 푸시 및 Pages 활성화 (3단계)
            </h4>
            <ol className="space-y-2 text-slate-700 dark:text-slate-300 list-decimal list-inside leading-relaxed">
              <li>
                이 프로젝트를 본인의 GitHub 저장소(Repository)에 푸시합니다.
              </li>
              <li>
                GitHub 저장소의 <strong>Settings &gt; Pages</strong> 메뉴로 이동한 뒤, <strong>Build and deployment &gt; Source</strong>를 <code>GitHub Actions</code>로 변경합니다.
              </li>
              <li>
                <strong>Actions</strong> 탭에서 <code>Deploy DocuSpace to GitHub Pages</code> 워크플로우가 완료되면 배포된 URL로 즉시 접속할 수 있습니다.
              </li>
            </ol>

            <div className="relative bg-slate-900 text-slate-100 rounded-lg p-3.5 font-mono text-[11px] overflow-x-auto">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>GitHub 저장소 초기 푸시 명령어</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopyCmd}
                  className="flex items-center gap-1 px-2 py-0.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded"
                >
                  {copiedCmd ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCmd ? '복사됨' : '복사'}</span>
                </button>
              </div>
              <pre className="leading-relaxed">{gitCommands}</pre>
            </div>
          </div>

          {/* Workflow File Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                02. 내장된 GitHub Actions 워크플로우 (<code>.github/workflows/deploy.yml</code>)
              </h4>
              <button
                type="button"
                onClick={handleCopyYaml}
                className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors"
              >
                {copiedYaml ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>YAML 복사 완료</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>YAML 코드 복사</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-950 text-slate-200 rounded-lg font-mono text-[11px] overflow-x-auto max-h-56 leading-relaxed">
              {GITHUB_ACTIONS_WORKFLOW_YAML}
            </pre>
          </div>

          {/* Workspace JSON Export / Import */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                03. 워크스페이스 데이터 JSON 백업 및 복원
              </h4>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                현재 등록된 문서 목록, 카테고리, 메모, 할 일을 JSON 파일로 내보내거나 다른 기기/팀원과 공유할 수 있습니다.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-lg hover:opacity-90 transition-opacity"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON 백업 내보내기</span>
              </button>

              <label className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>JSON 가져오기</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImportBackup(file);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

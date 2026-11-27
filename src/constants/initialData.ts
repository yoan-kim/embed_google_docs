import { DocItem, DocWorkspaceData } from '../types';

export const DEFAULT_CATEGORIES = [
  '기획/스펙',
  '회의록',
  '리서치',
  '아키텍처',
  '가이드',
];

export const INITIAL_DOCS: DocItem[] = [
  {
    id: 'doc-preset-1',
    googleDocId: '18ceal4f03Te3Bn2_bfI7BMaXWE24nD3T34wM63V34fI',
    title: '제품 요구사항 정의서 (PRD) 및 로드맵 템플릿',
    category: '기획/스펙',
    isStarred: true,
    defaultMode: 'preview',
    minimalToolbar: true,
    lastOpenedAt: '2026-11-26T18:30:00.000Z',
    source: 'manual',
    description: '핵심 마일스톤, 기능 우선순위 및 릴리즈 스펙 문서',
  },
  {
    id: 'doc-preset-2',
    googleDocId: '1k1f7n3_xW3yK9sQ5mB8vL2pR4tJ6hG0dC9eA1zU8oY2',
    title: '주간 스프린트 싱크 & 엔지니어링 회의록',
    category: '회의록',
    isStarred: true,
    defaultMode: 'edit',
    minimalToolbar: true,
    lastOpenedAt: '2026-11-26T15:10:00.000Z',
    source: 'manual',
    description: '스프린트 블로커 점검 및 팀별 액션 아이템 트래킹',
  },
  {
    id: 'doc-preset-3',
    googleDocId: '1m9pL4xR7vK2wQ8nJ5tB3cF6hD1gS0aE9yU4iO7pW3eR',
    title: '프론트엔드 & GitHub Pages 배포 아키텍처 가이드',
    category: '아키텍처',
    isStarred: false,
    defaultMode: 'preview',
    minimalToolbar: false,
    lastOpenedAt: '2026-11-25T11:20:00.000Z',
    source: 'manual',
    description: 'CI/CD 워크플로우, 상대 경로 설정 및 OAuth 도메인 등록 가이드',
  },
];

export const INITIAL_WORKSPACE_MAP: Record<string, DocWorkspaceData> = {
  'doc-preset-1': {
    notes:
      '• Google Docs 임베드 시 /preview 모드는 상단 메뉴 없이 깔끔한 위키처럼 보이며, /edit?rm=minimal 모드는 문서 안에서 실시간 공동 편집이 가능합니다.\n• 우측 상단 [+ 문서 추가] 또는 [Google Drive 연동]을 통해 실제 사용하시는 Google Docs 문서를 불러오세요.\n• 분할 화면(Split View)을 켜면 기획서와 회의록을 좌우에 나란히 띄우고 대조할 수 있습니다.',
    tasks: [
      {
        id: 'task-101',
        text: '내 Google 계정 연결하여 Google Drive 문서 목록 불러오기',
        completed: false,
        createdAt: '2026-11-26T09:00:00.000Z',
        priority: 'high',
      },
      {
        id: 'task-102',
        text: '자주 보는 Google Docs 공유 링크(URL) 등록 및 즐겨찾기 지정',
        completed: false,
        createdAt: '2026-11-26T09:15:00.000Z',
        priority: 'normal',
      },
      {
        id: 'task-103',
        text: 'GitHub 저장소 Settings > Pages에서 Source를 GitHub Actions로 설정',
        completed: true,
        createdAt: '2026-11-26T10:00:00.000Z',
        priority: 'high',
      },
    ],
    links: [
      {
        id: 'link-201',
        title: 'Google Drive 내 문서함 바로가기',
        url: 'https://drive.google.com/drive/my-drive',
        category: 'Drive',
      },
      {
        id: 'link-202',
        title: 'GitHub Pages 공식 Actions 배포 문서',
        url: 'https://docs.github.com/ko/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow',
        category: 'Docs',
      },
    ],
    updatedAt: '2026-11-26T18:30:00.000Z',
  },
  'doc-preset-2': {
    notes:
      '회의 중 결정된 사항을 좌측 Google Docs에 기록하면서, 개인적으로 챙겨야 할 액션 아이템은 이 패널의 할 일(Tasks) 탭에 바로 체크리스트로 등록하세요.',
    tasks: [
      {
        id: 'task-201',
        text: '이번 주 스프린트 회고록 Google Docs 링크 팀 공유',
        completed: false,
        createdAt: '2026-11-26T14:00:00.000Z',
        priority: 'high',
      },
    ],
    links: [
      {
        id: 'link-203',
        title: 'Google Docs 새 빈 문서 만들기',
        url: 'https://docs.new',
        category: 'Shortcut',
      },
    ],
    updatedAt: '2026-11-26T15:10:00.000Z',
  },
};

export const GITHUB_ACTIONS_WORKFLOW_YAML = `name: Deploy DocuSpace to GitHub Pages

on:
  push:
    branches:
      - main
      - master
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: 'pages'
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - name: Install dependencies
        run: npm install

      - name: Build static web application (relative base './')
        run: npm run build

      - name: Setup Pages
        uses: actions/configure-pages@v5

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: './dist'

  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4`;

/**
 * Work Log — the agent's running journal for this session.
 *
 * Every entry is written by the agent as it works: thoughts and reasoning,
 * code changes made, shell commands run, and notable logs/findings.
 * Rendered by src/pages/WorkLog.tsx (?m=worklog).
 */

export type LogKind = 'thought' | 'change' | 'command' | 'log' | 'milestone';

export interface LogCodeBlock {
  /** Optional language/label shown above the block (e.g. "bash", "diff"). */
  lang?: string;
  text: string;
}

export interface LogEntry {
  id: string;
  /** ISO timestamp of the entry. */
  at: string;
  kind: LogKind;
  title: string;
  /** Paragraphs of prose. */
  body: string[];
  /** Optional code / command / log blocks. */
  code?: LogCodeBlock[];
}

export const LOG_KINDS: readonly LogKind[] = ['thought', 'change', 'command', 'log', 'milestone'] as const;

export const KIND_LABEL: Record<LogKind, string> = {
  thought: 'Thought',
  change: 'Code change',
  command: 'Command',
  log: 'Log / finding',
  milestone: 'Milestone',
};

/** Newest first. */
export const WORKLOG: LogEntry[] = [
  {
    id: 'wl-007',
    at: '2026-12-04T15:24:00Z',
    kind: 'log',
    title: 'Verification — typecheck, full test suite, dev server',
    body: [
      'Everything green before handing the page over:',
      '• npm run typecheck → clean (strict tsc -b).',
      '• npm test → 17 files, 437/437 tests passed — that includes the integration suite which loads every nav module, so the Work Log page is exercised too.',
      '• Dev server started on 0.0.0.0:5173 and ?m=worklog answers 200 with the module compiled by Vite.',
    ],
    code: [
      { lang: 'bash', text: 'npm run typecheck   # clean\nnpm test            # 17 files, 437 passed\ncurl -o /dev/null -w "%{http_code}" "http://localhost:5173/?m=worklog"   # 200' },
    ],
  },
  {
    id: 'wl-006',
    at: '2026-12-04T15:20:00Z',
    kind: 'milestone',
    title: 'Work Log page is live',
    body: [
      'Added a new “Work Log” page to the site (nav → Learn & configure, or ?m=worklog). From here you can follow what I am doing in real time: the thoughts behind a decision, the exact code I changed, the commands I run, and any logs or findings worth keeping.',
      'I will keep appending entries here as the session progresses — refresh the page to see the latest.',
    ],
  },
  {
    id: 'wl-005',
    at: '2026-12-04T15:18:00Z',
    kind: 'change',
    title: 'Wired the Work Log into routing, nav and styles',
    body: [
      'Four touch-points, matching how the existing pages are registered:',
      '• src/app/routes.ts — added “worklog” to MODULE_IDS so ?m=worklog resolves.',
      '• src/app/modules.ts — module entry (icon ScrollText, group “app”) plus NAV_ORDER placement between Learning and Settings.',
      '• src/pages/WorkLog.tsx — the page itself: kind filters, timeline, code blocks.',
      '• src/styles/global.css — .worklog-* styles consistent with the design-system tokens.',
    ],
  },
  {
    id: 'wl-004',
    at: '2026-12-04T15:14:00Z',
    kind: 'command',
    title: 'Installed dependencies (node_modules was empty)',
    body: ['The checkout had no node_modules, so I installed before anything could run or typecheck.'],
    code: [{ lang: 'bash', text: 'npm install --no-audit --no-fund' }],
  },
  {
    id: 'wl-003',
    at: '2026-12-04T15:12:00Z',
    kind: 'log',
    title: 'Repo survey — what is in this checkout',
    body: [
      'Vi is a React 19 + TypeScript (strict) + Vite app: three.js explorers, a brain atlas module, guided experiments, Playwright browser suites and vitest unit/integration tests. Pages live in src/pages, explorers in src/scenes, and every nav item is a lazy component registered in src/app/modules.ts — so a new page is a small, well-trodden change.',
      'README quick start: npm run dev (:5173, binds 0.0.0.0), npm run typecheck, npm test, npm run build.',
    ],
    code: [{ lang: 'bash', text: 'ls -la && git log --oneline -5 && cat README.md | head -50' }],
  },
  {
    id: 'wl-002',
    at: '2026-12-04T15:10:00Z',
    kind: 'thought',
    title: 'What the request needs',
    body: [
      'You asked for a place on the website — visible only to you through this preview — where I record my thoughts, the code I change, the commands I run, and any logs I find. The site has no backend, so the honest implementation is a first-class page backed by a typed data file that I keep updating as I work.',
      'A static data file beats a fake “live feed”: it is reviewable in git, has zero runtime surface, and fits the repo’s conventions (strict TS, no backend, no analytics).',
    ],
  },
  {
    id: 'wl-001',
    at: '2026-12-04T15:08:00Z',
    kind: 'milestone',
    title: 'Session started on arena/48d91475-vi',
    body: [
      'Working branch: arena/48d91475-vi, branched from 5c291f9c5876084bc077ac0a98f4d6051719b5d5 of main (a merge PR #13). First move: inspect the repo, then build the journal page you asked for.',
    ],
  },
];

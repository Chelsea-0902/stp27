/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ArchitectureBlueprintView } from './components/ArchitectureBlueprintView';
import { EditorialConsole } from './components/EditorialConsole';
import { LeaderboardView } from './components/LeaderboardView';
import { QuizArena } from './components/QuizArena';

type ActiveSection = 'quiz' | 'leaderboard' | 'editorial' | 'blueprint';

export default function App() {
  const [section, setSection] = useState<ActiveSection>('quiz');
  const [refreshTick, setRefreshTick] = useState(0);

  const bumpRefresh = () => setRefreshTick((n) => n + 1);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-[#D6CEBE] bg-[#FBF9F5]/95 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setSection('quiz')}
            className="text-lg sm:text-xl font-bold tracking-tight text-[#1C1917] font-editorial whitespace-nowrap shrink-0 cursor-pointer"
          >
            時報新聞史挑戰賽
          </button>

          {/* Zone 2: 4 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]">
            <button
              type="button"
              onClick={() => setSection('quiz')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1C1917] ${
                section === 'quiz' ? 'text-[#1C1917] underline underline-offset-4' : ''
              }`}
            >
              挑戰回合
            </button>
            <button
              type="button"
              onClick={() => setSection('leaderboard')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1C1917] ${
                section === 'leaderboard' ? 'text-[#1C1917] underline underline-offset-4' : ''
              }`}
            >
              即時排行
            </button>
            <button
              type="button"
              onClick={() => setSection('editorial')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1C1917] ${
                section === 'editorial' ? 'text-[#1C1917] underline underline-offset-4' : ''
              }`}
            >
              編輯審題
            </button>
            <button
              type="button"
              onClick={() => setSection('blueprint')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#1C1917] ${
                section === 'blueprint' ? 'text-[#1C1917] underline underline-offset-4' : ''
              }`}
            >
              架構與驗收
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setSection('quiz')}
              className="px-4 py-2 text-xs font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              開始挑戰
            </button>
          </div>
        </div>

        {/* Compact mobile navigation row */}
        <nav className="md:hidden border-t border-[#E7E0D4] px-4 py-2 flex items-center justify-between gap-2 text-xs font-medium text-[#57534E] overflow-x-auto">
          <button
            type="button"
            onClick={() => setSection('quiz')}
            className={`whitespace-nowrap shrink-0 py-1 ${section === 'quiz' ? 'text-[#9A3412] font-semibold' : ''}`}
          >
            挑戰回合
          </button>
          <button
            type="button"
            onClick={() => setSection('leaderboard')}
            className={`whitespace-nowrap shrink-0 py-1 ${section === 'leaderboard' ? 'text-[#9A3412] font-semibold' : ''}`}
          >
            即時排行
          </button>
          <button
            type="button"
            onClick={() => setSection('editorial')}
            className={`whitespace-nowrap shrink-0 py-1 ${section === 'editorial' ? 'text-[#9A3412] font-semibold' : ''}`}
          >
            編輯審題
          </button>
          <button
            type="button"
            onClick={() => setSection('blueprint')}
            className={`whitespace-nowrap shrink-0 py-1 ${section === 'blueprint' ? 'text-[#9A3412] font-semibold' : ''}`}
          >
            架構與驗收
          </button>
        </nav>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {section === 'quiz' && (
          <QuizArena
            onNavigateLeaderboard={() => setSection('leaderboard')}
            onEngineMutated={bumpRefresh}
            refreshTick={refreshTick}
          />
        )}
        {section === 'leaderboard' && (
          <LeaderboardView
            refreshTick={refreshTick}
            onStartChallenge={() => setSection('quiz')}
          />
        )}
        {section === 'editorial' && (
          <EditorialConsole
            refreshTick={refreshTick}
            onEngineMutated={bumpRefresh}
          />
        )}
        {section === 'blueprint' && (
          <ArchitectureBlueprintView refreshTick={refreshTick} />
        )}
      </main>

      <footer className="border-t border-[#D6CEBE] bg-[#F3EFE7]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#78716C]">
          <span>時報新聞史挑戰賽 · 階段成果前端互動雛型（Synthetic Corpus & Mock Adapters）</span>
          <span>所有合成示範題目僅供流程與契約驗證使用，不含未授權新聞全文</span>
        </div>
      </footer>
    </div>
  );
}

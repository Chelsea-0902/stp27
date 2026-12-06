import { useState } from 'react';
import { CheckCircle2, Database, Download, Play, ShieldCheck, XCircle } from 'lucide-react';
import {
  ADAPTER_BLUEPRINT,
  CLARIFICATION_GAPS,
  MYSQL_MIGRATION_SQL,
  SYSTEM_PROMPT_TEXT,
} from '../data/seedCorpus';
import { challengeEngine, type AcceptanceCaseResult } from '../services/mockEngine';

interface ArchitectureBlueprintViewProps {
  refreshTick: number;
}

export function ArchitectureBlueprintView({ refreshTick }: ArchitectureBlueprintViewProps) {
  const [testResults, setTestResults] = useState<AcceptanceCaseResult[] | null>(null);
  const [activeSchemaTab, setActiveSchemaTab] = useState<'mysql' | 'prompt' | 'events'>('events');

  const events = challengeEngine.listEvents();

  const handleRunAcceptance = () => {
    const res = challengeEngine.runAcceptanceSuite();
    setTestResults(res);
  };

  const handleDownloadNdjson = () => {
    const content = challengeEngine.exportEventsNdjson();
    const blob = new Blob([content], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bigquery-events-${new Date().toISOString().slice(0, 10)}.ndjson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSql = () => {
    const blob = new Blob([MYSQL_MIGRATION_SQL], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'times-history-challenge-mysql8.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-12" data-refresh={refreshTick}>
      {/* Honest Stage Disclosure */}
      <div className="border border-[#1C1917] bg-[#F3EFE7] p-6 sm:p-8 space-y-3">
        <div className="text-xs font-mono-tabular text-[#9A3412] font-semibold">
          STAGE STATUS · 階段成果聲明：純前端互動雛型（Mock Adapters）
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#1C1917] font-editorial">
          架構邊界盤點、自主假說清單與驗收測試台
        </h2>
        <p className="text-sm text-[#44403C] leading-relaxed max-w-3xl">
          本版本依指示專注於前端互動與業務契約驗證，所有外部服務（Vertex AI Search、ASP.NET Core 後端、MySQL 8.0、BigQuery、LLM 出題端）均以介面一致的 Mock Adapter 執行，絕不冒充已連線企業資料庫或向量索引。
        </p>
      </div>

      {/* 1. Automated Acceptance Suite */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#1C1917] font-editorial">五大驗收案例自動化測試（Sandbox 驗證）</h3>
            <p className="text-xs text-[#57534E] mt-1">
              針對獨立沙盒實例執行正常出題、無日期缺漏阻擋、檢索逾時/零文件降級、冪等防重送/竄改分數/越權注入防禦，以及文章 v1→v2 撤題測試。
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunAcceptance}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            一鍵執行 5 項驗收測試
          </button>
        </div>

        {testResults && (
          <div className="divide-y divide-[#D6CEBE] border border-[#D6CEBE] bg-[#FBF9F5]">
            {testResults.map((t) => (
              <div key={t.id} className="p-4 sm:p-5 flex items-start gap-3">
                {t.passed ? (
                  <CheckCircle2 className="w-5 h-5 text-[#14532D] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[#1C1917]">
                    <span className="font-mono-tabular mr-2">{t.id}</span>
                    {t.name}
                  </div>
                  <p className="text-xs text-[#57534E]">{t.detail}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Mock Adapter Matrix */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-[#1C1917] font-editorial">指定架構職責與尚未連線服務盤點表</h3>
        <div className="border border-[#D6CEBE] bg-[#FBF9F5] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D6CEBE] bg-[#F3EFE7] text-xs text-[#57534E]">
                <th className="py-3 px-4 font-medium">系統層級</th>
                <th className="py-3 px-4 font-medium">文件指定目標堆疊</th>
                <th className="py-3 px-4 font-medium">目前雛型實作狀態</th>
                <th className="py-3 px-4 font-medium">職責與對接說明</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E0D4]">
              {ADAPTER_BLUEPRINT.map((item) => (
                <tr key={item.service_name}>
                  <td className="py-3.5 px-4 font-semibold text-[#1C1917]">{item.service_name}</td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#44403C]">{item.target_stack}</td>
                  <td className="py-3.5 px-4 text-xs font-medium text-[#9A3412]">{item.status_label}</td>
                  <td className="py-3.5 px-4 text-xs text-[#57534E] leading-relaxed">{item.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Autonomous Hypotheses & Clarification Gaps */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-[#1C1917] font-editorial">自主假說與企業待確認缺口清單</h3>
        <div className="divide-y divide-[#D6CEBE] border border-[#D6CEBE] bg-[#FBF9F5]">
          {CLARIFICATION_GAPS.map((gap) => (
            <div key={gap.id} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 text-sm">
              <div className="lg:col-span-4 space-y-1">
                <div className="text-xs font-mono-tabular text-[#78716C]">{gap.id} · 核准權責：{gap.approval_owner}</div>
                <div className="font-semibold text-[#1C1917]">{gap.question}</div>
              </div>
              <div className="lg:col-span-4 text-xs text-[#57534E] leading-relaxed">
                <span className="font-semibold text-[#292524] block mb-0.5">影響範圍</span>
                {gap.impact}
              </div>
              <div className="lg:col-span-4 text-xs text-[#44403C] leading-relaxed bg-[#F3EFE7] p-3 border border-[#E7E0D4]">
                <span className="font-semibold text-[#9A3412] block mb-0.5">本雛型已採假說</span>
                {gap.current_mvp_assumption}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Contracts, BigQuery Events & MySQL DDL */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#EBE6DF]">
            <button
              type="button"
              onClick={() => setActiveSchemaTab('events')}
              className={`px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                activeSchemaTab === 'events' ? 'bg-[#FBF9F5] text-[#1C1917] shadow-sm' : 'text-[#57534E]'
              }`}
            >
              BigQuery 事件流 ({events.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSchemaTab('mysql')}
              className={`px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                activeSchemaTab === 'mysql' ? 'bg-[#FBF9F5] text-[#1C1917] shadow-sm' : 'text-[#57534E]'
              }`}
            >
              MySQL 8.0 DDL Migration
            </button>
            <button
              type="button"
              onClick={() => setActiveSchemaTab('prompt')}
              className={`px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                activeSchemaTab === 'prompt' ? 'bg-[#FBF9F5] text-[#1C1917] shadow-sm' : 'text-[#57534E]'
              }`}
            >
              系統運行 System Prompt 契約
            </button>
          </div>

          <div className="flex items-center gap-3">
            {activeSchemaTab === 'events' && (
              <button
                type="button"
                onClick={handleDownloadNdjson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#1C1917] text-[#1C1917] hover:bg-[#EBE6DF] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                匯出 BigQuery NDJSON
              </button>
            )}
            {activeSchemaTab === 'mysql' && (
              <button
                type="button"
                onClick={handleDownloadSql}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#1C1917] text-[#1C1917] hover:bg-[#EBE6DF] cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                下載 MySQL Migration .sql
              </button>
            )}
          </div>
        </div>

        {activeSchemaTab === 'events' && (
          <div className="border border-[#D6CEBE] bg-[#FBF9F5] max-h-96 overflow-y-auto divide-y divide-[#E7E0D4]">
            {events.map((ev) => (
              <div key={ev.event_id} className="p-3.5 text-xs font-mono-tabular flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-x-2">
                  <span className="font-semibold text-[#9A3412]">{ev.type}</span>
                  <span className="text-[#78716C]">session={ev.session_id ?? 'null'}</span>
                  <span className="text-[#78716C]">article={ev.article_id ?? 'null'}</span>
                  <span className="text-[#78716C]">question={ev.question_id ?? 'null'}</span>
                </div>
                <span className="text-[#57534E] shrink-0">{ev.occurred_at}</span>
              </div>
            ))}
          </div>
        )}

        {activeSchemaTab === 'mysql' && (
          <pre className="p-5 bg-[#1C1917] text-[#E7E0D4] text-xs font-mono-tabular overflow-x-auto max-h-96 leading-relaxed">
            {MYSQL_MIGRATION_SQL}
          </pre>
        )}

        {activeSchemaTab === 'prompt' && (
          <div className="border border-[#D6CEBE] bg-[#F3EFE7] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
              <ShieldCheck className="w-4 h-4 text-[#9A3412]" />
              後端 LLM 出題服務專用 System Prompt（嚴禁將此系統指示下放至前端自由執行）
            </div>
            <pre className="p-4 bg-[#1C1917] text-[#E7E0D4] text-xs font-mono-tabular whitespace-pre-wrap leading-relaxed">
              {SYSTEM_PROMPT_TEXT}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
}

import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  FileWarning,
  GitBranch,
  Lock,
  Play,
  ShieldAlert,
  X,
} from 'lucide-react';
import { TOPIC_LIST } from '../data/seedCorpus';
import { challengeEngine } from '../services/mockEngine';
import type { Article, Question, RagGenerationResponse, ReviewStatus, VertexMockMode } from '../shared/types';
import { ArticleSnapshotModal } from './ArticleSnapshotModal';

interface EditorialConsoleProps {
  refreshTick: number;
  onEngineMutated: () => void;
}

type ConsoleTab = 'rag' | 'queue' | 'correction';

export function EditorialConsole({ refreshTick, onEngineMutated }: EditorialConsoleProps) {
  const [editorAlias, setEditorAlias] = useState<string | null>(null);
  const [aliasInput, setAliasInput] = useState('chief_editor_demo');
  const [activeTab, setActiveTab] = useState<ConsoleTab>('rag');

  // RAG Lab state
  const [queryText, setQueryText] = useState('N01');
  const [topicFilter, setTopicFilter] = useState('全主題綜合');
  const [selectedArticleId, setSelectedArticleId] = useState<string>('N01');
  const [vertexMode, setVertexMode] = useState<VertexMockMode>('normal');
  const [ragResult, setRagResult] = useState<RagGenerationResponse | null>(null);

  // Queue state
  const [queueFilter, setQueueFilter] = useState<ReviewStatus | 'all'>('all');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [snapshotTarget, setSnapshotTarget] = useState<{ article: Article; question?: Question } | null>(null);

  // Correction state
  const [corrArticleId, setCorrArticleId] = useState('N01');
  const [corrDate, setCorrDate] = useState('2020-05-03T09:00:00+08:00');
  const [corrBody, setCorrBody] = useState(
    '示範市圖書館新館於 2020 年 5 月 3 日正式對外啟用（經報社勘誤更正日期），提供閱讀空間。\n\n館內首期開放三層閱覽區與數位報刊檢索室，並提供市民憑證免費借閱與歷史新聞微縮膠卷調閱服務。',
  );
  const [corrNote, setCorrNote] = useState('報社勘誤：新館正式啟用日由 5 月 2 日更正為 5 月 3 日');
  const [corrBanner, setCorrBanner] = useState<string | null>(null);

  const articles = challengeEngine.listArticles();
  const questions = challengeEngine.listQuestions(queueFilter);
  const allQuestions = challengeEngine.listQuestions('all');

  if (!editorAlias) {
    return (
      <section className="max-w-xl mx-auto my-8 border border-[#D6CEBE] bg-[#F3EFE7] p-8 space-y-6">
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-[#9A3412] shrink-0 mt-1" />
          <div className="space-y-1">
            <p className="text-xs text-[#78716C]">權限分流示範 · 編輯／玩家角色隔離</p>
            <h2 className="text-2xl font-bold text-[#1C1917] font-editorial">進入編輯審題與 RAG 工作台</h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              正式系統由後端驗證編輯者 JWT／Session 權限，玩家無法存取待審題目或修改題庫。請輸入編輯識別代號以開啟前端模擬工作台（僅存於記憶體）。
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="editor-id-input" className="block text-xs font-medium text-[#57534E] mb-1.5">
              編輯審查員代號
            </label>
            <input
              id="editor-id-input"
              type="text"
              value={aliasInput}
              onChange={(e) => setAliasInput(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FBF9F5] border border-[#D6CEBE] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
            />
          </div>
          <button
            type="button"
            onClick={() => setEditorAlias(aliasInput.trim() || 'chief_editor_demo')}
            className="w-full py-2.5 bg-[#1C1917] text-white text-sm font-medium hover:bg-[#292524] transition-colors cursor-pointer"
          >
            確認身分並進入審題台
          </button>
        </div>
      </section>
    );
  }

  const handleRunRag = () => {
    const res = challengeEngine.runRagPipeline({
      query: queryText,
      topic: topicFilter,
      articleId: selectedArticleId === 'SEARCH_BY_QUERY' ? undefined : selectedArticleId,
      mockMode: vertexMode,
    });
    setRagResult(res);
    onEngineMutated();
  };

  const handleReview = (questionId: string, status: 'approved' | 'rejected') => {
    setReviewError(null);
    const res = challengeEngine.reviewQuestion(questionId, status, editorAlias);
    if (!res.ok) {
      setReviewError(res.error);
      return;
    }
    onEngineMutated();
  };

  const handleSelectCorrArticle = (id: string) => {
    setCorrArticleId(id);
    setCorrBanner(null);
    const found = challengeEngine.getArticle(id);
    if (found) {
      setCorrDate(found.published_at ?? '');
      setCorrBody(found.body);
      setCorrNote(`勘誤修訂文章 ${found.article_id}`);
    }
  };

  const handleSubmitCorrection = () => {
    const res = challengeEngine.correctArticleVersion(corrArticleId, corrDate, corrBody, corrNote);
    if (res.ok) {
      setCorrBanner(
        `已發布 ${res.updatedArticle.article_id} 最新版本 ${res.updatedArticle.version}；系統已自動撤回 ${res.invalidatedQuestionIds.length} 題舊版題目（${res.invalidatedQuestionIds.join(', ') || '無受影響題目'}）並轉為 needs_re_review。`,
      );
      onEngineMutated();
    }
  };

  const pendingCount = allQuestions.filter((q) => q.review_status === 'pending').length;
  const reReviewCount = allQuestions.filter((q) => q.review_status === 'needs_re_review').length;

  return (
    <section className="space-y-8" data-refresh={refreshTick}>
      {/* Header & Role Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CEBE]">
        <div>
          <p className="text-xs text-[#78716C] font-mono-tabular">
            目前審查員：{editorAlias} · 待審題：{pendingCount} · 需重審：{reReviewCount}
          </p>
          <h2 className="text-3xl font-bold text-[#1C1917] mt-1 font-editorial">
            編輯審題台與 RAG 出題流水線
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EBE6DF] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('rag')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'rag' ? 'bg-[#FBF9F5] text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            RAG 檢索出題實驗
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'queue' ? 'bg-[#FBF9F5] text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            審題佇列 ({pendingCount + reReviewCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('correction')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'correction' ? 'bg-[#FBF9F5] text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            文章更正與版本撤回
          </button>
        </div>
      </div>

      {/* TAB 1: RAG PIPELINE LAB */}
      {activeTab === 'rag' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-[#F3EFE7] border border-[#D6CEBE] p-6 space-y-5">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#1C1917] font-editorial">模擬 Vertex 檢索與候選題生成</h3>
              <p className="text-xs text-[#57534E] leading-relaxed">
                模擬完整垂直流程：檢索片段 → 日期與授權檢查 → System Prompt JSON 出題 → 逐字引文驗證 → 強制鎖定 pending 入審題庫。
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="rag-article-preset" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  指定測試文章或關鍵字檢索
                </label>
                <select
                  id="rag-article-preset"
                  value={selectedArticleId}
                  onChange={(e) => {
                    setSelectedArticleId(e.target.value);
                    if (e.target.value !== 'SEARCH_BY_QUERY') {
                      setQueryText(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#D6CEBE] text-sm text-[#1C1917]"
                >
                  <option value="N01">N01 — 示範市圖書館新館啟用（正常案例）</option>
                  <option value="N_MISSING_DATE">N_MISSING_DATE — 無日期與連結（缺漏阻擋案例）</option>
                  <option value="N_INJECTION">N_INJECTION — 內含越權指令（資安防禦案例）</option>
                  <option value="SEARCH_BY_QUERY">依下方關鍵字與主題進行語意／關鍵字檢索</option>
                  {articles
                    .filter((a) => !['N01', 'N_MISSING_DATE', 'N_INJECTION'].includes(a.article_id))
                    .map((a) => (
                      <option key={a.article_id} value={a.article_id}>
                        {a.article_id} — {a.title} ({a.version})
                      </option>
                    ))}
                </select>
              </div>

              {selectedArticleId === 'SEARCH_BY_QUERY' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rag-query" className="block text-xs font-medium text-[#57534E] mb-1">
                      檢索關鍵字
                    </label>
                    <input
                      id="rag-query"
                      type="text"
                      value={queryText}
                      onChange={(e) => setQueryText(e.target.value)}
                      placeholder="如：輕軌、晶圓、天文台"
                      className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#D6CEBE] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="rag-topic" className="block text-xs font-medium text-[#57534E] mb-1">
                      主題限制
                    </label>
                    <select
                      id="rag-topic"
                      value={topicFilter}
                      onChange={(e) => setTopicFilter(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FBF9F5] border border-[#D6CEBE] text-sm"
                    >
                      {TOPIC_LIST.filter((t) => !t.startsWith('歷史上的今天')).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <span className="block text-xs font-medium text-[#57534E] mb-1.5">
                  Vertex AI Search Mock Adapter 回應模式
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'normal', label: '正常檢索' },
                      { id: 'timeout', label: '模擬逾時' },
                      { id: 'empty', label: '模擬零文件' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setVertexMode(m.id)}
                      className={`py-2 px-2 text-xs font-medium border transition-colors cursor-pointer ${
                        vertexMode === m.id
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-[#FBF9F5] text-[#44403C] border-[#D6CEBE] hover:bg-[#EBE6DF]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleRunRag}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                執行檢索與出題驗證流程
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {!ragResult ? (
              <div className="border border-[#D6CEBE] bg-[#FBF9F5] p-8 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                  <img
                    src="/src/assets/images/archive_clippings_desk_1796498932130.jpg"
                    alt="新聞檔案剪報與檢索索引卡片"
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[4/3] object-cover border border-[#D6CEBE]"
                  />
                  <div className="space-y-2">
                    <h4 className="text-lg font-bold text-[#1C1917] font-editorial">等待執行 RAG 出題流水線</h4>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      請於左側選擇測試樣本或失敗情境並點擊執行，系統將逐步展示檢索結果、安全檢查紀錄與 System Prompt JSON 契約輸出。
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border border-[#D6CEBE] bg-[#FBF9F5] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#D6CEBE]">
                  <div>
                    <div className="text-xs text-[#78716C] font-mono-tabular">{ragResult.retrieval.adapter}</div>
                    <h4 className="text-lg font-bold text-[#1C1917] mt-0.5 font-editorial">
                      執行結果狀態：{ragResult.status}
                    </h4>
                  </div>
                  <span className="text-xs font-mono-tabular text-[#57534E]">
                    檢索文件數：{ragResult.retrieval.retrieved_count} · 產出候選題：{ragResult.generated_questions.length}
                  </span>
                </div>

                {ragResult.retrieval.error_message && (
                  <div className="p-4 bg-[#FEF2F2] border border-[#FCA5A5] text-sm text-[#991B1B] flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{ragResult.retrieval.error_message}</span>
                  </div>
                )}

                {ragResult.issues.length > 0 && (
                  <div className="p-4 bg-[#FFFBEB] border border-[#FCD34D] space-y-1.5">
                    <div className="text-xs font-semibold text-[#92400E] flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4" />
                      檢查與安全防護紀錄（Issues）
                    </div>
                    <ul className="list-disc pl-5 text-xs text-[#78350F] space-y-1">
                      {ragResult.issues.map((issue, idx) => (
                        <li key={idx}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {ragResult.generated_questions.length > 0 && (
                  <div className="space-y-3">
                    <div className="text-xs font-medium text-[#57534E]">
                      已寫入審題佇列（review_status 鎖定為 pending，需人工核准後方可派發至玩家回合）
                    </div>
                    {ragResult.generated_questions.map((gq) => (
                      <div key={gq.question_id} className="p-4 bg-[#F3EFE7] border border-[#D6CEBE] space-y-2 text-sm">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular text-[#78716C]">
                          <span>{gq.question_id} · {gq.article_id} ({gq.article_version})</span>
                          <span className="text-[#9A3412] font-semibold">status: {gq.review_status}</span>
                        </div>
                        <p className="font-semibold text-[#1C1917]">{gq.stem}</p>
                        <div className="grid grid-cols-2 gap-2 text-xs text-[#44403C]">
                          {gq.options.map((o) => (
                            <div key={o.id}>
                              {o.id}. {o.text} {o.id === gq.correct_option ? '（正解）' : ''}
                            </div>
                          ))}
                        </div>
                        <div className="text-xs text-[#57534E]">
                          引文定位：{gq.evidence_locator} · 「{gq.evidence_quote}」
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <div className="text-xs font-medium text-[#57534E] mb-1.5">System Prompt 固定契約 JSON 輸出</div>
                  <pre className="p-4 bg-[#1C1917] text-[#E7E0D4] text-xs font-mono-tabular overflow-x-auto max-h-72 leading-relaxed">
                    {JSON.stringify(
                      {
                        status: ragResult.status === 'retrieval_failed' ? 'insufficient_evidence' : ragResult.status,
                        questions: ragResult.generated_questions.map((q) => ({
                          question_id: q.question_id,
                          article_id: q.article_id,
                          article_version: q.article_version,
                          stem: q.stem,
                          options: q.options,
                          correct_option: q.correct_option,
                          explanation: q.explanation,
                          source_url: q.source_url,
                          evidence_locator: q.evidence_locator,
                          evidence_quote: q.evidence_quote,
                          review_status: q.review_status,
                        })),
                        issues: ragResult.issues,
                      },
                      null,
                      2,
                    )}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EDITORIAL REVIEW QUEUE */}
      {activeTab === 'queue' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EBE6DF]">
              {(
                [
                  { id: 'all', label: '全部題目' },
                  { id: 'pending', label: '待審核 (pending)' },
                  { id: 'needs_re_review', label: '文章更正需重審' },
                  { id: 'approved', label: '已核准 (approved)' },
                  { id: 'rejected', label: '已退回 (rejected)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setQueueFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    queueFilter === f.id ? 'bg-[#FBF9F5] text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#78716C] font-mono-tabular">共 {questions.length} 筆紀錄</span>
          </div>

          {reviewError && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FCA5A5] text-sm text-[#991B1B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{reviewError}</span>
            </div>
          )}

          {questions.length === 0 ? (
            <div className="border border-[#D6CEBE] bg-[#F3EFE7] p-8 text-center text-sm text-[#57534E]">
              目前篩選狀態下沒有題目。
            </div>
          ) : (
            <div className="divide-y divide-[#D6CEBE] border border-[#D6CEBE] bg-[#FBF9F5]">
              {questions.map((q) => {
                const art = challengeEngine.getArticle(q.article_id);
                const versionMismatch = art ? art.version !== q.article_version : true;

                return (
                  <div key={q.question_id} className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#78716C]">
                        <span className="font-semibold text-[#1C1917]">{q.question_id}</span>
                        <span>·</span>
                        <span>來源 {q.article_id} ({q.article_version})</span>
                        <span>·</span>
                        <span
                          className={
                            q.review_status === 'approved'
                              ? 'text-[#14532D] font-semibold'
                              : q.review_status === 'needs_re_review' || q.review_status === 'rejected'
                                ? 'text-[#991B1B] font-semibold'
                                : 'text-[#9A3412] font-semibold'
                          }
                        >
                          狀態：{q.review_status}
                        </span>
                        {q.reviewed_by && (
                          <>
                            <span>·</span>
                            <span>審核者：{q.reviewed_by}</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {art && (
                          <button
                            type="button"
                            onClick={() => setSnapshotTarget({ article: art, question: q })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#D6CEBE] bg-[#F3EFE7] text-[#1C1917] hover:bg-[#EBE6DF] cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            核對原文 ({art.version})
                          </button>
                        )}
                        {q.review_status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleReview(q.question_id, 'approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#14532D] text-white hover:bg-[#166534] cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            核准上架
                          </button>
                        )}
                        {q.review_status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleReview(q.question_id, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#991B1B] text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            退回
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-base font-semibold text-[#1C1917]">{q.stem}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#44403C]">
                      {q.options.map((opt) => (
                        <div
                          key={opt.id}
                          className={`px-3 py-2 border ${
                            opt.id === q.correct_option
                              ? 'border-[#14532D] bg-[#ECFDF5] text-[#14532D] font-medium'
                              : 'border-[#E7E0D4] bg-[#FBF9F5]'
                          }`}
                        >
                          {opt.id}. {opt.text}
                          {opt.id === q.correct_option ? '（正解）' : ''}
                        </div>
                      ))}
                    </div>

                    <div className="bg-[#F3EFE7] p-3.5 text-xs text-[#44403C] space-y-1">
                      <div>解析：{q.explanation}</div>
                      <div>
                        證據定位：{q.evidence_locator} · 逐字引文：「{q.evidence_quote}」
                      </div>
                      {versionMismatch && (
                        <div className="text-[#991B1B] font-medium pt-1 flex items-center gap-1.5">
                          <FileWarning className="w-3.5 h-3.5" />
                          警告：此題綁定原文 {q.article_version}，但原文已升版至 {art?.version}，禁止直接核准上架。
                        </div>
                      )}
                      {q.validation_issues && q.validation_issues.length > 0 && (
                        <div className="text-[#9A3412] pt-1">
                          異常紀錄：{q.validation_issues.join('；')}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ARTICLE CORRECTION & VERSIONING */}
      {activeTab === 'correction' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 border border-[#D6CEBE] bg-[#FBF9F5] p-6 space-y-5">
            <div className="flex items-start gap-2.5">
              <GitBranch className="w-5 h-5 text-[#9A3412] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-lg font-bold text-[#1C1917] font-editorial">模擬新聞更正與舊題自動下架</h3>
                <p className="text-xs text-[#57534E] mt-1">
                  當報社對既有新聞發布勘誤更正（v1 → v2）時，所有依賴舊版產生的題目必須立即撤出玩家題池並標記為待覆核，同時保留歷史場次得分紀錄。
                </p>
              </div>
            </div>

            {corrBanner && (
              <div className="p-4 bg-[#ECFDF5] border border-[#6EE7B7] text-sm text-[#14532D]">
                {corrBanner}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="corr-article-select" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  選擇要發布更正版本的文章
                </label>
                <select
                  id="corr-article-select"
                  value={corrArticleId}
                  onChange={(e) => handleSelectCorrArticle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#F3EFE7] border border-[#D6CEBE] text-sm"
                >
                  {articles
                    .filter((a) => !a.article_id.startsWith('N_'))
                    .map((a) => (
                      <option key={a.article_id} value={a.article_id}>
                        {a.article_id} ({a.version}) — {a.title}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label htmlFor="corr-date" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  修訂後發布日期（ISO 8601）
                </label>
                <input
                  id="corr-date"
                  type="text"
                  value={corrDate}
                  onChange={(e) => setCorrDate(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#FBF9F5] border border-[#D6CEBE] text-sm font-mono-tabular"
                />
              </div>

              <div>
                <label htmlFor="corr-body" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  更正後新聞內文
                </label>
                <textarea
                  id="corr-body"
                  rows={5}
                  value={corrBody}
                  onChange={(e) => setCorrBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FBF9F5] border border-[#D6CEBE] text-sm leading-relaxed"
                />
              </div>

              <div>
                <label htmlFor="corr-note" className="block text-xs font-medium text-[#57534E] mb-1.5">
                  更正事由備註
                </label>
                <input
                  id="corr-note"
                  type="text"
                  value={corrNote}
                  onChange={(e) => setCorrNote(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#FBF9F5] border border-[#D6CEBE] text-sm"
                />
              </div>

              <button
                type="button"
                onClick={handleSubmitCorrection}
                className="px-5 py-2.5 bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors cursor-pointer"
              >
                發布文章更正版本並連帶撤回舊題
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F3EFE7] border border-[#D6CEBE] p-6 space-y-4">
            <h4 className="text-base font-bold text-[#1C1917] font-editorial">目前文章版本清單</h4>
            <div className="divide-y divide-[#D6CEBE] text-xs space-y-3">
              {articles
                .filter((a) => !a.article_id.startsWith('N_'))
                .map((a) => (
                  <div key={a.article_id} className="pt-3 first:pt-0 space-y-1">
                    <div className="flex items-center justify-between font-mono-tabular">
                      <span className="font-semibold text-[#1C1917]">
                        {a.article_id} · {a.version}
                      </span>
                      <span className="text-[#78716C]">{a.published_at?.slice(0, 10) ?? '無日期'}</span>
                    </div>
                    <div className="text-[#292524] font-medium">{a.title}</div>
                    {a.correction_note && (
                      <div className="text-[#9A3412]">更正紀錄：{a.correction_note}</div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {snapshotTarget && (
        <ArticleSnapshotModal
          isOpen={true}
          onClose={() => setSnapshotTarget(null)}
          articleId={snapshotTarget.article.article_id}
          title={snapshotTarget.article.title}
          publishedAt={snapshotTarget.article.published_at}
          version={snapshotTarget.article.version}
          rightsStatus={snapshotTarget.article.rights_status}
          body={snapshotTarget.article.body}
          originalUrl={snapshotTarget.article.original_url}
          evidenceLocator={snapshotTarget.question?.evidence_locator}
          evidenceQuote={snapshotTarget.question?.evidence_quote}
        />
      )}
    </section>
  );
}

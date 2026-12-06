import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, BookOpen, CheckCircle2, Clock, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { QUESTION_TIME_LIMIT_MS, RULE_VERSION, TOPIC_LIST } from '../data/seedCorpus';
import { challengeEngine } from '../services/mockEngine';
import type { AnswerEvaluationResult, OptionId, PublicQuestion, Session } from '../shared/types';
import { ArticleSnapshotModal } from './ArticleSnapshotModal';
import { TitleCardGenerator } from './TitleCardGenerator';

interface QuizArenaProps {
  onNavigateLeaderboard: () => void;
  onEngineMutated: () => void;
  refreshTick: number;
}

type ArenaStage = 'lobby' | 'playing' | 'summary';

export function QuizArena({ onNavigateLeaderboard, onEngineMutated, refreshTick }: QuizArenaProps) {
  const [stage, setStage] = useState<ArenaStage>('lobby');
  const [playerAlias, setPlayerAlias] = useState('時報讀者_01');
  const [selectedTopic, setSelectedTopic] = useState<string>('全主題綜合');
  const [startError, setStartError] = useState<string | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<PublicQuestion | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [remainingMs, setRemainingMs] = useState(QUESTION_TIME_LIMIT_MS);
  const [selectedOption, setSelectedOption] = useState<OptionId | null>(null);
  const [evaluation, setEvaluation] = useState<AnswerEvaluationResult | null>(null);
  const [roundResults, setRoundResults] = useState<AnswerEvaluationResult[]>([]);
  const [showPayloadAudit, setShowPayloadAudit] = useState(false);

  const [snapshotOpen, setSnapshotOpen] = useState<AnswerEvaluationResult | null>(null);
  const questionStartRef = useRef<number>(Date.now());
  const idempotencyRef = useRef<string>('');

  const eligibleCount = challengeEngine.getEligibleApprovedQuestions(selectedTopic).length;
  const totalApprovedCount = challengeEngine.getEligibleApprovedQuestions('全主題綜合').length;

  // Countdown timer during active unanswered question
  useEffect(() => {
    if (stage !== 'playing' || !currentQuestion || evaluation) return;

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - questionStartRef.current;
      const left = Math.max(0, QUESTION_TIME_LIMIT_MS - elapsed);
      setRemainingMs(left);
      if (left <= 0) {
        window.clearInterval(timer);
        handleSubmitAnswer('TIMEOUT');
      }
    }, 100);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, currentQuestion?.question_id, evaluation]);

  const handleStartRound = () => {
    setStartError(null);
    const res = challengeEngine.startSession(playerAlias, selectedTopic, 5);
    if (!res.ok) {
      setStartError(res.error);
      onEngineMutated();
      return;
    }

    setSession(res.session);
    setCurrentQuestion(res.current_question);
    setQuestionIndex(0);
    setRoundResults([]);
    setEvaluation(null);
    setSelectedOption(null);
    setShowPayloadAudit(false);
    questionStartRef.current = Date.now();
    idempotencyRef.current = `idem_${res.session.session_id}_${res.current_question.question_id}_${Date.now()}`;
    setRemainingMs(QUESTION_TIME_LIMIT_MS);
    setStage('playing');
    onEngineMutated();
  };

  const handleSubmitAnswer = (choice: OptionId | 'TIMEOUT') => {
    if (!session || !currentQuestion || evaluation) return;
    if (choice !== 'TIMEOUT') {
      setSelectedOption(choice);
    }

    const res = challengeEngine.submitAnswer({
      session_id: session.session_id,
      question_id: currentQuestion.question_id,
      selected_option: choice,
      idempotency_key: idempotencyRef.current,
    });

    if (res.ok) {
      setEvaluation(res.result);
      setRoundResults((prev) => [...prev, res.result]);
      onEngineMutated();
    }
  };

  const handleNextQuestion = () => {
    if (!evaluation || !session) return;
    const nextQ = evaluation.session_progress.next_question;
    if (evaluation.session_progress.status === 'finished' || !nextQ) {
      setStage('summary');
      return;
    }

    challengeEngine.markNextQuestionStarted(session.session_id);
    setCurrentQuestion(nextQ);
    setQuestionIndex((prev) => prev + 1);
    setEvaluation(null);
    setSelectedOption(null);
    setShowPayloadAudit(false);
    questionStartRef.current = Date.now();
    idempotencyRef.current = `idem_${session.session_id}_${nextQ.question_id}_${Date.now()}`;
    setRemainingMs(QUESTION_TIME_LIMIT_MS);
  };

  const handleResetToLobby = () => {
    setStage('lobby');
    setSession(null);
    setCurrentQuestion(null);
    setEvaluation(null);
    setRoundResults([]);
    setStartError(null);
  };

  // LOBBY VIEW
  if (stage === 'lobby') {
    return (
      <section className="space-y-12" data-refresh={refreshTick}>
        {/* Broadsheet Asymmetric Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between bg-[#F3EFE7] border border-[#D6CEBE] p-6 sm:p-10">
            <div className="space-y-5">
              <div className="text-xs tracking-wider text-[#78716C]">
                階段成果 · 前端互動雛型（Mock Adapter） · 規則版本 {RULE_VERSION}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#1C1917] leading-[1.2] font-editorial">
                從歷史報紙原文出題，在 30 秒內考據城市記憶與新聞現場
              </h1>
              <p className="text-[#44403C] text-base leading-relaxed max-w-2xl">
                每道題目皆由檢索片段生成並經編輯審核入池，作答前不提前傳送正解；提交後立即揭示「依該日期報導」解析、逐字引文定位與原文快照。
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-[#D6CEBE] space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="player-alias" className="block text-xs font-medium text-[#57534E] mb-1.5">
                    玩家匿名代碼（不蒐集個資）
                  </label>
                  <input
                    id="player-alias"
                    type="text"
                    maxLength={24}
                    value={playerAlias}
                    onChange={(e) => setPlayerAlias(e.target.value)}
                    placeholder="輸入匿名代碼，例如：報史觀察家"
                    className="w-full px-3.5 py-2.5 bg-[#FBF9F5] border border-[#D6CEBE] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
                <div>
                  <label htmlFor="topic-select" className="block text-xs font-medium text-[#57534E] mb-1.5">
                    挑戰主題篩選（可用已審核題：{eligibleCount} 題）
                  </label>
                  <select
                    id="topic-select"
                    value={selectedTopic}
                    onChange={(e) => {
                      setSelectedTopic(e.target.value);
                      setStartError(null);
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#FBF9F5] border border-[#D6CEBE] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  >
                    {TOPIC_LIST.map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {startError && (
                <div className="p-4 bg-[#FEF2F2] border border-[#FCA5A5] text-sm text-[#991B1B] flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{startError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleStartRound}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  開始 5 題挑戰回合
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNavigateLeaderboard}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#FBF9F5] border border-[#D6CEBE] text-[#1C1917] text-sm font-medium hover:bg-[#EBE6DF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  查看即時排行榜
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col border border-[#D6CEBE] bg-[#F3EFE7]">
            <div className="relative flex-1 min-h-[260px] overflow-hidden bg-[#EBE6DF]">
              <img
                src="/src/assets/images/hero_archive_newsroom_1796498933362.jpg"
                alt="日光映照的報刊歷史檔案閱覽室與裝訂報紙典藏"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="px-5 py-3.5 border-t border-[#D6CEBE] text-xs text-[#57534E] flex items-center justify-between gap-4">
              <span>Fig. 1 — 歷史報刊檔案閱覽室意象</span>
              <span className="font-mono-tabular shrink-0">Synthetic Seed N01–N10</span>
            </div>
          </div>
        </div>

        {/* Full-width 4-Column Rule & Capacity Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#D6CEBE] bg-[#FBF9F5] divide-y lg:divide-y-0 lg:divide-x divide-[#D6CEBE]">
          <div className="p-5">
            <div className="text-xs text-[#78716C]">每題伺服器計時上限</div>
            <div className="text-2xl font-semibold text-[#1C1917] mt-1 font-mono-tabular">30.0 秒</div>
            <div className="text-xs text-[#57534E] mt-1">逾時自動鎖定為 0 分</div>
          </div>
          <div className="p-5">
            <div className="text-xs text-[#78716C]">確定性計分規則</div>
            <div className="text-2xl font-semibold text-[#1C1917] mt-1 font-mono-tabular">100 分 / 題</div>
            <div className="text-xs text-[#57534E] mt-1">同分依總作答時間排序</div>
          </div>
          <div className="p-5">
            <div className="text-xs text-[#78716C]">已審核可派發題庫</div>
            <div className="text-2xl font-semibold text-[#1C1917] mt-1 font-mono-tabular">{totalApprovedCount} 題</div>
            <div className="text-xs text-[#57534E] mt-1">未經審核或過期版本不派發</div>
          </div>
          <div className="p-5">
            <div className="text-xs text-[#78716C]">RAG 原文資料狀態</div>
            <div className="text-2xl font-semibold text-[#9A3412] mt-1 font-editorial">合成示範</div>
            <div className="text-xs text-[#57534E] mt-1">example.invalid 占位快照</div>
          </div>
        </div>
      </section>
    );
  }

  // SUMMARY VIEW
  if (stage === 'summary' && session) {
    const summary = challengeEngine.getSessionSummary(session.session_id);
    if (!summary) return null;

    return (
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CEBE]">
          <div>
            <div className="text-xs text-[#78716C] font-mono-tabular">
              場次代碼 {session.session_id} · 挑戰者 {session.player_alias} · {session.topic_filter}
            </div>
            <h2 className="text-3xl font-bold text-[#1C1917] mt-1 font-editorial">
              回合結算與史料考據紀錄
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onNavigateLeaderboard}
              className="px-4 py-2 text-sm font-medium border border-[#1C1917] text-[#1C1917] hover:bg-[#EBE6DF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              前往即時排行榜
            </button>
            <button
              type="button"
              onClick={handleResetToLobby}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#9A3412] text-white hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              再挑戰一回合
            </button>
          </div>
        </div>

        <TitleCardGenerator
          playerAlias={summary.session.player_alias}
          topicFilter={summary.session.topic_filter}
          totalScore={summary.total_score}
          correctCount={summary.correct_count}
          totalQuestions={summary.session.question_ids.length}
          accuracyPct={summary.accuracy_pct}
          totalElapsedMs={summary.total_elapsed_ms}
          titleAwarded={summary.title_awarded}
          finishedAt={summary.session.finished_at ?? new Date().toISOString()}
        />

        {/* Per-question breakdown with Original Snapshot viewer */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-[#1C1917] font-editorial">逐題解析與新聞原文溯源</h3>
          <div className="divide-y divide-[#D6CEBE] border border-[#D6CEBE] bg-[#FBF9F5]">
            {roundResults.map((item, idx) => (
              <div key={item.answer.answer_id} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-sm font-medium">
                    {item.answer.correct ? (
                      <span className="inline-flex items-center gap-1.5 text-[#14532D]">
                        <CheckCircle2 className="w-4 h-4" /> 第 {idx + 1} 題 · 答對（+{item.answer.score} 分）
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[#991B1B]">
                        <XCircle className="w-4 h-4" /> 第 {idx + 1} 題 · {item.answer.selected_option === 'TIMEOUT' ? '逾時未答' : '答錯'}（0 分）
                      </span>
                    )}
                    <span className="text-xs text-[#78716C] font-mono-tabular">
                      · 耗時 {(item.answer.elapsed_ms / 1000).toFixed(1)} 秒 · 正解 {item.correct_option}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSnapshotOpen(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    檢視原文快照（{item.article_snapshot.article_id} / {item.article_snapshot.version}）
                  </button>
                </div>

                <p className="text-sm text-[#292524] leading-relaxed">{item.explanation}</p>
                <div className="text-xs text-[#57534E]">
                  <span>定位：{item.evidence_locator}</span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>逐字引文：「{item.evidence_quote}」</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {snapshotOpen && (
          <ArticleSnapshotModal
            isOpen={true}
            onClose={() => setSnapshotOpen(null)}
            articleId={snapshotOpen.article_snapshot.article_id}
            title={snapshotOpen.article_snapshot.title}
            publishedAt={snapshotOpen.article_snapshot.published_at}
            version={snapshotOpen.article_snapshot.version}
            rightsStatus={snapshotOpen.article_snapshot.rights_status}
            body={snapshotOpen.article_snapshot.body}
            originalUrl={snapshotOpen.article_snapshot.original_url}
            evidenceLocator={snapshotOpen.evidence_locator}
            evidenceQuote={snapshotOpen.evidence_quote}
          />
        )}
      </section>
    );
  }

  // ACTIVE QUIZ VIEW
  if (!session || !currentQuestion) return null;

  const progressRatio = Math.max(0, Math.min(100, (remainingMs / QUESTION_TIME_LIMIT_MS) * 100));
  const secondsDisplay = (remainingMs / 1000).toFixed(1);
  const currentTotalScore = roundResults.reduce((sum, r) => sum + r.answer.score, 0);

  return (
    <section className="max-w-3xl mx-auto space-y-6">
      {/* Top Quiz Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D6CEBE]">
        <div className="text-xs text-[#57534E] font-mono-tabular">
          第 {questionIndex + 1} / {session.question_ids.length} 題
          <span aria-hidden="true" className="mx-2">·</span>
          累計總分 {currentTotalScore} 分
          <span aria-hidden="true" className="mx-2">·</span>
          {currentQuestion.rights_status === 'synthetic' ? '合成示範資料' : '授權新聞'}
        </div>
        <div
          className={`inline-flex items-center gap-1.5 text-sm font-semibold font-mono-tabular ${
            remainingMs <= 8000 && !evaluation ? 'text-[#991B1B]' : 'text-[#1C1917]'
          }`}
        >
          <Clock className="w-4 h-4" />
          {evaluation ? `作答耗時 ${(evaluation.answer.elapsed_ms / 1000).toFixed(1)}s` : `剩餘 ${secondsDisplay}s`}
        </div>
      </div>

      {/* 30s Timer Progress Bar */}
      <div className="w-full h-1.5 bg-[#EBE6DF] overflow-hidden">
        <div
          className={`h-full transition-all duration-100 ${remainingMs <= 8000 ? 'bg-[#991B1B]' : 'bg-[#9A3412]'}`}
          style={{ width: `${evaluation ? 100 : progressRatio}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-[#FBF9F5] border border-[#D6CEBE] p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="text-xs text-[#78716C] font-mono-tabular">
            來源題號 {currentQuestion.question_id}
            <span aria-hidden="true" className="mx-2">·</span>
            新聞標題：{currentQuestion.article_title}（{currentQuestion.article_version}）
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1C1917] leading-snug font-editorial">
            {currentQuestion.stem}
          </h2>
        </div>

        {/* Options Grid */}
        <div className="space-y-3">
          {currentQuestion.options.map((opt) => {
            const isChosen = selectedOption === opt.id;
            const isCorrectOpt = evaluation?.correct_option === opt.id;
            let optionClass = 'border-[#D6CEBE] bg-[#FBF9F5] hover:bg-[#F3EFE7] text-[#1C1917]';

            if (evaluation) {
              if (isCorrectOpt) {
                optionClass = 'border-[#14532D] bg-[#ECFDF5] text-[#14532D] font-medium';
              } else if (isChosen && !isCorrectOpt) {
                optionClass = 'border-[#991B1B] bg-[#FEF2F2] text-[#991B1B]';
              } else {
                optionClass = 'border-[#E7E0D4] bg-[#FBF9F5] text-[#78716C] opacity-75';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(evaluation)}
                onClick={() => handleSubmitAnswer(opt.id)}
                className={`w-full text-left px-4 py-3.5 border transition-colors flex items-start gap-3.5 min-h-[48px] ${optionClass} ${
                  evaluation ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <span className="font-mono-tabular font-semibold text-sm shrink-0 mt-0.5">{opt.id}.</span>
                <span className="text-[15px] leading-relaxed">{opt.text}</span>
              </button>
            );
          })}
        </div>

        {/* Payload Security Transparency Toggle */}
        <div className="pt-2 flex items-center justify-between text-xs text-[#78716C]">
          <button
            type="button"
            onClick={() => setShowPayloadAudit((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[#57534E] hover:text-[#1C1917] underline cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {showPayloadAudit ? '隱藏初始題目 Payload 稽核' : '檢視初始題目 Payload（驗證不含正解）'}
          </button>
          <span className="font-mono-tabular">Idempotency: {idempotencyRef.current.slice(0, 22)}...</span>
        </div>

        {showPayloadAudit && (
          <pre className="p-3.5 bg-[#1C1917] text-[#E7E0D4] text-xs font-mono-tabular overflow-x-auto leading-relaxed">
            {JSON.stringify(currentQuestion, null, 2)}
          </pre>
        )}

        {/* Post-Answer Grounded Explanation */}
        {evaluation && (
          <div className="pt-6 border-t border-[#D6CEBE] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {evaluation.answer.correct ? (
                  <span className="inline-flex items-center gap-1.5 text-[#14532D]">
                    <CheckCircle2 className="w-5 h-5" />
                    答對！獲得 {evaluation.answer.score} 分
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[#991B1B]">
                    <XCircle className="w-5 h-5" />
                    {evaluation.answer.selected_option === 'TIMEOUT'
                      ? `作答逾時（0 分），正解為 ${evaluation.correct_option}`
                      : `答錯（0 分），正解為 ${evaluation.correct_option}`}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSnapshotOpen(evaluation)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#1E3A8A] text-[#1E3A8A] hover:bg-[#EFF6FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                查閱新聞原文快照與連結
              </button>
            </div>

            <div className="bg-[#F3EFE7] border border-[#D6CEBE] p-4 space-y-2 text-sm">
              <p className="text-[#1C1917] leading-relaxed">{evaluation.explanation}</p>
              <div className="text-xs text-[#57534E] pt-1">
                <span>證據定位：{evaluation.evidence_locator}</span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span>逐字引文：「{evaluation.evidence_quote}」</span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1C1917] text-white text-sm font-medium hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {evaluation.session_progress.status === 'finished' ? '查看回合結算與稱號卡' : '下一題'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {snapshotOpen && (
        <ArticleSnapshotModal
          isOpen={true}
          onClose={() => setSnapshotOpen(null)}
          articleId={snapshotOpen.article_snapshot.article_id}
          title={snapshotOpen.article_snapshot.title}
          publishedAt={snapshotOpen.article_snapshot.published_at}
          version={snapshotOpen.article_snapshot.version}
          rightsStatus={snapshotOpen.article_snapshot.rights_status}
          body={snapshotOpen.article_snapshot.body}
          originalUrl={snapshotOpen.article_snapshot.original_url}
          evidenceLocator={snapshotOpen.evidence_locator}
          evidenceQuote={snapshotOpen.evidence_quote}
        />
      )}
    </section>
  );
}

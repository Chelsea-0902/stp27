export type RightsStatus = 'approved' | 'synthetic';

export type OptionId = 'A' | 'B' | 'C' | 'D';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'needs_re_review';

export type SessionStatus = 'active' | 'finished';

export type VertexMockMode = 'normal' | 'timeout' | 'empty';

export interface Article {
  article_id: string;
  title: string;
  published_at: string | null;
  body: string;
  original_url: string;
  version: string;
  rights_status: RightsStatus;
  topic: string[];
  correction_note?: string | null;
}

export interface QuestionOption {
  id: OptionId;
  text: string;
}

export interface Question {
  question_id: string;
  article_id: string;
  article_version: string;
  stem: string;
  options: QuestionOption[];
  correct_option: OptionId;
  explanation: string;
  source_url: string;
  evidence_locator: string;
  evidence_quote: string;
  review_status: ReviewStatus;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  model_version?: string;
  rule_version?: string;
  validation_issues?: string[];
}

export interface PublicQuestion {
  question_id: string;
  article_id: string;
  article_version: string;
  article_title: string;
  published_at: string | null;
  rights_status: RightsStatus;
  topic: string[];
  stem: string;
  options: QuestionOption[];
  source_url: string;
  is_synthetic_url: boolean;
}

export interface Session {
  session_id: string;
  player_alias: string;
  topic_filter: string;
  question_ids: string[];
  started_at: string;
  finished_at?: string | null;
  status: SessionStatus;
  rule_version: string;
  current_index: number;
  current_question_started_at: string | null;
}

export interface Answer {
  answer_id: string;
  session_id: string;
  question_id: string;
  selected_option: OptionId | 'TIMEOUT' | null;
  received_at: string;
  elapsed_ms: number;
  correct: boolean;
  score: number;
  idempotency_key: string;
}

export interface AnswerEvaluationResult {
  answer: Answer;
  deduplicated: boolean;
  correct_option: OptionId;
  explanation: string;
  source_url: string;
  evidence_locator: string;
  evidence_quote: string;
  article_snapshot: {
    article_id: string;
    title: string;
    published_at: string | null;
    version: string;
    rights_status: RightsStatus;
    body: string;
    original_url: string;
  };
  session_progress: {
    answered_count: number;
    total_questions: number;
    total_score: number;
    total_elapsed_ms: number;
    status: SessionStatus;
    next_question: PublicQuestion | null;
  };
}

export interface EventRecord {
  event_id: string;
  session_id: string | null;
  type: string;
  occurred_at: string;
  article_id: string | null;
  question_id: string | null;
  metadata?: Record<string, unknown>;
}

export interface TitleCardInfo {
  title_name: string;
  subtitle: string;
  tier_code: string;
  rule_version: string;
}

export interface LeaderboardEntry {
  rank: number;
  session_id: string;
  player_alias: string;
  topic_filter: string;
  total_score: number;
  correct_count: number;
  total_questions: number;
  accuracy_pct: number;
  total_elapsed_ms: number;
  finished_at: string;
  rule_version: string;
  title_awarded: TitleCardInfo;
}

export interface AdapterHealthItem {
  service_name: string;
  target_stack: string;
  current_mode: 'live_sdk' | 'mock_adapter' | 'unconnected_blueprint';
  status_label: string;
  notes: string;
}

export interface RagGenerationResponse {
  status: 'ok' | 'insufficient_evidence' | 'needs_review' | 'retrieval_failed';
  retrieval: {
    adapter: string;
    mode: VertexMockMode;
    query: string;
    retrieved_count: number;
    articles: Article[];
    error_message?: string;
  };
  generated_questions: Question[];
  rejected_or_flagged: Array<{
    question_id: string;
    reason: string;
  }>;
  issues: string[];
  model_used: string;
}

export interface ClarificationGapItem {
  id: string;
  question: string;
  impact: string;
  current_mvp_assumption: string;
  approval_owner: string;
}

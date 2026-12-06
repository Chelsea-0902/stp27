import { ExternalLink, FileText, X } from 'lucide-react';
import type { RightsStatus } from '../shared/types';

interface ArticleSnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  articleId: string;
  title: string;
  publishedAt: string | null;
  version: string;
  rightsStatus: RightsStatus;
  body: string;
  originalUrl: string;
  evidenceLocator?: string;
  evidenceQuote?: string;
}

export function ArticleSnapshotModal({
  isOpen,
  onClose,
  articleId,
  title,
  publishedAt,
  version,
  rightsStatus,
  body,
  originalUrl,
  evidenceLocator,
  evidenceQuote,
}: ArticleSnapshotModalProps) {
  if (!isOpen) return null;

  const isSyntheticUrl = !originalUrl || originalUrl.includes('example.invalid');
  const paragraphs = body.split(/\n+/).filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="snapshot-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#FBF9F5] border border-[#1C1917] shadow-xl">
        <div className="sticky top-0 bg-[#FBF9F5] px-6 py-4 border-b border-[#D6CEBE] flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] font-mono-tabular">
              <span>{articleId}</span>
              <span aria-hidden="true">·</span>
              <span>版本 {version}</span>
              <span aria-hidden="true">·</span>
              <span>{rightsStatus === 'synthetic' ? '合成示範新聞' : '已授權新聞'}</span>
              <span aria-hidden="true">·</span>
              <span>發布日期：{publishedAt ? publishedAt.slice(0, 10) : '待補'}</span>
            </div>
            <h3 id="snapshot-modal-title" className="text-xl font-bold text-[#1C1917] mt-1 font-editorial">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉原文快照視窗"
            className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#EBE6DF] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {evidenceQuote && (
            <div className="bg-[#F3EFE7] border border-[#D6CEBE] p-4">
              <div className="text-xs font-medium text-[#9A3412] mb-1">
                實證引文定位：{evidenceLocator ?? '內文片段'}
              </div>
              <p className="text-sm text-[#1C1917] leading-relaxed font-medium">
                「{evidenceQuote}」
              </p>
            </div>
          )}

          <div className="space-y-4 text-[#292524] leading-relaxed text-[15px]">
            {paragraphs.map((para, idx) => {
              const containsQuote = evidenceQuote && para.includes(evidenceQuote);
              return (
                <p
                  key={idx}
                  className={containsQuote ? 'bg-[#FEF3C7]/60 px-3 py-2 border border-[#F59E0B]/40' : ''}
                >
                  <span className="font-mono-tabular text-xs text-[#78716C] mr-2">第{idx + 1}段</span>
                  {para}
                </p>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#D6CEBE] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#57534E]">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 shrink-0 text-[#78716C]" />
              <span className="truncate font-mono-tabular">
                原始連結：{originalUrl || '（缺失未填）'}
              </span>
            </div>
            {isSyntheticUrl ? (
              <span className="text-[#9A3412] font-medium shrink-0">
                此為 example.invalid 合成占位網址，正式驗收將替換為核准新聞連結
              </span>
            ) : (
              <a
                href={originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#1E3A8A] hover:underline shrink-0"
              >
                開啟新聞原文 <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

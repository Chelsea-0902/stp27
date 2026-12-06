import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { TitleCardInfo } from '../shared/types';

interface TitleCardGeneratorProps {
  playerAlias: string;
  topicFilter: string;
  totalScore: number;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  totalElapsedMs: number;
  titleAwarded: TitleCardInfo;
  finishedAt: string;
}

export function TitleCardGenerator({
  playerAlias,
  topicFilter,
  totalScore,
  correctCount,
  totalQuestions,
  accuracyPct,
  totalElapsedMs,
  titleAwarded,
  finishedAt,
}: TitleCardGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pngUrl, setPngUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const formattedSeconds = (totalElapsedMs / 1000).toFixed(1);
  const dateDisplay = new Date(finishedAt).toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1200;
    const height = 675;
    canvas.width = width;
    canvas.height = height;

    const drawCard = (emblemImg?: HTMLImageElement) => {
      // Warm archival cotton paper background
      ctx.fillStyle = '#FBF9F5';
      ctx.fillRect(0, 0, width, height);

      // Subtle inner broadsheet double frame
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 3;
      ctx.strokeRect(32, 32, width - 64, height - 64);

      ctx.strokeStyle = '#D6CEBE';
      ctx.lineWidth = 1;
      ctx.strokeRect(44, 44, width - 88, height - 88);

      // Masthead kicker
      ctx.fillStyle = '#78716C';
      ctx.font = '600 18px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
      ctx.fillText('時報新聞史挑戰賽 · 時事知識稱號認證卡（不含新聞全文或個資）', 78, 96);

      // Hairline divider
      ctx.strokeStyle = '#D6CEBE';
      ctx.beginPath();
      ctx.moveTo(78, 120);
      ctx.lineTo(width - 78, 120);
      ctx.stroke();

      // Player alias & topic
      ctx.fillStyle = '#57534E';
      ctx.font = '500 22px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
      ctx.fillText(`挑戰者代碼：${playerAlias}   ·   主題：${topicFilter}`, 78, 174);

      // Earned Title (Focal Display)
      ctx.fillStyle = '#9A3412';
      ctx.font = '700 58px "Playfair Display", "Noto Serif TC", Georgia, serif';
      ctx.fillText(titleAwarded.title_name, 78, 256);

      // Subtitle
      ctx.fillStyle = '#292524';
      ctx.font = '400 24px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
      ctx.fillText(titleAwarded.subtitle, 78, 308);

      // Divider above metrics
      ctx.strokeStyle = '#E7E0D4';
      ctx.beginPath();
      ctx.moveTo(78, 360);
      ctx.lineTo(780, 360);
      ctx.stroke();

      // Metrics columns
      const metrics = [
        { label: '總分', value: `${totalScore} 分` },
        { label: '答對題數', value: `${correctCount} / ${totalQuestions}` },
        { label: '正確率', value: `${accuracyPct}%` },
        { label: '總作答時間', value: `${formattedSeconds} 秒` },
      ];

      metrics.forEach((m, index) => {
        const x = 78 + index * 180;
        ctx.fillStyle = '#78716C';
        ctx.font = '500 17px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
        ctx.fillText(m.label, x, 405);

        ctx.fillStyle = '#1C1917';
        ctx.font = '600 34px "IBM Plex Mono", monospace';
        ctx.fillText(m.value, x, 452);
      });

      // Right side archival press seal emblem
      if (emblemImg) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(845, 165, 275, 275, 12);
        ctx.clip();
        ctx.drawImage(emblemImg, 845, 165, 275, 275);
        ctx.restore();

        ctx.strokeStyle = '#D6CEBE';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(845, 165, 275, 275);
      } else {
        ctx.strokeStyle = '#9A3412';
        ctx.lineWidth = 2;
        ctx.strokeRect(865, 185, 235, 235);
        ctx.fillStyle = '#9A3412';
        ctx.font = '700 26px "Noto Serif TC", serif';
        ctx.fillText('史料考據認證', 905, 310);
      }

      // Footer provenance line
      ctx.strokeStyle = '#D6CEBE';
      ctx.beginPath();
      ctx.moveTo(78, 540);
      ctx.lineTo(width - 78, 540);
      ctx.stroke();

      ctx.fillStyle = '#78716C';
      ctx.font = '400 17px "IBM Plex Mono", monospace';
      ctx.fillText(
        `RULE_VERSION: ${titleAwarded.rule_version}  ·  TIER: ${titleAwarded.tier_code}  ·  DATE: ${dateDisplay}  ·  SYNTHETIC MVP`,
        78,
        584,
      );

      setPngUrl(canvas.toDataURL('image/png'));
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => drawCard(img);
    img.onerror = () => drawCard(undefined);
    img.src = '/src/assets/images/press_seal_emblem_1796498933349.jpg';
  }, [playerAlias, topicFilter, totalScore, correctCount, totalQuestions, accuracyPct, formattedSeconds, titleAwarded, dateDisplay]);

  const handleDownload = () => {
    if (!pngUrl) return;
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `title-card-${playerAlias}-${titleAwarded.tier_code}.png`;
    link.click();
  };

  const handleCopyShareText = async () => {
    const shareText = `我在「時報新聞史挑戰賽」取得【${titleAwarded.title_name}】稱號！主題：${topicFilter}｜總分：${totalScore} 分（正確率 ${accuracyPct}%｜耗時 ${formattedSeconds} 秒｜${titleAwarded.rule_version}）`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in some embedded frames; silently ignore
    }
  };

  return (
    <div className="border border-[#D6CEBE] bg-[#F3EFE7] p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#D6CEBE]">
        <div>
          <p className="text-xs tracking-wider text-[#78716C]">
            時事知識稱號卡預覽 · 僅含匿名代碼與成績統計 · 不洩漏新聞全文或個資
          </p>
          <h3 className="text-2xl font-bold text-[#1C1917] mt-1 font-editorial">
            {titleAwarded.title_name}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopyShareText}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-[#1C1917] bg-[#FBF9F5] text-[#1C1917] hover:bg-[#EBE6DF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#14532D]" /> : <Copy className="w-4 h-4" />}
            {copied ? '已複製分享摘要' : '複製分享文字'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!pngUrl}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#9A3412] text-white hover:bg-[#7C2D12] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            下載稱號卡 PNG
          </button>
        </div>
      </div>

      <div className="mt-6">
        <canvas ref={canvasRef} className="hidden" />
        {pngUrl ? (
          <img
            src={pngUrl}
            alt={`${playerAlias} 的時事知識稱號卡：${titleAwarded.title_name}`}
            referrerPolicy="no-referrer"
            className="w-full h-auto border border-[#D6CEBE] shadow-sm"
          />
        ) : (
          <div className="w-full aspect-video bg-[#FBF9F5] border border-[#D6CEBE] flex items-center justify-center text-sm text-[#78716C]">
            正在繪製高解析稱號卡 PNG...
          </div>
        )}
      </div>
    </div>
  );
}

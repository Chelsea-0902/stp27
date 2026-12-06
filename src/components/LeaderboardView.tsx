import { useState } from 'react';
import { Trophy } from 'lucide-react';
import { TOPIC_LIST } from '../data/seedCorpus';
import { challengeEngine } from '../services/mockEngine';

interface LeaderboardViewProps {
  refreshTick: number;
  onStartChallenge: () => void;
}

export function LeaderboardView({ refreshTick, onStartChallenge }: LeaderboardViewProps) {
  const [topicFilter, setTopicFilter] = useState<string>('全主題綜合');
  const entries = challengeEngine.getLeaderboard(topicFilter);

  return (
    <section className="space-y-8" data-refresh={refreshTick}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D6CEBE]">
        <div>
          <p className="text-xs text-[#78716C] tracking-wider">
            確定性排序規則：總分高優先 · 同分比總作答毫秒短者 · 再同分比完成時間早者
          </p>
          <h2 className="text-3xl font-bold text-[#1C1917] mt-1 font-editorial">
            即時挑戰排行榜
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="lb-topic-filter" className="text-xs text-[#57534E] whitespace-nowrap">
            主題篩選
          </label>
          <select
            id="lb-topic-filter"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="px-3.5 py-2 bg-[#FBF9F5] border border-[#D6CEBE] text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
          >
            {TOPIC_LIST.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="border border-[#D6CEBE] bg-[#F3EFE7] p-10 text-center space-y-4">
          <Trophy className="w-8 h-8 text-[#78716C] mx-auto" />
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[#1C1917] font-editorial">
              主題「{topicFilter}」尚無完成挑戰紀錄
            </h3>
            <p className="text-sm text-[#57534E]">
              完成一回合挑戰後，系統會依規則自動計分並寫入排行榜。
            </p>
          </div>
          <button
            type="button"
            onClick={onStartChallenge}
            className="px-5 py-2.5 bg-[#9A3412] text-white text-sm font-medium hover:bg-[#7C2D12] transition-colors cursor-pointer"
          >
            立即挑戰搶下榜首
          </button>
        </div>
      ) : (
        <div className="border border-[#D6CEBE] bg-[#FBF9F5] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D6CEBE] bg-[#F3EFE7] text-xs text-[#57534E]">
                <th className="py-3.5 px-4 font-medium">名次</th>
                <th className="py-3.5 px-4 font-medium">玩家匿名代碼</th>
                <th className="py-3.5 px-4 font-medium">時事知識稱號</th>
                <th className="py-3.5 px-4 font-medium">主題</th>
                <th className="py-3.5 px-4 font-medium text-right">總分</th>
                <th className="py-3.5 px-4 font-medium text-right">正確率</th>
                <th className="py-3.5 px-4 font-medium text-right">總作答時間</th>
                <th className="py-3.5 px-4 font-medium">完成時間 / 版本</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E0D4] text-sm">
              {entries.map((row) => (
                <tr key={row.session_id} className="hover:bg-[#F3EFE7]/60 transition-colors">
                  <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#1C1917]">
                    #{row.rank}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#1C1917]">{row.player_alias}</td>
                  <td className="py-3.5 px-4 text-[#9A3412] font-medium">{row.title_awarded.title_name}</td>
                  <td className="py-3.5 px-4 text-[#57534E]">{row.topic_filter}</td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-[#1C1917]">
                    {row.total_score}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular text-[#44403C]">
                    {row.correct_count}/{row.total_questions} ({row.accuracy_pct}%)
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular text-[#44403C]">
                    {(row.total_elapsed_ms / 1000).toFixed(2)}s
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono-tabular text-[#78716C]">
                    {new Date(row.finished_at).toLocaleString('zh-TW', {
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {row.rule_version}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

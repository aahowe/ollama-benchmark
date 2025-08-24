import React, { useMemo } from 'react';
import type { BenchmarkResult } from '../services/ollamaService';
import { Trophy, Activity, BarChart3 } from 'lucide-react';

interface SpeedRankingProps {
  results: BenchmarkResult[];
}

const SpeedRanking: React.FC<SpeedRankingProps> = ({ results }) => {
  const ranking = useMemo(() => {
    const byModel: Record<string, {
      total: number;
      count: number;
      totalTokens: number;
      totalTime: number;
      sumColdMs: number;
      coldCount: number;
      sumWarmMs: number;
      warmCount: number;
    }> = {};
    results.forEach(r => {
      if (!byModel[r.model]) {
        byModel[r.model] = {
          total: 0,
          count: 0,
          totalTokens: 0,
          totalTime: 0,
          sumColdMs: 0,
          coldCount: 0,
          sumWarmMs: 0,
          warmCount: 0,
        };
      }
      const bucket = byModel[r.model];
      bucket.total += r.tokensPerSecond;
      bucket.count += 1;
      bucket.totalTokens += r.totalTokens;
      bucket.totalTime += r.totalTime;
      if (r.isColdStart && typeof r.coldStartTime === 'number') {
        bucket.sumColdMs += r.coldStartTime;
        bucket.coldCount += 1;
      }
      if (!r.isColdStart && typeof r.firstResponseTime === 'number') {
        bucket.sumWarmMs += r.firstResponseTime;
        bucket.warmCount += 1;
      }
    });
    const items = Object.entries(byModel).map(([model, val]) => ({
      model,
      avg: val.total / Math.max(1, val.count),
      tests: val.count,
      avgColdMs: val.coldCount > 0 ? (val.sumColdMs / val.coldCount) : 0,
      avgWarmMs: val.warmCount > 0 ? (val.sumWarmMs / val.warmCount) : 0,
      totalTokens: val.totalTokens,
      totalTimeSec: val.totalTime / 1000,
    }));
    return items.sort((a, b) => b.avg - a.avg).slice(0, 10);
  }, [results]);

  return (
    <div className="card bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
      <div className="card-body">
        <h2 className="card-title text-base-content flex items-center gap-3">
          <div className="p-2 bg-secondary/10 dark:bg-secondary/20 rounded-lg">
            <Trophy className="h-6 w-6 text-secondary" />
          </div>
          <span className="text-xl font-bold">模型速度排行榜</span>
        </h2>

        {ranking.length === 0 ? (
          <div className="alert border border-base-300/60 dark:border-base-600/60">
            <Activity className="w-5 h-5" />
            <span className="text-base-content/80">暂无数据，运行一次测试以生成排名</span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-base-content/80">
              <BarChart3 className="h-5 w-5" />
              <span>平均速度 (t/s) 横向对比</span>
            </div>
            <div className="space-y-3">
              {ranking.map((item, idx) => (
                <div key={item.model} className="py-3 border-b last:border-b-0 border-base-300/60 dark:border-base-600/60">
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-12 sm:col-span-3 flex items-center gap-2">
                      {idx === 0 ? (
                        <span className="text-amber-500">🥇</span>
                      ) : idx === 1 ? (
                        <span className="text-slate-400">🥈</span>
                      ) : idx === 2 ? (
                        <span className="text-amber-700">🥉</span>
                      ) : (
                        <div className="badge badge-ghost">{idx + 1}</div>
                      )}
                      <div className="font-bold truncate" title={item.model}>{item.model}</div>
                    </div>
                    <div className="col-span-12 sm:col-span-6">
                      <div className="w-full h-4 bg-base-300/50 dark:bg-base-300/30 rounded">
                        <div className="h-4 bg-primary rounded" style={{ width: `${Math.min(100, (item.avg / (ranking[0]?.avg || 1)) * 100)}%` }}></div>
                      </div>
                    </div>
                    <div className="col-span-12 sm:col-span-3 flex items-center justify-between sm:justify-end gap-3">
                      <span className="text-primary font-extrabold text-lg">{item.avg.toFixed(1)} t/s</span>
                      <span className="text-base-content/70 text-sm">{item.tests} 次</span>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-base-content/70">
                    <div>冷启动平均: <span className="font-medium text-error">{item.avgColdMs > 0 ? `${item.avgColdMs.toFixed(0)} ms` : '-'}</span></div>
                    <div>热启动平均: <span className="font-medium text-success">{item.avgWarmMs > 0 ? `${item.avgWarmMs.toFixed(0)} ms` : '-'}</span></div>
                    <div>总Tokens: <span className="font-medium">{item.totalTokens}</span></div>
                    <div className="col-span-2 sm:col-span-4">总时间: <span className="font-medium">{item.totalTimeSec.toFixed(1)} s</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SpeedRanking;



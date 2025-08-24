import React, { useState } from 'react';
import type { OllamaModel, BenchmarkResult } from '../services/ollamaService';
import { ollamaService } from '../services/ollamaService';
import { Play, Square, Clock, Zap, MessageSquare, TrendingUp } from 'lucide-react';

interface SpeedTestProps {
  selectedModel?: OllamaModel;
  onTestComplete: (result: BenchmarkResult) => void;
  onProgress?: (chunk: string) => void;
  onToken?: (token: string) => void;
  onRunningChange?: (running: boolean) => void;
}

const SpeedTest: React.FC<SpeedTestProps> = ({ selectedModel, onTestComplete, onProgress, onToken, onRunningChange }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState('');
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [useCustomPrompt, setUseCustomPrompt] = useState(false);
  const [currentToken, setCurrentToken] = useState('');
  const [tokenCount, setTokenCount] = useState(0);
  const [firstResponseTime, setFirstResponseTime] = useState<number | null>(null);
  const [coldStartTime, setColdStartTime] = useState<number | null>(null);
  const [isColdStart, setIsColdStart] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  
  // 新增：用于计算瞬时速度的数据
  const [, setTokenTimes] = useState<{time: number, count: number}[]>([]);
  const [instantSpeed, setInstantSpeed] = useState(0);
  const [averageSpeed, setAverageSpeed] = useState(0);
  const [lastTestStats, setLastTestStats] = useState<{
    tokenCount: number;
    averageSpeed: number;
    instantSpeed: number;
    responseTime: number | null;
    coldStartTime: number | null;
    isColdStart: boolean;
    runTime: number;
  } | null>(null);

  const presetPrompts = ollamaService.getTestPrompts();

  const runBenchmark = async () => {
    if (!selectedModel) return;

    setIsRunning(true);
    onRunningChange?.(true);
    setProgress('');
    onProgress?.('');
    setCurrentToken('');
    setTokenCount(0);
    setFirstResponseTime(null);
    setColdStartTime(null);
    setIsColdStart(false);
    setTokenTimes([]);
    setInstantSpeed(0);
    setAverageSpeed(0);
    
    const benchmarkStartTime = Date.now();
    setStartTime(benchmarkStartTime);

    const prompt = useCustomPrompt ? customPrompt : currentPrompt;
    if (!prompt.trim()) {
      setProgress('请选择或输入测试提示词');
      setIsRunning(false);
      return;
    }

    try {
      setProgress('正在连接模型...');
      
      const result = await ollamaService.benchmarkModel(
        selectedModel.name,
        prompt,
        (token: string, isFirst: boolean, isColdStart: boolean) => {
          const currentTime = Date.now();
          setCurrentToken(token);
          onToken?.(token);
          
          // 设置冷启动状态
          if (isFirst) {
            setIsColdStart(isColdStart);
          }
          
          setTokenCount(prev => {
            const newCount = prev + 1;
            
            // 优化瞬时速度计算
            setTokenTimes(prevTimes => {
              const newTimes = [...prevTimes, { time: currentTime, count: newCount }];
              // 保留最近10个token的时间点，而不是5个
              const recentTimes = newTimes.slice(-10);
              
              if (recentTimes.length >= 3) {
                // 使用更稳定的计算方式：最近几个token的时间窗口
                const timeWindow = 2000; // 2秒时间窗口
                const cutoffTime = currentTime - timeWindow;
                const validTimes = recentTimes.filter(t => t.time >= cutoffTime);
                
                if (validTimes.length >= 2) {
                  const timeSpan = (validTimes[validTimes.length - 1].time - validTimes[0].time) / 1000;
                  const tokenSpan = validTimes[validTimes.length - 1].count - validTimes[0].count;
                  
                  if (timeSpan > 0) {
                    const currentInstantSpeed = tokenSpan / timeSpan;
                    setInstantSpeed(currentInstantSpeed);
                  }
                }
              }
              
              return recentTimes;
            });
            
            // 计算总体平均速度
            const elapsed = (currentTime - benchmarkStartTime) / 1000;
            if (elapsed > 0) {
              const avgSpeed = newCount / elapsed;
              setAverageSpeed(avgSpeed);
            }
            
            return newCount;
          });
          
          if (isFirst) {
            const responseTime = currentTime - benchmarkStartTime;
            if (isColdStart) {
              setColdStartTime(responseTime);
              setProgress(prev => prev + '\n[模型冷启动，正在加载模型...]');
              onProgress?.('\n[模型冷启动，正在加载模型...]');
            } else {
              setFirstResponseTime(responseTime);
            }
          }
          
          setProgress(prev => prev + token);
          onProgress?.(token);
        }
      );

      // 保存最终统计数据
      const finalRunTime = (Date.now() - benchmarkStartTime) / 1000;
      setLastTestStats({
        tokenCount: result.totalTokens,
        averageSpeed: result.tokensPerSecond,
        instantSpeed,
        responseTime: result.firstResponseTime ?? null,
        coldStartTime: result.coldStartTime ?? null,
        isColdStart: result.isColdStart,
        runTime: finalRunTime
      });
      
      onTestComplete(result);
      setProgress('测试完成！');
      onProgress?.('\n测试完成！');
    } catch (error) {
      console.error('测试失败:', error);
      setProgress(`测试失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setIsRunning(false);
      onRunningChange?.(false);
      setCurrentToken('');
    }
  };

  const stopTest = () => {
    // 保存停止时的统计数据
    if (startTime) {
      const finalRunTime = (Date.now() - startTime) / 1000;
      setLastTestStats({
        tokenCount,
        averageSpeed,
        instantSpeed,
        responseTime: firstResponseTime,
        coldStartTime,
        isColdStart,
        runTime: finalRunTime
      });
    }
    
    setIsRunning(false);
    onRunningChange?.(false);
    setProgress('测试已停止');
    onProgress?.('\n测试已停止');
    setCurrentToken('');
    setTokenTimes([]);
    setInstantSpeed(0);
    setAverageSpeed(0);
  };

  return (
    <div className="card h-full bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
      <div className="card-body h-full flex flex-col gap-4">
        <h2 className="card-title text-base-content flex items-center gap-3">
          <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
            <Zap className="h-6 w-6 text-primary" />
          </div>
          <span className="text-xl font-bold">性能测试</span>
          {selectedModel && (
            <div className="badge badge-primary badge-lg font-semibold px-3 py-2">{selectedModel.name}</div>
          )}
        </h2>

        {!selectedModel && (
          <div className="alert alert-warning border border-warning/30 bg-warning/10 dark:bg-warning/20">
            <div className="flex items-center gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6 text-warning" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <span className="text-warning-content font-medium">请先选择一个模型</span>
            </div>
          </div>
        )}

        {selectedModel && (
          <>
            {/* 提示词选择 */}
            <div className="form-control space-y-4 p-4 bg-base-200/50 dark:bg-base-300/30 rounded-lg border border-base-300/50 dark:border-base-600/50">
              <label className="label">
                <span className="label-text font-semibold text-base text-base-content">选择测试提示词</span>
                <div className="label-text-alt">
                  <label className="cursor-pointer label gap-2 hover:bg-base-300/50 dark:hover:bg-base-200/30 rounded-md px-2 py-1 transition-colors">
                    <span className="label-text-alt font-medium">自定义提示词</span>
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm checkbox-primary"
                      checked={useCustomPrompt}
                      onChange={(e) => setUseCustomPrompt(e.target.checked)}
                    />
                  </label>
                </div>
              </label>
              
              {useCustomPrompt ? (
                <div className="mt-3">
                  <textarea
                    className="textarea textarea-bordered h-28 w-full resize-none focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all duration-200 bg-base-100 dark:bg-base-200/50"
                    placeholder="输入自定义测试提示词..."
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    disabled={isRunning}
                  />
                </div>
              ) : (
                <select
                  className="select select-bordered w-full focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all duration-200 bg-base-100 dark:bg-base-200/50"
                  value={currentPrompt}
                  onChange={(e) => setCurrentPrompt(e.target.value)}
                  disabled={isRunning}
                >
                  <option value="" className="text-base-content/70">选择预设提示词</option>
                  {presetPrompts.map((prompt, index) => (
                    <option key={index} value={prompt} className="text-base-content" title={prompt}>
                      {prompt.length > 80 ? `${prompt.substring(0, 80)}...` : prompt}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* 实时统计 */}
              <div className="p-4 bg-gradient-to-br from-primary/5 to-secondary/5 dark:from-primary/10 dark:to-secondary/10 rounded-lg border border-base-300/60 dark:border-base-600/60">
                <h3 className="text-lg font-semibold text-base-content mb-4 flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  {isRunning ? '实时统计' : '测试结果'}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="stat bg-base-100/90 dark:bg-base-200/90 border border-base-300 dark:border-base-600 rounded-lg shadow-card hover:shadow-card-hover transition-all duration-300 backdrop-blur-sm">
                  <div className="stat-figure text-primary">
                    <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
                      <MessageSquare className="h-6 w-6" />
                    </div>
                  </div>
                  <div className="stat-title text-base-content/90 font-semibold text-sm">Token数量</div>
                  <div className="stat-value text-lg text-base-content font-bold">
                    {isRunning ? tokenCount : (lastTestStats?.tokenCount || 0)}
                  </div>
                  {!isRunning && lastTestStats && (
                    <div className="stat-desc text-base-content/60 text-xs font-medium">测试完成</div>
                  )}
                </div>
                
                <div className="stat bg-base-100/90 dark:bg-base-200/90 border border-base-300 dark:border-base-600 rounded-lg shadow-card hover:shadow-card-hover transition-all duration-300 backdrop-blur-sm">
                  <div className="stat-figure text-secondary">
                    <div className="p-2 bg-secondary/10 dark:bg-secondary/20 rounded-lg">
                      <Zap className="h-6 w-6" />
                    </div>
                  </div>
                  <div className="stat-title text-base-content/90 font-semibold text-sm">平均速度</div>
                  <div className="stat-value text-lg text-base-content font-bold">
                    {isRunning 
                      ? (averageSpeed > 0 ? averageSpeed.toFixed(1) : '0.0')
                      : (lastTestStats?.averageSpeed ? lastTestStats.averageSpeed.toFixed(1) : '0.0')
                    } t/s
                  </div>
                  <div className="stat-desc text-base-content/60 text-xs font-medium">
                    {isRunning ? '实时平均' : '最终平均'}
                  </div>
                </div>
                
                <div className="stat bg-base-100/90 dark:bg-base-200/90 border border-base-300 dark:border-base-600 rounded-lg shadow-card hover:shadow-card-hover transition-all duration-300 backdrop-blur-sm">
                  <div className="stat-figure">
                    <div className={`p-2 rounded-lg ${
                      (isRunning ? isColdStart : lastTestStats?.isColdStart)
                        ? 'bg-error/10 dark:bg-error/20 text-error'
                        : 'bg-success/10 dark:bg-success/20 text-success'
                    }`}>
                      <Clock className="h-6 w-6" />
                    </div>
                  </div>
                  <div className="stat-title text-base-content/90 font-semibold text-sm">
                    {(isRunning ? isColdStart : lastTestStats?.isColdStart) ? '冷启动时间' : '首次响应'}
                  </div>
                  <div className={`stat-value text-lg font-bold ${
                    (isRunning ? isColdStart : lastTestStats?.isColdStart)
                      ? 'text-error'
                      : 'text-success'
                  }`}>
                    {isRunning ? (
                      isColdStart 
                        ? (coldStartTime ? `${coldStartTime.toFixed(0)}ms` : '-')
                        : (firstResponseTime ? `${firstResponseTime.toFixed(0)}ms` : '-')
                    ) : (
                      lastTestStats?.isColdStart
                        ? (lastTestStats.coldStartTime ? `${lastTestStats.coldStartTime.toFixed(0)}ms` : '-')
                        : (lastTestStats?.responseTime ? `${lastTestStats.responseTime.toFixed(0)}ms` : '-')
                    )}
                  </div>
                  <div className="stat-desc text-base-content/60 text-xs font-medium">
                    {(isRunning ? isColdStart : lastTestStats?.isColdStart) ? '模型加载时间' : '热启动响应'}
                  </div>
                </div>
                
                <div className="stat bg-base-100/90 dark:bg-base-200/90 border border-base-300 dark:border-base-600 rounded-lg shadow-card hover:shadow-card-hover transition-all duration-300 backdrop-blur-sm col-span-2 md:col-span-3">
                  <div className="stat-figure text-info">
                    <div className="p-2 bg-info/10 dark:bg-info/20 rounded-lg">
                      <Clock className="h-6 w-6" />
                    </div>
                  </div>
                  <div className="stat-title text-base-content/90 font-semibold text-sm">运行时间</div>
                  <div className="stat-value text-lg text-base-content font-bold">
                    {isRunning 
                      ? (startTime ? `${((Date.now() - startTime) / 1000).toFixed(1)}s` : '-')
                      : (lastTestStats?.runTime ? `${lastTestStats.runTime.toFixed(1)}s` : '-')
                    }
                  </div>
                  <div className="stat-desc text-base-content/60 text-xs font-medium">
                    {isRunning && instantSpeed > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 bg-accent rounded-full animate-pulse"></span>
                        瞬时速度: {instantSpeed.toFixed(1)} t/s (2秒窗口)
                      </span>
                    )}
                    {!isRunning && lastTestStats?.instantSpeed && lastTestStats.instantSpeed > 0 && (
                      <span>最高瞬时速度: {lastTestStats.instantSpeed.toFixed(1)} t/s</span>
                    )}
                  </div>
                </div>
              </div>
              </div>

            {/* 控制按钮 */}
            <div className="card-actions justify-end pt-4">
              {!isRunning ? (
                <button
                  className="btn btn-primary btn-lg px-8 shadow-card hover:shadow-card-hover transition-all duration-300 hover:scale-105"
                  onClick={runBenchmark}
                  disabled={!selectedModel || (!currentPrompt && !customPrompt)}
                >
                  <Play className="h-5 w-5 mr-2" />
                  开始测试
                </button>
              ) : (
                <button
                  className="btn btn-error btn-lg px-8 shadow-card hover:shadow-card-hover transition-all duration-300 hover:scale-105"
                  onClick={stopTest}
                >
                  <Square className="h-5 w-5 mr-2" />
                  停止测试
                </button>
              )}
            </div>

            {/* 实时输出移至右侧独立卡片 */}
          </>
        )}
      </div>
    </div>
  );
};

export default SpeedTest;
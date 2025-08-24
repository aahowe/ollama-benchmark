import React, { useState, useEffect } from 'react';
import ModelList from './components/ModelList';
import SpeedTest from './components/SpeedTest';
import BenchmarkChart from './components/BenchmarkChart';
import SpeedRanking from './components/SpeedRanking';
import RealtimeOutput from './components/RealtimeOutput';
import type { OllamaModel, BenchmarkResult } from './services/ollamaService';
import { ollamaService } from './services/ollamaService';
import { Activity, Settings, Moon, Sun } from 'lucide-react';

function App() {
  const [selectedModel, setSelectedModel] = useState<OllamaModel | undefined>();
  const [benchmarkResults, setBenchmarkResults] = useState<BenchmarkResult[]>([]);
  const [isOnline, setIsOnline] = useState(false);
  const [theme, setTheme] = useState('dark');
  // 实时输出状态提升
  const [streamText, setStreamText] = useState('');
  const [streamRunning, setStreamRunning] = useState(false);
  const [streamToken, setStreamToken] = useState('');

  useEffect(() => {
    checkOllamaStatus();
    // 从localStorage加载历史结果
    const savedResults = localStorage.getItem('ollama-benchmark-results');
    if (savedResults) {
      try {
        setBenchmarkResults(JSON.parse(savedResults));
      } catch (error) {
        console.error('加载历史结果失败:', error);
      }
    }

    // 从localStorage加载主题设置
    const savedTheme = localStorage.getItem('ollama-benchmark-theme');
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }, []);

  const checkOllamaStatus = async () => {
    try {
      const status = await ollamaService.checkHealth();
      setIsOnline(status);
    } catch (error) {
      setIsOnline(false);
    }
  };

  const handleTestComplete = (result: BenchmarkResult) => {
    const newResults = [...benchmarkResults, result];
    setBenchmarkResults(newResults);
    // 保存到localStorage
    localStorage.setItem('ollama-benchmark-results', JSON.stringify(newResults));
  };

  const clearResults = () => {
    setBenchmarkResults([]);
    localStorage.removeItem('ollama-benchmark-results');
  };

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('ollama-benchmark-theme', newTheme);
  };

  return (
    <div className="min-h-screen bg-base-200">
      {/* 头部导航 */}
      <div className="navbar bg-base-100 shadow-lg border-b border-base-300 dark:border-base-600">
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <Activity className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-xl font-bold text-base-content">Ollama 性能基准测试</h1>
              <p className="text-sm text-base-content/70">实时测试和对比AI模型的输出性能</p>
            </div>
          </div>
        </div>
        
        <div className="flex-none gap-3 flex items-center">
          {/* Ollama状态指示器 */}
          <div className={`badge gap-2 font-medium whitespace-nowrap ${
            isOnline 
              ? 'badge-success text-success-content border-success/30' 
              : 'badge-error text-error-content border-error/30'
          }`}>
            <div className={`w-2 h-2 rounded-full ${
              isOnline ? 'bg-success-content' : 'bg-error-content'
            }`}></div>
            {isOnline ? 'Ollama 已连接' : 'Ollama 离线'}
          </div>
          
          {/* 主题切换 */}
          <button className="btn btn-ghost btn-circle text-base-content" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          
          {/* 设置菜单 */}
          <div className="dropdown dropdown-end ml-1">
            <div tabIndex={0} role="button" className="btn btn-ghost btn-circle text-base-content">
              <Settings className="h-5 w-5" />
            </div>
            <ul tabIndex={0} className="dropdown-content menu bg-base-100 border border-base-300 dark:border-base-600 rounded-box z-[1] w-52 p-2 shadow">
              <li>
                <button onClick={checkOllamaStatus} className="text-base-content">
                  检查Ollama状态
                </button>
              </li>
              <li>
                <button onClick={clearResults} className="text-error font-medium">
                  清除所有结果
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* 主要内容区域 */}
      <div className="container mx-auto p-4 space-y-6">
        {!isOnline && (
          <div className="alert alert-error border border-error/20">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 className="font-bold text-error-content">无法连接到Ollama</h3>
              <div className="text-xs text-error-content/80">请确保Ollama正在运行，默认地址: http://localhost:11434</div>
            </div>
            <button className="btn btn-sm btn-outline btn-error" onClick={checkOllamaStatus}>
              重试连接
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-stretch">
          {/* 左侧：模型列表 */}
          <div className="lg:col-span-1 h-[640px]">
            <ModelList
              onModelSelect={setSelectedModel}
              selectedModel={selectedModel}
            />
          </div>
          
          {/* 中间：测试控制 */}
          <div className="lg:col-span-2 h-[640px]">
            <SpeedTest
              selectedModel={selectedModel}
              onTestComplete={handleTestComplete}
              onProgress={(chunk) => setStreamText(prev => prev + chunk)}
              onToken={(t) => setStreamToken(t)}
              onRunningChange={(r) => { setStreamRunning(r); if (r) { setStreamText(''); setStreamToken(''); } if (!r) setStreamToken(''); }}
            />
          </div>

          {/* 右侧：实时输出 */}
          <div className="lg:col-span-1 h-[640px]">
            <RealtimeOutput
              text={streamText}
              running={streamRunning}
              currentToken={streamToken}
              onClear={() => { setStreamText(''); setStreamToken(''); }}
            />
          </div>
        </div>

        {/* 排行与性能图表 */}
        <SpeedRanking results={benchmarkResults} />
        <BenchmarkChart results={benchmarkResults} />
      </div>

      {/* 页脚 */}
      <footer className="footer footer-center p-4 bg-base-300 border-t border-base-300 dark:border-base-600 text-base-content mt-8">
        <aside>
          <p className="text-base-content/80">Ollama 性能基准测试工具</p>
        </aside>
      </footer>
    </div>
  );
}

export default App;

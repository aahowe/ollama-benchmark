import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import type { ChartOptions } from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import type { BenchmarkResult } from '../services/ollamaService';
import { BarChart3, TrendingUp, Clock, Zap } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
);

interface BenchmarkChartProps {
  results: BenchmarkResult[];
}

const BenchmarkChart: React.FC<BenchmarkChartProps> = ({ results }) => {
  // 按模型分组数据
  const groupedByModel = useMemo(() => {
    const groups: { [key: string]: BenchmarkResult[] } = {};
    results.forEach(result => {
      if (!groups[result.model]) {
        groups[result.model] = [];
      }
      groups[result.model].push(result);
    });
    return groups;
  }, [results]);

  // 解析模型名称和参数的函数
  const parseModelName = (modelName: string) => {
    // 匹配模式： model:size 或 model-size 或只有 model
    const match = modelName.match(/^([^:\-]+)[:|-]?(.*)$/);
    if (!match) return { baseName: modelName, size: '', sortKey: modelName };
    
    const baseName = match[1];
    const sizeStr = match[2] || '';
    
    // 提取数字作为排序的依据
    const sizeMatch = sizeStr.match(/([0-9.]+)([a-zA-Z]*)/); 
    let sizeNumber = 0;
    if (sizeMatch) {
      sizeNumber = parseFloat(sizeMatch[1]);
      const unit = sizeMatch[2].toLowerCase();
      // 将不同单位转换为统一数值（以B为基础单位）
      if (unit === 'k' || unit === 'kb') sizeNumber *= 1000;
      else if (unit === 'm' || unit === 'mb') sizeNumber *= 1000000;
      else if (unit === 'b' || unit === 'gb') sizeNumber *= 1000000000;
    }
    
    // 生成排序键：基础名称 + 参数大小数值
    const sortKey = `${baseName}_${sizeNumber.toString().padStart(12, '0')}`;
    
    return { baseName, size: sizeStr, sortKey };
  };

  // 计算平均性能数据（按模型排序）
  const averagePerformance = useMemo(() => {
    const performance = Object.entries(groupedByModel).map(([model, modelResults]) => {
      const avgSpeed = modelResults.reduce((sum, r) => sum + r.tokensPerSecond, 0) / modelResults.length;
      
      // 分别计算冷启动和热启动的平均时间
      const coldStartResults = modelResults.filter(r => r.isColdStart && r.coldStartTime);
      const warmStartResults = modelResults.filter(r => !r.isColdStart && r.firstResponseTime);
      
      const avgColdStartTime = coldStartResults.length > 0 
        ? coldStartResults.reduce((sum, r) => sum + (r.coldStartTime || 0), 0) / coldStartResults.length
        : 0;
        
      const avgFirstResponseTime = warmStartResults.length > 0
        ? warmStartResults.reduce((sum, r) => sum + (r.firstResponseTime || 0), 0) / warmStartResults.length
        : 0;
      
      const { baseName, size, sortKey } = parseModelName(model);
      
      return {
        model,
        baseName,
        size,
        sortKey,
        avgSpeed,
        avgColdStartTime,
        avgFirstResponseTime,
        coldStartCount: coldStartResults.length,
        warmStartCount: warmStartResults.length,
        testCount: modelResults.length,
        totalTokens: modelResults.reduce((sum, r) => sum + r.totalTokens, 0),
      };
    });
    
    // 按排序键排序，这样同一模型的不同参数会按大小排列
    return performance.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [groupedByModel]);

  // 速度比较柱状图数据
  const speedComparisonData = {
    labels: averagePerformance.map(p => p.model),
    datasets: [
      {
        label: '平均Token速度 (tokens/秒)',
        data: averagePerformance.map(p => p.avgSpeed),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1,
      },
    ],
  };

  // 冷启动时间比较数据
  const coldStartData = {
    labels: averagePerformance.filter(p => p.avgColdStartTime > 0).map(p => p.model),
    datasets: [
      {
        label: '平均冷启动时间 (毫秒)',
        data: averagePerformance.filter(p => p.avgColdStartTime > 0).map(p => p.avgColdStartTime),
        backgroundColor: 'rgba(239, 68, 68, 0.8)',
        borderColor: 'rgba(239, 68, 68, 1)',
        borderWidth: 1,
      },
    ],
  };

  // 首次响应时间比较数据
  const firstResponseData = {
    labels: averagePerformance.filter(p => p.avgFirstResponseTime > 0).map(p => p.model),
    datasets: [
      {
        label: '平均首次响应时间 (毫秒)',
        data: averagePerformance.filter(p => p.avgFirstResponseTime > 0).map(p => p.avgFirstResponseTime),
        backgroundColor: 'rgba(34, 197, 94, 0.8)',
        borderColor: 'rgba(34, 197, 94, 1)',
        borderWidth: 1,
      },
    ],
  };

  // 时间序列趋势图数据（按模型排序）
  const trendData = useMemo(() => {
    // 使用与averagePerformance相同的排序逻辑
    const sortedModels = Object.entries(groupedByModel)
      .map(([model, modelResults]) => ({
        model,
        modelResults,
        sortKey: parseModelName(model).sortKey
      }))
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    
    const datasets = sortedModels.map(({ model, modelResults }, index) => {
      const colors = [
        'rgba(59, 130, 246, 1)',
        'rgba(34, 197, 94, 1)',
        'rgba(251, 191, 36, 1)',
        'rgba(239, 68, 68, 1)',
        'rgba(168, 85, 247, 1)',
        'rgba(236, 72, 153, 1)',
        'rgba(99, 102, 241, 1)',
        'rgba(245, 101, 101, 1)',
        'rgba(52, 211, 153, 1)',
        'rgba(251, 146, 60, 1)',
      ];
      
      return {
        label: model,
        data: modelResults.map(r => ({
          x: new Date(r.timestamp).toLocaleTimeString(),
          y: r.tokensPerSecond,
        })),
        borderColor: colors[index % colors.length],
        backgroundColor: colors[index % colors.length].replace('1)', '0.1)'),
        tension: 0.1,
      };
    });

    return {
      datasets,
    };
  }, [groupedByModel]);

  const chartOptions: ChartOptions<'bar'> = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  const lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Tokens/秒',
        },
      },
      x: {
        title: {
          display: true,
          text: '测试时间',
        },
      },
    },
  };

  if (results.length === 0) {
    return (
      <div className="card bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
        <div className="card-body">
          <h2 className="card-title text-base-content flex items-center gap-3">
            <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
              <BarChart3 className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-bold">性能统计</span>
          </h2>
          <div className="alert border border-base-300/60 dark:border-base-600/60 bg-base-100/60">
            <div className="flex items-center gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6 text-base-content/70" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-base-content/80 font-medium">暂无测试数据，请运行一些性能测试</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">


      {/* 速度比较图表 */}
      <div className="card bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
        <div className="card-body">
          <h2 className="card-title text-base-content flex items-center gap-3">
            <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
              <BarChart3 className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-bold">模型速度比较</span>
          </h2>
          <div className="h-80 bg-base-50/30 dark:bg-base-300/10 rounded-lg p-4">
            <Bar data={speedComparisonData} options={chartOptions} />
          </div>
        </div>
      </div>



      {/* 冷启动时间比较 */}
      {coldStartData.labels.length > 0 && (
        <div className="card bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
          <div className="card-body">
            <h2 className="card-title text-base-content flex items-center gap-3">
              <div className="p-2 bg-error/10 dark:bg-error/20 rounded-lg">
                <Clock className="h-6 w-6 text-error" />
              </div>
              <span className="text-xl font-bold">冷启动时间比较</span>
            </h2>
            <div className="h-80 bg-base-50/30 dark:bg-base-300/10 rounded-lg p-4">
              <Bar data={coldStartData} options={chartOptions} />
            </div>
          </div>
        </div>
      )}

      {/* 首次响应时间比较 */}
      {firstResponseData.labels.length > 0 && (
        <div className="card bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
          <div className="card-body">
            <h2 className="card-title text-base-content flex items-center gap-3">
              <div className="p-2 bg-success/10 dark:bg-success/20 rounded-lg">
                <Zap className="h-6 w-6 text-success" />
              </div>
              <span className="text-xl font-bold">热启动响应时间比较</span>
            </h2>
            <div className="h-80 bg-base-50/30 dark:bg-base-300/10 rounded-lg p-4">
              <Bar data={firstResponseData} options={chartOptions} />
            </div>
          </div>
        </div>
      )}

      {/* 性能趋势图 */}
      {results.length > 1 && (
        <div className="card bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
          <div className="card-body">
            <h2 className="card-title text-base-content flex items-center gap-3">
              <div className="p-2 bg-info/10 dark:bg-info/20 rounded-lg">
                <TrendingUp className="h-6 w-6 text-info" />
              </div>
              <span className="text-xl font-bold">性能趋势</span>
            </h2>
            <div className="h-80 bg-base-50/30 dark:bg-base-300/10 rounded-lg p-4">
              <Line data={trendData} options={lineChartOptions} />
            </div>
          </div>
        </div>
      )}

      {/* 详细数据表格 */}
      <div className="card bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
        <div className="card-body">
          <h2 className="card-title text-base-content flex items-center gap-3">
            <div className="p-2 bg-secondary/10 dark:bg-secondary/20 rounded-lg">
              <BarChart3 className="h-6 w-6 text-secondary" />
            </div>
            <span className="text-xl font-bold">详细测试结果</span>
          </h2>
          <div className="overflow-x-auto bg-base-50/30 dark:bg-base-300/10 rounded-lg">
            <table className="table table-zebra table-sm">
              <thead>
                <tr className="text-base-content">
                  <th>模型</th>
                  <th>速度 (t/s)</th>
                  <th>启动类型</th>
                  <th>响应时间 (ms)</th>
                  <th>总Token数</th>
                  <th>总时间 (s)</th>
                  <th>测试时间</th>
                </tr>
              </thead>
              <tbody>
                {results.slice().reverse().map((result, index) => (
                  <tr key={index} className="text-base-content">
                    <td>
                      <div className="font-bold text-base-content">{result.model}</div>
                    </td>
                    <td>
                      <div className="badge badge-primary font-medium">
                        {result.tokensPerSecond.toFixed(1)}
                      </div>
                    </td>
                    <td>
                      <div className={`badge badge-sm font-medium ${
                        result.isColdStart ? 'badge-error' : 'badge-success'
                      }`}>
                        {result.isColdStart ? '冷启动' : '热启动'}
                      </div>
                    </td>
                    <td>
                      {result.isColdStart && result.coldStartTime ? (
                        <div className="badge badge-error font-medium">
                          {result.coldStartTime.toFixed(0)}
                        </div>
                      ) : (!result.isColdStart && result.firstResponseTime ? (
                        <div className="badge badge-success font-medium">
                          {result.firstResponseTime.toFixed(0)}
                        </div>
                      ) : '-')}
                    </td>
                    <td className="text-base-content font-medium">{result.totalTokens}</td>
                    <td className="text-base-content font-medium">{(result.totalTime / 1000).toFixed(1)}</td>
                    <td className="text-sm text-base-content/70">
                      {new Date(result.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BenchmarkChart;
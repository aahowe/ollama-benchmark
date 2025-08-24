import React, { useState, useEffect } from 'react';
import type { OllamaModel } from '../services/ollamaService';
import { ollamaService } from '../services/ollamaService';
import { Cpu, HardDrive, Calendar } from 'lucide-react';

interface ModelListProps {
  onModelSelect: (model: OllamaModel) => void;
  selectedModel?: OllamaModel;
}

const ModelList: React.FC<ModelListProps> = ({ onModelSelect, selectedModel }) => {
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadModels(false);
  }, []);

  const loadModels = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      
      const modelList = await ollamaService.getModels();
      const sortedModels = [...modelList].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' }));
      setModels(sortedModels);
      
      // 维护或设置选中模型
      if (sortedModels.length > 0) {
        const stillSelected = selectedModel && sortedModels.find(m => m.name === selectedModel.name);
        if (!stillSelected) {
          onModelSelect(sortedModels[0]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载模型失败');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const formatSize = (bytes: number): string => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString('zh-CN');
  };

  if (loading && !refreshing) {
    return (
      <div className="card h-full bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
        <div className="card-body">
          <h2 className="card-title text-base-content flex items-center gap-3">
            <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
              <Cpu className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-bold">模型列表</span>
          </h2>
          <div className="flex justify-center items-center h-32">
            <div className="flex flex-col items-center gap-3">
              <span className="loading loading-spinner loading-lg text-primary"></span>
              <span className="text-base-content/70 font-medium">加载中...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card h-full bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
        <div className="card-body">
          <h2 className="card-title text-error flex items-center gap-3">
            <div className="p-2 bg-error/10 dark:bg-error/20 rounded-lg">
              <Cpu className="h-6 w-6 text-error" />
            </div>
            <span className="text-xl font-bold">模型列表</span>
          </h2>
          <div className="alert alert-error border border-error/30 bg-error/10 dark:bg-error/20">
            <div className="flex items-center gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6 text-error" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-error-content font-medium">{error}</span>
            </div>
          </div>
          <div className="card-actions justify-end">
            <button 
              className="btn btn-primary shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105" 
              onClick={() => loadModels()}
              disabled={loading || refreshing}
            >
              {loading || refreshing ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  重试中...
                </>
              ) : (
                '重试'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (models.length === 0) {
    return (
      <div className="card h-full bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
        <div className="card-body">
          <h2 className="card-title text-base-content flex items-center gap-3">
            <div className="p-2 bg-warning/10 dark:bg-warning/20 rounded-lg">
              <Cpu className="h-6 w-6 text-warning" />
            </div>
            <span className="text-xl font-bold">模型列表</span>
          </h2>
          <div className="alert alert-warning border border-warning/30 bg-warning/10 dark:bg-warning/20">
            <div className="flex items-center gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6 text-warning" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <span className="text-warning-content font-medium">未找到已安装的模型，请先使用 ollama pull 下载模型</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card h-full bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
      <div className="card-body h-full flex flex-col">
        <h2 className="card-title text-base-content flex items-center gap-3">
          <div className="p-2 bg-primary/10 dark:bg-primary/20 rounded-lg">
            <Cpu className="h-6 w-6 text-primary" />
          </div>
          <span className="text-xl font-bold">模型列表</span>
          <div className="badge badge-secondary badge-lg font-semibold">{models.length}个模型</div>
          {refreshing && (
            <span className="loading loading-spinner loading-sm text-primary"></span>
          )}
        </h2>
        
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 p-2">
          {models.map((model) => (
            <div
              key={model.digest}
              className={`card relative cursor-pointer transition-all duration-300 border shadow-card hover:shadow-card-hover transform hover:scale-[1.02] ${
                selectedModel?.name === model.name
                  ? 'bg-primary text-primary-content ring-2 ring-primary/70 ring-offset-2 ring-offset-base-100 dark:ring-offset-base-200 border-primary/60 shadow-card-hover scale-[1.02]'
                  : 'bg-base-100/95 dark:bg-base-200/90 hover:bg-base-100 dark:hover:bg-base-200/95 border-base-300/60 dark:border-base-600/60 hover:border-primary/30 dark:hover:border-primary/40'
              }`}
              onClick={() => onModelSelect(model)}
            >
              {selectedModel?.name === model.name && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary-content/80"></span>
              )}
              <div className="card-body compact p-3">
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold text-base flex items-start gap-2 ${
                      selectedModel?.name === model.name 
                        ? 'text-primary-content' 
                        : 'text-base-content'
                    }`}>
                      <span className="break-words leading-snug">
                        {model.name}
                      </span>
                    </h3>
                    {model.details?.parameter_size && (
                      <div className={`flex items-center gap-2 text-xs mt-1 ${
                        selectedModel?.name === model.name 
                          ? 'text-primary-content/90' 
                          : 'text-base-content/80'
                      }`}>
                        <div className={`p-0.5 rounded ${
                          selectedModel?.name === model.name
                            ? 'bg-primary-content/20'
                            : 'bg-primary/10 dark:bg-primary/20'
                        }`}>
                          <Cpu size={12} className={selectedModel?.name === model.name ? 'text-primary-content' : 'text-primary'} />
                        </div>
                        <span className="font-medium leading-tight">{model.details.parameter_size}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="text-right text-xs space-y-1">
                    <div className={`flex items-center gap-2 justify-end ${
                      selectedModel?.name === model.name 
                        ? 'text-primary-content/90' 
                        : 'text-base-content/80'
                    }`}>
                      <span className="font-medium leading-tight">{formatSize(model.size)}</span>
                      <div className={`p-0.5 rounded ${
                        selectedModel?.name === model.name
                          ? 'bg-primary-content/20'
                          : 'bg-secondary/10 dark:bg-secondary/20'
                      }`}>
                        <HardDrive size={12} className={selectedModel?.name === model.name ? 'text-primary-content' : 'text-secondary'} />
                      </div>
                    </div>
                    <div className={`flex items-center gap-2 justify-end ${
                      selectedModel?.name === model.name 
                        ? 'text-primary-content/80' 
                        : 'text-base-content/70'
                    }`}>
                      <span className="text-[11px] leading-tight">{formatDate(model.modified_at)}</span>
                      <div className={`p-0.5 rounded ${
                        selectedModel?.name === model.name
                          ? 'bg-primary-content/20'
                          : 'bg-accent/10 dark:bg-accent/20'
                      }`}>
                        <Calendar size={10} className={selectedModel?.name === model.name ? 'text-primary-content' : 'text-accent'} />
                      </div>
                    </div>
                  </div>
                </div>
                
                {model.details?.family && (
                  <div className="flex gap-2 mt-3">
                    <div className={`badge badge-outline badge-sm font-medium transition-all duration-200 ${
                      selectedModel?.name === model.name 
                        ? 'border-primary-content/50 text-primary-content bg-primary-content/10' 
                        : 'border-primary/40 text-primary bg-primary/5 hover:bg-primary/10'
                    }`}>
                      {model.details.family}
                    </div>
                    {model.details?.quantization_level && (
                      <div className={`badge badge-outline badge-sm font-medium transition-all duration-200 ${
                        selectedModel?.name === model.name 
                          ? 'border-primary-content/50 text-primary-content bg-primary-content/10' 
                          : 'border-secondary/40 text-secondary bg-secondary/5 hover:bg-secondary/10'
                      }`}>
                        {model.details.quantization_level}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        
        <div className="card-actions justify-end pt-4">
          <button 
            className="btn btn-outline btn-sm shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105" 
            onClick={() => loadModels(true)}
            disabled={loading || refreshing}
          >
            {refreshing ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                刷新中...
              </>
            ) : (
              '刷新列表'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModelList;
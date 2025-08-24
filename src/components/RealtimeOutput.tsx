import React from 'react';

interface RealtimeOutputProps {
  text: string;
  running: boolean;
  currentToken: string;
  onClear?: () => void;
}

const RealtimeOutput: React.FC<RealtimeOutputProps> = ({ text, running, currentToken, onClear }) => {
  return (
    <div className="card h-full bg-base-100 border border-base-300 dark:border-base-600 shadow-card hover:shadow-card-hover transition-all duration-300">
      <div className="card-body h-full flex flex-col gap-3">
        <h2 className="card-title text-base-content flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${running ? 'bg-primary animate-pulse' : 'bg-base-content/40'}`}></div>
          <span className="text-xl font-bold">实时输出</span>
          {onClear && (
            <button className="btn btn-ghost btn-xs ml-auto" onClick={onClear}>清空</button>
          )}
        </h2>

        <div className="flex items-center justify-between">
          <span className="text-sm text-base-content/70">当前Token</span>
          <span className={`text-xs font-medium px-2 py-1 rounded ${currentToken ? 'text-primary bg-primary/10 dark:bg-primary/20' : 'text-base-content/60 bg-base-300/40 dark:bg-base-200/30'}`}>{currentToken || '—'}</span>
        </div>

        <div className="flex-1 min-h-0">
          <div className="bg-base-200/60 dark:bg-base-300/40 border border-base-300/60 dark:border-base-600/60 rounded-lg h-full overflow-y-auto shadow-inner backdrop-blur-sm">
            <pre className="text-sm whitespace-pre-wrap break-words px-4 py-3 text-base-content/80 dark:text-base-content/70 leading-relaxed">
              {text || '等待开始...'}
              {running && <span className="animate-pulse text-primary font-bold ml-1">|</span>}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RealtimeOutput;



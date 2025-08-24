import axios from 'axios';

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
  details?: {
    parent_model?: string;
    format?: string;
    family?: string;
    families?: string[];
    parameter_size?: string;
    quantization_level?: string;
  };
}

export interface BenchmarkResult {
  model: string;
  prompt: string;
  totalTokens: number;
  totalTime: number; // 总时间（毫秒）
  tokensPerSecond: number;
  firstResponseTime?: number; // 首次响应时间（毫秒）- 热启动
  coldStartTime?: number; // 冷启动时间（毫秒）- 模型切换或初始加载
  isColdStart: boolean; // 是否为冷启动
  timestamp: number;
  responseText: string;
}

export interface StreamResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  prompt_eval_duration?: number;
  eval_count?: number;
  eval_duration?: number;
}

class OllamaService {
  private baseURL: string;
  private lastUsedModel: string = ''; // 记录上次使用的模型

  constructor(baseURL: string = 'http://localhost:11434') {
    this.baseURL = baseURL;
  }

  // 获取已安装的模型列表
  async getModels(): Promise<OllamaModel[]> {
    try {
      const response = await axios.get(`${this.baseURL}/api/tags`);
      return response.data.models || [];
    } catch (error) {
      console.error('获取模型列表失败:', error);
      throw new Error('无法连接到Ollama服务，请确保Ollama正在运行');
    }
  }

  // 检查Ollama服务是否可用
  async checkHealth(): Promise<boolean> {
    try {
      await axios.get(`${this.baseURL}/`);
      return true;
    } catch (error) {
      return false;
    }
  }

  // 简单的token计数函数（估算）
  private estimateTokenCount(text: string): number {
    // 简单估算：中文字符数 + 英文单词数
    const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const englishWords = (text.match(/[a-zA-Z]+/g) || []).length;
    const otherChars = text.length - chineseChars - text.replace(/[a-zA-Z]/g, '').length;
    
    // 中文字符通常为1个token，英文单词平均约1.3个token
    return Math.max(1, Math.ceil(chineseChars + englishWords * 1.3 + otherChars * 0.5));
  }

  // 测试模型性能
  async benchmarkModel(
    modelName: string,
    prompt: string,
    onProgress?: (token: string, isFirst: boolean, isColdStart: boolean) => void
  ): Promise<BenchmarkResult> {
    const startTime = Date.now();
    let firstTokenTime: number | undefined;
    let totalTokens = 0;
    let responseText = '';
    
    // 检查是否为冷启动（模型与上次不同）
    const isColdStart = this.lastUsedModel !== modelName;
    this.lastUsedModel = modelName;

    try {
      const response = await fetch(`${this.baseURL}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: modelName,
          prompt: prompt,
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('无法读取响应流');
      }

      let isFirstToken = true;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(line => line.trim());

        for (const line of lines) {
          try {
            const data: StreamResponse = JSON.parse(line);
            
            if (data.response) {
              responseText += data.response;
              // 使用更准确的token计数
              const tokenIncrement = this.estimateTokenCount(data.response);
              totalTokens += tokenIncrement;
              
              if (isFirstToken) {
                firstTokenTime = Date.now() - startTime;
                isFirstToken = false;
              }
              
              // 传递token增量、是否是第一个token和是否冷启动
              for (let i = 0; i < tokenIncrement; i++) {
                onProgress?.(data.response, i === 0 && isFirstToken, isColdStart);
              }
            }

            if (data.done) {
              const totalTime = Date.now() - startTime;
              const tokensPerSecond = totalTokens / (totalTime / 1000);

              return {
                model: modelName,
                prompt: prompt,
                totalTokens,
                totalTime,
                tokensPerSecond,
                firstResponseTime: isColdStart ? undefined : firstTokenTime,
                coldStartTime: isColdStart ? firstTokenTime : undefined,
                isColdStart,
                timestamp: Date.now(),
                responseText,
              };
            }
          } catch (e) {
            // 忽略JSON解析错误，继续处理下一行
            continue;
          }
        }
      }

      throw new Error('流意外结束');
    } catch (error) {
      console.error('基准测试失败:', error);
      throw error;
    }
  }

  // 预设的测试提示词
  getTestPrompts(): string[] {
    return [
      '请写一个简短的Python函数来计算斐波那契数列',
      '解释什么是机器学习，并给出一个简单的例子',
      '描述一下如何制作一杯咖啡的步骤',
      '用中文写一首关于春天的短诗',
      '解释区块链技术的基本原理',
    ];
  }
}

export const ollamaService = new OllamaService();
export default OllamaService;
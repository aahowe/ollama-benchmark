# Ollama 性能基准测试工具

一个用于统计和可视化Ollama各个模型的输出速度性能的Web工具。

## 功能特性

- 🚀 **实时速度测试** - 测试不同Ollama模型的Token输出速度
- 📊 **可视化图表** - 使用Chart.js展示性能对比和趋势
- 🎨 **美观界面** - 基于DaisyUI和Tailwind CSS的现代化设计
- 🔄 **模型切换** - 轻松切换已下载的Ollama模型进行测试
- 📈 **性能统计** - 详细的首Token时间、平均速度等指标
- 💾 **结果保存** - 自动保存测试结果到本地存储
- 🌙 **主题切换** - 支持深色/浅色主题切换
- 🏆 **速度排行榜** - 以横向柱状图直观对比不同模型的平均速度
## 截图预览

<p align="center">
  <img src="./assets/index.png" alt="应用截图" style="max-width: 100%; border-radius: 12px; box-shadow: 0 2px 16px rgba(0,0,0,0.12);" />
</p>


## 安装和运行

### 前置要求

1. **Node.js** (版本 16 或更高)
2. **Ollama** 必须已安装并运行
   ```bash
   # 安装Ollama (如果尚未安装)
   curl -fsSL https://ollama.ai/install.sh | sh
   
   # 启动Ollama服务
   ollama serve
   
   # 下载一些模型进行测试
   ollama pull llama2
   ollama pull codellama
   ollama pull mistral
   ```

### 安装和启动

1. **安装依赖**
   ```bash
   npm install
   ```

2. **启动开发服务器**
   ```bash
   npm run dev
   ```

3. **打开浏览器**
   访问显示的本地地址 (http://localhost:5173)

### 生产构建

```bash
npm run build
npm run preview
```

## 使用说明

1. **确保Ollama运行** - 应用会自动检测Ollama服务状态
2. **选择模型** - 从左侧列表中选择要测试的模型
3. **配置测试** - 选择预设提示词或输入自定义测试内容
4. **开始测试** - 点击"开始测试"按钮，实时查看输出过程
5. **查看结果** - 在图表区域查看详细的性能分析

## 技术栈

- **前端框架**: React 18 + TypeScript
- **构建工具**: Vite
- **UI框架**: Tailwind CSS + DaisyUI
- **图表库**: Chart.js + react-chartjs-2
- **HTTP客户端**: Axios + Fetch API
- **图标**: Lucide React

## 项目结构

```
src/
├── components/          # React组件
│   ├── ModelList.tsx      # 模型列表组件
│   ├── SpeedTest.tsx      # 速度测试组件
│   ├── RealtimeOutput.tsx # 实时输出组件
│   ├── SpeedRanking.tsx   # 速度排行榜
│   └── BenchmarkChart.tsx # 图表组件
├── services/           # 服务层
│   └── ollamaService.ts # Ollama API服务
├── App.tsx            # 主应用组件
├── main.tsx           # 应用入口
└── index.css          # 全局样式
```

## API说明

应用通过以下Ollama API端点进行交互：

- `GET /api/tags` - 获取已安装的模型列表
- `POST /api/generate` - 执行模型推理并获取流式响应

默认连接地址为 `http://localhost:11434`，这是Ollama的默认服务地址。应用在启动后会自动检测连接状态，右上角徽标显示“已连接/离线”。

## 性能指标

应用测量和显示以下性能指标：

- **平均速度** (tokens/秒) - 模型整体生成速度（排行榜按此排序）
- **首Token时间** (毫秒) - 从请求到第一个token的延迟（热启动场景）
- **冷启动平均时间** (毫秒) - 首次加载模型时的平均耗时
- **热启动平均时间** (毫秒) - 已加载模型下的平均首次响应耗时
- **瞬时速度** (tokens/秒) - 2秒滑动窗口的实时速度参考
- **总Token数量** - 生成的token总数
- **总用时** - 完整生成过程的时间

## 常见问题

**Q: 无法连接到Ollama服务**
A: 确保Ollama正在运行 (`ollama serve`) 并且没有被防火墙阻止

**Q: 没有显示任何模型**
A: 请先使用 `ollama pull <model-name>` 下载一些模型

**Q: 测试失败或超时**
A: 检查模型是否正确安装，或尝试使用更小的模型进行测试


## 贡献

欢迎提交Issue和Pull Request来改进这个工具！
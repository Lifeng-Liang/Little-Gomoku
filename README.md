# Gomoku AI (MCTS + WebAssembly) / 五子棋 AI (蒙特卡洛树搜索 + WebAssembly)

A high-performance Gomoku (Five in a Row) game powered by Monte Carlo Tree Search (MCTS) and optimized with WebAssembly.
一个基于蒙特卡洛树搜索（MCTS）并使用 WebAssembly 优化的高性能五子棋游戏。

## Features / 功能特性

- **MCTS Algorithm**: Advanced AI decision-making using Monte Carlo Tree Search.
  **MCTS 算法**：使用先进的蒙特卡洛树搜索进行 AI 决策。
- **WebAssembly Optimization**: Core search logic written in AssemblyScript and compiled to Wasm for near-native performance.
  **WebAssembly 优化**：核心搜索逻辑由 AssemblyScript 编写并编译为 Wasm，提供接近原生的执行性能。
- **Web Worker**: AI thinking process runs in a background thread to ensure smooth UI.
  **Web Worker**：AI 思考过程在后台线程运行，确保 UI 界面不卡顿。
- **Heuristic Evaluation**: Combined with pattern-based scoring to improve early-game strategy.
  **启发式评估**：结合棋型评分系统，显著提升 AI 开局策略。
- **Responsive UI**: Modern and clean board design with "Tian Yuan" and "Star Points" marked.
  **响应式 UI**：现代简洁的棋盘设计，标注了“天元”和“星位”。

## How to Run / 如何运行

### Prerequisites / 前置要求
- Node.js (for building Wasm) / Node.js (用于编译 Wasm)
- Python or any static file server / Python 或任何静态文件服务器

### Steps / 步骤

1. **Install dependencies / 安装依赖**:
   ```bash
   npm install
   ```

2. **Build Wasm / 编译 Wasm**:
   ```bash
   npm run asbuild
   ```

3. **Start Server / 启动服务器**:
   Using Python / 使用 Python:
   ```bash
   python -m http.server 8000
   ```
   Or using npm / 或使用 npm:
   ```bash
   npm start
   ```

4. **Play / 开始游戏**:
   Open `http://localhost:8000` in your browser.
   在浏览器中打开 `http://localhost:8000`。

## Project Structure / 项目结构

- `assembly/`: AssemblyScript source code (Wasm).
  `assembly/`：AssemblyScript 源代码 (Wasm)。
- `build/`: Compiled WebAssembly binaries.
  `build/`：编译后的 WebAssembly 二进制文件。
- `game.js`: Core game logic and Zobrist hashing.
  `game.js`：核心游戏逻辑与 Zobrist 哈希。
- `mcts.js`: JavaScript implementation of MCTS (Fallback).
  `mcts.js`：MCTS 的 JavaScript 实现（备选方案）。
- `worker.js`: Background worker for AI calculation.
  `worker.js`：用于 AI 计算的后台 Worker。
- `main.js`: UI rendering and event handling.
  `main.js`：UI 渲染与事件处理。

## License / 许可

ISC License

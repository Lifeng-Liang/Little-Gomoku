const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const resetBtn = document.getElementById('reset-btn');
const aiFirstBtn = document.getElementById('ai-first-btn');
const iterationsInput = document.getElementById('iterations');

const CELL_SIZE = canvas.width / BOARD_SIZE;
const PADDING = CELL_SIZE / 2;

let game = new GomokuGame();
let isAiThinking = false;
let aiWorker = null;

let startTime = 0;

function initWorker() {
    if (window.Worker) {
        aiWorker = new Worker('worker.js');
        aiWorker.onmessage = function(e) {
            const { move } = e.data;
            const endTime = Date.now();
            console.log(`AI thought for ${(endTime - startTime) / 1000}s`);
            
            if (move) {
                game.makeMove(move.row, move.col);
                drawBoard();
                updateStatus();
            }
            isAiThinking = false;
        };
    }
}

initWorker();

function drawBoard() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    for (let i = 0; i < BOARD_SIZE; i++) {
        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(PADDING + i * CELL_SIZE, PADDING);
        ctx.lineTo(PADDING + i * CELL_SIZE, canvas.height - PADDING);
        ctx.stroke();

        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(PADDING, PADDING + i * CELL_SIZE);
        ctx.lineTo(canvas.width - PADDING, PADDING + i * CELL_SIZE);
        ctx.stroke();
    }

    // Draw star points (Tian Yuan and others)
    const starPoints = [
        [7, 7],   // Center (Tian Yuan)
        [3, 3], [3, 11], [11, 3], [11, 11] // Corners
    ];
    
    ctx.fillStyle = '#000';
    for (const [r, c] of starPoints) {
        ctx.beginPath();
        ctx.arc(PADDING + c * CELL_SIZE, PADDING + r * CELL_SIZE, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw pieces
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (game.board[r][c] !== EMPTY) {
                drawPiece(r, c, game.board[r][c]);
            }
        }
    }

    // Highlight last move
    if (game.lastMove) {
        ctx.strokeStyle = 'red';
        ctx.lineWidth = 2;
        ctx.strokeRect(
            PADDING + game.lastMove.col * CELL_SIZE - 5,
            PADDING + game.lastMove.row * CELL_SIZE - 5,
            10, 10
        );
    }
}

function drawPiece(row, col, color) {
    const x = PADDING + col * CELL_SIZE;
    const y = PADDING + row * CELL_SIZE;
    const radius = CELL_SIZE * 0.4;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    
    const gradient = ctx.createRadialGradient(x - radius/3, y - radius/3, radius/10, x, y, radius);
    if (color === BLACK) {
        gradient.addColorStop(0, '#666');
        gradient.addColorStop(1, '#000');
    } else {
        gradient.addColorStop(0, '#fff');
        gradient.addColorStop(1, '#ccc');
    }
    
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.closePath();
}

async function aiMove() {
    if (!aiWorker) {
        // Fallback if worker fails
        isAiThinking = true;
        statusEl.textContent = 'AI 正在思考...';
        await new Promise(resolve => setTimeout(resolve, 50));
        const iterations = parseInt(iterationsInput.value) || 5000;
        const mcts = new MCTS(iterations);
        const move = mcts.search(game);
        if (move) {
            game.makeMove(move.row, move.col);
            drawBoard();
            updateStatus();
        }
        isAiThinking = false;
        return;
    }

    isAiThinking = true;
    statusEl.textContent = 'AI 正在思考...';
    
    startTime = Date.now();
    const iterations = parseInt(iterationsInput.value) || 5000;
    aiWorker.postMessage({
        board: game.board,
        currentPlayer: game.currentPlayer,
        lastMove: game.lastMove,
        iterations: iterations
    });
}

async function handleMove(row, col) {
    if (game.gameOver || isAiThinking || game.currentPlayer !== BLACK) return;

    if (game.makeMove(row, col)) {
        drawBoard();
        updateStatus();

        if (!game.gameOver) {
            await aiMove();
        }
    }
}

function updateStatus() {
    if (game.gameOver) {
        if (game.winner === BLACK) {
            statusEl.textContent = '游戏结束: 你赢了！';
            statusEl.style.color = 'green';
        } else if (game.winner === WHITE) {
            statusEl.textContent = '游戏结束: AI 赢了！';
            statusEl.style.color = 'red';
        } else {
            statusEl.textContent = '游戏结束: 平局';
            statusEl.style.color = 'orange';
        }
    } else {
        statusEl.textContent = game.currentPlayer === BLACK ? '轮到你了' : 'AI 正在思考...';
        statusEl.style.color = '#555';
    }
}

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const col = Math.round((x - PADDING) / CELL_SIZE);
    const row = Math.round((y - PADDING) / CELL_SIZE);

    if (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE) {
        handleMove(row, col);
    }
});

resetBtn.addEventListener('click', () => {
    game.reset();
    drawBoard();
    updateStatus();
    isAiThinking = false;
});

aiFirstBtn.addEventListener('click', async () => {
    if (game.board.flat().every(cell => cell === EMPTY) && !isAiThinking) {
        // AI plays as WHITE but goes first (or we can let it play as BLACK)
        // For simplicity, let's keep AI as WHITE and just trigger its move.
        // But the game logic says current player is BLACK.
        // So we need to set current player to WHITE first if AI goes first.
        game.currentPlayer = WHITE;
        await aiMove();
    }
});

// Initial draw
drawBoard();
updateStatus();

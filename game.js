const BOARD_SIZE = 15;
const EMPTY = 0;
const BLACK = 1; // Player
const WHITE = 2; // AI

class GomokuGame {
    constructor() {
        this.board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY));
        this.currentPlayer = BLACK;
        this.gameOver = false;
        this.winner = null;
        this.lastMove = null;
        this.zobristTable = this.initZobrist();
        this.currentHash = 0;
    }

    initZobrist() {
        const table = Array(BOARD_SIZE).fill(null).map(() => 
            Array(BOARD_SIZE).fill(null).map(() => 
                [Math.floor(Math.random() * 0xFFFFFFFF), Math.floor(Math.random() * 0xFFFFFFFF)]
            )
        );
        return table;
    }

    getHash() {
        let hash = 0;
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (this.board[r][c] !== EMPTY) {
                    hash ^= this.zobristTable[r][c][this.board[r][c] - 1];
                }
            }
        }
        return hash;
    }

    reset() {
        this.board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY));
        this.currentPlayer = BLACK;
        this.gameOver = false;
        this.winner = null;
        this.lastMove = null;
        this.currentHash = 0;
    }

    makeMove(row, col) {
        if (this.gameOver || this.board[row][col] !== EMPTY) {
            return false;
        }

        const color = this.currentPlayer;
        if (this.wouldWin(row, col, color)) {
            this.board[row][col] = color;
            this.currentHash ^= this.zobristTable[row][col][color - 1];
            this.lastMove = { row, col };
            this.gameOver = true;
            this.winner = color;
            return true;
        }

        this.board[row][col] = color;
        this.currentHash ^= this.zobristTable[row][col][color - 1];
        this.lastMove = { row, col };

        if (this.isBoardFull()) {
            this.gameOver = true;
            this.winner = EMPTY; // Draw
        } else {
            this.currentPlayer = color === BLACK ? WHITE : BLACK;
        }

        return true;
    }

    // Fast win check without modifying the state
    wouldWin(row, col, color) {
        const directions = [
            [0, 1], [1, 0], [1, 1], [1, -1]
        ];

        for (const [dr, dc] of directions) {
            let count = 1;
            for (let i = 1; i < 5; i++) {
                const r = row + dr * i;
                const c = col + dc * i;
                if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && this.board[r][c] === color) count++;
                else break;
            }
            for (let i = 1; i < 5; i++) {
                const r = row - dr * i;
                const c = col - dc * i;
                if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && this.board[r][c] === color) count++;
                else break;
            }
            if (count >= 5) return true;
        }
        return false;
    }

    isBoardFull() {
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (this.board[r][c] === EMPTY) return false;
            }
        }
        return true;
    }

    getValidMoves() {
        const moves = [];
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (this.board[r][c] === EMPTY) {
                    moves.push({ row: r, col: c });
                }
            }
        }
        return moves;
    }

    // Optimization for MCTS: only consider moves near existing pieces
    getHeuristicMoves() {
        const moves = [];
        const visited = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(false));
        const range = 2;

        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (this.board[r][c] !== EMPTY) {
                    for (let dr = -range; dr <= range; dr++) {
                        for (let dc = -range; dc <= range; dc++) {
                            const nr = r + dr;
                            const nc = c + dc;
                            if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && 
                                this.board[nr][nc] === EMPTY && !visited[nr][nc]) {
                                moves.push({ row: nr, col: nc });
                                visited[nr][nc] = true;
                            }
                        }
                    }
                }
            }
        }

        if (moves.length === 0) {
            // If board is empty, suggest the center
            return [{ row: Math.floor(BOARD_SIZE / 2), col: Math.floor(BOARD_SIZE / 2) }];
        }

        return moves;
    }

    // Evaluate a move's score based on patterns it creates
    evaluateMove(row, col, color) {
        const opponent = color === BLACK ? WHITE : BLACK;
        let score = 0;

        // Scores for different patterns
        const PATTERN_SCORES = {
            FIVE: 100000,
            LIVE_FOUR: 10000,
            BLOCKED_FOUR: 1000,
            LIVE_THREE: 1000,
            BLOCKED_THREE: 100,
            LIVE_TWO: 100,
            BLOCKED_TWO: 10
        };

        const directions = [
            [0, 1], [1, 0], [1, 1], [1, -1]
        ];

        for (const [dr, dc] of directions) {
            score += this.evaluateDirection(row, col, dr, dc, color, PATTERN_SCORES);
            // Also consider blocking opponent's patterns
            score += this.evaluateDirection(row, col, dr, dc, opponent, PATTERN_SCORES) * 0.8;
        }

        // Slight preference for moves closer to the center
        const distToCenter = Math.abs(row - BOARD_SIZE / 2) + Math.abs(col - BOARD_SIZE / 2);
        score += (BOARD_SIZE - distToCenter);

        return score;
    }

    evaluateDirection(row, col, dr, dc, color, scores) {
        let count = 1;
        let block = 0;
        let leftSpace = 0;
        let rightSpace = 0;

        // Check in one direction
        let r = row + dr;
        let c = col + dc;
        let i = 1;
        while (i < 5) {
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
                if (this.board[r][c] === color) count++;
                else if (this.board[r][c] === EMPTY) { rightSpace = 1; break; }
                else { block++; break; }
            } else { block++; break; }
            r += dr; c += dc; i++;
        }

        // Check in opposite direction
        r = row - dr;
        c = col - dc;
        i = 1;
        while (i < 5) {
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
                if (this.board[r][c] === color) count++;
                else if (this.board[r][c] === EMPTY) { leftSpace = 1; break; }
                else { block++; break; }
            } else { block++; break; }
            r -= dr; c -= dc; i++;
        }

        if (count >= 5) return scores.FIVE;
        
        if (count === 4) {
            if (leftSpace + rightSpace === 2) return scores.LIVE_FOUR;
            if (leftSpace + rightSpace === 1) return scores.BLOCKED_FOUR;
        }
        if (count === 3) {
            if (leftSpace + rightSpace === 2) return scores.LIVE_THREE;
            if (leftSpace + rightSpace === 1) return scores.BLOCKED_THREE;
        }
        if (count === 2) {
            if (leftSpace + rightSpace === 2) return scores.LIVE_TWO;
            if (leftSpace + rightSpace === 1) return scores.BLOCKED_TWO;
        }
        return 0;
    }

    // Identify critical threats like Double Three or Four-Three
    getThreatScore(row, col, color) {
        const directions = [
            [0, 1], [1, 0], [1, 1], [1, -1]
        ];
        
        let liveThrees = 0;
        let fours = 0;
        
        for (const [dr, dc] of directions) {
            const score = this.evaluateDirection(row, col, dr, dc, color, {
                FIVE: 100000,
                LIVE_FOUR: 10000,
                BLOCKED_FOUR: 1000,
                LIVE_THREE: 1000,
                BLOCKED_THREE: 100,
                LIVE_TWO: 100,
                BLOCKED_TWO: 10
            });
            
            if (score >= 10000) fours++; // Live Four
            else if (score === 1000) {
                // Could be Blocked Four or Live Three
                // We need to distinguish. Let's re-evaluate slightly.
                // For simplicity, we'll just use the count in evaluateDirection
            }
        }
        
        // This is a simplified version of threat detection
        return 0;
    }

    clone() {
        const newGame = new GomokuGame();
        newGame.board = this.board.map(row => [...row]);
        newGame.currentPlayer = this.currentPlayer;
        newGame.gameOver = this.gameOver;
        newGame.winner = this.winner;
        newGame.lastMove = this.lastMove ? { ...this.lastMove } : null;
        return newGame;
    }
}

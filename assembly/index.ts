const BOARD_SIZE: i32 = 15;
const EMPTY: i32 = 0;
const BLACK: i32 = 1;
const WHITE: i32 = 2;

// Use flat arrays for boards
let board = new Int32Array(BOARD_SIZE * BOARD_SIZE);
let simulateBoard = new Int32Array(BOARD_SIZE * BOARD_SIZE);
let currentPlayer: i32 = BLACK;
let gameOver: i32 = 0;
let winner: i32 = 0;

export function initGame(): void {
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
        board[i] = EMPTY;
    }
    currentPlayer = BLACK;
    gameOver = 0;
    winner = 0;
}

export function setBoardCell(r: i32, c: i32, val: i32): void {
    board[r * BOARD_SIZE + c] = val;
}

export function getBoardCell(r: i32, c: i32): i32 {
    return board[r * BOARD_SIZE + c];
}

// Check if a move wins
function wouldWin(b: Int32Array, row: i32, col: i32, color: i32): bool {
    const directions: i32[] = [
        0, 1,  1, 0,  1, 1,  1, -1
    ];

    for (let d = 0; d < 8; d += 2) {
        let dr = directions[d];
        let dc = directions[d+1];
        let count = 1;

        // One direction
        for (let i = 1; i < 5; i++) {
            let r = row + dr * i;
            let c = col + dc * i;
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && b[r * BOARD_SIZE + c] == color) {
                count++;
            } else {
                break;
            }
        }

        // Opposite direction
        for (let i = 1; i < 5; i++) {
            let r = row - dr * i;
            let c = col - dc * i;
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && b[r * BOARD_SIZE + c] == color) {
                count++;
            } else {
                break;
            }
        }

        if (count >= 5) return true;
    }
    return false;
}

// Simple heuristic evaluation for rollout
function evaluateMove(b: Int32Array, row: i32, col: i32, color: i32): i32 {
    let score = 0;
    const directions: i32[] = [
        0, 1,  1, 0,  1, 1,  1, -1
    ];

    for (let d = 0; d < 8; d += 2) {
        let dr = directions[d];
        let dc = directions[d+1];
        
        let count = 1;
        let block = 0;

        for (let i = 1; i < 5; i++) {
            let r = row + dr * i;
            let c = col + dc * i;
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
                if (b[r * BOARD_SIZE + c] == color) count++;
                else if (b[r * BOARD_SIZE + c] == EMPTY) break;
                else { block++; break; }
            } else { block++; break; }
        }
        for (let i = 1; i < 5; i++) {
            let r = row - dr * i;
            let c = col - dc * i;
            if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
                if (b[r * BOARD_SIZE + c] == color) count++;
                else if (b[r * BOARD_SIZE + c] == EMPTY) break;
                else { block++; break; }
            } else { block++; break; }
        }

        if (count >= 5) score += 100000;
        else if (count == 4) score += (block == 0 ? 10000 : 1000);
        else if (count == 3) score += (block == 0 ? 1000 : 100);
        else if (count == 2) score += (block == 0 ? 100 : 10);
    }
    
    let drCenter = row - 7;
    let dcCenter = col - 7;
    score += (15 - (drCenter * drCenter + dcCenter * dcCenter));
    
    return score;
}

// Fast rollout
function simulate(aiColor: i32): i32 {
    simulateBoard.set(board);
    let tempCurrentPlayer = aiColor == WHITE ? BLACK : WHITE; // Current player after initial move
    let moves = 0;
    const maxMoves = 40;

    while (moves < maxMoves) {
        let bestRow = -1;
        let bestCol = -1;
        let maxScore = -1;

        for (let i = 0; i < 15; i++) {
            let r = i32(Math.floor(Math.random() * BOARD_SIZE));
            let c = i32(Math.floor(Math.random() * BOARD_SIZE));
            if (simulateBoard[r * BOARD_SIZE + c] == EMPTY) {
                let s = evaluateMove(simulateBoard, r, c, tempCurrentPlayer);
                if (s > maxScore) {
                    maxScore = s;
                    bestRow = r;
                    bestCol = c;
                }
            }
        }

        if (bestRow == -1) break;

        if (wouldWin(simulateBoard, bestRow, bestCol, tempCurrentPlayer)) {
            return tempCurrentPlayer;
        }

        simulateBoard[bestRow * BOARD_SIZE + bestCol] = tempCurrentPlayer;
        tempCurrentPlayer = tempCurrentPlayer == BLACK ? WHITE : BLACK;
        moves++;
    }
    return EMPTY;
}

export function searchBestMove(iterations: i32, aiColor: i32): i32 {
    let validMoves: i32[] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r * BOARD_SIZE + c] == EMPTY) {
                let near = false;
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        let nr = r + dr;
                        let nc = c + dc;
                        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr * BOARD_SIZE + nc] != EMPTY) {
                            near = true;
                            break;
                        }
                    }
                    if (near) break;
                }
                if (near) validMoves.push(r * BOARD_SIZE + c);
            }
        }
    }

    if (validMoves.length == 0) return 7 * BOARD_SIZE + 7;

    let moveVisits = new Int32Array(validMoves.length);
    let moveWins = new Float64Array(validMoves.length);

    for (let i = 1; i <= iterations; i++) {
        let bestIdx = 0;
        let bestUCB1 = -1.0e18;
        
        for (let j = 0; j < validMoves.length; j++) {
            let ucb1: f64;
            if (moveVisits[j] == 0) {
                ucb1 = 1.0e15 + Math.random();
            } else {
                ucb1 = (moveWins[j] / f64(moveVisits[j])) + 1.41 * Math.sqrt(Math.log(f64(i)) / f64(moveVisits[j]));
            }
            if (ucb1 > bestUCB1) {
                bestUCB1 = ucb1;
                bestIdx = j;
            }
        }

        let r = validMoves[bestIdx] / BOARD_SIZE;
        let c = validMoves[bestIdx] % BOARD_SIZE;
        
        board[r * BOARD_SIZE + c] = aiColor;
        let result: i32;
        if (wouldWin(board, r, c, aiColor)) {
            result = aiColor;
        } else {
            result = simulate(aiColor);
        }
        board[r * BOARD_SIZE + c] = EMPTY;

        moveVisits[bestIdx]++;
        if (result == aiColor) moveWins[bestIdx] += 1.0;
        else if (result == EMPTY) moveWins[bestIdx] += 0.5;
    }

    let maxVisits = -1;
    let bestMove = validMoves[0];
    for (let j = 0; j < validMoves.length; j++) {
        if (moveVisits[j] > maxVisits) {
            maxVisits = moveVisits[j];
            bestMove = validMoves[j];
        }
    }

    return bestMove;
}

class MCTSNode {
    constructor(game, parent = null, move = null) {
        this.game = game;
        this.parent = parent;
        this.move = move;
        this.children = [];
        this.wins = 0;
        this.visits = 0;
        
        // Get heuristic moves and their scores
        const moves = game.getHeuristicMoves();
        const currentPlayer = game.currentPlayer;
        this.untriedMoves = moves.map(m => ({
            ...m,
            score: game.evaluateMove(m.row, m.col, currentPlayer)
        })).sort((a, b) => b.score - a.score); // Sort by score descending
    }

    get ucb1() {
        if (this.visits === 0) return Infinity;
        const explorationConstant = Math.sqrt(2);
        
        // Basic UCB1
        const exploitation = this.wins / this.visits;
        const exploration = explorationConstant * Math.sqrt(Math.log(this.parent.visits) / this.visits);
        
        // Progressive Bias: add heuristic score that decays as visits increase
        // This helps guide the search in the early stages of node exploration
        const moveScore = this.parent ? this.game.evaluateMove(this.move.row, this.move.col, this.parent.game.currentPlayer) : 0;
        const bias = moveScore / (this.visits + 1);
        
        return exploitation + exploration + bias / 1000; // Normalize bias
    }

    isTerminal() {
        return this.game.gameOver;
    }

    isFullyExpanded() {
        return this.untriedMoves.length === 0;
    }
}

class MCTS {
    constructor(iterations = 1000) {
        this.iterations = iterations;
        this.transpositionTable = new Map();
    }

    search(game) {
        this.transpositionTable.clear();
        const rootHash = game.getHash();
        const root = new MCTSNode(game.clone());
        this.transpositionTable.set(rootHash, root);

        for (let i = 0; i < this.iterations; i++) {
            let node = root;

            // 1. Selection
            while (node.isFullyExpanded() && node.children.length > 0) {
                node = this.selectChild(node);
            }

            // 2. Expansion
            if (!node.isTerminal() && node.untriedMoves.length > 0) {
                const expandedNode = this.expand(node);
                const hash = expandedNode.game.getHash();
                
                // If this state was already seen, point to existing node
                if (this.transpositionTable.has(hash)) {
                    const existingNode = this.transpositionTable.get(hash);
                    // Update current node's children to point to existing node
                    node.children[node.children.length - 1] = existingNode;
                    node = existingNode;
                } else {
                    this.transpositionTable.set(hash, expandedNode);
                    node = expandedNode;
                }
            }

            // 3. Simulation
            const winner = this.simulate(node.game);

            // 4. Backpropagation
            this.backpropagate(node, winner);
        }

        return this.bestMove(root);
    }

    selectChild(node) {
        let bestChild = null;
        let bestUCB1 = -Infinity;

        for (const child of node.children) {
            const val = child.ucb1;
            if (val > bestUCB1) {
                bestUCB1 = val;
                bestChild = child;
            }
        }
        return bestChild;
    }

    expand(node) {
        // Since untriedMoves are sorted by score, we take the best one
        // or occasionally a random one to maintain some exploration
        let move;
        if (Math.random() < 0.9) {
            move = node.untriedMoves.shift();
        } else {
            const index = Math.floor(Math.random() * node.untriedMoves.length);
            move = node.untriedMoves.splice(index, 1)[0];
        }
        
        const nextGame = node.game.clone();
        nextGame.makeMove(move.row, move.col);
        
        const childNode = new MCTSNode(nextGame, node, move);
        node.children.push(childNode);
        return childNode;
    }

    simulate(game) {
        let tempGame = game.clone();
        let depth = 0;
        const maxDepth = 50; // Limit depth to prevent long rollouts

        while (!tempGame.gameOver && depth < maxDepth) {
            const moves = tempGame.getHeuristicMoves();
            const color = tempGame.currentPlayer;
            const opponent = color === BLACK ? WHITE : BLACK;
            
            let bestMove = null;
            // 1. Immediate win check
            for (const move of moves) {
                if (tempGame.wouldWin(move.row, move.col, color)) {
                    bestMove = move;
                    break;
                }
            }

            if (!bestMove) {
                // 2. Immediate block check
                for (const move of moves) {
                    if (tempGame.wouldWin(move.row, move.col, opponent)) {
                        bestMove = move;
                        break;
                    }
                }
            }

            if (!bestMove) {
                // 3. Heuristic selection: pick from top 3 moves
                const scoredMoves = moves.map(m => ({
                    ...m,
                    score: tempGame.evaluateMove(m.row, m.col, color)
                })).sort((a, b) => b.score - a.score);

                const topCount = Math.min(3, scoredMoves.length);
                bestMove = scoredMoves[Math.floor(Math.random() * topCount)];
            }

            tempGame.makeMove(bestMove.row, bestMove.col);
            depth++;
        }

        if (!tempGame.gameOver) {
            // If max depth reached, evaluate board
            // This is a simple fallback
            return EMPTY;
        }

        return tempGame.winner;
    }

    backpropagate(node, winner) {
        let curr = node;
        while (curr !== null) {
            curr.visits++;
            // If the player who just moved to reach this state is the winner
            // In Gomoku, the player who just moved is the one who 'made' this node's move.
            // But we need to be careful: the root node has no move.
            if (winner === EMPTY) {
                curr.wins += 0.5;
            } else {
                // Get the player who moved to reach this state
                // If it's the winner, it's a win.
                // We can use the parent's currentPlayer to know who moved.
                const movedPlayer = curr.parent ? curr.parent.game.currentPlayer : null;
                if (movedPlayer === winner) {
                    curr.wins += 1;
                }
            }
            curr = curr.parent;
        }
    }

    bestMove(root) {
        let bestChild = null;
        let maxVisits = -1;

        for (const child of root.children) {
            if (child.visits > maxVisits) {
                maxVisits = child.visits;
                bestChild = child;
            }
        }

        return bestChild ? bestChild.move : null;
    }
}

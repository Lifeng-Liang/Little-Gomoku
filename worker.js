let wasmInstance = null;

async function initWasm() {
    if (wasmInstance) return;
    try {
        const response = await fetch('build/release.wasm');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const buffer = await response.arrayBuffer();
        // WebAssembly.instantiate requires an import object as the second argument if the module has imports
        // AssemblyScript modules usually have an 'env' import for abort and memory
        const importObject = {
            env: {
                abort: (msg, file, line, col) => console.error(`Abort called from Wasm: ${msg} at ${file}:${line}:${col}`),
                seed: () => Date.now()
            },
            index: {
                // AssemblyScript sometimes uses an 'index' namespace for top-level exports if configured
            }
        };
        const { instance } = await WebAssembly.instantiate(buffer, importObject);
        wasmInstance = instance.exports;
        console.log('Wasm loaded successfully');
    } catch (e) {
        console.error('Failed to load Wasm:', e);
    }
}

self.onmessage = async function(e) {
    const { board, currentPlayer, iterations } = e.data;
    
    console.log('Worker received task:', { currentPlayer, iterations });
    
    await initWasm();
    
    if (!wasmInstance) {
        console.error('Wasm instance not available');
        return;
    }

    try {
        // Initialize Wasm board state
        wasmInstance.initGame();
        let pieceCount = 0;
        for (let r = 0; r < 15; r++) {
            for (let c = 0; c < 15; c++) {
                if (board[r][c] !== 0) {
                    wasmInstance.setBoardCell(r, c, board[r][c]);
                    pieceCount++;
                }
            }
        }
        
        console.log(`Board synchronized, piece count: ${pieceCount}`);
        
        // AI color is the current player
        const aiColor = currentPlayer; 
        
        // Search best move using Wasm
        const wasmIterations = iterations; // Use iterations as requested
        console.log(`Starting Wasm search with ${wasmIterations} iterations for color ${aiColor}...`);
        
        const result = wasmInstance.searchBestMove(wasmIterations, aiColor);
        console.log('Wasm search completed, result:', result);
        
        const move = {
            row: Math.floor(result / 15),
            col: result % 15
        };
        
        self.postMessage({ move });
    } catch (err) {
        console.error('Error during Wasm search:', err);
    }
};

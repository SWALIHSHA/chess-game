
/* 
 * Neon Chess Engine & UI
 * Features: 
 * - Full move validation including Castling
 * - Minimax AI
 * - UI rendering with animations
 */

const PIECES = {
    w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
    b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};

const VALUES = {
    p: 10, n: 30, b: 30, r: 50, q: 90, k: 900
};

// Initial Board Setup: Rows 0-7. 
const INITIAL_BOARD = [
    ['br', 'bn', 'bb', 'bq', 'bk', 'bb', 'bn', 'br'],
    ['bp', 'bp', 'bp', 'bp', 'bp', 'bp', 'bp', 'bp'],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['wp', 'wp', 'wp', 'wp', 'wp', 'wp', 'wp', 'wp'],
    ['wr', 'wn', 'wb', 'wq', 'wk', 'wb', 'wn', 'wr']
];

class ChessGame {
    constructor() {
        this.reset();
    }

    reset() {
        this.board = JSON.parse(JSON.stringify(INITIAL_BOARD));
        this.turn = 'w';
        this.castling = {
            w: { k: true, q: true },
            b: { k: true, q: true }
        };
        this.gameStatus = 'active';
    }

    onBoard(r, c) {
        return r >= 0 && r < 8 && c >= 0 && c < 8;
    }

    switchTurn() {
        this.turn = this.turn === 'w' ? 'b' : 'w';
    }

    getMoves(r, c, board = this.board, checkCastling = true) {
        const piece = board[r][c];
        if (!piece) return [];
        const color = piece[0];
        const type = piece[1];
        const moves = [];

        const directions = {
            n: [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]],
            b: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
            r: [[-1, 0], [1, 0], [0, -1], [0, 1]],
            q: [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]],
            k: [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]
        };

        if (type === 'p') {
            const dir = color === 'w' ? -1 : 1;
            const startRow = color === 'w' ? 6 : 1;

            if (this.onBoard(r + dir, c) && board[r + dir][c] === '') {
                moves.push({ r: r + dir, c: c });
                if (r === startRow && this.onBoard(r + dir * 2, c) && board[r + dir * 2][c] === '') {
                    moves.push({ r: r + dir * 2, c: c });
                }
            }
            [[dir, -1], [dir, 1]].forEach(([dr, dc]) => {
                const tr = r + dr, tc = c + dc;
                if (this.onBoard(tr, tc)) {
                    const target = board[tr][tc];
                    if (target && target[0] !== color) {
                        moves.push({ r: tr, c: tc });
                    }
                }
            });
        }
        else if (type === 'k') {
            directions.k.forEach(([dr, dc]) => {
                const tr = r + dr, tc = c + dc;
                if (this.onBoard(tr, tc)) {
                    const target = board[tr][tc];
                    if (target === '' || target[0] !== color) moves.push({ r: tr, c: tc });
                }
            });

            if (checkCastling && board === this.board && !this.isKingInCheck(color)) {
                if (this.castling[color].k) {
                    const row = color === 'w' ? 7 : 0;
                    // Check if Rook is actually there
                    if (board[row][7] === color + 'r') {
                        if (board[row][5] === '' && board[row][6] === '') {
                            if (!this.isSquareAttacked(row, 5, color)) {
                                moves.push({ r: row, c: 6, castle: 'k' });
                            }
                        }
                    }
                }
                if (this.castling[color].q) {
                    const row = color === 'w' ? 7 : 0;
                    if (board[row][0] === color + 'r') {
                        if (board[row][3] === '' && board[row][2] === '' && board[row][1] === '') {
                            if (!this.isSquareAttacked(row, 3, color)) {
                                moves.push({ r: row, c: 2, castle: 'q' });
                            }
                        }
                    }
                }
            }
        }
        else {
            const dirs = directions[type];
            const isSlide = 'brq'.includes(type);

            for (let d of dirs) {
                let tr = r + d[0], tc = c + d[1];
                while (this.onBoard(tr, tc)) {
                    const target = board[tr][tc];
                    if (target === '') {
                        moves.push({ r: tr, c: tc });
                    } else {
                        if (target[0] !== color) moves.push({ r: tr, c: tc });
                        break;
                    }
                    if (!isSlide) break;
                    tr += d[0];
                    tc += d[1];
                }
            }
        }
        return moves;
    }

    isSquareAttacked(r, c, color) {
        return this.isSquareAttackedOnBoard(r, c, color, this.board);
    }

    getLegalMoves(r, c) {
        const moves = this.getMoves(r, c, this.board, true);
        const color = this.board[r][c][0];

        return moves.filter(m => {
            const tempBoard = JSON.parse(JSON.stringify(this.board));

            if (m.castle) {
                tempBoard[m.r][m.c] = tempBoard[r][c];
                tempBoard[r][c] = '';
                return !this.isKingInCheck(color, tempBoard);
            }

            tempBoard[m.r][m.c] = tempBoard[r][c];
            tempBoard[r][c] = '';

            return !this.isKingInCheck(color, tempBoard);
        });
    }

    getAllLegalMoves(color) {
        let allMoves = [];
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (this.board[r][c] && this.board[r][c][0] === color) {
                    const moves = this.getLegalMoves(r, c);
                    moves.forEach(m => allMoves.push({ from: { r, c }, to: m }));
                }
            }
        }
        return allMoves;
    }

    isKingInCheck(color, board = this.board) {
        let kr, kc;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (board[r][c] === color + 'k') {
                    kr = r; kc = c; break;
                }
            }
        }
        if (kr === undefined) return true;
        return this.isSquareAttackedOnBoard(kr, kc, color, board);
    }

    isSquareAttackedOnBoard(r, c, color, board) {
        const enemyColor = color === 'w' ? 'b' : 'w';

        const nDirs = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        for (let d of nDirs) {
            const tr = r + d[0], tc = c + d[1];
            if (this.onBoard(tr, tc)) {
                const p = board[tr][tc];
                if (p === enemyColor + 'n') return true;
            }
        }

        const rDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let d of rDirs) {
            let tr = r + d[0], tc = c + d[1];
            while (this.onBoard(tr, tc)) {
                const p = board[tr][tc];
                if (p !== '') {
                    if (p === enemyColor + 'r' || p === enemyColor + 'q') return true;
                    if (p === enemyColor + 'k' && Math.abs(tr - r) <= 1 && Math.abs(tc - c) <= 1) return true;
                    break;
                }
                tr += d[0]; tc += d[1];
            }
        }

        const bDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        for (let d of bDirs) {
            let tr = r + d[0], tc = c + d[1];
            while (this.onBoard(tr, tc)) {
                const p = board[tr][tc];
                if (p !== '') {
                    if (p === enemyColor + 'b' || p === enemyColor + 'q') return true;
                    if (p === enemyColor + 'k' && Math.abs(tr - r) <= 1 && Math.abs(tc - c) <= 1) return true;
                    break;
                }
                tr += d[0]; tc += d[1];
            }
        }

        const attackRow = color === 'w' ? r - 1 : r + 1;
        if (this.onBoard(attackRow, c - 1) && board[attackRow][c - 1] === enemyColor + 'p') return true;
        if (this.onBoard(attackRow, c + 1) && board[attackRow][c + 1] === enemyColor + 'p') return true;

        return false;
    }

    move(from, to, promotionType = 'q') {
        const piece = this.board[from.r][from.c];
        const target = this.board[to.r][to.c];

        if (to.castle) {
            this.board[to.r][to.c] = piece;
            this.board[from.r][from.c] = '';

            const row = to.r;
            if (to.castle === 'k') {
                const rook = this.board[row][7];
                this.board[row][5] = rook;
                this.board[row][7] = '';
            } else {
                const rook = this.board[row][0];
                this.board[row][3] = rook;
                this.board[row][0] = '';
            }
        } else {
            this.board[to.r][to.c] = piece;
            this.board[from.r][from.c] = '';
        }

        // Update Castling Rights
        if (piece[1] === 'k') {
            this.castling[piece[0]].k = false;
            this.castling[piece[0]].q = false;
        } else if (piece[1] === 'r') {
            if (from.c === 0) this.castling[piece[0]].q = false;
            if (from.c === 7) this.castling[piece[0]].k = false;
        }
        // If rook capture
        if (target && target[1] === 'r') {
            const opponent = target[0];
            if (to.r === 0) { // Black back rank
                if (to.c === 0) this.castling['b'].q = false;
                if (to.c === 7) this.castling['b'].k = false;
            }
            if (to.r === 7) { // White back rank
                if (to.c === 0) this.castling['w'].q = false;
                if (to.c === 7) this.castling['w'].k = false;
            }
        }

        if (piece[1] === 'p') {
            if ((piece[0] === 'w' && to.r === 0) || (piece[0] === 'b' && to.r === 7)) {
                this.board[to.r][to.c] = piece[0] + promotionType;
            }
        }

        this.switchTurn();
        this.checkStatus();
    }

    checkStatus() {
        const moves = this.getAllLegalMoves(this.turn);
        if (moves.length === 0) {
            if (this.isKingInCheck(this.turn)) {
                this.gameStatus = 'checkmate';
            } else {
                this.gameStatus = 'stalemate';
            }
        }
    }
}

class AI {
    constructor(game) {
        this.game = game;
    }

    makeMove(difficulty) {
        const depth = difficulty === '1' ? 1 : difficulty === '2' ? 2 : 3;
        const bestMove = this.minimaxRoot(depth, this.game.turn === 'w');
        return bestMove;
    }

    evaluate(board) {
        let score = 0;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = board[r][c];
                if (piece) {
                    const val = VALUES[piece[1]];
                    score += piece[0] === 'w' ? val : -val;
                }
            }
        }
        return score;
    }

    minimaxRoot(depth, isMaximizing) {
        const moves = this.game.getAllLegalMoves(isMaximizing ? 'w' : 'b');
        if (moves.length === 0) return null;

        let bestMove = null;
        let bestValue = isMaximizing ? -Infinity : Infinity;

        for (let move of moves) {
            const savedBoard = JSON.parse(JSON.stringify(this.game.board));
            const savedCastling = JSON.parse(JSON.stringify(this.game.castling));

            // Apply move (Logic duplication, but safe)
            const p = this.game.board[move.from.r][move.from.c];
            if (move.to.castle) {
                this.game.board[move.to.r][move.to.c] = p;
                this.game.board[move.from.r][move.from.c] = '';
                if (move.to.castle === 'k') {
                    this.game.board[move.to.r][5] = this.game.board[move.to.r][7];
                    this.game.board[move.to.r][7] = '';
                } else {
                    this.game.board[move.to.r][3] = this.game.board[move.to.r][0];
                    this.game.board[move.to.r][0] = '';
                }
            } else {
                this.game.board[move.to.r][move.to.c] = this.game.board[move.from.r][move.from.c];
                this.game.board[move.from.r][move.from.c] = '';
                if (p[1] === 'p' && (move.to.r === 0 || move.to.r === 7)) this.game.board[move.to.r][move.to.c] = p[0] + 'q';
            }

            const value = this.minimax(depth - 1, !isMaximizing, -Infinity, Infinity);

            this.game.board = savedBoard;
            this.game.castling = savedCastling;

            if (isMaximizing) {
                if (value > bestValue) {
                    bestValue = value;
                    bestMove = move;
                }
            } else {
                if (value < bestValue) {
                    bestValue = value;
                    bestMove = move;
                }
            }
        }
        return bestMove || moves[Math.floor(Math.random() * moves.length)];
    }

    minimax(depth, isMaximizing, alpha, beta) {
        if (depth === 0) return this.evaluate(this.game.board);

        const moves = this.game.getAllLegalMoves(isMaximizing ? 'w' : 'b');
        if (moves.length === 0) return isMaximizing ? -Infinity : Infinity;

        if (isMaximizing) {
            let maxEval = -Infinity;
            for (let move of moves) {
                const savedBoard = JSON.parse(JSON.stringify(this.game.board));
                const savedCastling = JSON.parse(JSON.stringify(this.game.castling));

                const p = this.game.board[move.from.r][move.from.c];
                if (move.to.castle) {
                    this.game.board[move.to.r][move.to.c] = p;
                    this.game.board[move.from.r][move.from.c] = '';
                    if (move.to.castle === 'k') {
                        this.game.board[move.to.r][5] = this.game.board[move.to.r][7];
                        this.game.board[move.to.r][7] = '';
                    } else {
                        this.game.board[move.to.r][3] = this.game.board[move.to.r][0];
                        this.game.board[move.to.r][0] = '';
                    }
                } else {
                    this.game.board[move.to.r][move.to.c] = this.game.board[move.from.r][move.from.c];
                    this.game.board[move.from.r][move.from.c] = '';
                    if (p[1] === 'p' && (move.to.r === 0 || move.to.r === 7)) this.game.board[move.to.r][move.to.c] = p[0] + 'q';
                }

                const ev = this.minimax(depth - 1, false, alpha, beta);
                this.game.board = savedBoard;
                this.game.castling = savedCastling;

                maxEval = Math.max(maxEval, ev);
                alpha = Math.max(alpha, ev);
                if (beta <= alpha) break;
            }
            return maxEval;
        } else {
            let minEval = Infinity;
            for (let move of moves) {
                const savedBoard = JSON.parse(JSON.stringify(this.game.board));
                const savedCastling = JSON.parse(JSON.stringify(this.game.castling));

                const p = this.game.board[move.from.r][move.from.c];
                if (move.to.castle) {
                    this.game.board[move.to.r][move.to.c] = p;
                    this.game.board[move.from.r][move.from.c] = '';
                    if (move.to.castle === 'k') {
                        this.game.board[move.to.r][5] = this.game.board[move.to.r][7];
                        this.game.board[move.to.r][7] = '';
                    } else {
                        this.game.board[move.to.r][3] = this.game.board[move.to.r][0];
                        this.game.board[move.to.r][0] = '';
                    }
                } else {
                    this.game.board[move.to.r][move.to.c] = this.game.board[move.from.r][move.from.c];
                    this.game.board[move.from.r][move.from.c] = '';
                    if (p[1] === 'p' && (move.to.r === 0 || move.to.r === 7)) this.game.board[move.to.r][move.to.c] = p[0] + 'q';
                }

                const ev = this.minimax(depth - 1, true, alpha, beta);
                this.game.board = savedBoard;
                this.game.castling = savedCastling;

                minEval = Math.min(minEval, ev);
                beta = Math.min(beta, ev);
                if (beta <= alpha) break;
            }
            return minEval;
        }
    }
}

class UI {
    constructor(game) {
        this.game = game;
        this.boardEl = document.getElementById('chessboard');
        this.statusEl = document.getElementById('status-message');
        this.turnText = document.getElementById('turn-text');
        this.turnDot = document.getElementById('turn-dot');
        this.selectedSquare = null;
        this.validMoves = [];
        this.mode = 'pve';
        this.aiColor = 'b';
        this.difficulty = '2';
        this.init();
    }

    init() {
        this.renderBoard();
        this.attachListeners();
    }

    attachListeners() {
        document.getElementById('new-game-btn').addEventListener('click', () => this.resetGame());

        const modeSelect = document.getElementById('game-mode');
        modeSelect.addEventListener('change', (e) => {
            this.mode = e.target.value;
            const diffWrapper = document.getElementById('difficulty-wrapper');
            if (this.mode === 'pvp') diffWrapper.classList.add('hidden');
            else diffWrapper.classList.remove('hidden');
            this.resetGame();
        });

        const diffSelect = document.getElementById('ai-difficulty');
        diffSelect.addEventListener('change', (e) => this.difficulty = e.target.value);
    }

    resetGame() {
        this.game.reset();
        this.selectedSquare = null;
        this.validMoves = [];
        this.updateStatus();
        this.renderBoard();
    }

    renderBoard() {
        this.boardEl.innerHTML = '';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const square = document.createElement('div');
                square.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.r = r;
                square.dataset.c = c;

                const piece = this.game.board[r][c];
                if (piece) {
                    const pieceEl = document.createElement('div');
                    pieceEl.className = `piece ${piece[0] === 'w' ? 'white' : 'black'}`;
                    pieceEl.textContent = PIECES[piece[0]][piece[1]];
                    square.appendChild(pieceEl);
                }

                if (this.selectedSquare && this.selectedSquare.r === r && this.selectedSquare.c === c) {
                    square.classList.add('selected');
                }

                const move = this.validMoves.find(m => m.r === r && m.c === c);
                if (move) {
                    square.classList.add('highlight');
                    if (piece) square.classList.add('capture');
                }

                if (piece && piece[1] === 'k' && this.game.isKingInCheck(piece[0])) {
                    square.classList.add('check');
                }

                square.addEventListener('click', () => this.handleSquareClick(r, c));
                this.boardEl.appendChild(square);
            }
        }
    }

    handleSquareClick(r, c) {
        if (this.game.gameStatus !== 'active') return;
        if (this.mode === 'pve' && this.game.turn === this.aiColor) return;

        const piece = this.game.board[r][c];
        const isOwnPiece = piece && piece[0] === this.game.turn;

        const move = this.validMoves.find(m => m.r === r && m.c === c);

        if (move) {
            this.game.move(this.selectedSquare, move);
            this.selectedSquare = null;
            this.validMoves = [];
            this.renderBoard();
            this.updateStatus();

            if (this.mode === 'pve' && this.game.gameStatus === 'active') {
                setTimeout(() => this.makeAIMove(), 500);
            }
        } else if (isOwnPiece) {
            this.selectedSquare = { r, c };
            this.validMoves = this.game.getLegalMoves(r, c);
            this.renderBoard();
        } else {
            this.selectedSquare = null;
            this.validMoves = [];
            this.renderBoard();
        }
    }

    makeAIMove() {
        const ai = new AI(this.game);
        const move = ai.makeMove(this.difficulty);
        if (move) {
            this.game.move(move.from, move.to);
            this.renderBoard();
            this.updateStatus();
        }
    }

    updateStatus() {
        const turnName = this.game.turn === 'w' ? "White" : "Black";
        this.turnText.textContent = `${turnName}'s Turn`;
        this.turnDot.className = `turn-dot ${this.game.turn === 'w' ? 'white' : 'black'}`;

        if (this.game.gameStatus === 'checkmate') {
            this.statusEl.textContent = `Checkmate! ${this.game.turn === 'w' ? 'Black' : 'White'} wins!`;
        } else if (this.game.gameStatus === 'stalemate') {
            this.statusEl.textContent = "Stalemate! Draw.";
        } else if (this.game.isKingInCheck(this.game.turn)) {
            this.statusEl.textContent = "Check!";
        } else {
            this.statusEl.textContent = "";
        }
    }
}

const game = new ChessGame();
const ui = new UI(game);

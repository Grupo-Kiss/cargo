(function (root) {
    const TILES = {
        FLOOR: 0, WALL: 1, PLAYER: 2, BOX: 3, GOAL: 4, OBJECTIVE: 5,
        IMMOVABLE_BOX: 6, BOX_GOAL: 7, BOX_ON_GOAL: 8,
        BOX_R: 9, BOX_L: 10, BOX_U: 11, BOX_D: 12,
        BOX_R_GOAL: 13, BOX_L_GOAL: 14, BOX_U_GOAL: 15, BOX_D_GOAL: 16,
        ICE: 17,
        CONV_R: 18, CONV_L: 19, CONV_U: 20, CONV_D: 21,
        GATE_R: 22, GATE_L: 23, GATE_U: 24, GATE_D: 25
    };

    const DIRS = {
        R: { dx: 1, dy: 0 },
        L: { dx: -1, dy: 0 },
        U: { dx: 0, dy: -1 },
        D: { dx: 0, dy: 1 }
    };

    const BOX_DIR = {
        [TILES.BOX_R]: DIRS.R, [TILES.BOX_L]: DIRS.L, [TILES.BOX_U]: DIRS.U, [TILES.BOX_D]: DIRS.D,
        [TILES.BOX_R_GOAL]: DIRS.R, [TILES.BOX_L_GOAL]: DIRS.L, [TILES.BOX_U_GOAL]: DIRS.U, [TILES.BOX_D_GOAL]: DIRS.D
    };

    const CONV_DIR = {
        [TILES.CONV_R]: DIRS.R, [TILES.CONV_L]: DIRS.L, [TILES.CONV_U]: DIRS.U, [TILES.CONV_D]: DIRS.D
    };

    const GATE_DIR = {
        [TILES.GATE_R]: DIRS.R, [TILES.GATE_L]: DIRS.L, [TILES.GATE_U]: DIRS.U, [TILES.GATE_D]: DIRS.D
    };

    const MOVABLE_START = new Set([
        TILES.PLAYER, TILES.BOX, TILES.BOX_ON_GOAL,
        TILES.BOX_R, TILES.BOX_L, TILES.BOX_U, TILES.BOX_D,
        TILES.BOX_R_GOAL, TILES.BOX_L_GOAL, TILES.BOX_U_GOAL, TILES.BOX_D_GOAL
    ]);

    function cloneLayout(layout) {
        return layout.map((row) => row.slice());
    }

    function inBounds(x, y) {
        return x >= 0 && y >= 0 && x < 10 && y < 10;
    }

    function isBox(tile) {
        return tile === TILES.BOX || tile === TILES.BOX_ON_GOAL
            || tile === TILES.BOX_R || tile === TILES.BOX_L || tile === TILES.BOX_U || tile === TILES.BOX_D
            || tile === TILES.BOX_R_GOAL || tile === TILES.BOX_L_GOAL || tile === TILES.BOX_U_GOAL || tile === TILES.BOX_D_GOAL;
    }

    function isBoxOnGoal(tile) {
        return tile === TILES.BOX_ON_GOAL
            || tile === TILES.BOX_R_GOAL || tile === TILES.BOX_L_GOAL
            || tile === TILES.BOX_U_GOAL || tile === TILES.BOX_D_GOAL;
    }

    function isIce(tile) { return tile === TILES.ICE; }
    function isConveyor(tile) { return Boolean(CONV_DIR[tile]); }
    function isGate(tile) { return Boolean(GATE_DIR[tile]); }

    function cleanLayout(layout) {
        const cleaned = cloneLayout(layout);
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                if (MOVABLE_START.has(cleaned[y][x])) {
                    cleaned[y][x] = (
                        cleaned[y][x] === TILES.BOX_ON_GOAL
                        || cleaned[y][x] === TILES.BOX_R_GOAL
                        || cleaned[y][x] === TILES.BOX_L_GOAL
                        || cleaned[y][x] === TILES.BOX_U_GOAL
                        || cleaned[y][x] === TILES.BOX_D_GOAL
                    ) ? TILES.BOX_GOAL : TILES.FLOOR;
                }
            }
        }
        return cleaned;
    }

    function findPlayer(layout) {
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                if (layout[y][x] === TILES.PLAYER) return { x, y };
            }
        }
        return { x: 1, y: 1 };
    }

    function underTile(state, x, y) {
        return state.original[y][x];
    }

    function restoreUnder(state, x, y) {
        state.layout[y][x] = underTile(state, x, y);
    }

    function canEnterGate(tile, dx, dy) {
        const dir = GATE_DIR[tile];
        if (!dir) return true;
        return dir.dx === dx && dir.dy === dy;
    }

    function boxCanBePushed(tile, dx, dy) {
        const dir = BOX_DIR[tile];
        if (!dir) return true;
        return dir.dx === dx && dir.dy === dy;
    }

    function boxOnGoalTile(tile) {
        if (tile === TILES.BOX || tile === TILES.BOX_ON_GOAL) return TILES.BOX_ON_GOAL;
        if (tile === TILES.BOX_R || tile === TILES.BOX_R_GOAL) return TILES.BOX_R_GOAL;
        if (tile === TILES.BOX_L || tile === TILES.BOX_L_GOAL) return TILES.BOX_L_GOAL;
        if (tile === TILES.BOX_U || tile === TILES.BOX_U_GOAL) return TILES.BOX_U_GOAL;
        if (tile === TILES.BOX_D || tile === TILES.BOX_D_GOAL) return TILES.BOX_D_GOAL;
        return TILES.BOX;
    }

    function boxOffGoalTile(tile) {
        if (tile === TILES.BOX_ON_GOAL) return TILES.BOX;
        if (tile === TILES.BOX_R_GOAL) return TILES.BOX_R;
        if (tile === TILES.BOX_L_GOAL) return TILES.BOX_L;
        if (tile === TILES.BOX_U_GOAL) return TILES.BOX_U;
        if (tile === TILES.BOX_D_GOAL) return TILES.BOX_D;
        return tile;
    }

    function boxCanOccupy(state, x, y) {
        if (!inBounds(x, y)) return false;
        const tile = state.layout[y][x];
        if (isBox(tile) || tile === TILES.PLAYER || tile === TILES.WALL || tile === TILES.IMMOVABLE_BOX) return false;
        if (isGate(tile) || tile === TILES.GOAL || tile === TILES.OBJECTIVE) return false;
        const under = underTile(state, x, y);
        return under === TILES.FLOOR || under === TILES.BOX_GOAL || under === TILES.ICE || isConveyor(under);
    }

    function placeBox(state, x, y, tile) {
        const under = underTile(state, x, y);
        state.layout[y][x] = under === TILES.BOX_GOAL ? boxOnGoalTile(tile) : boxOffGoalTile(tile);
    }

    function playerCanOccupy(state, x, y, dx, dy) {
        if (!inBounds(x, y)) return false;
        const tile = state.layout[y][x];
        if (tile === TILES.WALL || tile === TILES.IMMOVABLE_BOX || isBox(tile)) return false;
        if (isGate(tile) && !canEnterGate(tile, dx, dy)) return false;
        return true;
    }

    function pickObjective(state, x, y) {
        if (!state.hasObjective && underTile(state, x, y) === TILES.OBJECTIVE) {
            state.hasObjective = true;
            state.original[y][x] = TILES.FLOOR;
        }
    }

    function movePlayerTo(state, x, y) {
        restoreUnder(state, state.player.x, state.player.y);
        pickObjective(state, x, y);
        state.player = { x, y };
        state.layout[y][x] = TILES.PLAYER;
    }

    function slideBox(state, x, y, dx, dy) {
        let cx = x, cy = y;
        let tile = state.layout[cy][cx];
        let guard = 0;
        while (guard++ < 16) {
            const under = underTile(state, cx, cy);
            let step = null;
            if (under === TILES.ICE) step = { dx, dy };
            else if (isConveyor(under)) step = CONV_DIR[under];
            else break;
            const nx = cx + step.dx, ny = cy + step.dy;
            if (!boxCanOccupy(state, nx, ny)) break;
            restoreUnder(state, cx, cy);
            placeBox(state, nx, ny, tile);
            cx = nx; cy = ny;
            tile = state.layout[cy][cx];
            dx = step.dx; dy = step.dy;
        }
        return { x: cx, y: cy };
    }

    function resolvePlayerMotion(state, dx, dy) {
        let guard = 0;
        while (guard++ < 20) {
            const under = underTile(state, state.player.x, state.player.y);
            let step = null;
            if (under === TILES.ICE) step = { dx, dy };
            else if (isConveyor(under)) step = CONV_DIR[under];
            else break;
            const nx = state.player.x + step.dx, ny = state.player.y + step.dy;
            if (!playerCanOccupy(state, nx, ny, step.dx, step.dy)) break;
            movePlayerTo(state, nx, ny);
            dx = step.dx; dy = step.dy;
        }
    }

    function createState(levelLayout) {
        const layout = cloneLayout(levelLayout);
        return {
            layout,
            original: cleanLayout(levelLayout),
            player: findPlayer(layout),
            hasObjective: false,
            moves: 0
        };
    }

    function cloneState(state) {
        return {
            layout: cloneLayout(state.layout),
            original: cloneLayout(state.original),
            player: { ...state.player },
            hasObjective: state.hasObjective,
            moves: state.moves
        };
    }

    function tryMove(state, dx, dy) {
        const next = cloneState(state);
        const nx = next.player.x + dx, ny = next.player.y + dy;
        if (!inBounds(nx, ny)) return null;

        const target = next.layout[ny][nx];
        if (target === TILES.WALL || target === TILES.IMMOVABLE_BOX) return null;
        if (isGate(target) && !canEnterGate(target, dx, dy)) return null;

        if (isBox(target)) {
            if (!boxCanBePushed(target, dx, dy)) return null;
            const bx = nx + dx, by = ny + dy;
            if (!boxCanOccupy(next, bx, by)) return null;
            restoreUnder(next, next.player.x, next.player.y);
            next.layout[ny][nx] = TILES.PLAYER;
            next.player = { x: nx, y: ny };
            placeBox(next, bx, by, target);
            slideBox(next, bx, by, dx, dy);
        } else {
            movePlayerTo(next, nx, ny);
        }

        resolvePlayerMotion(next, dx, dy);
        next.moves += 1;
        return next;
    }

    function countBoxGoals(original) {
        let n = 0;
        for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
            if (original[y][x] === TILES.BOX_GOAL) n++;
        }
        return n;
    }

    function countBoxesOnGoals(layout) {
        let n = 0;
        for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
            if (isBoxOnGoal(layout[y][x])) n++;
        }
        return n;
    }

    function findGoal(original) {
        for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
            if (original[y][x] === TILES.GOAL) return { x, y };
        }
        return null;
    }

    function isWon(state, type) {
        const goals = countBoxGoals(state.original);
        const placed = countBoxesOnGoals(state.layout);
        const allBoxes = goals > 0 && goals === placed;
        const goal = findGoal(state.original);
        const onGoal = goal && state.player.x === goal.x && state.player.y === goal.y;
        if (type === 'COLOCAR_CAJAS') return allBoxes;
        if (type === 'LLEVAR_OBJETIVO') return state.hasObjective && onGoal;
        if (type === 'AMBOS') return allBoxes && state.hasObjective && onGoal;
        return false;
    }

    function stateKey(state) {
        return state.layout.map((row) => row.join(',')).join('/') + '|' + (state.hasObjective ? 1 : 0);
    }

    const api = {
        TILES, DIRS, cloneLayout, cleanLayout, findPlayer, createState, cloneState,
        tryMove, isWon, isBox, isBoxOnGoal, isIce, isConveyor, isGate, stateKey
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    root.CARGO_ENGINE = api;
})(typeof window !== 'undefined' ? window : globalThis);

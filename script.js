document.addEventListener('DOMContentLoaded', () => {
    const engine = window.CARGO_ENGINE;
    const TILES = engine.TILES;
    const gameBoard = document.getElementById('game-board');
    const levelDisplay = document.getElementById('level-display');
    const movesDisplay = document.getElementById('moves-display');
    const optimalDisplay = document.getElementById('optimal-display');
    const timerDisplay = document.getElementById('timer-display');
    const gameStatus = document.getElementById('game-status');
    const modalOverlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalContent = document.getElementById('modal-content');
    const modalBtn = document.getElementById('modal-btn');
    const restartBtn = document.getElementById('restart-btn');
    const undoBtn = document.getElementById('undo-btn');
    const levelSelectBtn = document.getElementById('level-select-btn');
    const soundBtn = document.getElementById('sound-btn');
    const devModeStatus = document.getElementById('dev-mode-status');
    const rotateDeviceOverlay = document.getElementById('rotate-device-overlay');
    const touchPad = document.getElementById('touch-pad');

    const TILE_CYCLE = [
        0, 1, 3, 6, 7, 4, 5,
        TILES.BOX_R, TILES.BOX_L, TILES.BOX_U, TILES.BOX_D,
        TILES.ICE, TILES.CONV_R, TILES.CONV_L, TILES.CONV_U, TILES.CONV_D,
        TILES.GATE_R, TILES.GATE_L, TILES.GATE_U, TILES.GATE_D
    ];
    const PROGRESS_KEY = 'cargo_progress_v2';
    const MUTE_KEY = 'cargo_muted';
    const ARROWS = {
        [TILES.BOX_R]: '→', [TILES.BOX_L]: '←', [TILES.BOX_U]: '↑', [TILES.BOX_D]: '↓',
        [TILES.BOX_R_GOAL]: '→', [TILES.BOX_L_GOAL]: '←', [TILES.BOX_U_GOAL]: '↑', [TILES.BOX_D_GOAL]: '↓',
        [TILES.CONV_R]: '→', [TILES.CONV_L]: '←', [TILES.CONV_U]: '↑', [TILES.CONV_D]: '↓',
        [TILES.GATE_R]: '→', [TILES.GATE_L]: '←', [TILES.GATE_U]: '↑', [TILES.GATE_D]: '↓'
    };

    let flatLevels = [];
    let currentLevelIndex = 0;
    let state = null;
    let isGameActive = false;
    let progress = {};
    let isDevMode = false;
    let keySequence = '';
    let moveHistory = [];
    let levelTimer = null;
    let timeLeft = null;
    let muted = localStorage.getItem(MUTE_KEY) === '1';
    let audioCtx = null;
    let lastMoveAnim = null;

    function flattenLevelData() {
        let globalIndex = 0;
        LEVEL_GROUPS.forEach(group => {
            group.levels.forEach(level => {
                if (isValidLevel(level)) {
                    flatLevels.push({ ...level, globalIndex, groupName: group.groupName });
                    globalIndex++;
                } else {
                    console.error(`El nivel con id '${level.id}' tiene un formato inválido y no será cargado.`);
                }
            });
        });
    }

    function isValidLevel(level) {
        if (!level || !level.layout || !Array.isArray(level.layout)) return false;
        if (level.layout.length !== 10) return false;
        for (const row of level.layout) {
            if (!Array.isArray(row) || row.length !== 10) return false;
        }
        return true;
    }

    const isTouch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    function checkOrientation() {
        if (isTouch && window.innerWidth > window.innerHeight && window.innerHeight < 520) {
            rotateDeviceOverlay.style.display = 'flex';
            isGameActive = false;
        } else {
            rotateDeviceOverlay.style.display = 'none';
            if (modalOverlay.style.display !== 'flex') isGameActive = true;
        }
    }

    function resizeBoard() {
        const boardSizePx = Math.min(gameBoard.offsetWidth, gameBoard.offsetHeight);
        const tileSize = boardSizePx / 10;
        gameBoard.style.gridTemplateColumns = `repeat(10, ${tileSize}px)`;
        gameBoard.style.gridTemplateRows = `repeat(10, ${tileSize}px)`;
    }

    function ensureAudio() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }

    function beep(freq, duration, type = 'square', gainValue = 0.04) {
        if (muted) return;
        ensureAudio();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.value = gainValue;
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const now = audioCtx.currentTime;
        gain.gain.setValueAtTime(gainValue, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.start(now);
        osc.stop(now + duration);
    }

    function playSound(kind) {
        if (kind === 'move') beep(420, 0.05, 'square', 0.03);
        else if (kind === 'push') beep(240, 0.08, 'square', 0.045);
        else if (kind === 'pickup') beep(660, 0.1, 'triangle', 0.05);
        else if (kind === 'win') {
            beep(523, 0.12, 'triangle', 0.05);
            setTimeout(() => beep(784, 0.16, 'triangle', 0.05), 120);
        } else if (kind === 'warn') beep(880, 0.07, 'square', 0.035);
        else if (kind === 'timeout') {
            beep(320, 0.12, 'sawtooth', 0.04);
            setTimeout(() => beep(180, 0.2, 'sawtooth', 0.04), 120);
        }
    }

    function updateSoundButton() {
        soundBtn.textContent = muted ? 'Activar sonido' : 'Silenciar';
        soundBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
        soundBtn.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar sonido');
    }

    function loadProgress() {
        try {
            const savedProgress = localStorage.getItem(PROGRESS_KEY);
            progress = savedProgress ? JSON.parse(savedProgress) : {};
        } catch (error) {
            console.error('Error al cargar el progreso guardado:', error);
            progress = {};
        }

        let needsSave = false;
        flatLevels.forEach(level => {
            if (!progress[level.id]) {
                progress[level.id] = { unlocked: false, bestMoves: null };
                needsSave = true;
            }
        });

        if (flatLevels.length > 0) {
            if (!progress[flatLevels[0].id] || !progress[flatLevels[0].id].unlocked) {
                progress[flatLevels[0].id] = { ...progress[flatLevels[0].id], unlocked: true };
                needsSave = true;
            }
        }

        flatLevels.forEach((level, index) => {
            const next = flatLevels[index + 1];
            if (next && progress[level.id] && progress[level.id].bestMoves != null && !progress[next.id].unlocked) {
                progress[next.id].unlocked = true;
                needsSave = true;
            }
        });

        if (needsSave) saveProgress();
    }

    function saveProgress() {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    }

    function ensureBoard() {
        if (gameBoard.childElementCount === 100) return;
        gameBoard.innerHTML = '';
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                const tile = document.createElement('div');
                tile.classList.add('tile');
                tile.dataset.x = x;
                tile.dataset.y = y;
                gameBoard.appendChild(tile);
            }
        }
    }

    function tileAt(x, y) {
        return gameBoard.children[y * 10 + x];
    }

    function animatePiece(content, from, to) {
        if (!content || !from || !to) return;
        const tile = content.parentElement;
        const size = tile ? tile.offsetWidth : 0;
        if (!size) return;
        content.style.transition = 'none';
        content.style.transform = `translate(${(from.x - to.x) * size}px, ${(from.y - to.y) * size}px)`;
        requestAnimationFrame(() => {
            content.style.transition = 'transform 120ms ease-out';
            content.style.transform = 'translate(0, 0)';
        });
    }

    function floorClass(tile) {
        if (tile === TILES.WALL) return 'wall';
        if (tile === TILES.GOAL) return 'goal';
        if (tile === TILES.BOX_GOAL) return 'box-goal';
        if (tile === TILES.ICE) return 'ice';
        if (engine.isConveyor(tile)) return 'conveyor';
        if (engine.isGate(tile)) return 'gate';
        return 'floor';
    }

    function render() {
        resizeBoard();
        ensureBoard();
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                const tile = tileAt(x, y);
                const tileType = state.layout[y][x];
                const under = state.original[y][x];
                tile.className = 'tile ' + floorClass(under === TILES.OBJECTIVE && tileType !== TILES.OBJECTIVE ? TILES.FLOOR : under);
                if (under === TILES.GOAL || tileType === TILES.GOAL) tile.classList.add('goal');
                if (under === TILES.BOX_GOAL) tile.classList.add('box-goal');
                tile.dataset.x = x;
                tile.dataset.y = y;
                tile.innerHTML = '';

                if (ARROWS[under] && tileType !== TILES.PLAYER) {
                    const mark = document.createElement('span');
                    mark.className = 'tile-mark';
                    mark.textContent = ARROWS[under];
                    tile.appendChild(mark);
                }

                let contentDiv = null;
                if (tileType === TILES.PLAYER) contentDiv = document.createElement('div');
                else if (engine.isBox(tileType)) contentDiv = document.createElement('div');
                else if (tileType === TILES.OBJECTIVE) contentDiv = document.createElement('div');
                else if (tileType === TILES.IMMOVABLE_BOX) contentDiv = document.createElement('div');

                if (contentDiv) {
                    contentDiv.classList.add('tile-content');
                    if (tileType === TILES.PLAYER) {
                        contentDiv.classList.add('player');
                        if (state.hasObjective) contentDiv.style.boxShadow = '0 0 10px 5px var(--cyan)';
                    } else if (tileType === TILES.OBJECTIVE) contentDiv.classList.add('objective');
                    else if (tileType === TILES.IMMOVABLE_BOX) contentDiv.classList.add('immovable-box');
                    else if (engine.isBoxOnGoal(tileType)) contentDiv.classList.add('box-on-goal');
                    else contentDiv.classList.add('box');
                    if (ARROWS[tileType]) {
                        contentDiv.classList.add('dir-box');
                        contentDiv.dataset.arrow = ARROWS[tileType];
                    }
                    tile.appendChild(contentDiv);
                }
            }
        }
        if (lastMoveAnim) {
            const playerTile = tileAt(state.player.x, state.player.y);
            animatePiece(playerTile && playerTile.querySelector('.player'), lastMoveAnim.playerFrom, state.player);
            if (lastMoveAnim.boxTo) {
                const boxTile = tileAt(lastMoveAnim.boxTo.x, lastMoveAnim.boxTo.y);
                animatePiece(boxTile && boxTile.querySelector('.tile-content'), lastMoveAnim.boxFrom, lastMoveAnim.boxTo);
            }
            lastMoveAnim = null;
        }
        const level = flatLevels[currentLevelIndex];
        levelDisplay.textContent = currentLevelIndex + 1;
        movesDisplay.textContent = state.moves;
        optimalDisplay.textContent = level ? level.optimalMoves : '-';
    }

    function updateTimerDisplay() {
        if (timeLeft == null) {
            timerDisplay.textContent = '-';
            timerDisplay.classList.remove('warning');
            return;
        }
        timerDisplay.textContent = timeLeft;
        timerDisplay.classList.toggle('warning', timeLeft <= 5);
    }

    function handleTimeUp() {
        clearInterval(levelTimer);
        levelTimer = null;
        timeLeft = 0;
        updateTimerDisplay();
        isGameActive = false;
        playSound('timeout');
        gameStatus.textContent = 'Se acabó el tiempo.';
        showModal('Se acabó el tiempo', 'El nivel se reinicia para que lo intentes de nuevo.', 'Reintentar');
    }

    function findBox(layout) {
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                if (engine.isBox(layout[y][x])) return { x, y };
            }
        }
        return null;
    }

    function move(dx, dy) {
        if (!isGameActive || !state) return;

        if (isDevMode) {
            const old = { ...state.player };
            const nx = old.x + dx, ny = old.y + dy;
            if (nx < 0 || nx > 9 || ny < 0 || ny > 9) return;
            state.layout[old.y][old.x] = state.original[old.y][old.x];
            state.player = { x: nx, y: ny };
            state.layout[ny][nx] = TILES.PLAYER;
            render();
            return;
        }

        const before = engine.cloneState(state);
        const next = engine.tryMove(state, dx, dy);
        if (!next) return;

        const hadObjective = state.hasObjective;
        const boxBefore = findBox(before.layout);
        moveHistory.push(before);
        state = next;

        let boxAfter = null;
        if (boxBefore) {
            for (let y = 0; y < 10; y++) {
                for (let x = 0; x < 10; x++) {
                    if (engine.isBox(state.layout[y][x]) && !(x === boxBefore.x && y === boxBefore.y)) {
                        const stillThere = engine.isBox(before.layout[y][x]);
                        if (!stillThere) boxAfter = { x, y };
                    }
                }
            }
        }

        lastMoveAnim = {
            playerFrom: before.player,
            boxFrom: boxAfter ? { x: before.player.x + dx, y: before.player.y + dy } : null,
            boxTo: boxAfter
        };

        if (!hadObjective && state.hasObjective) {
            gameStatus.textContent = '¡Objetivo recogido! Llevalo a la meta.';
            playSound('pickup');
        } else {
            playSound(boxAfter ? 'push' : 'move');
        }

        checkWinCondition();
        render();
    }

    function checkWinCondition() {
        const level = flatLevels[currentLevelIndex];
        if (!level) return;
        if (engine.isWon(state, level.type)) {
            triggerWinSequence();
            return;
        }
        if (level.type === 'AMBOS') {
            const goals = [];
            let placed = 0;
            for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
                if (state.original[y][x] === TILES.BOX_GOAL) goals.push(1);
                if (engine.isBoxOnGoal(state.layout[y][x])) placed++;
            }
            if (goals.length && placed === goals.length && !state.hasObjective) {
                gameStatus.textContent = '¡Cajas colocadas! Recogé el objetivo.';
            } else if (goals.length && placed === goals.length && state.hasObjective) {
                gameStatus.textContent = '¡Cajas y objetivo listos! Llevalo a la meta.';
            }
        }
    }

    function triggerWinSequence() {
        isGameActive = false;
        clearInterval(levelTimer);
        levelTimer = null;
        playSound('win');
        const level = flatLevels[currentLevelIndex];
        const levelProgress = progress[level.id];
        if (levelProgress && (levelProgress.bestMoves === null || state.moves < levelProgress.bestMoves)) {
            levelProgress.bestMoves = state.moves;
        }
        const nextLevelIndex = currentLevelIndex + 1;
        if (nextLevelIndex < flatLevels.length) {
            const nextLevelId = flatLevels[nextLevelIndex].id;
            if (!progress[nextLevelId]) progress[nextLevelId] = { unlocked: false, bestMoves: null };
            progress[nextLevelId].unlocked = true;
        }
        saveProgress();
        gameStatus.textContent = `¡Nivel ${currentLevelIndex + 1} completado!`;
        if (nextLevelIndex < flatLevels.length) setTimeout(() => showModal('¡Nivel Completado!', `Movimientos: ${state.moves}`, 'Siguiente Nivel'), 200);
        else setTimeout(() => showModal('¡Has ganado!', '¡Completaste todos los niveles!', 'Ver Niveles'), 200);
    }

    function loadLevel(globalLevelIndex) {
        const level = flatLevels[globalLevelIndex];
        if (!level) return;

        clearInterval(levelTimer);
        levelTimer = null;
        timeLeft = null;
        updateTimerDisplay();

        currentLevelIndex = globalLevelIndex;
        state = engine.createState(level.layout);
        isGameActive = true;
        moveHistory = [];
        lastMoveAnim = null;
        gameStatus.textContent = level.groupName + ' · ' + levelLabel(level.type);

        if (level.timeLimit) {
            timeLeft = level.timeLimit;
            updateTimerDisplay();
            levelTimer = setInterval(() => {
                if (!isGameActive || timeLeft == null) return;
                timeLeft--;
                updateTimerDisplay();
                if (timeLeft <= 5 && timeLeft > 0) {
                    playSound('warn');
                    gameStatus.textContent = timeLeft === 1 ? 'Queda 1 segundo.' : `Quedan ${timeLeft} segundos.`;
                }
                if (timeLeft <= 0) handleTimeUp();
            }, 1000);
        }

        render();
        checkOrientation();
    }

    function levelLabel(type) {
        if (type === 'LLEVAR_OBJETIVO') return 'Llevá el objetivo';
        if (type === 'COLOCAR_CAJAS') return 'Colocá las cajas';
        return 'Cajas y objetivo';
    }

    function undoMove() {
        if (moveHistory.length === 0) return;
        state = moveHistory.pop();
        isGameActive = true;
        lastMoveAnim = null;
        render();
    }

    function showModal(title, contentHTML, buttonText) {
        modalTitle.textContent = title;
        modalContent.innerHTML = contentHTML;
        modalBtn.textContent = buttonText;
        modalOverlay.style.display = 'flex';
        isGameActive = false;
    }

    function showLevelSelect() {
        isGameActive = false;
        let tabsHTML = '';
        LEVEL_GROUPS.forEach((group, index) => {
            tabsHTML += `<button class="level-group-tab" data-group-index="${index}">${group.groupName}</button>`;
        });

        let levelsHTML = '';
        LEVEL_GROUPS.forEach((group, groupIndex) => {
            levelsHTML += `<div class="level-group-content" data-group-index="${groupIndex}" style="display: ${groupIndex === 0 ? 'grid' : 'none'};">`;
            group.levels.forEach(level => {
                const flatLevel = flatLevels.find(fl => fl.id === level.id);
                if (!flatLevel) return;
                const levelProgress = progress[flatLevel.id];
                if (levelProgress && levelProgress.unlocked) {
                    const isOptimal = levelProgress.bestMoves !== null && levelProgress.bestMoves <= flatLevel.optimalMoves;
                    levelsHTML += `<div class="level-node" data-level="${flatLevel.globalIndex}">${isOptimal ? '<div class="star">★</div>' : ''}<div class="level-number">${flatLevel.globalIndex + 1}</div><div class="level-score">${levelProgress.bestMoves || '-'} mov</div></div>`;
                } else {
                    levelsHTML += `<div class="level-node locked">🔒</div>`;
                }
            });
            levelsHTML += `</div>`;
        });

        showModal('Seleccionar Nivel', `
            <div class="level-select-container">
                <div class="level-group-tabs">${tabsHTML}</div>
                <div class="level-groups">${levelsHTML}</div>
            </div>
        `, 'Cerrar');

        document.querySelectorAll('.level-group-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const groupIndex = e.currentTarget.dataset.groupIndex;
                document.querySelectorAll('.level-group-content').forEach(content => {
                    content.style.display = 'none';
                });
                document.querySelector(`.level-group-content[data-group-index="${groupIndex}"]`).style.display = 'grid';
            });
        });
    }

    function toggleDevMode() {
        isDevMode = !isDevMode;
        devModeStatus.style.display = isDevMode ? 'block' : 'none';
        gameBoard.classList.toggle('dev-mode-active', isDevMode);
    }

    modalBtn.addEventListener('click', () => {
        modalOverlay.style.display = 'none';
        if (modalBtn.textContent === 'Siguiente Nivel') loadLevel(currentLevelIndex + 1);
        else if (modalBtn.textContent === 'Ver Niveles') showLevelSelect();
        else if (modalBtn.textContent === 'Reintentar') loadLevel(currentLevelIndex);
        else isGameActive = true;
    });

    gameBoard.addEventListener('click', (e) => {
        if (!isDevMode) return;
        const tile = e.target.closest('.tile');
        if (!tile) return;
        const x = parseInt(tile.dataset.x, 10), y = parseInt(tile.dataset.y, 10);
        if (e.shiftKey) {
            const currentTile = state.layout[y][x];
            const nextIndex = (TILE_CYCLE.indexOf(currentTile) + 1) % TILE_CYCLE.length;
            const nextTile = TILE_CYCLE[nextIndex < 0 ? 0 : nextIndex];
            state.layout[y][x] = nextTile;
            state.original[y][x] = nextTile === TILES.PLAYER ? TILES.FLOOR : nextTile;
        } else {
            state.layout[state.player.y][state.player.x] = state.original[state.player.y][state.player.x];
            state.player = { x, y };
            state.layout[y][x] = TILES.PLAYER;
        }
        render();
    });

    modalContent.addEventListener('click', (e) => {
        const levelNode = e.target.closest('.level-node');
        if (levelNode && !levelNode.classList.contains('locked')) {
            modalOverlay.style.display = 'none';
            loadLevel(parseInt(levelNode.dataset.level, 10));
        }
    });

    restartBtn.addEventListener('click', () => loadLevel(currentLevelIndex));
    undoBtn.addEventListener('click', undoMove);
    levelSelectBtn.addEventListener('click', showLevelSelect);
    soundBtn.addEventListener('click', () => {
        muted = !muted;
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
        updateSoundButton();
        if (!muted) playSound('move');
    });

    document.addEventListener('keydown', (e) => {
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
            keySequence = (keySequence + e.key.toLowerCase()).slice(-10);
            if (keySequence.endsWith('editor')) toggleDevMode();
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            undoMove();
            return;
        }
        if (!isGameActive) return;
        switch (e.key) {
            case 'ArrowUp': e.preventDefault(); move(0, -1); break;
            case 'ArrowDown': e.preventDefault(); move(0, 1); break;
            case 'ArrowLeft': e.preventDefault(); move(-1, 0); break;
            case 'ArrowRight': e.preventDefault(); move(1, 0); break;
        }
    });

    if (isTouch) touchPad.classList.add('is-visible');
    touchPad.hidden = !isTouch;

    touchPad.addEventListener('click', (e) => {
        const btn = e.target.closest('.touch-btn');
        if (!btn) return;
        move(parseInt(btn.dataset.dx, 10), parseInt(btn.dataset.dy, 10));
    });

    let swipeStart = null;
    gameBoard.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    gameBoard.addEventListener('touchend', (e) => {
        if (!swipeStart) return;
        const touch = e.changedTouches[0];
        const dx = touch.clientX - swipeStart.x;
        const dy = touch.clientY - swipeStart.y;
        swipeStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0);
        else move(0, dy > 0 ? 1 : -1);
    }, { passive: true });

    window.addEventListener('resize', () => { resizeBoard(); checkOrientation(); });
    window.addEventListener('pointerdown', ensureAudio, { once: true });
    window.addEventListener('keydown', ensureAudio, { once: true });

    flattenLevelData();
    loadProgress();
    updateSoundButton();
    showModal('CARGO!', `
        <div class="instructions-container">
            <ul class="legend">
                <li><div class="legend-tile player"></div> Tu montacargas</li>
                <li><div class="legend-tile objective"></div> Objetivo</li>
                <li><div class="legend-tile goal"></div> Meta</li>
                <li><div class="legend-tile box-goal"></div> Meta de cajas</li>
                <li><div class="legend-tile box dir-box" data-arrow="→"></div> Caja de un solo sentido</li>
                <li><div class="legend-tile ice"></div> Hielo: se desliza</li>
                <li><div class="legend-tile conveyor"></div> Cinta: empuja sola</li>
                <li><div class="legend-tile gate"></div> Puerta: un solo sentido</li>
            </ul>
            <h4>Objetivos:</h4>
            <ul>
                <li>Llevá el objetivo a la meta.</li>
                <li>Empujá las cajas a sus metas.</li>
                <li>En algunos niveles hay que hacer las dos cosas.</li>
            </ul>
            <p>Hay 250 niveles. En el teléfono, deslizá o usá el pad.</p>
            <p>Silenciar corta el sonido. La ★ pide el mínimo de movimientos.</p>
        </div>
    `, 'JUGAR');
    loadLevel(0);
});

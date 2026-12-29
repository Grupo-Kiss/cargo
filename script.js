
document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const gameBoard = document.getElementById('game-board');
    const levelDisplay = document.getElementById('level-display');
    const movesDisplay = document.getElementById('moves-display');
    const timerDisplay = document.getElementById('timer-display');
    const gameStatus = document.getElementById('game-status');
    const modalOverlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalContent = document.getElementById('modal-content');
    const modalBtn = document.getElementById('modal-btn');
    const restartBtn = document.getElementById('restart-btn');
    const undoBtn = document.getElementById('undo-btn');
    const levelSelectBtn = document.getElementById('level-select-btn');
    const devModeStatus = document.getElementById('dev-mode-status');
    const rotateDeviceOverlay = document.getElementById('rotate-device-overlay');
    const touchPad = document.getElementById('touch-pad');

    // Game Constants
    const TILES = { FLOOR: 0, WALL: 1, PLAYER: 2, BOX: 3, GOAL: 4, OBJECTIVE: 5, IMMOVABLE_BOX: 6, BOX_GOAL: 7, BOX_ON_GOAL: 8 };
    const TILE_CYCLE = [0, 1, 3, 6, 7, 4, 5];
    const PROGRESS_KEY = 'cargo_progress_v2';

    // Game State
    let flatLevels = [];
    let currentLevelIndex = 0;
    let playerPos = { x: 0, y: 0 };
    let moves = 0;
    let hasObjective = false;
    let isGameActive = false;
    let currentLevelData;
    let originalLevelLayout;
    let progress = {};
    let isDevMode = false;
    let keySequence = '';
    let moveHistory = [];
    let levelTimer = null;

    // --- Initial Setup ---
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

    // --- Device & Orientation Handling ---
    const isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    function checkOrientation() {
        if (isMobile && window.innerWidth > window.innerHeight) {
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

    // --- Main Game Logic ---
    function loadProgress() {
        try {
            const savedProgress = localStorage.getItem(PROGRESS_KEY);
            if (savedProgress) {
                progress = JSON.parse(savedProgress);
            } else {
                progress = {};
            }
        } catch (error) {
            console.error("Error al cargar el progreso guardado:", error);
            progress = {}; // Empezar con progreso vacío si hay un error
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

        if (needsSave) saveProgress();
    }

    function saveProgress() {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    }

    function findInitialPlayerPos() {
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                if (currentLevelData[y][x] === TILES.PLAYER) return { x, y };
            }
        }
        return { x: 1, y: 1 };
    }

    function render() {
        resizeBoard();
        gameBoard.innerHTML = '';
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                const tile = document.createElement('div');
                tile.classList.add('tile');
                tile.dataset.x = x; tile.dataset.y = y;
                const tileType = currentLevelData[y][x];
                const originalTileType = originalLevelLayout[y][x];

                if (tileType === TILES.GOAL || originalTileType === TILES.GOAL) tile.classList.add('goal');
                else if (tileType === TILES.BOX_GOAL || originalTileType === TILES.BOX_GOAL) tile.classList.add('box-goal');
                else if (tileType === TILES.WALL) tile.classList.add('wall');
                else tile.classList.add('floor');

                let contentDiv = null;
                if (tileType === TILES.PLAYER) contentDiv = document.createElement('div');
                else if (tileType === TILES.BOX) contentDiv = document.createElement('div');
                else if (tileType === TILES.OBJECTIVE) contentDiv = document.createElement('div');
                else if (tileType === TILES.IMMOVABLE_BOX) contentDiv = document.createElement('div');
                else if (tileType === TILES.BOX_ON_GOAL) contentDiv = document.createElement('div');

                if (contentDiv) {
                    contentDiv.classList.add('tile-content'); // Changed from .tile to avoid style conflicts
                    if (tileType === TILES.PLAYER) { contentDiv.classList.add('player'); if (hasObjective) contentDiv.style.boxShadow = '0 0 10px 5px var(--cyan)'; }
                    else if (tileType === TILES.BOX) contentDiv.classList.add('box');
                    else if (tileType === TILES.OBJECTIVE) contentDiv.classList.add('objective');
                    else if (tileType === TILES.IMMOVABLE_BOX) contentDiv.classList.add('immovable-box');
                    else if (tileType === TILES.BOX_ON_GOAL) contentDiv.classList.add('box-on-goal');
                    tile.appendChild(contentDiv);
                }
                gameBoard.appendChild(tile);
            }
        }
        levelDisplay.textContent = currentLevelIndex + 1;
        movesDisplay.textContent = moves;
    }

    function move(dx, dy) {
        if (!isGameActive) return;

        // Guardar estado actual para el Deshacer
        moveHistory.push({
            data: JSON.parse(JSON.stringify(currentLevelData)),
            pos: { ...playerPos },
            objective: hasObjective,
            moveCount: moves
        });

        const oldPos = { x: playerPos.x, y: playerPos.y };
        const newPos = { x: playerPos.x + dx, y: playerPos.y + dy };

        if (newPos.x < 0 || newPos.x >= 10 || newPos.y < 0 || newPos.y >= 10) return;

        if (isDevMode) {
            currentLevelData[oldPos.y][oldPos.x] = originalLevelLayout[oldPos.y][oldPos.x];
            playerPos = newPos;
            currentLevelData[newPos.y][newPos.x] = TILES.PLAYER;
            render();
            return;
        }

        const targetTile = currentLevelData[newPos.y][newPos.x];
        if (targetTile === TILES.WALL || targetTile === TILES.IMMOVABLE_BOX) return;

        const isPushingBox = targetTile === TILES.BOX || targetTile === TILES.BOX_ON_GOAL;

        if (isPushingBox) {
            const boxPos = newPos;
            const newBoxPos = { x: boxPos.x + dx, y: boxPos.y + dy };
            if (newBoxPos.x < 0 || newBoxPos.x >= 10 || newBoxPos.y < 0 || newBoxPos.y >= 10) return;

            const afterBoxTile = currentLevelData[newBoxPos.y][newBoxPos.x];
            if (afterBoxTile === TILES.FLOOR || afterBoxTile === TILES.BOX_GOAL) {
                currentLevelData[oldPos.y][oldPos.x] = originalLevelLayout[oldPos.y][oldPos.x];
                currentLevelData[boxPos.y][boxPos.x] = TILES.PLAYER;
                currentLevelData[newBoxPos.y][newBoxPos.x] = (afterBoxTile === TILES.BOX_GOAL) ? TILES.BOX_ON_GOAL : TILES.BOX;
                playerPos = newPos;
                moves++;
            } else { return; }
        } else {
            if (targetTile === TILES.OBJECTIVE && !hasObjective) {
                hasObjective = true;
                gameStatus.textContent = '¡Objetivo recogido! Llévalo a la meta.';
            }
            currentLevelData[oldPos.y][oldPos.x] = originalLevelLayout[oldPos.y][oldPos.x];
            currentLevelData[newPos.y][newPos.x] = TILES.PLAYER;
            playerPos = newPos;
            moves++;
        }

        checkWinCondition();
        render();
    }

    function checkWinCondition() {
        const level = flatLevels[currentLevelIndex];
        if (!level) return;
        const allBoxesPlaced = areAllBoxesOnGoals();
        if (level.type === 'COLOCAR_CAJAS' && allBoxesPlaced) triggerWinSequence();
        else if (level.type === 'LLEVAR_OBJETIVO') {
            const goal = findTileInLayout(TILES.GOAL);
            if (hasObjective && goal && playerPos.x === goal.x && playerPos.y === goal.y) triggerWinSequence();
        } else if (level.type === 'AMBOS') {
            const goal = findTileInLayout(TILES.GOAL);
            if (!allBoxesPlaced) return;
            if (!hasObjective) {
                gameStatus.textContent = '¡Cajas colocadas! Recogé el objetivo.';
                return;
            }
            gameStatus.textContent = '¡Cajas y objetivo listos! Llevalo a la meta.';
            if (goal && playerPos.x === goal.x && playerPos.y === goal.y) triggerWinSequence();
        }
    }

    function areAllBoxesOnGoals() {
        let boxGoalCount = 0;
        let boxesOnGoalCount = 0;
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                if (originalLevelLayout[y][x] === TILES.BOX_GOAL) boxGoalCount++;
                if (currentLevelData[y][x] === TILES.BOX_ON_GOAL) boxesOnGoalCount++;
            }
        }
        return boxGoalCount > 0 && boxGoalCount === boxesOnGoalCount;
    }

    function triggerWinSequence() {
        isGameActive = false;
        clearInterval(levelTimer);
        const level = flatLevels[currentLevelIndex];
        const levelProgress = progress[level.id];
        if (levelProgress && (levelProgress.bestMoves === null || moves < levelProgress.bestMoves)) levelProgress.bestMoves = moves;
        const nextLevelIndex = currentLevelIndex + 1;
        if (nextLevelIndex < flatLevels.length) {
            const nextLevelId = flatLevels[nextLevelIndex].id;
            if (!progress[nextLevelId]) progress[nextLevelId] = { unlocked: false, bestMoves: null };
            progress[nextLevelId].unlocked = true;
        }
        saveProgress();
        gameStatus.textContent = `¡Nivel ${currentLevelIndex + 1} completado!`;
        if (nextLevelIndex < flatLevels.length) setTimeout(() => showModal('¡Nivel Completado!', `Movimientos: ${moves}`, 'Siguiente Nivel'), 200);
        else setTimeout(() => showModal('¡Has ganado!', '¡Completaste todos los niveles!', 'Ver Niveles'), 200);
    }

    function findTileInLayout(tileType) {
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                if (originalLevelLayout[y][x] === tileType) return { x, y };
            }
        }
        return null;
    }

    function cleanLayout(layout) {
        const cleaned = JSON.parse(JSON.stringify(layout));
        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                const tile = cleaned[y][x];
                if (tile === TILES.PLAYER || tile === TILES.BOX || tile === TILES.OBJECTIVE) {
                    cleaned[y][x] = TILES.FLOOR;
                }
            }
        }
        return cleaned;
    }

    function loadLevel(globalLevelIndex) {
        const level = flatLevels[globalLevelIndex];
        if (!level) return;

        clearInterval(levelTimer);
        timerDisplay.textContent = '-';

        currentLevelIndex = globalLevelIndex;
        currentLevelData = JSON.parse(JSON.stringify(level.layout));
        originalLevelLayout = cleanLayout(level.layout);
        playerPos = findInitialPlayerPos();
        moves = 0; hasObjective = false; isGameActive = true;
        moveHistory = []; // Limpiar historial al cargar nivel
        gameStatus.textContent = '¡Resuelve el puzzle!';

        if (level.timeLimit) {
            let timeLeft = level.timeLimit;
            timerDisplay.textContent = timeLeft;
            levelTimer = setInterval(() => {
                timeLeft--;
                timerDisplay.textContent = timeLeft;
                if (timeLeft <= 0) {
                    clearInterval(levelTimer);
                    loadLevel(currentLevelIndex);
                }
            }, 1000);
        }

        render();
        checkOrientation();
    }

    function undoMove() {
        if (moveHistory.length === 0) return;
        const lastState = moveHistory.pop();
        currentLevelData = lastState.data;
        playerPos = lastState.pos;
        hasObjective = lastState.objective;
        moves = lastState.moveCount;
        isGameActive = true; // Asegurarse de que el juego esté activo
        render();
    }

    // --- Modals, UI, Dev Mode & Event Listeners ---
    function showModal(title, contentHTML, buttonText) {
        modalTitle.textContent = title;
        modalContent.innerHTML = contentHTML;
        modalBtn.textContent = buttonText;
        modalOverlay.style.display = 'flex';
        isGameActive = false;
    }

    function showLevelSelect() {
        isGameActive = false;
        const groups = LEVEL_GROUPS.map(g => g.groupName);
        let tabsHTML = '';
        groups.forEach((groupName, index) => {
            tabsHTML += `<button class="level-group-tab" data-group-index="${index}">${groupName}</button>`;
        });

        let levelsHTML = '';
        LEVEL_GROUPS.forEach((group, groupIndex) => {
            levelsHTML += `<div class="level-group-content" data-group-index="${groupIndex}" style="display: ${groupIndex === 0 ? 'grid' : 'none'};">`;
            group.levels.forEach(level => {
                const flatLevel = flatLevels.find(fl => fl.id === level.id);
                if (flatLevel) {
                    const levelProgress = progress[flatLevel.id];
                    if (levelProgress && levelProgress.unlocked) {
                        const isOptimal = levelProgress.bestMoves !== null && levelProgress.bestMoves <= flatLevel.optimalMoves;
                        levelsHTML += `<div class="level-node" data-level="${flatLevel.globalIndex}">${isOptimal ? '<div class="star">★</div>' : ''}<div class="level-number">${flatLevel.globalIndex + 1}</div><div class="level-score">${levelProgress.bestMoves || '-'} mov</div></div>`;
                    } else {
                        levelsHTML += `<div class="level-node locked">🔒</div>`;
                    }
                }
            });
            levelsHTML += `</div>`;
        });

        const modalHTML = `
            <div class="level-select-container">
                <div class="level-group-tabs">${tabsHTML}</div>
                <div class="level-groups">${levelsHTML}</div>
            </div>
        `;

        showModal('Seleccionar Nivel', modalHTML, 'Cerrar');

        // Add event listeners for the new tabs
        document.querySelectorAll('.level-group-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const groupIndex = e.target.dataset.groupIndex;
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
        else if (modalBtn.textContent === 'Cerrar') isGameActive = true;
        else isGameActive = true;
    });

    gameBoard.addEventListener('click', (e) => {
        if (!isDevMode) return;
        const tile = e.target.closest('.tile');
        if (!tile) return;
        const x = parseInt(tile.dataset.x, 10), y = parseInt(tile.dataset.y, 10);
        if (e.shiftKey) {
            const currentTile = currentLevelData[y][x];
            const nextIndex = (TILE_CYCLE.indexOf(currentTile) + 1) % TILE_CYCLE.length;
            currentLevelData[y][x] = TILE_CYCLE[nextIndex];
            originalLevelLayout[y][x] = TILE_CYCLE[nextIndex];
        } else {
            currentLevelData[playerPos.y][playerPos.x] = originalLevelLayout[playerPos.y][playerPos.x];
            playerPos = { x, y };
            currentLevelData[y][x] = TILES.PLAYER;
        }
        render();
    });

    document.getElementById('modal-content').addEventListener('click', (e) => {
        const levelNode = e.target.closest('.level-node');
        if (levelNode && !levelNode.classList.contains('locked')) {
            const levelIndex = parseInt(levelNode.dataset.level, 10);
            modalOverlay.style.display = 'none';
            loadLevel(levelIndex);
        }
    });

    restartBtn.addEventListener('click', () => { 
        moveHistory = []; // Limpiar historial
        loadLevel(currentLevelIndex); 
    });
    undoBtn.addEventListener('click', undoMove);
    levelSelectBtn.addEventListener('click', showLevelSelect);

    document.addEventListener('keydown', (e) => {
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
            keySequence = (keySequence + e.key.toLowerCase()).slice(-10);
            if (keySequence.endsWith('editor')) toggleDevMode();
        }

        // Atajo para Deshacer
        if (e.ctrlKey && e.key.toLowerCase() === 'z') {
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

    if (isMobile) touchPad.classList.add('is-visible');
    touchPad.hidden = !isMobile;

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

    // --- Initial Game Load ---
    flattenLevelData();
    loadProgress();
    const instructionsHTML = `
        <div class="instructions-container">
            
            <ul class="legend">
                <li><div class="legend-tile player"></div> Tu montacargas</li>
                <li><div class="legend-tile objective"></div> Objetivo</li>
                <li><div class="legend-tile goal"></div> Meta</li>
                <li><div class="legend-tile box-goal"></div> Meta de cajas</li>
            </ul>

            <h4>Objetivos:</h4>
            <ul>
                <li>- Buscá el objetivo y llevalo a la meta.</li>
                <li>- Empujá las cajas a sus metas.</li>
                <li>- En algunos niveles hay que hacer las dos cosas.</li>
            </ul>
            <p>Movete con las flechas, deslizando el dedo o con el pad.</p>
            <p>¡Conseguí la ★ en los movimientos óptimos!</p>
        </div>`;
    showModal('CARGO!', instructionsHTML, 'JUGAR');
    loadLevel(0);
});

const instructions = document.getElementById('instructions');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const addBtn = document.getElementById('add-btn');
const infoBtn = document.getElementById('info-btn');

let fixers = [];
const BLOCK_SIZE = 64;

// --- Noise Data Shared ---
const noiseImageData = new ImageData(BLOCK_SIZE, BLOCK_SIZE);
const noiseData = noiseImageData.data;

function updateNoiseBlock() {
    for (let i = 0; i < noiseData.length; i += 4) {
        const valR = Math.random() > 0.5 ? 255 : 0;
        const valG = Math.random() > 0.5 ? 255 : 0;
        const valB = Math.random() > 0.5 ? 255 : 0;
        noiseData[i] = valR;
        noiseData[i + 1] = valG;
        noiseData[i + 2] = valB;
        noiseData[i + 3] = 255;
    }
}

setInterval(() => {
    updateNoiseBlock();
    fixers.forEach(fixer => fixer.draw());
}, 10);

class PixelFixer {
    constructor(x, y, w = 276, h = 276) {
        this.container = document.createElement('div');
        this.container.className = 'fixer-container';
        this.container.id = 'fixer-' + Date.now() + Math.random().toString(36).substr(2, 5);
        this.container.style.top = y + 'px';
        this.container.style.left = x + 'px';
        this.container.style.width = w + 'px';
        this.container.style.height = h + 'px';
        this.container.style.zIndex = '10';

        // Close button (only shown if > 1 fixer)
        this.closeBtn = document.createElement('div');
        this.closeBtn.className = 'close-btn';
        this.closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
        this.closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.destroy();
        });
        this.container.appendChild(this.closeBtn);

        this.canvas = document.createElement('canvas');
        this.canvas.className = 'fixer-canvas';
        this.ctx = this.canvas.getContext('2d', { alpha: false });
        this.container.appendChild(this.canvas);
        
        const handles = ['t', 'b', 'l', 'r', 'tl', 'tr', 'bl', 'br'];
        handles.forEach(type => {
            const h = document.createElement('div');
            h.className = `resizer ${type}`;
            this.container.appendChild(h);
        });

        document.body.appendChild(this.container);
        this.initEvents();
        this.resizeCanvas();
        fixers.push(this);
        this.updateCloseButtons();
    }

    destroy() {
        if (fixers.length <= 1) return;
        this.container.remove();
        fixers = fixers.filter(f => f !== this);
        this.updateCloseButtons();
    }

    updateCloseButtons() {
        fixers.forEach(f => {
            f.closeBtn.style.display = fixers.length > 1 ? 'flex' : 'none';
        });
    }

    draw() {
        for (let y = 0; y < this.canvas.height; y += BLOCK_SIZE) {
            for (let x = 0; x < this.canvas.width; x += BLOCK_SIZE) {
                this.ctx.putImageData(noiseImageData, x, y);
            }
        }
    }

    resizeCanvas() {
        const rect = this.container.getBoundingClientRect();
        const padding = 16;
        this.canvas.width = Math.max(BLOCK_SIZE, rect.width - padding);
        this.canvas.height = Math.max(BLOCK_SIZE, rect.height - padding);
    }

    initEvents() {
        let isDragging = false, isResizing = false, currentResizer = null;
        let startX, startY, startW, startH, startL, startT;

        this.container.addEventListener('mousedown', (e) => {
            fixers.forEach(f => f.container.style.zIndex = '10');
            this.container.style.zIndex = '20';

            if (e.target.classList.contains('resizer')) {
                isResizing = true;
                currentResizer = e.target;
            } else {
                isDragging = true;
            }

            startX = e.clientX; startY = e.clientY;
            startW = this.container.offsetWidth; startH = this.container.offsetHeight;
            startL = this.container.offsetLeft; startT = this.container.offsetTop;

            const onMouseMove = (me) => {
                const dx = me.clientX - startX, dy = me.clientY - startY;
                if (isDragging) {
                    this.container.style.left = (startL + dx) + 'px';
                    this.container.style.top = (startT + dy) + 'px';
                } else if (isResizing) {
                    const classes = currentResizer.classList;
                    if (classes.contains('r')) this.container.style.width = Math.max(100, startW + dx) + 'px';
                    if (classes.contains('b')) this.container.style.height = Math.max(100, startH + dy) + 'px';
                    if (classes.contains('l')) {
                        const nw = startW - dx;
                        if (nw > 100) { this.container.style.width = nw + 'px'; this.container.style.left = (startL + dx) + 'px'; }
                    }
                    if (classes.contains('t')) {
                        const nh = startH - dy;
                        if (nh > 100) { this.container.style.height = nh + 'px'; this.container.style.top = (startT + dy) + 'px'; }
                    }
                    if (classes.contains('br')) {
                        this.container.style.width = Math.max(100, startW + dx) + 'px';
                        this.container.style.height = Math.max(100, startH + dy) + 'px';
                    }
                    if (classes.contains('tl')) {
                        const nw = startW - dx, nh = startH - dy;
                        if (nw > 100) { this.container.style.width = nw + 'px'; this.container.style.left = (startL + dx) + 'px'; }
                        if (nh > 100) { this.container.style.height = nh + 'px'; this.container.style.top = (startT + dy) + 'px'; }
                    }
                    if (classes.contains('tr')) {
                        const nh = startH - dy;
                        if (nh > 100) { this.container.style.height = nh + 'px'; this.container.style.top = (startT + dy) + 'px'; }
                        this.container.style.width = Math.max(100, startW + dx) + 'px';
                    }
                    if (classes.contains('bl')) {
                        const nw = startW - dx;
                        if (nw > 100) { this.container.style.width = nw + 'px'; this.container.style.left = (startL + dx) + 'px'; }
                        this.container.style.height = Math.max(100, startH + dy) + 'px';
                    }
                    this.resizeCanvas();
                }
            };

            const onMouseUp = () => {
                isDragging = false; isResizing = false;
                window.removeEventListener('mousemove', onMouseMove);
                window.removeEventListener('mouseup', onMouseUp);
            };

            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
            e.preventDefault();
        });
    }
}

function checkOverlap(rect1, rect2) {
    return !(rect1.right < rect2.left || rect1.left > rect2.right || rect1.bottom < rect2.top || rect1.top > rect2.bottom);
}

function findFreePosition(width, height) {
    let x = 100, y = 100, found = false;
    while (!found) {
        found = true;
        const newRect = { left: x, top: y, right: x + width, bottom: y + height };
        for (let fixer of fixers) {
            const otherRect = fixer.container.getBoundingClientRect();
            if (checkOverlap(newRect, otherRect)) {
                x += 50; y += 50;
                if (x + width > window.innerWidth) x = 50;
                if (y + height > window.innerHeight) y = 50;
                found = false; break;
            }
        }
    }
    return { x, y };
}

addBtn.addEventListener('click', () => {
    const pos = findFreePosition(276, 276);
    new PixelFixer(pos.x, pos.y);
});

infoBtn.addEventListener('mouseenter', () => instructions.classList.add('visible'));
infoBtn.addEventListener('mouseleave', () => instructions.classList.remove('visible'));

fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
});

// Spawn first one
new PixelFixer(100, 100);

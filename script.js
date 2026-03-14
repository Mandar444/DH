const board = document.getElementById('board');
const nodes = document.querySelectorAll('.board-node');
const lines = document.querySelectorAll('.board-line');
const dots = {
    dot1: document.getElementById('dot1'),
    dot2: document.getElementById('dot2'),
    dot3: document.getElementById('dot3'),
    dot4: document.getElementById('dot4'),
    dot5: document.getElementById('dot5'),
};

let W = window.innerWidth;
let H = window.innerHeight;
let progress = 0;
let currentProgress = 0;

// Camera keyframes: direct coordinates (X, Y) of the center of each node
const CAMERA_KEYS = [
    { p: 0,    x: 2000, y: 800,  s: 1.0 },   // Starting at center of card
    { p: 0.15, x: 3010, y: 700,  s: 0.75 },  
    { p: 0.35, x: 610,  y: 1600, s: 0.70 },   
    { p: 0.50, x: 1860, y: 1700, s: 0.65 },  
    { p: 0.65, x: 410,  y: 2700, s: 0.60 },   
    { p: 0.85, x: 3110, y: 1600, s: 0.70 },   
    { p: 1.0,  x: 2000, y: 1750, s: 0.40 },  
];

// ========================================
// SCROLL -> PROGRESS
// ========================================
window.addEventListener('scroll', () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
}, { passive: true });

function lerpCamera(p) {
    let k0 = CAMERA_KEYS[0], k1 = CAMERA_KEYS[1];
    for (let i = 0; i < CAMERA_KEYS.length - 1; i++) {
        if (p >= CAMERA_KEYS[i].p && p <= CAMERA_KEYS[i + 1].p) {
            k0 = CAMERA_KEYS[i];
            k1 = CAMERA_KEYS[i + 1];
            break;
        }
    }
    const range = k1.p - k0.p || 1;
    const t = (p - k0.p) / range;
    const ease = t * t * (3 - 2 * t);
    return {
        x: k0.x + (k1.x - k0.x) * ease,
        y: k0.y + (k1.y - k0.y) * ease,
        s: k0.s + (k1.s - k0.s) * ease,
    };
}

function initLines() {
    lines.forEach(line => {
        const len = line.getTotalLength();
        line.style.strokeDasharray = len;
        line.style.strokeDashoffset = len;
        line._totalLength = len;
    });
}

function updateLine(line, p) {
    const from = parseFloat(line.dataset.from);
    const to = parseFloat(line.dataset.to);
    const len = line._totalLength;
    if (p < from) line.style.strokeDashoffset = len;
    else if (p > to) line.style.strokeDashoffset = 0;
    else {
        const t = (p - from) / (to - from);
        const ease = t * t * (3 - 2 * t);
        line.style.strokeDashoffset = len * (1 - ease);
    }
}

function updateDots(p) {
    const pairs = [
        { dot: dots.dot1, lineId: 'line1', threshold: 0.18 },
        { dot: dots.dot2, lineId: 'line2', threshold: 0.38 },
        { dot: dots.dot3, lineId: 'line3', threshold: 0.48 },
        { dot: dots.dot4, lineId: 'line4', threshold: 0.65 },
        { dot: dots.dot5, lineId: 'line5', threshold: 0.85 },
    ];
    pairs.forEach(({ dot, lineId, threshold }) => {
        if (p >= threshold) {
            dot.style.opacity = '1';
            const line = document.getElementById(lineId);
            if (line) {
                const len = line.getTotalLength();
                const time = (performance.now() / 1000) % 2 / 2;
                const pt = line.getPointAtLength(time * len);
                dot.setAttribute('cx', pt.x);
                dot.setAttribute('cy', pt.y);
            }
        } else dot.style.opacity = '0';
    });
}

function animate() {
    requestAnimationFrame(animate);
    currentProgress += (progress - currentProgress) * 0.08;
    const p = currentProgress;
    const cam = lerpCamera(p);

    // Precise centering: Move viewport center to (0,0), scale, then move back to target (x,y)
    board.style.transform = `translate(${W/2}px, ${H/2}px) scale(${cam.s}) translate(${-cam.x}px, ${-cam.y}px)`;
    
    nodes.forEach(node => {
        const appear = parseFloat(node.dataset.appear);
        if (p >= appear - 0.05) node.classList.add('visible');
        else node.classList.remove('visible');
    });

    lines.forEach(line => updateLine(line, p));
    updateDots(p);
}

// ========================================
// WORLD OVERLAYS
// ========================================
let activeWorld = null;
document.querySelectorAll('.bn-card.clickable').forEach(card => {
    card.addEventListener('click', () => {
        const node = card.closest('.board-node');
        const uniId = node?.dataset.uni;
        const world = document.getElementById('world-' + uniId);
        if (!world) return;
        const rect = card.getBoundingClientRect();
        const wipe = world.querySelector('.world-wipe');
        wipe.style.setProperty('--ox', ((rect.left + rect.width/2)/W*100)+'%');
        wipe.style.setProperty('--oy', ((rect.top + rect.height/2)/H*100)+'%');
        world.classList.add('open');
        document.body.classList.add('in-world');
        activeWorld = world;
    });
});
window.closeWorld = () => {
    if (activeWorld) activeWorld.classList.remove('open');
    document.body.classList.remove('in-world');
    activeWorld = null;
};
document.addEventListener('keydown', e => { if (e.key === 'Escape') window.closeWorld(); });

initLines();
animate();

window.addEventListener('resize', () => {
    W = window.innerWidth;
    H = window.innerHeight;
});

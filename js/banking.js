// ==========================================
// 1. GENERATIVE CAPITAL FRACTAL TREE ENGINE
// ==========================================

class WealthTree {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Dynamic Parameters
        this.capital = 1.0;     // affects trunk width
        this.years = 15;        // affects recursion depth (maxDepth)
        this.risk = 'low';      // affects leaf color & sparks
        
        // Physics / Animation loop config
        this.time = 0;
        this.sparks = [];
        
        this.init();
        this.setupEvents();
    }

    init() {
        this.resize();
    }

    resize() {
        this.canvas.width = this.canvas.parentElement.clientWidth;
        this.canvas.height = this.canvas.parentElement.clientHeight;
    }

    setupEvents() {
        window.addEventListener('resize', () => this.resize());
    }

    update() {
        this.time += 0.015;

        // Generate flying sparks for aggressive yield volatile animation
        if (this.risk === 'high' && Math.random() < 0.2) {
            const rx = this.canvas.width / 2 + (Math.random() - 0.5) * 220;
            const ry = this.canvas.height - 180 + (Math.random() - 0.5) * 160;
            
            this.sparks.push({
                x: rx,
                y: ry,
                vx: (Math.random() - 0.5) * 0.8,
                vy: -1.0 - Math.random() * 1.5,
                alpha: 1.0,
                decay: 0.015 + Math.random() * 0.01
            });
        }

        // Update sparks
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const s = this.sparks[i];
            s.x += s.vx;
            s.y += s.vy;
            s.alpha -= s.decay;
            if (s.alpha <= 0) {
                this.sparks.splice(i, 1);
            }
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Canvas centers
        const startX = this.canvas.width / 2;
        const startY = this.canvas.height - 40;

        // Determine Tree depth based on years
        // Mapping: 1-30 years to depth 4 to 9
        let maxDepth = 4;
        if (this.years > 5) maxDepth = 5;
        if (this.years > 10) maxDepth = 6;
        if (this.years > 15) maxDepth = 7;
        if (this.years > 20) maxDepth = 8;
        if (this.years > 25) maxDepth = 9;

        // Trunk thickness based on capital
        const baseWidth = Math.max(3, Math.min(22, this.capital * 4.5));
        const initialLength = 70 + maxDepth * 4; // trunk length

        // Gentle wind sway math
        const windSway = Math.sin(this.time * 2.5) * 0.04;

        // Select leaf color theme
        let leafColor = '#00ff87'; // Conservative green
        if (this.risk === 'mid') leafColor = '#d4af37'; // Balanced gold
        if (this.risk === 'high') leafColor = '#ffaa00'; // High aggressive orange

        // Start recursive branch builder
        this.drawBranch(startX, startY, initialLength, -Math.PI / 2, baseWidth, 0, maxDepth, windSway, leafColor);

        // Render Volatile Sparks
        this.ctx.save();
        this.sparks.forEach(s => {
            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, 2, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(255, 170, 0, ${s.alpha * 0.8})`;
            this.ctx.shadowBlur = 8;
            this.ctx.shadowColor = '#ffaa00';
            this.ctx.fill();
        });
        this.ctx.restore();
    }

    drawBranch(x1, y1, length, angle, width, depth, maxDepth, wind, leafColor) {
        // Calculate end coordinates
        const x2 = x1 + Math.cos(angle) * length;
        const y2 = y1 + Math.sin(angle) * length;

        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        
        // Branch thickness fades towards tips
        this.ctx.lineWidth = width;
        
        // Brown wood color for trunk, fades to silver-white, then leaf highlights
        if (depth < maxDepth - 2) {
            this.ctx.strokeStyle = `rgba(80, 95, 85, ${0.85 - depth * 0.06})`;
        } else {
            this.ctx.strokeStyle = `rgba(255, 255, 255, 0.45)`;
        }
        
        this.ctx.lineCap = 'round';
        this.ctx.stroke();

        // Check recursion base case
        if (depth >= maxDepth) {
            // Draw leaves at tips
            this.drawLeaf(x2, y2, leafColor);
            return;
        }

        // Dynamically sway branch angle offsets based on depth and time wind
        const angleOffsetLeft = 0.35 + wind * (depth * 0.15 + 0.1);
        const angleOffsetRight = 0.35 - wind * (depth * 0.15 + 0.1);
        const shrinkFactor = 0.76;

        this.drawBranch(x2, y2, length * shrinkFactor, angle - angleOffsetLeft, width * 0.72, depth + 1, maxDepth, wind, leafColor);
        this.drawBranch(x2, y2, length * shrinkFactor, angle + angleOffsetRight, width * 0.72, depth + 1, maxDepth, wind, leafColor);
    }

    drawLeaf(x, y, color) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, 4.0, 0, Math.PI * 2);
        this.ctx.fillStyle = color;
        
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = color;
        this.ctx.fill();
        this.ctx.shadowBlur = 0; // reset
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}


// ==========================================
// 2. FINANCIAL CALCULATORS & ALLOCATIONS
// ==========================================

class WealthPlanner {
    constructor(treeInstance) {
        this.tree = treeInstance;
        
        // Capital configs
        this.capital = 1.0; // ¥1M
        this.years = 15;
        this.risk = 'low';

        // Allocation segment ratios
        this.allocations = {
            low:  { cash: 40, bonds: 40, stocks: 15, crypto: 5,  rate: 4.2 },
            mid:  { cash: 15, bonds: 25, stocks: 45, crypto: 15, rate: 7.6 },
            high: { cash: 5,  bonds: 10, stocks: 55, crypto: 30, rate: 11.8 }
        };

        this.init();
    }

    init() {
        this.setupSliders();
        this.setupRiskTabs();
        this.recalculate();
    }

    setupSliders() {
        const sliderCapital = document.getElementById('slider-capital');
        const valCapital = document.getElementById('val-capital');

        sliderCapital.addEventListener('input', () => {
            const val = parseFloat(sliderCapital.value);
            this.capital = val / 100;
            valCapital.textContent = `¥${val.toFixed(0)}万`;
            this.tree.capital = this.capital;
            this.recalculate();
        });

        const sliderYears = document.getElementById('slider-years');
        const valYears = document.getElementById('val-years');

        sliderYears.addEventListener('input', () => {
            const val = parseInt(sliderYears.value);
            this.years = val;
            valYears.textContent = `${val} 年`;
            this.tree.years = this.years;
            this.recalculate();
        });
    }

    setupRiskTabs() {
        const tabs = document.querySelectorAll('.risk-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                tabs.forEach(t => t.classList.remove('active'));
                const targetTab = e.currentTarget;
                targetTab.classList.add('active');

                this.risk = targetTab.getAttribute('data-risk');
                this.tree.risk = this.risk;
                this.recalculate();
            });
        });
    }

    recalculate() {
        const activeAlloc = this.allocations[this.risk];
        const rate = activeAlloc.rate / 100;

        // 1. Future Value Compound: FV = PV * (1 + r)^Y
        const multiplier = Math.pow(1 + rate, this.years);
        const finalWealth = this.capital * multiplier;

        // Update Projections values
        document.getElementById('val-proj-total').textContent = `¥${(finalWealth * 100).toFixed(1)}万`;
        document.getElementById('val-proj-mult').textContent = `${multiplier.toFixed(2)} x`;
        document.getElementById('val-rate-pct').textContent = `${activeAlloc.rate}%`;

        // 2. Animate allocation percentages on labels
        this.animateLedgerNum('pct-cash', activeAlloc.cash);
        this.animateLedgerNum('pct-bonds', activeAlloc.bonds);
        this.animateLedgerNum('pct-stocks', activeAlloc.stocks);
        this.animateLedgerNum('pct-crypto', activeAlloc.crypto);

        // 3. Render Circular Donut Chart
        this.renderDonut(activeAlloc);
    }

    animateLedgerNum(elementId, targetVal) {
        const el = document.getElementById(elementId);
        const currentVal = parseInt(el.textContent) || 0;
        
        // Smooth count up/down via GSAP
        const obj = { value: currentVal };
        gsap.to(obj, {
            value: targetVal,
            duration: 0.8,
            ease: 'power2.out',
            onUpdate: () => {
                el.textContent = `${obj.value.toFixed(0)}%`;
            }
        });
    }

    renderDonut(alloc) {
        const circ = 377; // 2 * pi * R (R=60)
        
        // Sums to track offsets
        let currentOffset = 0;

        const animateSegment = (id, percent) => {
            const seg = document.getElementById(id);
            const dashOffset = circ - (percent / 100) * circ;

            // Animate stroke dash configurations
            gsap.to(seg, {
                strokeDasharray: circ,
                strokeDashoffset: currentOffset,
                duration: 0.8,
                ease: 'power2.out'
            });

            // Adjust offset for next stacked segment
            currentOffset += (circ - dashOffset);
        };

        // Render stacked segments (Cash -> Bonds -> Stocks -> Crypto)
        animateSegment('seg-cash', alloc.cash);
        animateSegment('seg-bonds', alloc.bonds);
        animateSegment('seg-stocks', alloc.stocks);
        animateSegment('seg-crypto', alloc.crypto);
    }
}


// ==========================================
// 3. TICKER SIMULATION BAR
// ==========================================

function runTickerFeed() {
    const feed = document.getElementById('ticker-feed');
    const tickers = [
        "BTC/USD: $94,824.20 (+2.1%)",
        "GOLD/USD: $2,422.80 (+0.4%)",
        "AI-INDEX: 824.90 (+5.6%)",
        "ETH/USD: $3,842.10 (-0.2%)",
        "GLOBAL-WEALTH INDEX: +1.4%"
    ];
    
    let tickerIdx = 0;
    
    // Cycle ticker items
    setInterval(() => {
        tickerIdx = (tickerIdx + 1) % tickers.length;
        // Slide out-in
        gsap.to(feed, {
            opacity: 0,
            y: -10,
            duration: 0.4,
            onComplete: () => {
                feed.children[0].textContent = tickers[tickerIdx];
                feed.children[1].textContent = tickers[(tickerIdx + 1) % tickers.length];
                feed.children[2].textContent = tickers[(tickerIdx + 2) % tickers.length];
                gsap.fromTo(feed, { y: 10 }, { y: 0, opacity: 1, duration: 0.4 });
            }
        });
    }, 4000);
}


// ==========================================
// 4. ENGINE BOOT INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Start Capital wealth tree
    const canvas = document.getElementById('wealth-tree-canvas');
    const tree = new WealthTree(canvas);
    tree.loop();

    // Start financial calculator bindings
    new WealthPlanner(tree);

    // Start ticker scroll bar
    runTickerFeed();
});

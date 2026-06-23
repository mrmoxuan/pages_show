// ==========================================
// 1. ZEN FLUID PHYSICS PARTICLE CLASS
// ==========================================

class Particle {
    constructor(x, y, paletteType) {
        this.reset(x, y, paletteType);
        
        // Randomize initial position for ambient particles
        this.x = x || Math.random() * window.innerWidth;
        this.y = y || Math.random() * window.innerHeight;
    }

    reset(x, y, paletteType) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 1.5;
        this.vy = (Math.random() - 0.5) * 1.5;
        this.baseSize = Math.random() * 2.5 + 1;
        this.size = this.baseSize;
        this.alpha = Math.random() * 0.5 + 0.3;
        this.angle = Math.random() * Math.PI * 2;
        this.spin = (Math.random() - 0.5) * 0.05;
        this.life = 1.0;
        this.decay = 0; // 0 = permanent ambient particle

        // Setup colors based on theme palette
        this.paletteType = paletteType;
        this.assignColor();
    }

    assignColor() {
        if (this.paletteType === 'sakura') {
            // Cherry blossom pinks & soft whites
            const h = Math.random() < 0.2 ? 0 : 345 + Math.random() * 15;
            const s = 80 + Math.random() * 20;
            const l = 85 + Math.random() * 10;
            this.color = `hsla(${h}, ${s}%, ${l}%, `;
            this.shape = 'petal';
        } else if (this.paletteType === 'firefly') {
            // Golden yellow firefly embers
            const h = 42 + Math.random() * 15;
            const s = 90 + Math.random() * 10;
            const l = 60 + Math.random() * 15;
            this.color = `hsla(${h}, ${s}%, ${l}%, `;
            this.shape = 'glow';
        } else {
            // Nebula deep cyan & neon violet
            const h = Math.random() < 0.5 ? 180 + Math.random() * 20 : 280 + Math.random() * 30;
            const s = 90 + Math.random() * 10;
            const l = 50 + Math.random() * 20;
            this.color = `hsla(${h}, ${s}%, ${l}%, `;
            this.shape = 'streak';
        }
    }

    update(friction, mouse, tool, gravityIntensity) {
        // Apply velocity and air drag friction
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= friction;
        this.vy *= friction;

        // Apply leaf spin angle
        this.angle += this.spin;

        // Life cycle decay (only for user painted/drawn particles)
        if (this.decay > 0) {
            this.life -= this.decay;
            this.alpha = this.life * 0.8;
            if (this.life <= 0) return false; // dead
        }

        // Apply ambient gravity drift for natural feel (depending on shape)
        if (this.shape === 'petal') {
            this.vy += 0.015; // float downwards
            this.vx += Math.sin(this.angle * 0.5) * 0.02; // wobble drift
        } else if (this.shape === 'glow') {
            this.vy -= 0.008; // float upwards gently like heat embers
            this.vx += Math.sin(this.angle) * 0.04;
        }

        // Force field calculations based on active tool and cursor coords
        if (mouse.active) {
            const dx = this.x - mouse.x;
            const dy = this.y - mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < mouse.radius && dist > 1) {
                const forceFactor = (mouse.radius - dist) / mouse.radius;
                const strength = gravityIntensity * forceFactor;

                if (tool === 'vortex') {
                    // Tangential swirl (vortex) physics + minor pull attraction
                    const tx = -dy / dist;
                    const ty = dx / dist;
                    const pullX = -dx / dist;
                    const pullY = -dy / dist;
                    
                    this.vx += (tx * 1.5 + pullX * 0.35) * strength;
                    this.vy += (ty * 1.5 + pullY * 0.35) * strength;
                } 
                else if (tool === 'attract') {
                    // Center gravity attraction field
                    const pullX = -dx / dist;
                    const pullY = -dy / dist;
                    
                    this.vx += pullX * strength * 1.6;
                    this.vy += pullY * strength * 1.6;
                } 
                else if (tool === 'repel') {
                    // Dispersion repulsion blast field
                    const pushX = dx / dist;
                    const pushY = dy / dist;
                    
                    this.vx += pushX * strength * 2.2;
                    this.vy += pushY * strength * 2.2;
                }
            }
        }

        // Window boundary bounce or wrap arounds
        const w = window.innerWidth;
        const h = window.innerHeight;

        if (this.shape === 'petal') {
            // Wrap petals back to top
            if (this.y > h + 10) { this.y = -10; this.x = Math.random() * w; this.vy = 0.5; }
            if (this.x < -10) this.x = w + 10;
            if (this.x > w + 10) this.x = -10;
        } else if (this.shape === 'glow') {
            // Wrap glow particles back to bottom
            if (this.y < -10) { this.y = h + 10; this.x = Math.random() * w; this.vy = -0.5; }
            if (this.x < -10) this.x = w + 10;
            if (this.x > w + 10) this.x = -10;
        } else {
            // Nebula streaks bounce off edges
            if (this.x < 0) { this.x = 0; this.vx *= -1; }
            if (this.x > w) { this.x = w; this.vx *= -1; }
            if (this.y < 0) { this.y = 0; this.vy *= -1; }
            if (this.y > h) { this.y = h; this.vy *= -1; }
        }

        return true; // alive
    }

    draw(ctx) {
        ctx.save();
        
        if (this.shape === 'petal') {
            // Draw rotated cherry blossom sakura shape
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);
            ctx.beginPath();
            
            // Draw a cute teardrop-style petal curve
            ctx.ellipse(0, 0, this.size * 1.8, this.size * 1.0, 0, 0, Math.PI * 2);
            ctx.fillStyle = this.color + this.alpha + ')';
            ctx.fill();
        } 
        else if (this.shape === 'glow') {
            // Soft glowing firefly dots
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size * 1.5, 0, Math.PI * 2);
            ctx.fillStyle = this.color + this.alpha + ')';
            ctx.fill();
            
            // Outer soft aura layer
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size * 3.5, 0, Math.PI * 2);
            ctx.fillStyle = this.color + (this.alpha * 0.25) + ')';
            ctx.fill();
        } 
        else {
            // Nebula speed streaks (render using velocity tails)
            const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
            const tailX = this.x - this.vx * (speed > 2 ? 3 : 1.5);
            const tailY = this.y - this.vy * (speed > 2 ? 3 : 1.5);

            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(tailX, tailY);
            ctx.strokeStyle = this.color + this.alpha + ')';
            ctx.lineWidth = this.size;
            ctx.lineCap = 'round';
            ctx.stroke();
        }

        ctx.restore();
    }
}


// ==========================================
// 2. MAIN SANDPLAY CONTROLLER & CANVAS LOOP
// ==========================================

class ZenSandbox {
    constructor() {
        this.canvas = document.getElementById('zen-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // System Configs
        this.particles = [];
        this.maxParticles = 4000;
        this.paletteType = 'sakura';
        this.activeTool = 'vortex';
        this.friction = 0.98;
        this.gravityIntensity = 0.08;
        
        // Input tracking
        this.mouse = {
            x: 0,
            y: 0,
            active: false,
            radius: 200
        };

        this.init();
        this.setupEvents();
    }

    init() {
        this.resize();
        this.particles = [];
        this.populateParticles(this.maxParticles);
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    populateParticles(count) {
        const gap = count - this.particles.length;
        if (gap > 0) {
            for (let i = 0; i < gap; i++) {
                this.particles.push(new Particle(null, null, this.paletteType));
            }
        } else if (gap < 0) {
            this.particles.splice(count);
        }
    }

    setupEvents() {
        window.addEventListener('resize', () => {
            this.resize();
        });

        // Pointer tracks
        const updatePointer = (e) => {
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            
            this.mouse.x = clientX;
            this.mouse.y = clientY;

            // Spawns particles on drag in Paint Mode
            if (this.mouse.active && this.activeTool === 'paint') {
                this.spawnPaintedParticles(6);
            }
        };

        this.canvas.addEventListener('mousedown', (e) => {
            this.mouse.active = true;
            updatePointer(e);
        });

        this.canvas.addEventListener('touchstart', (e) => {
            this.mouse.active = true;
            updatePointer(e);
        }, { passive: true });

        this.canvas.addEventListener('mousemove', updatePointer);
        this.canvas.addEventListener('touchmove', updatePointer, { passive: true });

        window.addEventListener('mouseup', () => this.mouse.active = false);
        window.addEventListener('touchend', () => this.mouse.active = false);
    }

    spawnPaintedParticles(amount) {
        for (let i = 0; i < amount; i++) {
            // Paint mode spawns decaying short-lived sparks
            const p = new Particle(this.mouse.x, this.mouse.y, this.paletteType);
            
            // Random blast velocity outwards
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4 + 1.5;
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed;
            
            p.decay = 0.015 + Math.random() * 0.015; // dies in 30-60 frames
            p.baseSize = Math.random() * 4 + 2;
            p.size = p.baseSize;

            this.particles.push(p);
        }

        // Enforce max boundary limit so canvas doesn't lag from overspawning
        if (this.particles.length > 9000) {
            this.particles.splice(0, this.particles.length - 9000);
        }
    }

    clear() {
        this.particles = [];
    }

    reset() {
        this.clear();
        this.populateParticles(this.maxParticles);
    }

    setPalette(palette) {
        this.paletteType = palette;
        // Transform existing ambient particles color
        this.particles.forEach(p => {
            if (p.decay === 0) { // only transform permanent particles
                p.paletteType = palette;
                p.assignColor();
            }
        });
    }

    loop() {
        // Semi-transparent clears to create glowing trails
        if (this.paletteType === 'nebula') {
            // Streaks look best with high trail effect (lower alpha wipe)
            this.ctx.fillStyle = 'rgba(7, 7, 9, 0.15)';
        } else {
            // Sakura/Fireflies look best with clear sharp renders
            this.ctx.fillStyle = 'rgba(7, 7, 9, 0.28)';
        }
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Update and Draw Particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            const alive = p.update(this.friction, this.mouse, this.activeTool, this.gravityIntensity);
            
            if (alive) {
                p.draw(this.ctx);
            } else {
                // Remove dead painted particles
                this.particles.splice(i, 1);
            }
        }

        // Draw soft cursor range indicator when clicking
        if (this.mouse.active && this.activeTool !== 'paint') {
            this.ctx.beginPath();
            this.ctx.arc(this.mouse.x, this.mouse.y, this.mouse.radius, 0, Math.PI * 2);
            
            let strokeColor = 'rgba(255, 255, 255, 0.03)';
            if (this.paletteType === 'sakura') strokeColor = 'rgba(255, 183, 197, 0.08)';
            if (this.paletteType === 'firefly') strokeColor = 'rgba(229, 184, 105, 0.08)';
            if (this.paletteType === 'nebula') strokeColor = 'rgba(124, 226, 232, 0.08)';
            
            this.ctx.strokeStyle = strokeColor;
            this.ctx.lineWidth = 1.5;
            this.ctx.stroke();
        }

        requestAnimationFrame(() => this.loop());
    }
}


// ==========================================
// 3. PAGE INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Start Zen Sandbox
    const sandbox = new ZenSandbox();
    sandbox.loop();

    // 1. Tool selectors
    const toolButtons = document.querySelectorAll('.tool-btn');
    toolButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update active state
            toolButtons.forEach(b => b.classList.remove('active'));
            const targetBtn = e.currentTarget;
            targetBtn.classList.add('active');
            
            // Set tool
            const tool = targetBtn.getAttribute('data-tool');
            sandbox.activeTool = tool;

            // Trigger a quick GSAP scale bump on click feedback
            gsap.fromTo(targetBtn, { scale: 0.95 }, { scale: 1.0, duration: 0.3, ease: 'back.out' });
        });
    });

    // 2. Palette selectors
    const paletteButtons = document.querySelectorAll('.palette-btn');
    paletteButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            paletteButtons.forEach(b => b.classList.remove('active'));
            const targetBtn = e.currentTarget;
            targetBtn.classList.add('active');
            
            const palette = targetBtn.getAttribute('data-palette');
            sandbox.setPalette(palette);
            
            // GSAP flash effect on canvas
            gsap.fromTo('#zen-canvas', { opacity: 0.75 }, { opacity: 1.0, duration: 0.5 });
        });
    });

    // 3. Sliders listener
    const frictionSlider = document.getElementById('slider-friction');
    frictionSlider.addEventListener('input', () => {
        const val = parseInt(frictionSlider.value) / 1000;
        sandbox.friction = val;
    });

    const countSlider = document.getElementById('slider-count');
    countSlider.addEventListener('input', () => {
        const count = parseInt(countSlider.value);
        sandbox.maxParticles = count;
        sandbox.populateParticles(count);
    });

    // 4. Actions
    const clearBtn = document.getElementById('btn-clear-canvas');
    clearBtn.addEventListener('click', () => {
        sandbox.clear();
        // Scale down count slider dynamically to represent empty slate
        countSlider.value = 1000;
        sandbox.maxParticles = 1000;
    });

    const resetBtn = document.getElementById('btn-reset-physics');
    resetBtn.addEventListener('click', () => {
        sandbox.reset();
        countSlider.value = 4000;
        sandbox.maxParticles = 4000;
        gsap.fromTo('#zen-canvas', { opacity: 0.5 }, { opacity: 1.0, duration: 0.6 });
    });
});

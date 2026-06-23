// ==========================================
// 1. CONSTELLATION BACKDROP PARTICLE SYSTEM
// ==========================================

class BackdropSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.particleCount = 100;
        this.baseSpeed = 0.4;
        this.warpSpeedMultiplier = 1.0; // Grows during page transitions

        // Mouse repeller field
        this.mouse = { x: null, y: null, radius: 130 };

        this.init();
        this.setupEvents();
    }

    init() {
        this.resize();
        this.particles = [];
        
        for (let i = 0; i < this.particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * this.baseSpeed,
                vy: (Math.random() - 0.5) * this.baseSpeed,
                size: Math.random() * 2 + 1,
                alpha: Math.random() * 0.5 + 0.3
            });
        }
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    setupEvents() {
        window.addEventListener('resize', () => this.resize());
        
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });

        window.addEventListener('mouseleave', () => {
            this.mouse.x = null;
            this.mouse.y = null;
        });
    }

    update() {
        this.particles.forEach(p => {
            // Apply speed factor (accelerates on warp transitions)
            p.x += p.vx * this.warpSpeedMultiplier;
            p.y += p.vy * this.warpSpeedMultiplier;

            // Boundary wrap around
            if (p.x < 0) p.x = this.canvas.width;
            if (p.x > this.canvas.width) p.x = 0;
            if (p.y < 0) p.y = this.canvas.height;
            if (p.y > this.canvas.height) p.y = 0;

            // Mouse repulsion field
            if (this.mouse.x !== null) {
                const dx = p.x - this.mouse.x;
                const dy = p.y - this.mouse.y;
                const dist = Math.sqrt(dx*dx + dy*dy);

                if (dist < this.mouse.radius) {
                    const force = (this.mouse.radius - dist) / this.mouse.radius;
                    // Push particle gently away from mouse coords
                    p.x += (dx / dist) * force * 1.5;
                    p.y += (dy / dist) * force * 1.5;
                }
            }
        });
    }

    draw() {
        // Soft wipe to create minor streaks in high speed warp
        if (this.warpSpeedMultiplier > 2.0) {
            this.ctx.fillStyle = 'rgba(5, 6, 11, 0.25)';
        } else {
            this.ctx.fillStyle = 'rgba(5, 6, 11, 1.0)';
        }
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const maxConnectionDist = 110;

        // Draw connections
        for (let i = 0; i < this.particles.length; i++) {
            const pA = this.particles[i];
            
            for (let j = i + 1; j < this.particles.length; j++) {
                const pB = this.particles[j];
                const dx = pA.x - pB.x;
                const dy = pA.y - pB.y;
                const dist = Math.sqrt(dx*dx + dy*dy);

                if (dist < maxConnectionDist) {
                    const alpha = (1 - dist / maxConnectionDist) * 0.15;
                    this.ctx.beginPath();
                    this.ctx.moveTo(pA.x, pA.y);
                    this.ctx.lineTo(pB.x, pB.y);
                    this.ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
                    this.ctx.lineWidth = 0.5;
                    this.ctx.stroke();
                }
            }
        }

        // Draw particle nodes
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        this.particles.forEach(p => {
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }

    triggerWarp() {
        // Slowly ramp up speeds
        gsap.to(this, {
            warpSpeedMultiplier: 45.0,
            duration: 1.0,
            ease: 'power2.in'
        });
    }
}


// ==========================================
// 2. 3D PARALLAX CARD TILT & GLOW DETECTORS
// ==========================================

class CardTiltController {
    constructor() {
        this.cards = document.querySelectorAll('.gateway-card');
        this.init();
    }

    init() {
        this.cards.forEach(card => {
            card.addEventListener('mousemove', (e) => this.handleMouseMove(e, card));
            card.addEventListener('mouseleave', (cardEvent) => this.handleMouseLeave(card));
        });
    }

    handleMouseMove(e, card) {
        const rect = card.getBoundingClientRect();
        
        // Mouse coordinate offsets relative to center of card
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        
        // Spotlight tracking CSS custom properties
        card.style.setProperty('--x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--y', `${e.clientY - rect.top}px`);

        // Compute 3D rotations angles
        const rotX = -y / 15; // pitch
        const rotY = x / 15;  // yaw

        // Apply smooth spring rotation via GSAP
        gsap.to(card, {
            rotateX: rotX,
            rotateY: rotY,
            scale: 1.03,
            duration: 0.3,
            ease: 'power2.out'
        });
    }

    handleMouseLeave(card) {
        // Return back to default flat position
        gsap.to(card, {
            rotateX: 0,
            rotateY: 0,
            scale: 1.0,
            duration: 0.5,
            ease: 'power2.out'
        });
    }
}


// ==========================================
// 3. SCI-FI CINEMATIC PAGE TRANSITIONS
// ==========================================

class TransitionManager {
    constructor(backdropInstance) {
        this.backdrop = backdropInstance;
        this.links = document.querySelectorAll('.gateway-card');
        this.overlay = document.getElementById('transition-overlay');
        this.tunnel = this.overlay.querySelector('.warp-tunnel');
        
        this.init();
    }

    init() {
        this.links.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetUrl = link.getAttribute('href');
                this.executeWarp(targetUrl);
            });
        });
    }

    executeWarp(targetUrl) {
        // 1. Accelerate backdrop particles to warp speed lines
        this.backdrop.triggerWarp();

        // 2. Animate HUD screen mask fades in
        const tl = gsap.timeline({
            onComplete: () => {
                window.location.href = targetUrl;
            }
        });

        // Show tunnel
        this.overlay.style.pointerEvents = 'auto';
        tl.to(this.overlay, {
            opacity: 1.0,
            duration: 0.4
        }, 0)
        .to(this.tunnel, {
            scale: 500,
            duration: 0.8,
            ease: 'power3.in'
        }, 0);
    }
}


// ==========================================
// 4. MAIN ENGINES BOOTSTRAP
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Start constellation canvas
    const canvas = document.getElementById('portal-backdrop-canvas');
    const backdrop = new BackdropSystem(canvas);
    backdrop.loop();

    // Start 3D card tilt triggers
    new CardTiltController();

    // Start warp transitions manager
    new TransitionManager(backdrop);
});

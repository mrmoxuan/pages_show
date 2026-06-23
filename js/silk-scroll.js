// ==========================================
// 1. VERLET CLOTH PHYSICS ENGINE FOR SILK
// ==========================================

class SilkPhysics {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Physics configuration
        this.cols = 20;
        this.rows = 15;
        this.spacingX = 35;
        this.spacingY = 25;
        this.gravity = 0.25;
        this.gravityDirection = 1; // 1 = down, -1 = up
        this.airResistance = 0.985;
        this.physicsIterations = 5;
        
        // Dynamic factors
        this.windActive = true;
        this.windStrength = 0.2;
        this.colorThemeIndex = 0;
        this.time = 0;

        // Mouse interaction
        this.mouse = {
            x: 0,
            y: 0,
            px: 0,
            py: 0,
            down: false,
            radius: 80,
            force: 8
        };

        // 3D Camera / Projection config
        this.focalLength = 500;
        this.cameraZ = 200;
        
        this.particles = [];
        this.constraints = [];
        
        this.init();
        this.setupEvents();
    }

    init() {
        this.resize();
        this.particles = [];
        this.constraints = [];

        const startX = (this.canvas.width - (this.cols - 1) * this.spacingX) / 2;
        const startY = 80;

        // Create 3D particles grid
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const x = startX + c * this.spacingX;
                const y = startY + r * this.spacingY;
                const z = (Math.sin(c * 0.5) + Math.cos(r * 0.5)) * 10; // slightly curved start

                const p = {
                    x: x,
                    y: y,
                    z: z,
                    oldx: x,
                    oldy: y,
                    oldz: z,
                    px: x, // projected screen X
                    py: y, // projected screen Y
                    pinned: r === 0, // pin the top row
                    color: ''
                };
                
                // Pin corner nodes a bit wider to drape beautifully
                if (r === 0 && (c === 0 || c === this.cols - 1)) {
                    p.pinned = true;
                }

                this.particles.push(p);
            }
        }

        // Add constraints
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const index = r * this.cols + c;

                // Horizontal link
                if (c < this.cols - 1) {
                    this.constraints.push({
                        pA: this.particles[index],
                        pB: this.particles[index + 1],
                        length: this.spacingX
                    });
                }

                // Vertical link
                if (r < this.rows - 1) {
                    this.constraints.push({
                        pA: this.particles[index],
                        pB: this.particles[index + this.cols],
                        length: this.spacingY
                    });
                }
                
                // Diagonal links (shear constraints for silk stability)
                if (r < this.rows - 1 && c < this.cols - 1) {
                    this.constraints.push({
                        pA: this.particles[index],
                        pB: this.particles[index + this.cols + 1],
                        length: Math.sqrt(this.spacingX * this.spacingX + this.spacingY * this.spacingY)
                    });
                }
            }
        }
    }

    resize() {
        this.canvas.width = this.canvas.parentElement.clientWidth;
        this.canvas.height = this.canvas.parentElement.clientHeight;
    }

    setupEvents() {
        window.addEventListener('resize', () => {
            this.resize();
            this.init();
        });

        // Mouse movements
        const updateMouse = (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            
            this.mouse.px = this.mouse.x;
            this.mouse.py = this.mouse.y;
            this.mouse.x = clientX - rect.left;
            this.mouse.y = clientY - rect.top;
        };

        this.canvas.addEventListener('mousemove', updateMouse);
        this.canvas.addEventListener('touchmove', updateMouse, { passive: true });

        this.canvas.addEventListener('mousedown', (e) => {
            this.mouse.down = true;
            updateMouse(e);
        });
        
        this.canvas.addEventListener('touchstart', (e) => {
            this.mouse.down = true;
            updateMouse(e);
        }, { passive: true });

        window.addEventListener('mouseup', () => this.mouse.down = false);
        window.addEventListener('touchend', () => this.mouse.down = false);
    }

    update() {
        this.time += 0.03;
        
        // 1. Apply Forces (Gravity, Wind, Mouse)
        const windZ = this.windActive ? Math.sin(this.time * 1.5) * 5 * this.windStrength : 0;
        const windX = this.windActive ? Math.cos(this.time * 0.8) * 2 * this.windStrength : 0;
        
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            if (p.pinned) continue;

            // Verlet Integration
            const vx = (p.x - p.oldx) * this.airResistance;
            const vy = (p.y - p.oldy) * this.airResistance;
            const vz = (p.z - p.oldz) * this.airResistance;

            p.oldx = p.x;
            p.oldy = p.y;
            p.oldz = p.z;

            // Apply base gravity
            p.y += vy + (this.gravity * this.gravityDirection);
            p.x += vx;
            p.z += vz;

            // Wind Force (dynamic spatial frequency waves)
            if (this.windActive) {
                // Wave propagation based on X index
                const r = Math.floor(i / this.cols);
                const c = i % this.cols;
                const wave = Math.sin(this.time * 2 + c * 0.4 + r * 0.2);
                p.z += wave * this.windStrength * 1.8;
                p.x += Math.cos(this.time + r * 0.3) * this.windStrength * 0.5;
            }

            // Mouse Push & Pull
            const dx = p.x - this.mouse.x;
            const dy = p.y - this.mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < this.mouse.radius) {
                // Apply a 3D bulging force when hovered, pull when dragged
                const forceFactor = (this.mouse.radius - dist) / this.mouse.radius;
                
                if (this.mouse.down) {
                    // Drag points along with mouse direction
                    p.x += (this.mouse.x - this.mouse.px) * forceFactor * 1.2;
                    p.y += (this.mouse.y - this.mouse.py) * forceFactor * 1.2;
                    p.z -= 8 * forceFactor; // drag pushes silk "deeper"
                } else {
                    // Push points outwards/inwards based on hover
                    p.z += this.mouse.force * forceFactor * 2;
                    p.x += (dx / dist) * this.mouse.force * forceFactor * 0.5;
                }
            }
        }

        // 2. Solve Constraints
        for (let iter = 0; iter < this.physicsIterations; iter++) {
            for (let i = 0; i < this.constraints.length; i++) {
                const c = this.constraints[i];
                const dx = c.pB.x - c.pA.x;
                const dy = c.pB.y - c.pA.y;
                const dz = c.pB.z - c.pA.z;
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                
                if (dist === 0) continue;

                const diff = (c.length - dist) / dist * 0.5;
                const offsetX = dx * diff;
                const offsetY = dy * diff;
                const offsetZ = dz * diff;

                if (!c.pA.pinned) {
                    c.pA.x -= offsetX;
                    c.pA.y -= offsetY;
                    c.pA.z -= offsetZ;
                }
                if (!c.pB.pinned) {
                    c.pB.x += offsetX;
                    c.pB.y += offsetY;
                    c.pB.z += offsetZ;
                }
            }
        }

        // 3. Project 3D positions to 2D
        const centerX = this.canvas.width / 2;
        const centerY = 50;

        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            
            // Perspective ratio
            const scale = this.focalLength / (this.focalLength + p.z + this.cameraZ);
            
            // Center the grid coordinates relative to 3D center
            p.px = centerX + (p.x - centerX) * scale;
            p.py = centerY + (p.y - centerY) * scale;
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Silk Color Themes (Gold, Blue, Emerald Green)
        const themes = [
            { h: 42, s: 60, l: 45 },  // Gold
            { h: 220, s: 65, l: 38 }, // Imperial Blue
            { h: 160, s: 50, l: 30 }  // Jade Green
        ];
        const theme = themes[this.colorThemeIndex];

        // Light vector (from top right front)
        const light = { x: 0.6, y: -0.6, z: -0.8 };
        const mag = Math.sqrt(light.x*light.x + light.y*light.y + light.z*light.z);
        light.x /= mag; light.y /= mag; light.z /= mag;

        // Render silk as grid of shaded triangles
        for (let r = 0; r < this.rows - 1; r++) {
            for (let c = 0; c < this.cols - 1; c++) {
                const idx0 = r * this.cols + c;
                const idx1 = r * this.cols + (c + 1);
                const idx2 = (r + 1) * this.cols + c;
                const idx3 = (r + 1) * this.cols + (c + 1);

                const p0 = this.particles[idx0];
                const p1 = this.particles[idx1];
                const p2 = this.particles[idx2];
                const p3 = this.particles[idx3];

                // Render two triangles per grid cell for 3D realism
                this.drawShadedTriangle(p0, p1, p2, light, theme);
                this.drawShadedTriangle(p1, p3, p2, light, theme);
            }
        }
    }

    drawShadedTriangle(pA, pB, pC, light, theme) {
        // Calculate Normal of Triangle in 3D
        const ux = pB.x - pA.x;
        const uy = pB.y - pA.y;
        const uz = pB.z - pA.z;

        const vx = pC.x - pA.x;
        const vy = pC.y - pA.y;
        const vz = pC.z - pA.z;

        // Cross Product
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;

        // Normalize
        const nMag = Math.sqrt(nx*nx + ny*ny + nz*nz);
        if (nMag === 0) return;
        nx /= nMag; ny /= nMag; nz /= nMag;

        // Dot product for diffuse lighting
        const dot = nx * light.x + ny * light.y + nz * light.z;
        const diffuse = Math.max(0, dot);

        // Specular highlight representing sheen of silk
        const spec = Math.pow(Math.max(0, nz), 10) * 0.45;

        // Compute color lighting factors
        const lightValue = 0.25 + diffuse * 0.5 + spec;
        
        // Dynamic Hue Shift based on depth Z to make fold creases pop visually
        const avgZ = (pA.z + pB.z + pC.z) / 3;
        const zShift = avgZ * 0.15;
        
        const h = (theme.h + zShift) % 360;
        const s = theme.s;
        const l = Math.min(90, Math.max(10, theme.l + (lightValue - 0.5) * 55));

        // Draw path
        this.ctx.beginPath();
        this.ctx.moveTo(pA.px, pA.py);
        this.ctx.lineTo(pB.px, pB.py);
        this.ctx.lineTo(pC.px, pC.py);
        this.ctx.closePath();

        this.ctx.fillStyle = `hsl(${h}, ${s}%, ${l}%)`;
        this.ctx.fill();
        
        // Draw very thin strokes of same color to avoid gap artifacts between triangles
        this.ctx.strokeStyle = `hsl(${h}, ${s}%, ${l}%)`;
        this.ctx.lineWidth = 0.4;
        this.ctx.stroke();
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }

    toggleWind() {
        this.windActive = !this.windActive;
        return this.windActive;
    }

    cycleColor() {
        this.colorThemeIndex = (this.colorThemeIndex + 1) % 3;
        return this.colorThemeIndex;
    }

    invertGravity() {
        this.gravityDirection *= -1;
        return this.gravityDirection;
    }
}


// ==========================================
// 2. 3D ANCIENT SCROLL EXPANSION ANIMATION
// ==========================================

class ScrollManager {
    constructor() {
        this.scroll = document.getElementById('ancient-scroll');
        this.paper = this.scroll.querySelector('.scroll-paper');
        this.rollerLeft = this.scroll.querySelector('.roller-left');
        this.rollerRight = this.scroll.querySelector('.roller-right');
        this.scrollContent = this.scroll.querySelector('.scroll-content-inner');
        this.toggleBtn = document.getElementById('btn-scroll-toggle');
        
        this.isOpen = false;
        this.isAnimating = false;
        
        this.init();
    }

    init() {
        // Toggle button click listener
        this.toggleBtn.addEventListener('click', () => this.toggleScroll());

        // Dynamic scroll inside the paper container using mouse wheel
        const paperClipper = this.scroll.querySelector('.scroll-content-clipper');
        paperClipper.addEventListener('wheel', (e) => {
            if (!this.isOpen) return;
            e.preventDefault();
            // Scroll content horizontally based on vertical scroll inputs
            gsap.to(paperClipper, {
                scrollLeft: paperClipper.scrollLeft + e.deltaY * 1.5,
                duration: 0.4,
                ease: 'power2.out'
            });
        }, { passive: false });
    }

    toggleScroll() {
        if (this.isAnimating) return;
        this.isAnimating = true;

        const maxPaperWidth = Math.min(1000, window.innerWidth * 0.85);

        if (!this.isOpen) {
            // OPEN THE SCROLL
            this.toggleBtn.textContent = '收起画卷';
            this.paper.classList.add('expanded');

            // Quick timeline for unrolling animation
            const tl = gsap.timeline({
                onComplete: () => {
                    this.isOpen = true;
                    this.isAnimating = false;
                }
            });

            // 1. Expand the paper width
            // 2. Translate rollers outwards
            // 3. Add rotations to rollers during movement
            tl.to(this.paper, {
                width: maxPaperWidth,
                duration: 1.8,
                ease: 'power3.inOut'
            }, 0)
            .to(this.rollerLeft, {
                x: -maxPaperWidth / 2,
                rotationY: -720,
                duration: 1.8,
                ease: 'power3.inOut'
            }, 0)
            .to(this.rollerRight, {
                x: maxPaperWidth / 2,
                rotationY: 720,
                duration: 1.8,
                ease: 'power3.inOut'
            }, 0);

            // Add a subtle bounce reveal for content inside
            tl.fromTo(this.scrollContent, {
                opacity: 0,
                x: -30
            }, {
                opacity: 1,
                x: 0,
                duration: 1,
                ease: 'power2.out'
            }, 0.8);

        } else {
            // CLOSE THE SCROLL
            this.toggleBtn.textContent = '展开画卷';
            this.paper.classList.remove('expanded');

            const tl = gsap.timeline({
                onComplete: () => {
                    this.isOpen = false;
                    this.isAnimating = false;
                }
            });

            tl.to(this.scrollContent, {
                opacity: 0,
                x: -30,
                duration: 0.5,
                ease: 'power2.in'
            }, 0)
            .to(this.paper, {
                width: 0,
                duration: 1.5,
                ease: 'power3.inOut'
            }, 0.2)
            .to(this.rollerLeft, {
                x: 0,
                rotationY: 0,
                duration: 1.5,
                ease: 'power3.inOut'
            }, 0.2)
            .to(this.rollerRight, {
                x: 0,
                rotationY: 0,
                duration: 1.5,
                ease: 'power3.inOut'
            }, 0.2);
        }
    }
}


// ==========================================
// 3. EXECUTION INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Start Silk Canvas Physics
    const canvas = document.getElementById('silk-canvas');
    const silkPhysics = new SilkPhysics(canvas);
    silkPhysics.loop();

    // Start Scroll Expansion Engine
    new ScrollManager();

    // Setup control panel buttons
    const windBtn = document.getElementById('btn-wind-toggle');
    const colorBtn = document.getElementById('btn-color-theme');
    const gravityBtn = document.getElementById('btn-gravity-invert');

    windBtn.addEventListener('click', () => {
        const active = silkPhysics.toggleWind();
        if (active) {
            windBtn.classList.add('active');
        } else {
            windBtn.classList.remove('active');
        }
    });

    colorBtn.addEventListener('click', () => {
        silkPhysics.cycleColor();
        
        // Add a visual flash effect when theme changes
        gsap.fromTo(canvas, { opacity: 0.65 }, { opacity: 1, duration: 0.6 });
    });

    gravityBtn.addEventListener('click', () => {
        const dir = silkPhysics.invertGravity();
        // Temporarily animate button scale as feedback
        gsap.fromTo(gravityBtn, { scale: 0.9 }, { scale: 1, duration: 0.3, ease: 'back.out' });
        
        if (dir === -1) {
            gravityBtn.classList.add('active');
        } else {
            gravityBtn.classList.remove('active');
        }
    });
});

// ==========================================
// 1. ENGINE ASSEMBLY BLUEPRINT ENGINE
// ==========================================

class ThrusterBlueprint {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Customizer Configs
        this.activeColor = '#ff7b00'; // Default orange
        this.activeMaterial = 'carbon';
        this.ignitionLevel = 0.65;
        this.magneticField = 38;
        this.explodeFactor = 0.0; // 0 = assembled, 1 = fully exploded
        
        // Physics / Particle loop config
        this.sparks = [];
        this.angle = 0;
        this.time = 0;

        // Interaction
        this.mouse = { x: 0, y: 0, down: false };
        this.dragOffset = { x: 0, y: 0 };
        this.viewOffset = { x: 0, y: 0 };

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

        // Mouse Drag to pan view slightly for 3D illusion
        let isDragging = false;
        const dragStart = (e) => {
            isDragging = true;
            this.mouse.x = e.touches ? e.touches[0].clientX : e.clientX;
            this.mouse.y = e.touches ? e.touches[0].clientY : e.clientY;
        };

        const dragMove = (e) => {
            if (!isDragging) return;
            const x = e.touches ? e.touches[0].clientX : e.clientX;
            const y = e.touches ? e.touches[0].clientY : e.clientY;
            
            const dx = x - this.mouse.x;
            const dy = y - this.mouse.y;

            // Pan view slightly
            this.viewOffset.x = Math.min(60, Math.max(-60, this.viewOffset.x + dx * 0.5));
            this.viewOffset.y = Math.min(40, Math.max(-40, this.viewOffset.y + dy * 0.5));

            this.mouse.x = x;
            this.mouse.y = y;
        };

        const dragEnd = () => isDragging = false;

        this.canvas.addEventListener('mousedown', dragStart);
        this.canvas.addEventListener('mousemove', dragMove);
        window.addEventListener('mouseup', dragEnd);

        this.canvas.addEventListener('touchstart', dragStart, { passive: true });
        this.canvas.addEventListener('touchmove', dragMove, { passive: true });
        window.addEventListener('touchend', dragEnd);
    }

    update() {
        this.time += 0.02;
        this.angle += 0.01 + this.ignitionLevel * 0.04;

        // Auto center view drift back to 0 slowly
        this.viewOffset.x *= 0.95;
        this.viewOffset.y *= 0.95;

        // Update plasma sparks shooting out from the nozzle
        // Nozzle is on the right side of the engine
        const nozzleX = this.canvas.width / 2 + 100 + this.explodeFactor * 120 + this.viewOffset.x;
        const nozzleY = this.canvas.height / 2 + this.viewOffset.y;

        // Spawn rate based on ignition power
        if (Math.random() < this.ignitionLevel * 0.8) {
            this.sparks.push({
                x: nozzleX,
                y: nozzleY + (Math.random() - 0.5) * 30,
                vx: 5 + Math.random() * 8 + this.ignitionLevel * 10,
                vy: (Math.random() - 0.5) * 4,
                alpha: 1.0,
                size: Math.random() * 3 + 1,
                decay: 0.02 + Math.random() * 0.02
            });
        }

        // Update sparks
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const s = this.sparks[i];
            s.x += s.vx;
            s.y += s.vy;
            s.alpha -= s.decay;
            if (s.alpha <= 0 || s.x > this.canvas.width + 20) {
                this.sparks.splice(i, 1);
            }
        }

        // Dynamically update coordinate position tags relative to blueprint components
        this.updateTelemetryTags();
    }

    updateTelemetryTags() {
        const cx = this.canvas.width / 2 + this.viewOffset.x;
        const cy = this.canvas.height / 2 + this.viewOffset.y;

        // Coordinates of elements in exploded diagram
        const coreX = cx + 0;
        const coreY = cy;

        const magnetX = cx - 50 - this.explodeFactor * 40;
        const magnetY = cy - 70;

        const nozzleX = cx + 110 + this.explodeFactor * 120;
        const nozzleY = cy + 40;

        // Reposition HTML tags
        const tagCore = document.getElementById('tag-core');
        const tagMagnet = document.getElementById('tag-magnet');
        const tagNozzle = document.getElementById('tag-nozzle');

        if (tagCore) {
            tagCore.style.left = `${coreX}px`;
            tagCore.style.top = `${coreY}px`;
        }
        if (tagMagnet) {
            tagMagnet.style.left = `${magnetX}px`;
            tagMagnet.style.top = `${magnetY}px`;
        }
        if (tagNozzle) {
            tagNozzle.style.left = `${nozzleX}px`;
            tagNozzle.style.top = `${nozzleY}px`;
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        const cx = this.canvas.width / 2 + this.viewOffset.x;
        const cy = this.canvas.height / 2 + this.viewOffset.y;

        // 1. Draw Technical HUD lines
        this.drawHUDLines(cx, cy);

        // 2. Draw Explode Connecting Axis Lines
        if (this.explodeFactor > 0.05) {
            this.ctx.beginPath();
            this.ctx.setLineDash([5, 5]);
            this.ctx.moveTo(cx - 260, cy);
            this.ctx.lineTo(cx + 260, cy);
            this.ctx.strokeStyle = 'rgba(0, 225, 255, 0.15)';
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }

        // Draw component 1: Injector Assembly (Leftmost)
        const injectorX = cx - 140 - this.explodeFactor * 100;
        this.drawInjector(injectorX, cy);

        // Draw component 2: Superconducting Magnets
        const magnetX = cx - 50 - this.explodeFactor * 40;
        this.drawMagnets(magnetX, cy);

        // Draw component 3: Ignition core (Center)
        const coreX = cx;
        this.drawCore(coreX, cy);

        // Draw component 4: Divergent Expansion Nozzle (Rightmost)
        const nozzleX = cx + 110 + this.explodeFactor * 120;
        this.drawNozzle(nozzleX, cy);

        // 3. Draw plasma sparks emitting from Nozzle
        this.ctx.save();
        for (let i = 0; i < this.sparks.length; i++) {
            const s = this.sparks[i];
            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(255, 123, 0, ${s.alpha})`;
            this.ctx.shadowColor = '#ff7b00';
            this.ctx.shadowBlur = 8;
            this.ctx.fill();
        }
        this.ctx.restore();
    }

    drawHUDLines(cx, cy) {
        this.ctx.save();
        
        // Draw crosshairs
        this.ctx.beginPath();
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        this.ctx.lineWidth = 1;
        this.ctx.moveTo(cx, 50);
        this.ctx.lineTo(cx, this.canvas.height - 50);
        this.ctx.moveTo(50, cy);
        this.ctx.lineTo(this.canvas.width - 50, cy);
        this.ctx.stroke();

        // Draw concentric coordinate circles
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, 180, 0, Math.PI * 2);
        this.ctx.arc(cx, cy, 260, 0, Math.PI * 2);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.015)';
        this.ctx.stroke();

        // Draw corners corner metrics
        this.ctx.fillStyle = 'rgba(255,255,255,0.2)';
        this.ctx.font = '9px monospace';
        this.ctx.fillText("GRID RESOLUTION: 0.1mm", 30, 40);
        this.ctx.fillText(`AXIS X: ${cx.toFixed(0)} Y: ${cy.toFixed(0)}`, 30, 55);

        this.ctx.restore();
    }

    drawInjector(x, y) {
        this.ctx.save();
        
        // Draw injector base backing
        this.ctx.beginPath();
        this.ctx.rect(x - 40, y - 60, 25, 120);
        this.ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        this.ctx.fillStyle = 'rgba(9, 11, 20, 0.8)';
        this.ctx.lineWidth = 1.5;
        this.ctx.fill();
        this.ctx.stroke();

        // Draw tubes
        this.ctx.beginPath();
        this.ctx.moveTo(x - 15, y - 35);
        this.ctx.lineTo(x + 10, y - 35);
        this.ctx.lineTo(x + 10, y - 20);
        this.ctx.lineTo(x + 20, y - 20);
        
        this.ctx.moveTo(x - 15, y + 35);
        this.ctx.lineTo(x + 10, y + 35);
        this.ctx.lineTo(x + 10, y + 20);
        this.ctx.lineTo(x + 20, y + 20);

        this.ctx.strokeStyle = this.activeColor;
        this.ctx.lineWidth = 1.5;
        this.ctx.stroke();

        // Highlight brackets
        this.ctx.beginPath();
        this.ctx.rect(x - 15, y - 50, 6, 100);
        this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.restore();
    }

    drawMagnets(x, y) {
        this.ctx.save();
        
        // Superconducting coils loop
        const loopCount = 4;
        const coilWidth = 14;

        for (let i = 0; i < loopCount; i++) {
            const cx = x + (i * 20);
            
            // Draw magnetic coils (top and bottom)
            this.ctx.beginPath();
            this.ctx.rect(cx - 5, y - 85, coilWidth, 35);
            this.ctx.rect(cx - 5, y + 50, coilWidth, 35);
            
            this.ctx.fillStyle = 'rgba(9,11,20,0.85)';
            this.ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            this.ctx.lineWidth = 1.2;
            this.ctx.fill();
            this.ctx.stroke();

            // Inner super-conduct wires
            this.ctx.beginPath();
            this.ctx.rect(cx - 2, y - 80, 8, 25);
            this.ctx.rect(cx - 2, y + 55, 8, 25);
            this.ctx.fillStyle = 'rgba(0, 225, 255, 0.1)';
            this.ctx.strokeStyle = varColorHex(this.activeColor, 0.6);
            this.ctx.fill();
            this.ctx.stroke();
        }

        // Draw magnetic force arcs enclosing it
        const fieldStrength = (this.magneticField / 60) * 1.5;
        this.ctx.beginPath();
        this.ctx.ellipse(x + 30, y, 45, 95 + Math.sin(this.time * 5) * 3, 0, 0, Math.PI * 2);
        this.ctx.strokeStyle = `rgba(0, 225, 255, ${0.05 + fieldStrength * 0.1})`;
        this.ctx.setLineDash([4, 6]);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.restore();
    }

    drawCore(x, y) {
        this.ctx.save();

        const pulse = 1.0 + Math.sin(this.time * 8) * 0.03 * this.ignitionLevel;
        const size = 45 * pulse;

        // Draw plasma halo
        this.ctx.beginPath();
        this.ctx.arc(x, y, size * 1.2, 0, Math.PI * 2);
        this.ctx.fillStyle = varColorHex(this.activeColor, 0.12);
        this.ctx.fill();

        // Draw core body capsules
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(12, 15, 25, 0.9)';
        this.ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        this.ctx.lineWidth = 1.5;
        this.ctx.fill();
        this.ctx.stroke();

        // Inner glowing core nucleus
        this.ctx.beginPath();
        this.ctx.arc(x, y, size * 0.45, 0, Math.PI * 2);
        this.ctx.fillStyle = this.activeColor;
        this.ctx.shadowColor = this.activeColor;
        this.ctx.shadowBlur = 20 * pulse;
        this.ctx.fill();
        this.ctx.shadowBlur = 0; // reset

        // Spinning core orbiting shells
        this.ctx.beginPath();
        this.ctx.arc(x, y, size * 0.75, this.angle, this.angle + Math.PI * 0.4);
        this.ctx.arc(x, y, size * 0.75, this.angle + Math.PI, this.angle + Math.PI * 1.4);
        this.ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        this.ctx.lineWidth = 2.0;
        this.ctx.stroke();

        this.ctx.restore();
    }

    drawNozzle(x, y) {
        this.ctx.save();

        // Diverging Bell structure
        this.ctx.beginPath();
        this.ctx.moveTo(x - 20, y - 25);
        this.ctx.lineTo(x + 20, y - 35);
        this.ctx.lineTo(x + 75, y - 65);
        this.ctx.lineTo(x + 75, y + 65);
        this.ctx.lineTo(x + 20, y + 35);
        this.ctx.lineTo(x - 20, y + 25);
        this.ctx.closePath();

        this.ctx.fillStyle = 'rgba(9, 11, 20, 0.85)';
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        this.ctx.lineWidth = 1.8;
        this.ctx.fill();
        this.ctx.stroke();

        // Draw inner wall material lining based on selection
        this.ctx.beginPath();
        this.ctx.moveTo(x + 20, y - 32);
        this.ctx.lineTo(x + 72, y - 62);
        this.ctx.moveTo(x + 20, y + 32);
        this.ctx.lineTo(x + 72, y + 62);
        
        this.ctx.strokeStyle = this.activeColor;
        this.ctx.lineWidth = 2.5;
        this.ctx.stroke();

        // Draw glowing heat core inside the nozzle bell
        this.ctx.beginPath();
        this.ctx.ellipse(x - 10, y, 22, 28 * this.ignitionLevel, 0, 0, Math.PI * 2);
        this.ctx.fillStyle = varColorHex(this.activeColor, 0.2 + this.ignitionLevel * 0.15);
        this.ctx.fill();

        this.ctx.restore();
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}

// Help parse hex color overlay values
function varColorHex(color, alpha) {
    if (color.startsWith('#')) {
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return color;
}


// ==========================================
// 2. PAGE CONTROLLERS
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Start Blueprint Canvas
    const canvas = document.getElementById('blueprint-canvas');
    const blueprint = new ThrusterBlueprint(canvas);
    blueprint.loop();

    // 1. Explode interactive slider
    const explodeSlider = document.getElementById('slider-explode');
    const btnExplode = document.getElementById('btn-explode');
    
    const updateExplode = (val) => {
        blueprint.explodeFactor = val / 100;
        explodeSlider.value = val;
        
        if (val > 0) {
            btnExplode.classList.add('active');
        } else {
            btnExplode.classList.remove('active');
        }
    };

    explodeSlider.addEventListener('input', () => {
        updateExplode(parseInt(explodeSlider.value));
    });

    btnExplode.addEventListener('click', () => {
        if (blueprint.explodeFactor > 0) {
            // Animate close
            gsap.to(blueprint, {
                explodeFactor: 0.0,
                duration: 1.0,
                ease: 'power2.out',
                onUpdate: () => {
                    explodeSlider.value = 0;
                }
            });
            btnExplode.classList.remove('active');
        } else {
            // Animate open
            gsap.to(blueprint, {
                explodeFactor: 0.8,
                duration: 1.2,
                ease: 'power3.out',
                onUpdate: () => {
                    explodeSlider.value = 80;
                }
            });
            btnExplode.classList.add('active');
        }
    });

    // 2. Custom material buttons selection
    const materialButtons = document.querySelectorAll('.select-btn');
    materialButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            materialButtons.forEach(b => b.classList.remove('active'));
            const targetBtn = e.currentTarget;
            targetBtn.classList.add('active');

            const color = targetBtn.getAttribute('data-color');
            const material = targetBtn.getAttribute('data-material');
            
            blueprint.activeColor = color;
            blueprint.activeMaterial = material;

            // Flash canvas preview to confirm change
            gsap.fromTo(canvas, { opacity: 0.8 }, { opacity: 1, duration: 0.5 });
        });
    });

    // 3. Ignition Slider Controls
    const ignitionSlider = document.getElementById('slider-ignition');
    const valIgnition = document.getElementById('val-ignition');
    const teleCoreTemp = document.getElementById('tele-core-temp');
    const valThermal = document.getElementById('val-thermal');
    const barThermal = document.getElementById('bar-thermal');

    ignitionSlider.addEventListener('input', () => {
        const val = parseInt(ignitionSlider.value);
        blueprint.ignitionLevel = val / 100;
        valIgnition.textContent = `${val}%`;

        // Update telemetry values dynamically
        const coreTemp = (val * 0.02 + 0.3).toFixed(2);
        teleCoreTemp.textContent = `${coreTemp}M K`;

        const thermalPct = (val * 0.8 + 10).toFixed(1);
        valThermal.textContent = `${thermalPct}%`;
        barThermal.style.width = `${thermalPct}%`;
    });

    // 4. Magnet slider controls
    const magneticSlider = document.getElementById('slider-magnetic');
    const valMagnetic = document.getElementById('val-magnetic');
    const teleMagnetField = document.getElementById('tele-magnet-field');
    const valMagneticConf = document.getElementById('val-magnetic-conf');
    const barMagneticConf = document.getElementById('bar-magnetic-conf');

    magneticSlider.addEventListener('input', () => {
        const val = parseInt(magneticSlider.value);
        blueprint.magneticField = val;
        valMagnetic.textContent = `${(val / 10).toFixed(1)} T`;

        teleMagnetField.textContent = `${(val / 10).toFixed(1)} Tesla`;

        // Magnetic confinement efficiency changes with strength
        const confPct = Math.min(99.9, val * 1.5 + 20).toFixed(1);
        valMagneticConf.textContent = `${confPct}%`;
        barMagneticConf.style.width = `${confPct}%`;
    });

    // Dynamic telemetry updates simulator
    setInterval(() => {
        if (blueprint.ignitionLevel > 0.1) {
            // Add subtle noise fluctuations to telemetry widgets
            const baseThermal = blueprint.ignitionLevel * 80 + 10;
            const driftThermal = (baseThermal + (Math.random() - 0.5) * 2.5).toFixed(1);
            valThermal.textContent = `${driftThermal}%`;
            barThermal.style.width = `${driftThermal}%`;

            const nozzleEff = (98.0 + Math.random() * 0.6).toFixed(1);
            document.getElementById('tele-nozzle-eff').textContent = `${nozzleEff}%`;
        }
    }, 1500);
});

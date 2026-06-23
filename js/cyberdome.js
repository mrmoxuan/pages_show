// ==========================================
// 1. WEB AUDIO API SCI-FI SOUND SYNTHESIZER
// ==========================================

class AudioSynth {
    constructor() {
        this.ctx = null;
        this.humOsc = null;
        this.humOscAlt = null;
        this.humGain = null;
        this.humFilter = null;
        this.lfo = null;
        this.isHumActive = false;
    }

    init() {
        if (this.ctx) return;
        
        // Create context
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();
        
        // Create background drone structure
        this.setupBackgroundHum();
    }

    setupBackgroundHum() {
        if (!this.ctx) return;

        // Two low-frequency oscillators detuned to create a phasing hum
        this.humOsc = this.ctx.createOscillator();
        this.humOscAlt = this.ctx.createOscillator();
        this.humGain = this.ctx.createGain();
        this.humFilter = this.ctx.createBiquadFilter();
        
        // Lowpass filter to keep hum deep and warm
        this.humFilter.type = 'lowpass';
        this.humFilter.frequency.setValueAtTime(140, this.ctx.currentTime);
        this.humFilter.Q.setValueAtTime(8, this.ctx.currentTime);

        this.humOsc.type = 'triangle';
        this.humOsc.frequency.setValueAtTime(55, this.ctx.currentTime); // A1 note
        
        this.humOscAlt.type = 'sawtooth';
        this.humOscAlt.frequency.setValueAtTime(55.4, this.ctx.currentTime); // detuned slightly

        // LFO (Low Frequency Oscillator) to modulate filter frequency for an "evolving" sound
        this.lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        
        this.lfo.type = 'sine';
        this.lfo.frequency.setValueAtTime(0.18, this.ctx.currentTime); // very slow oscillation (every ~5.5s)
        lfoGain.gain.setValueAtTime(45, this.ctx.currentTime); // swing filter between 95Hz and 185Hz

        // Connections
        this.lfo.connect(lfoGain);
        lfoGain.connect(this.humFilter.frequency);
        
        this.humOsc.connect(this.humFilter);
        this.humOscAlt.connect(this.humFilter);
        this.humFilter.connect(this.humGain);
        this.humGain.connect(this.ctx.destination);

        // Volume configuration
        this.humGain.gain.setValueAtTime(0.06, this.ctx.currentTime);

        // Start oscillators
        this.humOsc.start(0);
        this.humOscAlt.start(0);
        this.lfo.start(0);
        
        this.isHumActive = true;
    }

    setHumVolume(volume) {
        if (!this.ctx || !this.humGain) return;
        this.humGain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.2);
        this.isHumActive = volume > 0;
    }

    playClick() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1600, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(180, this.ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.09);
    }

    playChirp() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(100, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(2800, this.ctx.currentTime + 0.35);

        gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.36);
    }

    playBeam() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        filter.type = 'peaking';
        filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
        filter.Q.setValueAtTime(5, this.ctx.currentTime);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(3200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.55);

        gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.55);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.56);
    }
}


// ==========================================
// 2. 3D QUANTUM PARTICLE GLOBE ON CANVAS
// ==========================================

class CyberGlobe {
    constructor(canvas, initialSpeed = 0.004) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        this.radius = 160;
        this.nodes = [];
        this.nodeCount = 200;
        this.rotationY = 0;
        this.rotationX = 0.3; // Tilt the globe slightly
        this.speedY = initialSpeed;
        this.dragging = false;

        this.mouse = { x: 0, y: 0, px: 0, py: 0 };
        this.cameraZ = 240;
        this.focalLength = 360;

        this.initGlobe();
        this.setupEvents();
    }

    initGlobe() {
        this.nodes = [];
        
        // Distribute nodes evenly on sphere surface using Fibonacci distribution
        const goldenRatio = (1 + Math.sqrt(5)) / 2;
        
        for (let i = 0; i < this.nodeCount; i++) {
            // Golden spiral mathematical distribution
            const theta = (2 * Math.PI * i) / goldenRatio;
            const phi = Math.acos(1 - (2 * (i + 0.5)) / this.nodeCount);
            
            const x = Math.cos(theta) * Math.sin(phi) * this.radius;
            const y = Math.sin(theta) * Math.sin(phi) * this.radius;
            const z = Math.cos(phi) * this.radius;

            this.nodes.push({
                x: x, y: y, z: z,
                px: 0, py: 0, // projected 2D coordinates
                visible: true,
                pulse: Math.random() * Math.PI * 2, // dynamic pulse phase
                isSpecial: Math.random() < 0.08 // key highlighted node
            });
        }
    }

    resize() {
        this.canvas.width = this.canvas.parentElement.clientWidth;
        this.canvas.height = this.canvas.parentElement.clientHeight;
        
        // Scale globe radius based on panel size
        const minDim = Math.min(this.canvas.width, this.canvas.height);
        this.radius = minDim * 0.38;
    }

    setupEvents() {
        this.resize();
        window.addEventListener('resize', () => {
            this.resize();
            this.initGlobe();
        });

        // Click-and-drag globe rotation handler
        const startDrag = (e) => {
            this.dragging = true;
            const rect = this.canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            
            this.mouse.px = clientX - rect.left;
            this.mouse.py = clientY - rect.top;
        };

        const duringDrag = (e) => {
            if (!this.dragging) return;
            const rect = this.canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            
            const mx = clientX - rect.left;
            const my = clientY - rect.top;
            
            // Adjust sphere angle based on mouse delta offsets
            const dx = mx - this.mouse.px;
            const dy = my - this.mouse.py;

            this.rotationY += dx * 0.005;
            this.rotationX += dy * 0.005;

            this.mouse.px = mx;
            this.mouse.py = my;
        };

        const stopDrag = () => {
            this.dragging = false;
        };

        this.canvas.addEventListener('mousedown', startDrag);
        this.canvas.addEventListener('mousemove', duringDrag);
        window.addEventListener('mouseup', stopDrag);

        this.canvas.addEventListener('touchstart', startDrag, { passive: true });
        this.canvas.addEventListener('touchmove', duringDrag, { passive: true });
        window.addEventListener('touchend', stopDrag);
    }

    update() {
        if (!this.dragging) {
            // Auto rotation drift
            this.rotationY += this.speedY;
        }

        const cosY = Math.cos(this.rotationY);
        const sinY = Math.sin(this.rotationY);
        const cosX = Math.cos(this.rotationX);
        const sinX = Math.sin(this.rotationX);

        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;

        for (let i = 0; i < this.nodes.length; i++) {
            const node = this.nodes[i];
            node.pulse += 0.05;

            // 1. Rotate Y axis
            const x1 = node.x * cosY - node.z * sinY;
            const z1 = node.x * sinY + node.z * cosY;

            // 2. Rotate X axis (pitch tilt)
            const y2 = node.y * cosX - z1 * sinX;
            const z2 = node.y * sinX + z1 * cosX;

            // 3. Camera Depth Projection
            const scale = this.focalLength / (this.focalLength + z2 + this.cameraZ);
            node.px = centerX + x1 * scale;
            node.py = centerY + y2 * scale;
            node.projZ = z2; // save depth for ordering / alpha fading
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        const maxConnDist = this.radius * 0.45;

        // Draw connections (neural paths)
        for (let i = 0; i < this.nodes.length; i++) {
            const nA = this.nodes[i];
            if (nA.projZ > this.radius * 0.6) continue; // skip deep background for performance and clarity

            for (let j = i + 1; j < this.nodes.length; j++) {
                const nB = this.nodes[j];
                
                // Calculate distance in 3D
                const dx = nA.x - nB.x;
                const dy = nA.y - nB.y;
                const dz = nA.z - nB.z;
                const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);

                if (dist < maxConnDist) {
                    // Calculate transparency based on distance and depth
                    const depthFade = Math.max(0, 1 - (nA.projZ + nB.projZ) / (2 * this.radius));
                    const distFade = 1 - (dist / maxConnDist);
                    const alpha = distFade * depthFade * 0.15;

                    this.ctx.beginPath();
                    this.ctx.moveTo(nA.px, nA.py);
                    this.ctx.lineTo(nB.px, nB.py);
                    
                    // Multi-colored connection lines
                    if (nA.isSpecial && nB.isSpecial) {
                        this.ctx.strokeStyle = `rgba(255, 0, 127, ${alpha * 2})`; // Pink
                    } else {
                        this.ctx.strokeStyle = `rgba(0, 243, 255, ${alpha})`; // Cyan
                    }
                    this.ctx.lineWidth = nA.isSpecial && nB.isSpecial ? 1.0 : 0.5;
                    this.ctx.stroke();
                }
            }
        }

        // Draw node points
        for (let i = 0; i < this.nodes.length; i++) {
            const node = this.nodes[i];
            
            // Calculate depth lighting fade
            const depthFactor = (this.radius - node.projZ) / (this.radius * 2); // 0 = back, 1 = front
            if (depthFactor < 0.15) continue; // filter back face

            const osc = Math.sin(node.pulse) * 0.3 + 0.7; // pulsing scale
            const size = (node.isSpecial ? 4.5 : 2.0) * (0.4 + depthFactor * 0.8);

            this.ctx.beginPath();
            this.ctx.arc(node.px, node.py, size, 0, Math.PI * 2);

            if (node.isSpecial) {
                // Glowing Special Nodes
                this.ctx.fillStyle = `rgba(255, 0, 127, ${depthFactor * osc})`;
                this.ctx.shadowColor = '#ff007f';
                this.ctx.shadowBlur = 10;
                this.ctx.fill();
                this.ctx.shadowBlur = 0; // reset
            } else {
                // Standard Nodes
                this.ctx.fillStyle = `rgba(0, 243, 255, ${depthFactor * 0.8})`;
                this.ctx.fill();
            }
        }
    }
}


// ==========================================
// 3. SCI-FI TERMINAL LOG MODULE
// ==========================================

class CyberConsole {
    constructor(elementId) {
        this.element = document.getElementById(elementId);
        this.lines = [
            "INITIALIZING QUANTUM NETWORKING PROTOCOLS...",
            "ACQUIRING ORBITAL TELEMETRY INTERFACES...",
            "ESTABLISHING CRYPTOGRAPHIC TUNNELS... OK",
            "DOME DEFENSE MATRICES: INTACT [100%]"
        ];
        
        this.dictionary = [
            "NODE_SYNC: ESTABLISHED AT COORD 34.05,-118.24",
            "QUANTUM ENTANGLEMENT FRACTION: 0.99824",
            "CORE LOAD: NORMAL [42.1%]",
            "WARNING: SUB-GRID INTEGRITY DRIFT DETECTED",
            "AUTONOMOUS CALIBRATION COMPLETED",
            "INTRUSION DETECTION SHIELD STATUS: SECURE",
            "UPDATING LOCAL MATRIX ROTATION COORDINATES",
            "BEAM RE-DIRECT: QUANTUM HOPPING PROTOCOL ON",
            "ALERT: DOME TEMPERATURE HIGH... FANS ACTIVATED",
            "RE-INDEXING BLOCKCHAINED LEDGER PROTOCOLS"
        ];
        
        this.init();
    }

    init() {
        // Output initial lines
        this.lines.forEach(l => this.addLine(l, 'tag-system'));
        
        // Set up periodic logs adding simulator
        setInterval(() => {
            const randomMsg = this.dictionary[Math.floor(Math.random() * this.dictionary.length)];
            const isAlert = randomMsg.startsWith("WARNING") || randomMsg.startsWith("ALERT");
            this.addLine(randomMsg, isAlert ? 'alert' : 'info');
        }, 3200);
    }

    addLine(text, type = 'info') {
        const timeStr = new Date().toLocaleTimeString().split(' ')[0];
        const line = document.createElement('div');
        line.className = 'log-line';
        
        let tag = "[SYS]";
        if (type === 'alert') tag = "[WARN]";
        if (type === 'info') tag = "[LOG]";
        
        line.innerHTML = `
            <span class="log-time">${timeStr}</span>
            <span class="log-tag ${type === 'alert' ? 'alert' : ''}">${tag}</span>
            <span class="log-msg">${text}</span>
        `;
        
        this.element.appendChild(line);
        
        // Scroll to bottom
        this.element.scrollTop = this.element.scrollHeight;
        
        // Truncate list if too long to prevent page bloat
        if (this.element.children.length > 25) {
            this.element.removeChild(this.element.firstChild);
        }
    }
}


// ==========================================
// 4. DYNAMIC SVG CHART GENERATOR
// ==========================================

class CyberChart {
    constructor() {
        this.pulsePath = document.getElementById('chart-pulse-path');
        this.stablePath = document.getElementById('chart-stable-path');
        this.pointsCount = 30;
        this.frame = 0;
        
        this.init();
    }

    init() {
        this.update();
    }

    update() {
        this.frame += 0.05;
        
        let pulseD = `M 0,${75 + Math.sin(this.frame) * 20}`;
        let stableD = `M 0,${60 + Math.cos(this.frame * 0.5) * 5}`;
        
        for (let i = 1; i <= this.pointsCount; i++) {
            const x = (300 / this.pointsCount) * i;
            
            // Generate dynamic ripples
            const pulseY = 75 + 
                Math.sin(this.frame * 1.5 + i * 0.4) * 25 + 
                Math.cos(this.frame * 2.8 + i * 0.8) * 12;
                
            const stableY = 60 + 
                Math.cos(this.frame * 0.8 + i * 0.2) * 8 + 
                Math.sin(i * 0.5) * 4;

            pulseD += ` L ${x},${pulseY}`;
            stableD += ` L ${x},${stableY}`;
        }
        
        this.pulsePath.setAttribute('d', pulseD);
        this.stablePath.setAttribute('d', stableD);

        requestAnimationFrame(() => this.update());
    }
}


// ==========================================
// 5. ENGINE STARTUP INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Sound synth instance
    const synth = new AudioSynth();

    // Start 3D Globe
    const canvas = document.getElementById('globe-canvas');
    const globe = new CyberGlobe(canvas);

    const speedSlider = document.getElementById('slider-speed');
    const valSpeed = document.getElementById('val-speed');
    speedSlider.addEventListener('input', () => {
        const val = parseFloat(speedSlider.value);
        const actualSpeed = val * 0.01;
        globe.speedY = actualSpeed;
        valSpeed.textContent = actualSpeed.toFixed(2);
        
        // Trigger subtle synth hum drift pitch
        synth.playClick();
    });

    const intensitySlider = document.getElementById('slider-intensity');
    const valIntensity = document.getElementById('val-intensity');
    intensitySlider.addEventListener('input', () => {
        valIntensity.textContent = intensitySlider.value;
        synth.playClick();
    });

    // Start Console Logs
    const consoleLogs = new CyberConsole('console-logs');

    // Start SVG chart animations
    new CyberChart();

    // Trigger audio actions on click
    const soundButtons = document.querySelectorAll('.sound-btn');
    soundButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const soundType = e.target.getAttribute('data-sound');
            if (soundType === 'click') synth.playClick();
            if (soundType === 'chirp') synth.playChirp();
            if (soundType === 'beam') synth.playBeam();

            // Console log update
            consoleLogs.addLine(`TRIGGER AUDIO HARMONIC RESONATOR: [${soundType.toUpperCase()}]`, 'info');
        });
    });

    // Hum Toggle Switch
    const humToggle = document.getElementById('toggle-bg-hum');
    humToggle.addEventListener('change', () => {
        if (humToggle.checked) {
            synth.setHumVolume(0.06);
            consoleLogs.addLine("量子背景谐振系统: 启动", 'info');
        } else {
            synth.setHumVolume(0);
            consoleLogs.addLine("量子背景谐振系统: 关闭", 'alert');
        }
    });

    // User interactions to start background sound automatically
    // Browsers block audio contexts unless user clicks somewhere
    const startAudioContext = () => {
        synth.init();
        if (humToggle.checked) {
            synth.setHumVolume(0.06);
        }
        document.removeEventListener('click', startAudioContext);
    };
    document.addEventListener('click', startAudioContext);
    
    // Core loop triggers
    function run() {
        globe.update();
        globe.draw();
        
        // Randomly update CPU stats to look alive
        if (Math.random() < 0.05) {
            document.getElementById('stat-freq').textContent = (5.5 + Math.random() * 0.5).toFixed(2) + " GHz";
            document.getElementById('stat-stability').textContent = (99.0 + Math.random() * 0.9).toFixed(1) + "%";
        }

        requestAnimationFrame(run);
    }
    run();
});

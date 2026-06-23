// ==========================================
// 1. PROJECTILE CANVAS ENGINE (FLY TO CART)
// ==========================================

class ProjectileEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.projectiles = [];
        
        this.init();
        this.setupEvents();
    }

    init() {
        this.resize();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    setupEvents() {
        window.addEventListener('resize', () => this.resize());
    }

    spawn(startX, startY, targetX, targetY, color, callback) {
        // Calculate control point for throwing curve peak height
        const controlX = (startX + targetX) / 2;
        const controlY = Math.min(startY, targetY) - 180; // arc height

        // Spawn a packet of trailing particles
        this.projectiles.push({
            x0: startX,
            y0: startY,
            xc: controlX,
            yc: controlY,
            xt: targetX,
            yt: targetY,
            t: 0.0,
            speed: 0.022, // animation speed
            color: color || '#4ca64c',
            trail: [], // particle tails
            callback: callback
        });
    }

    update() {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            p.t += p.speed;

            // Quadratic Bezier Formula
            const t = p.t;
            const u = 1 - t;
            const x = u * u * p.x0 + 2 * u * t * p.xc + t * t * p.xt;
            const y = u * u * p.y0 + 2 * u * t * p.yc + t * t * p.yt;

            // Add point to trail for smoking spark tail effect
            p.trail.push({ x: x, y: y, alpha: 1.0 });
            if (p.trail.length > 12) {
                p.trail.shift();
            }

            // Update trails alpha
            p.trail.forEach(pt => pt.alpha -= 0.08);

            if (p.t >= 1.0) {
                // Hit target destination
                if (p.callback) p.callback();
                this.projectiles.splice(i, 1);
            }
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.projectiles.forEach(p => {
            // Draw particle trailing smoke
            this.ctx.save();
            this.ctx.lineWidth = 4.0;
            this.ctx.lineCap = 'round';
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = p.color;

            // Draw line connecting trails
            if (p.trail.length > 1) {
                for (let i = 1; i < p.trail.length; i++) {
                    const ptA = p.trail[i-1];
                    const ptB = p.trail[i];
                    this.ctx.beginPath();
                    this.ctx.moveTo(ptA.x, ptA.y);
                    this.ctx.lineTo(ptB.x, ptB.y);
                    this.ctx.strokeStyle = varColorHex(p.color, ptB.alpha * 0.8);
                    this.ctx.stroke();
                }
            }

            // Draw head bulb
            const head = p.trail[p.trail.length - 1];
            if (head) {
                this.ctx.beginPath();
                this.ctx.arc(head.x, head.y, 6, 0, Math.PI * 2);
                this.ctx.fillStyle = '#fff';
                this.ctx.fill();
            }

            this.ctx.restore();
        });
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}

// Convert colors helper
function varColorHex(color, alpha) {
    if (color.startsWith('#')) {
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    if (color.startsWith('rgb')) {
        return color.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
    }
    return color;
}


// ==========================================
// 2. SHOPPING CART & CALCULATOR CONTROLLER
// ==========================================

class SmartCart {
    constructor(projectiles) {
        this.projectiles = projectiles;
        this.items = []; // [{ id, name, price, cal, protein, carbon, qty }]
        
        // Element caching
        this.cartFeed = document.getElementById('cart-items');
        this.badge = document.getElementById('cart-badge-count');
        this.cartIcon = document.getElementById('cart-icon-target');

        // Total display elements
        this.totalPriceEl = document.getElementById('val-total-price');
        this.totalCalEl = document.getElementById('val-total-cal');
        this.barCal = document.getElementById('bar-total-cal');
        
        this.totalProteinEl = document.getElementById('val-total-protein');
        this.barProtein = document.getElementById('bar-total-protein');

        this.totalCarbonEl = document.getElementById('val-total-carbon');
        this.leafIcon = document.getElementById('carbon-leaf-icon');
        this.carbonDesc = document.getElementById('carbon-status-desc');

        this.init();
    }

    init() {
        this.updateUI();
    }

    addItem(foodData, buttonRect) {
        const existing = this.items.find(item => item.id === foodData.id);
        
        // Trigger Projectile Spawn
        const startX = buttonRect.left + buttonRect.width / 2;
        const startY = buttonRect.top + buttonRect.height / 2;
        
        const cartIconRect = this.cartIcon.getBoundingClientRect();
        const targetX = cartIconRect.left + cartIconRect.width / 2;
        const targetY = cartIconRect.top + cartIconRect.height / 2;

        const color = foodData.carbon < 0 ? '#4ca64c' : '#e76f51';

        this.projectiles.spawn(startX, startY, targetX, targetY, color, () => {
            // Callback: increment quantity when projectile hits cart icon
            if (existing) {
                existing.qty++;
            } else {
                this.items.push({ ...foodData, qty: 1 });
            }
            this.updateUI();
            
            // Cart badge bounce feedback
            gsap.fromTo(this.cartIcon, { scale: 1.35 }, { scale: 1, duration: 0.45, ease: 'back.out' });
        });
    }

    changeQty(id, delta) {
        const item = this.items.find(i => i.id === id);
        if (!item) return;

        item.qty += delta;
        if (item.qty <= 0) {
            this.items = this.items.filter(i => i.id !== id);
        }
        this.updateUI();
    }

    clear() {
        this.items = [];
        this.updateUI();
    }

    updateUI() {
        // 1. Render item list Feed
        this.cartFeed.innerHTML = '';
        
        if (this.items.length === 0) {
            this.cartFeed.innerHTML = '<p class="empty-feed-hint">您的智选餐盘目前是空的，请从左侧加入心仪的美馔。</p>';
            this.badge.textContent = '0';
        } else {
            let totalQty = 0;
            this.items.forEach(item => {
                totalQty += item.qty;
                const row = document.createElement('div');
                row.className = 'cart-feed-item';
                row.innerHTML = `
                    <span class="item-name">${item.name}</span>
                    <div class="item-qty-controls">
                        <button class="qty-btn" onclick="cart.changeQty(${item.id}, -1)">-</button>
                        <span class="item-qty">${item.qty}</span>
                        <button class="qty-btn" onclick="cart.changeQty(${item.id}, 1)">+</button>
                    </div>
                    <span class="item-price">¥${(item.price * item.qty).toFixed(0)}</span>
                `;
                this.cartFeed.appendChild(row);
            });
            this.badge.textContent = totalQty;
        }

        // 2. Accumulate totals and metrics
        let totalPrice = 0;
        let totalCal = 0;
        let totalProtein = 0;
        let totalCarbon = 0;

        this.items.forEach(item => {
            totalPrice += item.price * item.qty;
            totalCal += item.cal * item.qty;
            totalProtein += item.protein * item.qty;
            totalCarbon += item.carbon * item.qty;
        });

        // 3. Render calculations
        this.totalPriceEl.textContent = `¥${totalPrice.toFixed(2)}`;
        
        // Calorie progress bar (Goal: 2000 kcal)
        this.totalCalEl.textContent = `${totalCal} / 2000 kcal`;
        const calPct = Math.min(100, (totalCal / 2000) * 100);
        this.barCal.style.width = `${calPct}%`;

        // Protein progress bar (Goal: 75 g)
        this.totalProteinEl.textContent = `${totalProtein} / 75 g`;
        const proteinPct = Math.min(100, (totalProtein / 75) * 100);
        this.barProtein.style.width = `${proteinPct}%`;

        // Carbon Footprint indicator logic
        this.totalCarbonEl.textContent = `${totalCarbon.toFixed(1)} kg CO₂`;
        
        if (this.items.length === 0) {
            // Idle state
            this.leafIcon.style.color = '#cccccc';
            this.leafIcon.style.transform = 'scale(1)';
            this.carbonDesc.textContent = '等待营养食材装盘...';
            this.carbonDesc.style.color = 'inherit';
        } else if (totalCarbon <= 0) {
            // Eco friendly green leaf
            this.leafIcon.style.color = '#4ca64c';
            const scale = 1.0 + Math.abs(totalCarbon) * 0.15;
            this.leafIcon.style.transform = `scale(${Math.min(1.6, scale)})`;
            this.carbonDesc.textContent = '超低碳环保膳食，做得太棒了！';
            this.carbonDesc.style.color = '#1b4d3e';
        } else {
            // Warning carbon emission
            this.leafIcon.style.color = '#e76f51';
            const scale = 1.0 - totalCarbon * 0.15;
            this.leafIcon.style.transform = `scale(${Math.max(0.6, scale)})`;
            this.carbonDesc.textContent = '当前碳排偏高，推荐搭配蔬食沙拉以中和。';
            this.carbonDesc.style.color = '#e76f51';
        }
    }
}


// ==========================================
// 3. PAGE INITIALIZATION
// ==========================================

// Global variable reference so button functions trigger properly
let cart = null;

document.addEventListener('DOMContentLoaded', () => {
    // Start canvas projectile engine
    const canvas = document.getElementById('fly-canvas');
    const projectiles = new ProjectileEngine(canvas);
    projectiles.loop();

    // Start cart controller
    cart = new SmartCart(projectiles);

    // 1. Food Menu category filtering
    const tabButtons = document.querySelectorAll('.tab-btn');
    const cards = document.querySelectorAll('.food-card');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            tabButtons.forEach(b => b.classList.remove('active'));
            const targetBtn = e.currentTarget;
            targetBtn.classList.add('active');

            const category = targetBtn.getAttribute('data-category');

            // Fade cards smoothly
            cards.forEach(card => {
                const cardCat = card.getAttribute('data-category');
                
                if (category === 'all' || cardCat === category) {
                    gsap.to(card, {
                        opacity: 1,
                        scale: 1,
                        duration: 0.4,
                        display: 'flex',
                        ease: 'power2.out'
                    });
                } else {
                    gsap.to(card, {
                        opacity: 0,
                        scale: 0.9,
                        duration: 0.4,
                        display: 'none',
                        ease: 'power2.in'
                    });
                }
            });
        });
    });

    // 2. Add to Cart buttons listener
    const addButtons = document.querySelectorAll('.add-to-cart-btn');
    addButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = e.target.closest('.food-card');
            
            // Extract food specifications from data attributes
            const foodData = {
                id: parseInt(card.getAttribute('data-id')),
                name: card.getAttribute('data-name'),
                price: parseFloat(card.getAttribute('data-price')),
                cal: parseInt(card.getAttribute('data-cal')),
                protein: parseInt(card.getAttribute('data-protein')),
                carbon: parseFloat(card.getAttribute('data-carbon')),
                carb: parseInt(card.getAttribute('data-carb')),
                fat: parseInt(card.getAttribute('data-fat'))
            };

            const btnRect = e.target.getBoundingClientRect();
            cart.addItem(foodData, btnRect);
        });
    });

    // 3. Checkout Modal popups
    const btnCheckout = document.getElementById('btn-checkout');
    const modalOverlay = document.getElementById('checkout-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');

    btnCheckout.addEventListener('click', () => {
        if (cart.items.length === 0) {
            alert("您的餐盘是空的，快去选购一些美味吧！");
            return;
        }
        
        // Synthesize dynamic checkout text based on totals
        let totalCal = 0;
        let totalCarbon = 0;
        cart.items.forEach(i => {
            totalCal += i.cal * i.qty;
            totalCarbon += i.carbon * i.qty;
        });

        const reportContent = modalOverlay.querySelector('.report-content');
        let carbonRating = '';
        let stampColor = '';
        let stampText = '';

        if (totalCarbon <= 0) {
            carbonRating = `<strong>低碳金奖：</strong>由于您选择的膳食含有极低的动物制品和较多环保有机蔬食，本次配餐共计碳中和 <strong>${Math.abs(totalCarbon).toFixed(1)}kg CO₂</strong>，非常有利于地球环保！`;
            stampText = '健康环保';
            stampColor = '#4ca64c';
        } else {
            carbonRating = `<strong>碳排建议：</strong>本次餐品共释放 <strong>${totalCarbon.toFixed(1)}kg CO₂</strong> 碳额度。推荐在下次订餐中加入富含膳食纤维的藜麦沙拉，将碳消耗平衡。`;
            stampText = '营养达标';
            stampColor = '#e76f51';
        }

        reportContent.innerHTML = `
            <p><strong>能量结构分析：</strong>您本次搭配摄入了约 <strong>${totalCal} kcal</strong> 的热量，卡路里分配合理。</p>
            <p>${carbonRating}</p>
            <p><strong>AI 膳食指南：</strong>推荐在两餐之间饮用足量的水，配合日常中等强度的运动，可以获得更佳的减脂增肌效果。</p>
            <div class="stamp-seal" style="color: ${stampColor}; border-color: ${stampColor};">${stampText}</div>
        `;

        modalOverlay.classList.add('active');
        
        // Modal zoom bump
        gsap.fromTo('.modal-card', { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out' });
    });

    const closeModal = () => {
        modalOverlay.classList.remove('active');
        cart.clear();
    };

    btnCloseModal.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });
});

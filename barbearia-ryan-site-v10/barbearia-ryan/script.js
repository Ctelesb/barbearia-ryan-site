/* =========================================================
   RYAN DU CORTE - script.js (v5)
   Índice: 0 CONFIG · 1 Links · 1b Mídias (fotos, vídeo, story) · 2 Efeitos de rolagem · 2b Faixa que acompanha a rolagem
           3 Vídeo · 4 Antes e depois · 5 Story
   ========================================================= */

/* ---------- 0. CONFIG: TODOS OS LINKS FICAM AQUI ----------
   Edite só este bloco. O HTML se atualiza sozinho. */
const CONFIG = {
    phone: "+557996777410",   // WhatsApp: 55 + DDD + número, sem espaços ou traços. <-- TROQUE
    instagram: "https://www.instagram.com/ryanducorte01/",
    address: "Av. Ver. Silveira Dantas, Ribeirópolis - SE, 49530-000", // usado no botão "Como chegar"
    storySeconds: 4           // tempo de cada foto no story
};

document.addEventListener('DOMContentLoaded', () => {
    initLinks();
    initMedia();          // plano B para fotos e vídeo que não carregarem
    initScrollEffects();
    initTicker();
    initVideo();
    initCompare();
    initStory(document.querySelector('.story'));
});

/* ---------- 1. LINKS ----------
   data-wa="mensagem"  -> https://wa.me/NUMERO?text=MENSAGEM
   data-link="instagram" ou "maps" -> usam o CONFIG acima.
   encodeURIComponent deixa acentos e espaços seguros para URL. */
function initLinks() {
    document.querySelectorAll('[data-wa]').forEach(a => {
        a.href = `https://wa.me/${CONFIG.phone}?text=${encodeURIComponent(a.dataset.wa)}`;
    });
    const targets = {
        instagram: CONFIG.instagram,
        maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONFIG.address)}`
    };
    document.querySelectorAll('[data-link]').forEach(a => {
        if (targets[a.dataset.link]) a.href = targets[a.dataset.link];
    });
}

/* ---------- 1b. MÍDIAS: PLANO B ----------
   As fotos são definidas no HTML (src="assets/..."). Este bloco só ajuda quando o arquivo não carrega:
   - ignora pastas coladas no caminho (c:\Users\...\foto.png vira assets/foto.png)
   - tenta variações: extensão dupla (.png.png), .png/.jpg/.jpeg/.webp, .mp4/.mov/.webm
   - se nada funcionar, deixa um fundo liso e avisa no console (F12) qual arquivo está faltando. */
const ASSETS = 'assets/';
const IMG_EXTS = ['png', 'jpg', 'jpeg', 'webp'];
const VID_EXTS = ['mp4', 'mov', 'webm'];

function candidates(src, exts) {
    if (!src) return [];
    if (/^(https?:)?\/\//i.test(src) || src.startsWith('data:')) return [src];   // link da internet: usa como está
    let raw = src;
    try { raw = decodeURIComponent(src); } catch (e) {}
    const base = raw.split(/[\\/]/).pop().trim();                     // só o nome do arquivo
    const folder = raw.slice(0, raw.length - base.length);            // pasta escrita no src (pode ser vazia)
    const isPc = /^[a-z]:|^file:|\\/i.test(raw);                      // caminho do computador (c:\... ou barra invertida)
    const dirs = [];
    if (isPc) {
        // Primeiro tenta a MESMA pasta do seu computador (só funciona aí), com as variações de nome.
        const parts = folder.replace(/^file:\/+/i, '').replace(/\\/g, '/').split('/');
        dirs.push('file:///' + parts.map((p, i) => (i === 0 && /^[a-z]:$/i.test(p)) ? p : encodeURIComponent(p)).join('/'));
    } else if (folder) dirs.push(folder);
    if (!dirs.includes(ASSETS)) dirs.push(ASSETS);                    // plano B: pasta assets
    const single = base.replace(/(\.[a-z0-9]+)\1$/i, '$1');           // foto.png.png -> foto.png
    const ext = (single.match(/\.([a-z0-9]+)$/i) || [])[1] || '';
    const stem = single.replace(/\.[a-z0-9]+$/i, '');
    const names = [base, single, single + '.' + ext];
    exts.forEach(e => { names.push(stem + '.' + e); names.push(stem + '.' + e + '.' + e); });
    const uniq = [...new Set(names)];
    return dirs.flatMap(d => uniq.map(f => d + encodeURIComponent(f)));
}

// Se a <img> falhar, tenta o próximo candidato. Também trata imagens que já falharam antes do script rodar.
function watchImage(img) {
    const list = candidates(img.getAttribute('src'), IMG_EXTS);
    if (!list.length) return;
    let i = 0;
    const fail = () => {
        i++;
        if (i < list.length) { img.src = list[i]; return; }
        img.removeEventListener('error', fail);
        img.removeAttribute('src');
        img.classList.add('img-missing');
        console.warn('⚠ Foto não encontrada: ' + decodeURIComponent(list[0]) + '. Copie o arquivo para a pasta assets/ e confira o src no HTML.');
    };
    img.addEventListener('error', fail);
    if (img.complete && img.naturalWidth === 0) fail();
}

function watchVideo(video) {
    const list = candidates(video.getAttribute('src'), VID_EXTS);
    if (!list.length) return;
    let i = 0;
    const fail = () => {
        i++;
        if (i < list.length) { video.src = list[i]; video.load(); return; }
        video.removeEventListener('error', fail);
        const card = video.closest('.video-card'); if (card) card.classList.add('is-missing');
        console.warn('⚠ Vídeo não encontrado: ' + decodeURIComponent(list[0]) + '. Copie o arquivo para a pasta assets/ e confira o src no HTML.');
    };
    video.addEventListener('error', fail);
    if (video.error) fail();
}

// Descobre (sem mostrar) qual candidato existe. Usado no "antes" do Nevou.
function findImage(src) {
    return new Promise(resolve => {
        const list = candidates(src, IMG_EXTS);
        let i = 0;
        const probe = new Image();
        probe.onload = () => resolve(list[i]);
        probe.onerror = () => { i++; i < list.length ? (probe.src = list[i]) : resolve(null); };
        if (list.length) probe.src = list[0]; else resolve(null);
    });
}

function initMedia() {
    document.querySelectorAll('img').forEach(img => {
        if (img.classList.contains('compare-before')) return;   // o "antes" é opcional: não precisa de aviso
        if (img.getAttribute('src')) watchImage(img);
    });
    const video = document.querySelector('.video-card video');
    if (video) watchVideo(video);
}

/* ---------- 2. EFEITOS DE ROLAGEM ---------- */
function initScrollEffects() {
    const root = document.documentElement;
    const animate = root.classList.contains('js'); // false se o aparelho pediu "reduzir movimento"
    const hero = document.querySelector('.hero');
    const heroImg = document.querySelector('.hero-img');
    const topbar = document.querySelector('.topbar');
    const bar = document.querySelector('.scroll-progress i');
    const float = document.querySelector('.whatsapp-float');
    const heroName = document.querySelector('.hero-name');
    const pxEls = [...document.querySelectorAll('.about-img-box, .specialist-img, .video-card')]; // fotos com parallax interno
    const alts = [...document.querySelectorAll('.section-alt')];                                  // seções de cimento

    /* 2.1 REVEAL: textos/cards sobem; fotos "abrem" como cortina. Cada grupo tem seu seletor. */
    if (animate) {
        const TEXT = '.section-head, .lead, .about-text, .card, .course-callout, .loc-card, .btn-stack, .cta-banner .container';
        const IMG  = '.about-img-box, .specialist-img, .compare, .video-card, .story';
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
        }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
        const add = (sel, cls) => document.querySelectorAll(sel).forEach(el => {
            el.classList.add(cls);
            const sibs = [...el.parentElement.children].filter(c => c.matches(sel));
            el.style.setProperty('--i', Math.min(sibs.indexOf(el), 3)); // atraso em cascata
            io.observe(el);
        });
        add(TEXT, 'reveal');
        add(IMG, 'reveal-img');
    }

    /* 2.2 SCROLL: progresso, topbar e parallax (1 cálculo por quadro = rolagem suave) */
    let ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const y = window.scrollY;
            const max = root.scrollHeight - window.innerHeight;
            bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
            topbar.classList.toggle('show', y > hero.offsetHeight * 0.6);
            if (animate && y < hero.offsetHeight) {
                heroImg.style.transform = `translate3d(0, ${Math.min(y, 400) * 0.08}px, 0) scale(1.1)`; // parallax da foto do topo
                // NOVO: o nome "RYAN" desliza para a esquerda e some devagar enquanto a página sobe
                heroName.style.transform = `translate3d(${-y * 0.12}px, 0, 0)`;
                heroName.style.opacity = Math.max(0, 1 - y / (hero.offsetHeight * 1.1));
            }
            if (animate) {
                const vh = window.innerHeight;
                // NOVO: PARALLAX INTERNO. A foto se move um pouco dentro da moldura (±10px), mais devagar que a página.
                pxEls.forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.bottom < 0 || r.top > vh) return;            // fora da tela: não calcula
                    const p = (r.top + r.height / 2 - vh / 2) / vh;     // -1 (subiu) ... +1 (desceu)
                    el.style.setProperty('--py', Math.max(-10, Math.min(10, -p * 22)) + 'px');
                });
                // NOVO: a textura de cimento se desloca (profundidade), a 12% da velocidade da rolagem
                alts.forEach(s => {
                    const r = s.getBoundingClientRect();
                    if (r.bottom < 0 || r.top > vh) return;
                    s.style.setProperty('--shift', (r.top * 0.12) + 'px');
                });
            }
            // GARANTIA: se algum bloco já está na tela mas ainda não apareceu (o observador pode falhar em
            // rolagem muito rápida), mostramos agora. Assim nenhum conteúdo fica invisível.
            if (animate) document.querySelectorAll('.reveal:not(.in), .reveal-img:not(.in)').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.top < window.innerHeight * 0.92 && r.bottom > 0) el.classList.add('in');
            });
            ticking = false;
        });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* 2.3 WHATSAPP FLUTUANTE: esconde quando o botão principal de agendar já está visível */
    const visible = new Set();
    const obs = new IntersectionObserver(entries => {
        entries.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target));
        float.classList.toggle('is-hidden', visible.size > 0);
    });
    document.querySelectorAll('.hero-content .btn-primary, .cta-banner .btn-invert').forEach(b => obs.observe(b));
}

/* ---------- 3. VÍDEO ----------
   Toca sozinho (mudo) quando aparece; pausa quando sai. Toque = play/pause. Botão = som. */
function initVideo() {
    const card = document.querySelector('.video-card');
    if (!card) return;
    const video = card.querySelector('video');
    const btn = card.querySelector('.video-sound');
    const icon = btn.querySelector('use');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    video.muted = true; // celulares só permitem autoplay se estiver mudo
    if (!reduce) {
        new IntersectionObserver(([e]) => {
            if (e.isIntersecting) video.play().catch(() => {}); else video.pause();
        }, { threshold: 0.5 }).observe(card);
    }
    btn.addEventListener('click', () => {
        video.muted = !video.muted;
        icon.setAttribute('href', video.muted ? '#i-mute' : '#i-vol');
        btn.setAttribute('aria-label', video.muted ? 'Ligar o som' : 'Desligar o som');
        if (video.paused) video.play().catch(() => {});
    });
    video.addEventListener('click', () => { video.paused ? video.play().catch(() => {}) : video.pause(); });
}

/* ---------- 4. ANTES E DEPOIS ----------
   Só aparece se o arquivo da foto "antes" (src no HTML) existir. Testamos em segredo antes de mostrar. */
function initCompare() {
    const box = document.querySelector('.compare');
    if (!box) return;
    const plain = document.querySelector('.specialist-img');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const before = box.querySelector('.compare-before');
    findImage(before.getAttribute('src')).then(url => {
        if (!url) return;                                   // sem foto "antes": fica só a foto simples
        before.src = url;
        box.hidden = false; plain.hidden = true; demo();
    });

    // set: guarda a posição (0-100) na variável CSS --pos, que recorta a foto "antes"
    const set = p => {
        p = Math.max(0, Math.min(100, p));
        box.style.setProperty('--pos', p + '%');
        box.setAttribute('aria-valuenow', Math.round(p));
    };
    const fromX = x => { const r = box.getBoundingClientRect(); set((x - r.left) / r.width * 100); };

    let drag = false;
    box.addEventListener('pointerdown', e => { drag = true; box.setPointerCapture(e.pointerId); fromX(e.clientX); });
    box.addEventListener('pointermove', e => { if (drag) fromX(e.clientX); });
    ['pointerup', 'pointercancel'].forEach(ev => box.addEventListener(ev, () => { drag = false; }));
    box.addEventListener('keydown', e => {
        const v = +box.getAttribute('aria-valuenow');
        if (e.key === 'ArrowLeft') set(v - 5);
        if (e.key === 'ArrowRight') set(v + 5);
    });

    // a linha balança uma vez ao aparecer, mostrando que dá para arrastar
    function demo() {
        if (reduce) return;
        new IntersectionObserver(([e], o) => {
            if (!e.isIntersecting) return;
            o.disconnect();
            const t0 = performance.now();
            (function step(t) {
                const k = (t - t0) / 1400;
                if (k < 1) { set(50 + 25 * Math.sin(k * Math.PI * 2) * (1 - k)); requestAnimationFrame(step); }
                else set(50);
            })(t0);
        }, { threshold: 0.6 }).observe(box);
    }
}

/* ---------- 5. STORY ---------- */
function initStory(story) {
    if (!story) return;
    const slides = [...story.querySelectorAll('.story-slide')];
    const barsBox = story.querySelector('.story-bars');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const TICK = 50;
    let current = 0, elapsed = 0, paused = false, visible = false, pressStart = 0, swiped = false;

    const bars = slides.map(() => {          // uma barrinha de progresso por foto
        const b = document.createElement('div');
        b.className = 'story-bar';
        b.innerHTML = '<i></i>';
        barsBox.appendChild(b);
        return b;
    });

    function show(n) {                       // mostra a foto n (com loop) e acerta as barras
        current = (n + slides.length) % slides.length;
        elapsed = 0;
        slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
        bars.forEach((b, i) => { b.firstChild.style.width = i < current ? '100%' : '0'; });
    }

    setInterval(() => {                      // relógio: só anda se visível, sem pausa e com animações permitidas
        if (paused || !visible || reduce) return;
        elapsed += TICK;
        bars[current].firstChild.style.width = `${Math.min(elapsed / (CONFIG.storySeconds * 1000) * 100, 100)}%`;
        if (elapsed >= CONFIG.storySeconds * 1000) show(current + 1);
    }, TICK);

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.5 }).observe(story);

    story.addEventListener('pointerdown', () => { paused = true; pressStart = Date.now(); }); // segurar pausa
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => story.addEventListener(ev, () => { paused = false; }));

    const tap = d => { if (swiped || Date.now() - pressStart > 250) return; show(current + d); };
    story.querySelector('.story-prev').addEventListener('click', () => tap(-1));
    story.querySelector('.story-next').addEventListener('click', () => tap(1));

    let startX = null;                       // deslizar o dedo troca de foto
    story.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    story.addEventListener('touchend', e => {
        if (startX === null) return;
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50) { show(current + (dx < 0 ? 1 : -1)); swiped = true; setTimeout(() => { swiped = false; }, 400); }
        startX = null;
    });

    show(0);
}


/* ---------- 2b. FAIXA QUE ACOMPANHA A ROLAGEM ----------
   A faixa dourada anda sozinha, mas ACELERA quando a pessoa rola a página e INVERTE o sentido ao rolar para cima.
   dy = quanto a página rolou desde o último quadro; sdy = dy suavizado (para não dar tranco). */
function initTicker() {
    const track = document.querySelector('.ticker-track');
    if (!track || !document.documentElement.classList.contains('js')) return; // sem JS/animação: fica o CSS
    let x = 0, lastY = window.scrollY, sdy = 0, running = false;

    function frame() {
        const y = window.scrollY;
        sdy += ((y - lastY) - sdy) * 0.12;
        lastY = y;
        const half = track.scrollWidth / 2;                    // metade = o texto duplicado
        x -= 0.7 + sdy * 0.6;                                  // 0.7 = velocidade base; sdy soma/subtrai
        if (x <= -half) x += half;                             // volta ao início sem pulo
        if (x > 0) x -= half;
        track.style.transform = `translate3d(${x}px, 0, 0)`;
        if (running) requestAnimationFrame(frame);
    }
    // só roda quando a faixa está na tela (economiza bateria)
    new IntersectionObserver(([e]) => {
        running = e.isIntersecting;
        if (running) requestAnimationFrame(frame);
    }).observe(track.parentElement);
}

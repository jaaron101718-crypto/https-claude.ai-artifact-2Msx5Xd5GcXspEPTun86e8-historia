(() => {
  const $ = id => document.getElementById(id);
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const NARROW = () => window.innerWidth <= 900;
  // Entrada de la portada solo una vez por sesión
  try { if (!sessionStorage.getItem('gp-intro')) { document.documentElement.classList.add('intro'); sessionStorage.setItem('gp-intro', '1'); } } catch (e) {}

  // Recursos publicados junto a la página
  document.querySelectorAll('.logo-src').forEach(i => { i.src = 'media/logo.png'; });
  document.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; });
  document.querySelectorAll('video[data-src]').forEach(v => { v.poster = v.dataset.poster; v.src = v.dataset.src; });
  $('cover-img').src = 'media/cuaderno-1.jpg?v=2';
  const v = $('promo'); v.poster = 'media/poster.jpg'; v.src = 'media/presentacion.mp4';

  // ---------- Menú móvil ----------
  const nav = $('tabs'), mb = $('menu-btn');
  const setMenu = o => { nav.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Cerrar' : 'Menú'; document.body.style.overflow = o ? 'hidden' : ''; };
  mb.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); mb.focus(); } });

  // ---------- Páginas: cada pestaña abre su propia página (#inicio, #equipo…) ----------
  const pages = [...document.querySelectorAll('.page')];
  const onShow = {};
  let current = null;
  function route() {
    const want = location.hash.slice(1);
    const page = pages.find(p => p.dataset.page === want) || pages[0];
    const name = page.dataset.page;
    if (name === current) return;
    current = name;
    pages.forEach(p => { p.hidden = p !== page; });
    const navName = page.dataset.nav || name;
    nav.querySelectorAll('a[data-route]').forEach(a => { if (a.dataset.route === navName) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    const h = page.querySelector('h1'); document.title = name === 'inicio' ? 'GoalProject' : `${h ? h.textContent.trim() : name} · GoalProject`;
    if (onShow[name]) onShow[name]();
  }
  addEventListener('hashchange', route);
  // Al pulsar un enlace a la página en la que ya estás, vuelve arriba
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); window.scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' }); }
    const s = a && a.dataset.subject;
    if (s) { const sel = $('f-topic'); sel.value = s; }
  });

  // ---------- Copiar email ----------
  document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', () => {
    const ok = () => { b.textContent = 'Copiado'; b.classList.add('done'); setTimeout(() => { b.textContent = 'Copiar'; b.classList.remove('done'); }, 2000); };
    const fallback = () => { const r = document.createRange(); r.selectNodeContents($('mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Seleccionado'; };
    try { navigator.clipboard.writeText(b.dataset.copy).then(ok, fallback); } catch (e) { fallback(); }
  }));

  // ---------- Lector del cuaderno con paso de página en 3D ----------
  const R = $('reader'), RI = $('reader-img'), N = 5; let pg = 1, last = null, flipping = false;
  const label = () => { RI.alt = `Página ${pg} del cuaderno`; $('reader-count').textContent = `Página ${pg} de ${N}`; $('reader-prev').disabled = pg === 1; $('reader-next').disabled = pg === N; };
  const show = () => { RI.src = `media/cuaderno-${pg}.jpg?v=2`; label(); };
  for (let i = 2; i <= N; i++) { const im = new Image(); im.src = `media/cuaderno-${i}.jpg?v=2`; } // precarga
  function turn(dir) {
    const next = pg + dir; if (next < 1 || next > N || flipping) return;
    if (REDUCE || !RI.animate) { pg = next; show(); return; }
    flipping = true;
    RI.style.transformOrigin = dir > 0 ? 'left center' : 'right center';
    RI.animate([{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: `rotateY(${dir > 0 ? -80 : 80}deg)`, opacity: .2 }], { duration: 170, easing: 'cubic-bezier(.55,0,.75,.2)' }).onfinish = () => {
      pg = next; show();
      RI.animate([{ transform: `rotateY(${dir > 0 ? 80 : -80}deg)`, opacity: .2 }, { transform: 'rotateY(0deg)', opacity: 1 }], { duration: 230, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => { flipping = false; };
    };
  }
  const open = e => { last = e.currentTarget; pg = 1; show(); R.hidden = false; $('reader-next').focus(); document.body.style.overflow = 'hidden'; };
  const close = () => { R.hidden = true; document.body.style.overflow = ''; if (last) last.focus(); };
  $('open-reader').addEventListener('click', open); $('open-reader-2').addEventListener('click', open);
  $('reader-close').addEventListener('click', close);
  $('reader-prev').addEventListener('click', () => turn(-1));
  $('reader-next').addEventListener('click', () => turn(1));
  R.addEventListener('click', e => { if (e.target === R || e.target.classList.contains('stage')) close(); });
  let sx0 = null;
  R.addEventListener('pointerdown', e => { sx0 = e.clientX; });
  R.addEventListener('pointerup', e => { if (sx0 != null && Math.abs(e.clientX - sx0) > 50) turn(e.clientX < sx0 ? 1 : -1); sx0 = null; });
  document.addEventListener('keydown', e => {
    if (R.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') turn(1);
    if (e.key === 'ArrowLeft') turn(-1);
  });

  // ---------- Pizarras del artículo: ampliar a pantalla completa ----------
  // Cada contenedor [data-zoom] es un grupo: se navega entre sus imágenes
  const Z = $('zoom'), ZI = $('zoom-img');
  let figs = [], zi = 0, zLast = null, zLabel = '';
  const zShow = () => {
    const im = figs[zi].querySelector('img');
    ZI.src = im.src; ZI.alt = im.alt; $('zoom-cap').textContent = im.alt;
    $('zoom-count').textContent = figs.length > 1 ? `${zLabel} ${zi + 1} de ${figs.length}` : zLabel;
    $('zoom-prev').disabled = zi === 0; $('zoom-next').disabled = zi === figs.length - 1;
    Z.querySelector('.nav').hidden = figs.length < 2;
  };
  const zGo = d => { const n = zi + d; if (n < 0 || n >= figs.length) return; zi = n; zShow(); };
  const zClose = () => { Z.hidden = true; document.body.style.overflow = ''; if (zLast) zLast.focus(); };
  document.querySelectorAll('[data-zoom] .zoomable').forEach(b => b.addEventListener('click', e => {
    const g = b.closest('[data-zoom]');
    figs = [...g.querySelectorAll('.zoomable')]; zi = figs.indexOf(b); zLabel = g.dataset.zoomLabel || 'Imagen';
    zLast = e.currentTarget; zShow(); Z.hidden = false; document.body.style.overflow = 'hidden'; $('zoom-close').focus();
  }));
  $('zoom-close').addEventListener('click', zClose);
  $('zoom-prev').addEventListener('click', () => zGo(-1));
  $('zoom-next').addEventListener('click', () => zGo(1));
  Z.addEventListener('click', e => { if (e.target === Z || e.target.classList.contains('stage')) zClose(); });
  let zx = null;
  Z.addEventListener('pointerdown', e => { zx = e.clientX; });
  Z.addEventListener('pointerup', e => { if (zx != null && Math.abs(e.clientX - zx) > 50) zGo(e.clientX < zx ? 1 : -1); zx = null; });
  document.addEventListener('keydown', e => {
    if (Z.hidden) return;
    if (e.key === 'Escape') zClose();
    if (e.key === 'ArrowRight') zGo(1);
    if (e.key === 'ArrowLeft') zGo(-1);
  });

  // ---------- Tarjetas de servicios: inclinación 3D con reflejo ----------
  if (FINE && !REDUCE) document.querySelectorAll('.svc, .person').forEach(c => {
    const g = document.createElement('span'); g.className = 'glare'; c.appendChild(g);
    const k = c.classList.contains('svc') ? .45 : 1;
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.classList.add('tilting');
      c.style.transform = `rotateX(${(.5 - y) * 8 * k}deg) rotateY(${(x - .5) * 10 * k}deg) translateZ(8px)`;
      c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%');
    });
    c.addEventListener('pointerleave', () => {
      c.classList.remove('tilting'); c.style.transition = 'transform 400ms cubic-bezier(.23,1,.32,1)'; c.style.transform = '';
      setTimeout(() => { c.style.transition = ''; }, 420);
    });
  });

  // ---------- Carrusel 3D de pizarras ----------
  const FEED = [
    ['s2-01-salida-con-3', 'Salir con 3'], ['s2-02-tercer-hombre', 'El tercer hombre'], ['s2-03-tarea-rondo-5c2', 'Tarea: rondo 5c2 con transición'],
    ['s2-04-medio-espacio', 'El medio espacio'], ['s2-05-bloque-medio', 'Bloque medio: distancias'], ['s2-06-corner-defensivo', 'Córner defensivo'],
    ['s1-01-fases-del-juego', 'Las 4 fases del juego'], ['s1-02-presion-tras-perdida', 'Presión tras pérdida'], ['s1-03-microciclo', 'Microciclo desde el juego']
  ];
  const stage = $('flow-stage');
  const cards = FEED.map(([f, t], i) => {
    const fig = document.createElement('figure'); fig.className = 'flow-card';
    fig.innerHTML = `<img src="media/${f}.jpg" alt="${t}" width="1000" height="563" draggable="false" loading="lazy">`;
    fig.addEventListener('click', () => { if (!dragged) { go(i); stopAuto(); } });
    stage.appendChild(fig); return fig;
  });
  const TOPIC = ['Salida de balón', 'Ataque', 'Tarea', 'Ataque', 'Defensa', 'Balón parado', 'Conceptos', 'Transición', 'Planificación'];
  const topicBtns = FEED.map(([, t], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'topic';
    b.innerHTML = `<b>${t}</b><span>${TOPIC[i]}</span>`;
    b.addEventListener('click', () => { go(i); stopAuto(); });
    $('topics').appendChild(b); return b;
  });
  let cur = 0, dragged = false, auto = null;
  function layout(dx = 0) {
    const w = stage.clientWidth, cw = Math.min(720, w * .78), n = cards.length;
    cards.forEach((c, i) => {
      let d = i - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
      const o = d + dx, a = Math.abs(o);
      const x = o * cw * .55, z = -a * 220, ry = Math.max(-55, Math.min(55, -o * 38));
      c.style.transform = `translate(-50%, -50%) translateX(${x}px) translateZ(${z}px) rotateY(${ry}deg)`;
      c.style.opacity = a > 2.6 ? 0 : 1 - a * .22;
      c.style.filter = `brightness(${1 - Math.min(a, 2) * .25})`;
      c.style.zIndex = 100 - Math.round(a * 10);
      c.setAttribute('aria-hidden', i === cur ? 'false' : 'true');
    });
    $('flow-title').textContent = `${FEED[cur][1]} · ${cur + 1}/${cards.length}`;
    topicBtns.forEach((b, i) => b.setAttribute('aria-current', i === cur ? 'true' : 'false'));
  }
  const go = i => { cur = (i + cards.length) % cards.length; layout(); };
  const stopAuto = () => { if (auto) { clearInterval(auto); auto = null; } };
  $('flow-prev').addEventListener('click', () => { go(cur - 1); stopAuto(); });
  $('flow-next').addEventListener('click', () => { go(cur + 1); stopAuto(); });
  const flow = $('flow');
  flow.tabIndex = 0;
  flow.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { go(cur + 1); stopAuto(); } if (e.key === 'ArrowLeft') { go(cur - 1); stopAuto(); } });
  let fx = null;
  flow.addEventListener('pointerdown', e => { fx = e.clientX; dragged = false; cards.forEach(c => c.style.transition = 'none'); });
  flow.addEventListener('pointermove', e => { if (fx == null) return; const dx = (e.clientX - fx) / (stage.clientWidth * .45); if (Math.abs(e.clientX - fx) > 6) dragged = true; layout(dx); });
  const endDrag = e => {
    if (fx == null) return;
    const dx = e.clientX - fx; fx = null; cards.forEach(c => c.style.transition = '');
    if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); stopAuto(); } else layout();
    setTimeout(() => { dragged = false; }, 0);
  };
  flow.addEventListener('pointerup', endDrag); flow.addEventListener('pointercancel', endDrag); flow.addEventListener('pointerleave', endDrag);
  window.addEventListener('resize', () => { if (current === 'contenido') layout(); });
  // Avance automático solo mientras se ve la página de Contenido y nadie lo ha tocado
  let hovering = false;
  const flowTick = () => { if (!document.hidden && !hovering && current === 'contenido') go(cur + 1); };
  if (!REDUCE) {
    auto = setInterval(flowTick, 4200);
    flow.addEventListener('pointerenter', () => { hovering = true; });
    flow.addEventListener('pointerleave', () => { hovering = false; });
  }
  onShow.contenido = () => { layout(); };

  // ---------- Formulario: prepara el mensaje y lo copia ----------
  const form = $('msg-form'), okEl = $('f-ok');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('f-name'), msg = $('f-msg');
    let bad = null;
    [name, msg].forEach(f => { const empty = !f.value.trim(); f.setAttribute('aria-invalid', empty); if (empty && !bad) bad = f; });
    if (bad) { okEl.className = 'ok err'; okEl.textContent = 'Falta tu nombre o el mensaje.'; bad.focus(); return; }
    const club = $('f-club').value.trim();
    const text = `Hola, GoalProject:\n\nMe interesa: ${$('f-topic').value}\n${club ? `Club o equipo: ${club}\n` : ''}\n${msg.value.trim()}\n\n${name.value.trim()}`;
    const done = () => { okEl.className = 'ok'; okEl.textContent = 'Mensaje copiado. Pégalo en un correo a goalproject.info@gmail.com o en un DM de X.'; };
    const fail = () => { okEl.className = 'ok err'; okEl.textContent = 'No se pudo copiar. Escríbenos a goalproject.info@gmail.com.'; };
    try { navigator.clipboard.writeText(text).then(done, fail); } catch (_) { fail(); }
  });
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit(); });
  [$('f-name'), $('f-msg')].forEach(f => f.addEventListener('input', () => f.removeAttribute('aria-invalid')));

  route();

  // =========================================================
  // 3D (three.js)
  // =========================================================
  const T3 = window.THREE;
  let webgl = !!T3;
  if (webgl) { try { const c = document.createElement('canvas'); webgl = !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { webgl = false; } }
  if (!webgl) { document.documentElement.classList.add('no3d'); return; }

  // Monta una escena en un contenedor: tamaño, visibilidad, pausa fuera de pantalla y movimiento reducido
  function mount3D(host, opts, setup) {
    let r;
    try { r = new T3.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
    r.setPixelRatio(Math.min(opts.dpr || 1.75, window.devicePixelRatio || 1));
    r.outputEncoding = T3.sRGBEncoding;
    host.appendChild(r.domElement);
    const api = { r, scene: new T3.Scene(), cam: new T3.PerspectiveCamera(opts.fov || 35, 1, .1, 900), w: 1, h: 1, visible: true, resize: null };
    const tick = setup(api);
    const draw = (t, dt) => { tick(t, dt); r.render(api.scene, api.cam); };
    const size = () => {
      api.w = host.clientWidth || 1; api.h = host.clientHeight || 1;
      r.setSize(api.w, api.h, false); api.cam.aspect = api.w / api.h; api.cam.updateProjectionMatrix();
      if (api.resize) api.resize();
      if (REDUCE) draw(opts.still || 0, 0);
    };
    size();
    if (window.ResizeObserver) new ResizeObserver(size).observe(host);
    if (window.IntersectionObserver) new IntersectionObserver(es => { api.visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(host);
    if (REDUCE) return api;
    let lastT = performance.now();
    const loop = t => {
      requestAnimationFrame(loop);
      if (!api.visible || document.hidden) { lastT = t; return; }
      const dt = Math.min(.05, (t - lastT) / 1000); lastT = t; draw(t, dt);
    };
    requestAnimationFrame(loop);
    return api;
  }

  // Giro con el dedo o el ratón, con inercia
  function spinner(host, obj, autoSpeed) {
    let vx = 0, vy = 0, drag = false, lx = 0, ly = 0;
    host.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; vx = vy = 0; try { host.setPointerCapture(e.pointerId); } catch (_) {} });
    host.addEventListener('pointermove', e => {
      if (!drag) return;
      vx = (e.clientX - lx) * .012; vy = (e.clientY - ly) * .012; lx = e.clientX; ly = e.clientY;
      obj.rotation.y += vx; obj.rotation.x += vy;
    });
    const up = () => { drag = false; };
    host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
    return dt => {
      if (drag) return;
      vx *= .955; vy *= .955;
      obj.rotation.y += vx + autoSpeed * dt; obj.rotation.x += vy;
      obj.rotation.x += (0 - obj.rotation.x) * .02;
    };
  }

  // Estadio: gradas, vallas LED con la marca, torres de focos y su luz
  function stadium(T3, scene, o) {
    const ox = o.ox || 0, oz = o.oz || 0, L = 105, Wd = 68, navy = o.navy || 0x0a0a52, g = new T3.Group();
    g.position.set(ox, 0, oz); scene.add(g);
    // Vallas LED
    const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 64; const lx = lc.getContext('2d');
    lx.fillStyle = '#00003f'; lx.fillRect(0, 0, 1024, 64);
    lx.font = '400 46px Anton, Impact, sans-serif'; lx.textBaseline = 'middle';
    for (let i = 0; i < 2; i++) { const w1 = lx.measureText('GOAL').width, w2 = lx.measureText('PROJECT').width, x0 = i * 512 + (512 - w1 - w2) / 2; lx.fillStyle = '#f2fff8'; lx.fillText('GOAL', x0, 34); lx.fillStyle = '#02ff8d'; lx.fillText('PROJECT', x0 + w1, 34); }
    const ledTex = (len) => { const t = new T3.CanvasTexture(lc); t.encoding = T3.sRGBEncoding; t.wrapS = T3.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(len / 26)), 1); return t; };
    const board = (len, x, z, ry) => {
      const m = new T3.Mesh(new T3.BoxGeometry(len, .9, .18), [0, 0, 0, 0, 1, 1].map(k => k ? new T3.MeshBasicMaterial({ map: ledTex(len) }) : new T3.MeshStandardMaterial({ color: 0x05052a })));
      m.position.set(x, .45, z); m.rotation.y = ry; g.add(m);
    };
    board(L + 8, 0, -(Wd / 2 + 4), 0); board(L + 8, 0, Wd / 2 + 4, Math.PI);
    board(24, -(L / 2 + 5.5), -22, Math.PI / 2); board(24, -(L / 2 + 5.5), 22, Math.PI / 2);
    board(24, L / 2 + 5.5, -22, -Math.PI / 2); board(24, L / 2 + 5.5, 22, -Math.PI / 2);
    // Gradas escalonadas
    const seat = new T3.MeshLambertMaterial({ color: navy }), edge = new T3.MeshBasicMaterial({ color: 0x02ff8d, transparent: true, opacity: .35 });
    const stand = (len, d0, horiz) => {
      for (let s = 0; s < 7; s++) {
        const h = 1.4 + s * 1.5, d = d0 + s * 2.2;
        const geo = new T3.BoxGeometry(horiz ? len : 2.2, h, horiz ? 2.2 : len);
        [1, -1].forEach(sg => {
          const m = new T3.Mesh(geo, seat); if (horiz) m.position.set(0, h / 2, sg * d); else m.position.set(sg * d, h / 2, 0); g.add(m);
          if (s % 2 === 0) { const ln = new T3.Mesh(new T3.BoxGeometry(horiz ? len : .08, .08, horiz ? .08 : len), edge); if (horiz) ln.position.set(0, h + .02, sg * (d - 1.1)); else ln.position.set(sg * (d - 1.1), h + .02, 0); g.add(ln); }
        });
      }
    };
    stand(L + 14, Wd / 2 + 8, true); stand(Wd + 6, L / 2 + 10, false);
    // Torres de focos
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d');
    const gr = gx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(220,255,240,.6)'); gr.addColorStop(1, 'rgba(2,255,141,0)');
    gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
    const glowTex = new T3.CanvasTexture(gc);
    const pole = new T3.MeshStandardMaterial({ color: 0x1a1a5c, roughness: .6 });
    const lamps = [];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const x = sx * (L / 2 + 14), z = sz * (Wd / 2 + 16), H = 34;
      const tw = new T3.Mesh(new T3.CylinderGeometry(.35, .6, H, 10), pole); tw.position.set(x, H / 2, z); g.add(tw);
      const head = new T3.Mesh(new T3.BoxGeometry(6, 3.2, .6), new T3.MeshStandardMaterial({ color: 0xeafff6, emissive: 0xeafff6, emissiveIntensity: 1.2 }));
      head.position.set(x, H + 1.4, z); head.lookAt(0, 0, 0); g.add(head);
      const sp = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: .9 }));
      sp.scale.set(22, 22, 1); sp.position.set(x, H + 1.4, z); g.add(sp); lamps.push(sp);
      // haz de luz
      const len = Math.hypot(x, H, z) * .9, cone = new T3.Mesh(new T3.ConeGeometry(7, len, 24, 1, true), new T3.MeshBasicMaterial({ color: 0xdffff0, transparent: true, opacity: o.beam == null ? .05 : o.beam, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide }));
      const from = new T3.Vector3(x, H, z), to = new T3.Vector3(x * .15, 0, z * .15), dir = to.clone().sub(from).normalize();
      cone.position.copy(from.clone().add(dir.clone().multiplyScalar(len / 2)));
      cone.quaternion.setFromUnitVectors(new T3.Vector3(0, -1, 0), dir); g.add(cone);
    });
    return { group: g, lamps };
  }

  const MINT = 0x02ff8d, NAVY = 0x00006a, RIVAL = 0x5b5bff;

  // ---------- Portada: campo 3D con tres jugadas ----------
  const PLAYS = [
    { name: 'Desmarque de ruptura', D: 6.2, target: [80, 33], az: -.4,
      mates: [[58, 34], [64, 16], [64, 52], [46, 26], [46, 44], [34, 34]],
      rivals: [[80, 22], [81, 33], [80, 45], [73, 39], [101, 34]],
      mt: { 0: [[0, 58, 34], [2.4, 70, 34]], 1: [[1, 64, 16], [2.1, 78, 11], [3.4, 89, 24], [4.4, 93, 28]], 2: [[1.6, 64, 52], [4, 84, 44]], 3: [[.6, 46, 26], [3, 56, 28]], 4: [[1, 46, 44], [3.5, 54, 42]] },
      rt: { 0: [[1.8, 80, 22], [3.6, 86, 23]], 1: [[2, 81, 33], [3.6, 84, 30]], 3: [[1, 73, 39], [2.6, 70, 36]], 4: [[4.2, 101, 34], [4.9, 101, 31]] },
      ball0: [59.6, 34.6],
      bt: [{ t: [0, 2.6], f: ['m', 0] }, { t: [2.6, 3.5], to: [88.5, 25], arc: 1.8 }, { t: [3.5, 4.4], f: ['m', 1] }, { t: [4.4, 5.0], to: [105.6, 32.6], arc: 1.2 }],
      steps: [[0, 'Fijar: conducción hacia el central'], [1, 'Romper: desmarque a la espalda'], [2.6, 'Filtrar: pase al espacio'], [4.4, 'Finalizar']] },
    { name: 'El tercer hombre', D: 5.6, target: [58, 38], az: -.15,
      mates: [[40, 50], [57, 31], [45, 28], [30, 36], [62, 12], [60, 54]],
      rivals: [[52, 35], [60, 41], [66, 30], [72, 48], [101, 34]],
      mt: { 0: [[1.4, 40, 50], [3, 46, 46]], 1: [[0, 57, 31], [1.2, 55, 30]], 2: [[.8, 45, 28], [2.6, 62, 38], [3.4, 68, 41], [5, 80, 40]], 4: [[1, 62, 12], [4, 74, 14]], 5: [[1, 60, 54], [4, 72, 55]] },
      rt: { 0: [[.8, 52, 35], [1.6, 54, 32.5]], 1: [[2.6, 60, 41], [3.6, 64, 42]], 2: [[2.6, 66, 30], [4, 72, 33]] },
      ball0: [41.6, 50.6],
      bt: [{ t: [0, .8], f: ['m', 0] }, { t: [.8, 1.6], to: [54.2, 30.6], arc: .5 }, { t: [1.6, 2.4] }, { t: [2.4, 3.2], to: [66.6, 40.6], arc: .6 }, { t: [3.2, 5.2], f: ['m', 2] }],
      steps: [[0, 'A pasa a B'], [1.6, 'C ataca el espacio'], [2.4, 'B la deja de primeras'], [3.2, 'C recibe libre']] },
    { name: 'Presión tras pérdida', D: 5.6, target: [72, 34], az: -.7,
      mates: [[70, 30], [64, 22], [64, 42], [79, 24], [54, 34], [81, 47]],
      rivals: [[74.5, 35], [87, 30], [89, 44], [77, 49], [101, 34]],
      mt: { 0: [[1, 70, 30], [2.6, 70.5, 33]], 1: [[1.4, 64, 22], [3, 71.6, 32.2]], 2: [[1.4, 64, 42], [3, 72.4, 37.8]], 3: [[1.4, 79, 24], [3, 77.4, 31]], 4: [[1.4, 54, 34], [3.4, 62, 34]] },
      rt: { 0: [[1.4, 74.5, 35], [3, 75.2, 35.4]], 1: [[1.6, 87, 30], [3, 84, 26]], 2: [[1.6, 89, 44], [3, 86, 41]] },
      ball0: [71.4, 30.6],
      bt: [{ t: [0, .8], f: ['m', 0] }, { t: [.8, 1.3], to: [73.3, 35], arc: 0 }, { t: [1.3, 3.2], f: ['r', 0] }, { t: [3.2, 3.6], to: [73.2, 33], arc: 0 }, { t: [3.6, 5.6], f: ['m', 1] }],
      steps: [[0, 'Pérdida'], [1.3, 'Reacción: presión al poseedor'], [3.2, 'Recuperación']] }
  ];
  const easeIO = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const easeO = k => 1 - Math.pow(1 - k, 2);
  const lerp = (a, b, k) => a + (b - a) * k;
  function trackAt(start, tr, t) {
    if (!tr || t <= tr[0][0]) return start;
    let prev = start, pt = tr[0][0];
    for (let i = 1; i < tr.length; i++) {
      const [ti, x, y] = tr[i];
      if (t <= ti) { const k = easeIO((t - pt) / (ti - pt)); return [lerp(prev[0], x, k), lerp(prev[1], y, k)]; }
      prev = [x, y]; pt = ti;
    }
    return prev;
  }
  const posM = (P, i, t) => trackAt(P.mates[i], P.mt[i], t);
  const posR = (P, i, t) => trackAt(P.rivals[i], P.rt[i], t);
  function ballAt(P, t) {
    let cur = P.ball0;
    const follow = (f, tt) => { const p = f[0] === 'm' ? posM(P, f[1], tt) : posR(P, f[1], tt); return [p[0] + (f[0] === 'm' ? 1.5 : -1.5), p[1] + .7]; };
    for (const s of P.bt) {
      const [a, b] = s.t;
      if (t < a) break;
      const k = Math.min(1, (t - a) / (b - a));
      if (s.f) { if (t <= b) return { p: follow(s.f, t), h: 0 }; cur = follow(s.f, b); }
      else if (s.to) { if (t <= b) { const e = easeO(k); return { p: [lerp(cur[0], s.to[0], e), lerp(cur[1], s.to[1], e)], h: Math.sin(Math.PI * k) * s.arc, pass: [cur, s.to], arc: s.arc }; } cur = s.to; }
      else if (t <= b) return { p: cur, h: 0 };
    }
    return { p: cur, h: 0 };
  }

  const heroHost = $('hero3d');
  let heroApi = null, playIndex = 0, playT = 0, trans = 0, transFrom = null;
  const setPlayUI = () => {
    document.querySelectorAll('.play-dots button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.play === playIndex ? 'true' : 'false'));
    $('play-name').textContent = PLAYS[playIndex].name;
  };
  heroApi = mount3D(heroHost, { fov: 30, dpr: 1.6, still: 2.8 }, api => {
    const { scene, cam, r } = api;
    scene.fog = new T3.Fog(0x000063, 80, 190);
    // Textura del campo
    const PX = 20, cv = document.createElement('canvas'); cv.width = 105 * PX; cv.height = 68 * PX;
    const x = cv.getContext('2d');
    for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? '#00007c' : '#00006a'; x.fillRect(i * 7.5 * PX, 0, 7.5 * PX, 68 * PX); }
    x.strokeStyle = 'rgba(2,255,141,.9)'; x.lineWidth = 6;
    const SR = (a, b, w, h) => x.strokeRect(a * PX, b * PX, w * PX, h * PX);
    SR(.15, .15, 104.7, 67.7); SR(88.5, 13.84, 16.5, 40.32); SR(99.5, 24.84, 5.5, 18.32); SR(0, 13.84, 16.5, 40.32); SR(0, 24.84, 5.5, 18.32);
    x.beginPath(); x.moveTo(52.5 * PX, 0); x.lineTo(52.5 * PX, 68 * PX); x.stroke();
    x.beginPath(); x.arc(52.5 * PX, 34 * PX, 9.15 * PX, 0, 7); x.stroke();
    x.beginPath(); x.arc(94 * PX, 34 * PX, 9.15 * PX, Math.PI * .705, Math.PI * 1.295); x.stroke();
    x.beginPath(); x.arc(11 * PX, 34 * PX, 9.15 * PX, -Math.PI * .295, Math.PI * .295); x.stroke();
    x.fillStyle = 'rgba(2,255,141,.9)'; [[11, 34], [94, 34], [52.5, 34]].forEach(([a, b]) => { x.beginPath(); x.arc(a * PX, b * PX, 6, 0, 7); x.fill(); });
    const tex = new T3.CanvasTexture(cv); tex.encoding = T3.sRGBEncoding; tex.anisotropy = r.capabilities.getMaxAnisotropy();
    // Escudo en el círculo central: silueta del logo, del color de las líneas y difuminada (como en la Pizarra)
    const crest = new Image();
    crest.onload = () => {
      try {
        const N = 512, a = document.createElement('canvas'); a.width = a.height = N; const g = a.getContext('2d');
        g.drawImage(crest, 0, 0, N, N);
        const im = g.getImageData(0, 0, N, N), px = im.data;
        for (let i = 0; i < px.length; i += 4) { const l = (.2126 * px[i] + .7152 * px[i + 1] + .0722 * px[i + 2]) / 255; px[i + 3] = Math.max(0, Math.min(1, (.5 - l) / .28)) * px[i + 3]; px[i] = 2; px[i + 1] = 255; px[i + 2] = 141; }
        g.putImageData(im, 0, 0);
        const sm = document.createElement('canvas'); sm.width = sm.height = 150; sm.getContext('2d').drawImage(a, 0, 0, 150, 150);
        const m = document.createElement('canvas'); m.width = m.height = N; const gm = m.getContext('2d');
        gm.drawImage(sm, 0, 0, N, N); gm.globalAlpha = .55; gm.drawImage(a, 0, 0); gm.globalAlpha = 1;
        const rg = gm.createRadialGradient(N / 2, N / 2, N * .22, N / 2, N / 2, N * .5); rg.addColorStop(0, '#000'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        gm.globalCompositeOperation = 'destination-in'; gm.fillStyle = rg; gm.fillRect(0, 0, N, N);
        const d = 9.15 * 2 * .9 * PX;
        x.save(); x.globalAlpha = .42; x.translate(52.5 * PX, 34 * PX); x.rotate(Math.PI / 2); x.drawImage(m, -d / 2, -d / 2, d, d); x.restore();
        tex.needsUpdate = true;
      } catch (e) {}
    };
    crest.src = 'media/logo.png';
    const pitch = new T3.Mesh(new T3.PlaneGeometry(105, 68), new T3.MeshStandardMaterial({ map: tex, roughness: .95 }));
    pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
    const apron = new T3.Mesh(new T3.PlaneGeometry(500, 400), new T3.MeshBasicMaterial({ color: 0x00005a }));
    apron.rotation.x = -Math.PI / 2; apron.position.y = -.03; scene.add(apron);
    const STAD = stadium(T3, scene, { navy: 0x05053a, beam: .018 });
    // Porterías
    const postM = new T3.MeshStandardMaterial({ color: 0xf2fff8, roughness: .35 });
    [52.5, -52.5].forEach(gx => {
      [-3.66, 3.66].forEach(z => { const m = new T3.Mesh(new T3.CylinderGeometry(.12, .12, 2.44, 12), postM); m.position.set(gx, 1.22, z); scene.add(m); });
      const bar = new T3.Mesh(new T3.CylinderGeometry(.12, .12, 7.32, 12), postM); bar.rotation.x = Math.PI / 2; bar.position.set(gx, 2.44, 0); scene.add(bar);
      const net = new T3.Mesh(new T3.PlaneGeometry(7.32, 2.44), new T3.MeshBasicMaterial({ color: 0xf2fff8, transparent: true, opacity: .08, side: T3.DoubleSide }));
      net.rotation.y = Math.PI / 2; net.position.set(gx + Math.sign(gx) * 1.6, 1.22, 0); scene.add(net);
    });
    scene.add(new T3.HemisphereLight(0xffffff, 0x00003f, .95));
    const sun = new T3.DirectionalLight(0xffffff, .8); sun.position.set(-30, 60, 25); scene.add(sun);
    const glow = new T3.PointLight(MINT, 1.2, 26); glow.position.y = 5; scene.add(glow);
    // Fichas
    const shadowM = new T3.MeshBasicMaterial({ color: 0x000020, transparent: true, opacity: .45 });
    const decal = (txt, bg, fg) => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const d = c.getContext('2d');
      d.fillStyle = bg; d.beginPath(); d.arc(64, 64, 64, 0, 7); d.fill();
      d.fillStyle = fg; d.font = '800 70px Archivo, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText(txt, 64, 68);
      const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; t.center.set(.5, .5); t.rotation = -Math.PI / 2; return t;
    };
    let tokN = 0; const TOK = .8, GAP = 2 * 1.9 * TOK + .35; // tamaño de ficha y distancia mínima entre fichas
    const NUMS = ['9', '11', '7', '8', '6', '4', '3', '5', '2', '10', '1'];
    const token = (color, rim) => {
      const g = new T3.Group();
      const isM = color === MINT, lab = isM ? NUMS[tokN++ % NUMS.length] : String(2 + (tokN++ % 9));
      const face = new T3.Mesh(new T3.CircleGeometry(1.22, 32), new T3.MeshBasicMaterial({ map: decal(lab, isM ? '#02ff8d' : '#5b5bff', isM ? '#00003f' : '#f2fff8') }));
      face.rotation.x = -Math.PI / 2; face.position.y = 1.505; g.add(face);
      const body = new T3.Mesh(new T3.CylinderGeometry(1.75, 1.9, 1.5, 32), new T3.MeshStandardMaterial({ color, roughness: .45, emissive: color, emissiveIntensity: .08 }));
      body.position.y = .75;
      const top = new T3.Mesh(new T3.TorusGeometry(1.3, .16, 10, 40), new T3.MeshStandardMaterial({ color: rim, roughness: .5 }));
      top.rotation.x = Math.PI / 2; top.position.y = 1.52;
      const sh = new T3.Mesh(new T3.CircleGeometry(2.2, 32), shadowM); sh.rotation.x = -Math.PI / 2; sh.position.set(.35, .02, .35);
      g.add(sh, body, top); g.scale.setScalar(TOK); scene.add(g); return g;
    };
    const M3 = PLAYS[0].mates.map(() => token(MINT, 0x00003f));
    const R3 = PLAYS[0].rivals.map(() => token(RIVAL, 0xf2fff8));
    const btc = document.createElement('canvas'); btc.width = 256; btc.height = 128; const bg2 = btc.getContext('2d');
    bg2.fillStyle = '#fff'; bg2.fillRect(0, 0, 256, 128); bg2.fillStyle = '#15172e';
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { bg2.beginPath(); const cx = i * 32 + (j & 1) * 16 + 8, cy = 20 + j * 44; for (let a = 0; a < 5; a++) { const q = a / 5 * Math.PI * 2; bg2.lineTo(cx + Math.cos(q) * 9, cy + Math.sin(q) * 9); } bg2.fill(); }
    const btx = new T3.CanvasTexture(btc); btx.encoding = T3.sRGBEncoding;
    const ball = new T3.Mesh(new T3.SphereGeometry(.75, 24, 16), new T3.MeshStandardMaterial({ map: btx, roughness: .3, emissive: 0xffffff, emissiveIntensity: .12 }));
    scene.add(ball);
    const bShadow = new T3.Mesh(new T3.CircleGeometry(.9, 24), new T3.MeshBasicMaterial({ color: 0x000020, transparent: true, opacity: .5 }));
    bShadow.rotation.x = -Math.PI / 2; bShadow.position.y = .03; scene.add(bShadow);
    // Anillo bajo el poseedor
    const ring = new T3.Mesh(new T3.RingGeometry(1.95, 2.35, 48), new T3.MeshBasicMaterial({ color: MINT, transparent: true, opacity: .8, side: T3.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .05; scene.add(ring);
    // Estelas de los jugadores
    const TRAIL = 34;
    const trails = M3.map(() => {
      const geo = new T3.BufferGeometry();
      geo.setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(TRAIL * 3), 3));
      geo.setAttribute('color', new T3.Float32BufferAttribute(new Float32Array(TRAIL * 3), 3));
      const ln = new T3.Line(geo, new T3.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .95 }));
      ln.frustumCulled = false; scene.add(ln); return { ln, pts: [] };
    });
    const cA = new T3.Color(MINT), cB = new T3.Color(0x00006a);
    const syncTrail = tr => {
      const pos = tr.ln.geometry.attributes.position, col = tr.ln.geometry.attributes.color, n = tr.pts.length;
      for (let i = 0; i < n; i++) { const [px, pz] = tr.pts[i]; pos.setXYZ(i, px, .08, pz); const c = cB.clone().lerp(cA, (i + 1) / n); col.setXYZ(i, c.r, c.g, c.b); }
      pos.needsUpdate = true; col.needsUpdate = true; tr.ln.geometry.setDrawRange(0, n);
    };
    // Línea de pase
    const PSEG = 28, passGeo = new T3.BufferGeometry(); passGeo.setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(PSEG * 3), 3));
    const land = new T3.Mesh(new T3.RingGeometry(1.2, 1.6, 40), new T3.MeshBasicMaterial({ color: 0xf2fff8, transparent: true, opacity: .9, side: T3.DoubleSide }));
    land.rotation.x = -Math.PI / 2; land.position.y = .06; scene.add(land);
    const pass = new T3.Line(passGeo, new T3.LineDashedMaterial({ color: 0xf2fff8, dashSize: 1.2, gapSize: .9, transparent: true, opacity: .85 }));
    pass.frustumCulled = false; scene.add(pass);
    // Polvo de tiza
    const NP = 260, pg = new T3.BufferGeometry(), pp = new Float32Array(NP * 3);
    for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - .5) * 120; pp[i * 3 + 1] = Math.random() * 14; pp[i * 3 + 2] = (Math.random() - .5) * 80; }
    pg.setAttribute('position', new T3.Float32BufferAttribute(pp, 3));
    const dust = new T3.Points(pg, new T3.PointsMaterial({ color: MINT, size: .28, transparent: true, opacity: .55 }));
    scene.add(dust);

    const W = (p) => [p[0] - 52.5, p[1] - 34];
    let px = 0, py = 0, sx = 0, sy = 0, camTarget = new T3.Vector3(...[W(PLAYS[0].target)[0], 0, W(PLAYS[0].target)[1]]);
    if (FINE) $('hero').addEventListener('pointermove', e => { px = e.clientX / window.innerWidth - .5; py = e.clientY / window.innerHeight - .5; });
    api.resize = () => {
      if (!NARROW()) api.cam.setViewOffset(api.w, api.h, -api.w * .17, 0, api.w, api.h); else api.cam.clearViewOffset();
    };
    let lastStep = -1;
    // Posiciones actuales (para la transición entre jugadas)
    const snapshot = () => ({ m: M3.map(o => [o.position.x + 52.5, o.position.z + 34]), r: R3.map(o => [o.position.x + 52.5, o.position.z + 34]), b: [ball.position.x + 52.5, ball.position.z + 34] });
    api.jump = i => { transFrom = snapshot(); playIndex = i; playT = 0; trans = 1; trails.forEach(t => { t.pts = []; syncTrail(t); }); lastStep = -1; setPlayUI(); };

    return (t, dt) => {
      const P = PLAYS[playIndex];
      if (REDUCE) playT = 2.8; else if (trans > 0) trans = Math.max(0, trans - dt / 1.1); else playT += dt;
      if (!REDUCE && trans === 0 && playT > P.D + .9) { api.jump((playIndex + 1) % PLAYS.length); return; }
      const tt = Math.min(playT, P.D);
      const k = easeIO(1 - trans);
      const place = (o, p, from) => { const q = from ? [lerp(from[0], p[0], k), lerp(from[1], p[1], k)] : p; const w = W(q); o.position.set(w[0], 0, w[1]); };
      M3.forEach((o, i) => place(o, posM(P, i, tt), trans > 0 && transFrom ? transFrom.m[i] : null));
      R3.forEach((o, i) => place(o, posR(P, i, tt), trans > 0 && transFrom ? transFrom.r[i] : null));
      // Que las fichas no se monten: los rivales se apartan de los compañeros y entre sí (el balón va con los compañeros)
      for (let it = 0; it < 3; it++) {
        R3.forEach((o, i) => {
          M3.forEach(m => { const dx = o.position.x - m.position.x, dz = o.position.z - m.position.z, d = Math.hypot(dx, dz) || .001; if (d < GAP) { o.position.x += dx / d * (GAP - d); o.position.z += dz / d * (GAP - d); } });
          R3.forEach((q, j) => { if (j <= i) return; const dx = o.position.x - q.position.x, dz = o.position.z - q.position.z, d = Math.hypot(dx, dz) || .001; if (d < GAP) { const k = (GAP - d) / 2; o.position.x += dx / d * k; o.position.z += dz / d * k; q.position.x -= dx / d * k; q.position.z -= dz / d * k; } });
        });
        for (let i = 0; i < M3.length; i++) for (let j = i + 1; j < M3.length; j++) { const o = M3[i], q = M3[j], dx = o.position.x - q.position.x, dz = o.position.z - q.position.z, d = Math.hypot(dx, dz) || .001; if (d < GAP) { const k = (GAP - d) / 2; o.position.x += dx / d * k; o.position.z += dz / d * k; q.position.x -= dx / d * k; q.position.z -= dz / d * k; } }
      }
      const B = ballAt(P, tt);
      const bp = trans > 0 && transFrom ? [lerp(transFrom.b[0], B.p[0], k), lerp(transFrom.b[1], B.p[1], k)] : B.p;
      const bw = W(bp); ball.position.set(bw[0], .75 + B.h * (trans > 0 ? 0 : 1), bw[1]);
      bShadow.position.set(bw[0] + .3, .03, bw[1] + .3); bShadow.scale.setScalar(1 / (1 + B.h * .25)); bShadow.material.opacity = .5 / (1 + B.h * .4);
      // Línea de pase
      if (B.pass && trans === 0) {
        const a = W(B.pass[0]), b2 = W(B.pass[1]), pa = passGeo.attributes.position, arc = Math.max(.25, B.arc || 0);
        for (let i = 0; i < PSEG; i++) { const u = i / (PSEG - 1); pa.setXYZ(i, lerp(a[0], b2[0], u), .1 + Math.sin(Math.PI * u) * arc * 1.3, lerp(a[1], b2[1], u)); }
        pa.needsUpdate = true; pass.computeLineDistances(); pass.visible = true;
        land.visible = true; land.position.x = b2[0]; land.position.z = b2[1]; const ls = 1 + (Math.sin(t / 140) + 1) * .18; land.scale.set(ls, ls, ls);
      } else { pass.visible = false; land.visible = false; }
      ball.rotation.z = -ball.position.x / .75; ball.rotation.x = ball.position.z / .75;
      STAD.lamps.forEach((l, i) => { l.material.opacity = .82 + Math.sin(t / 900 + i) * .08; });
      // Poseedor
      let carrier = null, cd = 3;
      if (B.h < .2) M3.forEach(o => { const d = Math.hypot(o.position.x - bw[0], o.position.z - bw[1]); if (d < cd) { cd = d; carrier = o; } });
      ring.visible = !!carrier;
      if (carrier) { ring.position.x = carrier.position.x; ring.position.z = carrier.position.z; const s = 1 + Math.sin(t / 180) * .08; ring.scale.set(s, s, s); }
      glow.position.x = bw[0]; glow.position.z = bw[1];
      // Estelas
      if (trans === 0) trails.forEach((tr, i) => {
        const o = M3[i], lp = tr.pts[tr.pts.length - 1];
        if (!lp || Math.hypot(lp[0] - o.position.x, lp[1] - o.position.z) > .35) { tr.pts.push([o.position.x, o.position.z]); if (tr.pts.length > TRAIL) tr.pts.shift(); syncTrail(tr); }
      });
      // Polvo
      if (!REDUCE) { const a = pg.attributes.position; for (let i = 0; i < NP; i++) { let y = a.getY(i) + dt * .7; if (y > 14) y = 0; a.setY(i, y); } a.needsUpdate = true; }
      // Texto del paso y progreso
      let si = 0; P.steps.forEach((s, i) => { if (tt >= s[0]) si = i; });
      if (si !== lastStep) { $('play-step').textContent = P.steps[si][1]; lastStep = si; }
      $('play-progress').style.transform = `scaleX(${Math.min(1, playT / P.D)})`;
      // Cámara: vuelo entre jugadas, giro lento, ratón y scroll (1:1)
      const tg = W(P.target);
      camTarget.x += (tg[0] - camTarget.x) * .035; camTarget.z += (tg[1] - camTarget.z) * .035;
      sx += (px - sx) * .05; sy += (py - sy) * .05;
      const hero = $('hero'), prog = Math.max(0, Math.min(1, window.scrollY / (hero.offsetHeight || 1)));
      const az = P.az + (REDUCE ? 0 : Math.sin(t / 6500) * .14) + sx * .35;
      const el = .62 - sy * .15 + prog * .2, rad = (NARROW() ? 92 : 86) * (1 + prog * .35);
      cam.position.set(camTarget.x - rad * Math.cos(el) * Math.cos(az), rad * Math.sin(el), camTarget.z + rad * Math.cos(el) * Math.sin(az));
      cam.lookAt(camTarget);
    };
  });
  setPlayUI();
  document.querySelectorAll('.play-dots button').forEach(b => b.addEventListener('click', () => { if (heroApi && heroApi.jump) { heroApi.jump(+b.dataset.play); if (REDUCE) heroApi.r.render(heroApi.scene, heroApi.cam); } }));
  if (!heroApi) document.documentElement.classList.add('no3d');

  // ---------- Medallón 3D con el logotipo ----------
  mount3D($('coin3d'), { fov: 30, dpr: 2 }, api => {
    const { scene, cam } = api;
    cam.position.set(0, 0, 9); cam.lookAt(0, 0, 0);
    const tex = new T3.TextureLoader().load('media/logo.png'); tex.encoding = T3.sRGBEncoding; tex.anisotropy = 8;
    const face = new T3.MeshStandardMaterial({ map: tex, roughness: .35, metalness: .1 });
    const edge = new T3.MeshStandardMaterial({ color: MINT, roughness: .25, metalness: .6, emissive: 0x007744, emissiveIntensity: .3 });
    const coin = new T3.Group();
    const body = new T3.Mesh(new T3.CylinderGeometry(2.2, 2.2, .32, 96), [edge, face, face]);
    body.rotation.x = Math.PI / 2; coin.add(body);
    const rim = new T3.Mesh(new T3.TorusGeometry(2.2, .07, 16, 120), edge); coin.add(rim);
    scene.add(coin);
    scene.add(new T3.AmbientLight(0xffffff, .55));
    const key = new T3.DirectionalLight(0xffffff, .9); key.position.set(3, 4, 6); scene.add(key);
    const shine = new T3.PointLight(MINT, 1.6, 20); scene.add(shine);
    const spin = spinner($('coin3d'), coin, .7);
    return (t, dt) => {
      spin(dt);
      coin.position.y = Math.sin(t / 900) * .12;
      shine.position.set(Math.cos(t / 1400) * 5, 2, 4);
    };
  });

  // ---------- Balón 3D en Contacto ----------
  mount3D($('ball3d'), { fov: 30, dpr: 2 }, api => {
    const { scene, cam } = api;
    cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
    // Balón: icosaedro subdividido con «pentágonos» oscuros alrededor de los 12 vértices originales
    const geo = new T3.IcosahedronGeometry(2.4, 3);
    const baseA = new T3.IcosahedronGeometry(1, 0).attributes.position, base = [];
    for (let i = 0; i < baseA.count; i++) { const vv = new T3.Vector3().fromBufferAttribute(baseA, i).normalize(); if (!base.some(b => b.distanceTo(vv) < 1e-3)) base.push(vv); }
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), cN = new T3.Color(NAVY), cW = new T3.Color(0xf6f7fb);
    for (let i = 0; i < pos.count; i += 3) {
      const c = new T3.Vector3(); for (let j = 0; j < 3; j++) c.add(new T3.Vector3().fromBufferAttribute(pos, i + j)); c.normalize();
      const near = Math.max(...base.map(b => b.dot(c)));
      const col = Math.acos(Math.min(1, near)) < .21 ? cN : cW;
      for (let j = 0; j < 3; j++) cols.set([col.r, col.g, col.b], (i + j) * 3);
    }
    geo.setAttribute('color', new T3.Float32BufferAttribute(cols, 3));
    const ball = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: .45, flatShading: true }));
    const grp = new T3.Group(); grp.add(ball); scene.add(grp);
    const ringM = new T3.Mesh(new T3.TorusGeometry(3.3, .04, 8, 120), new T3.MeshBasicMaterial({ color: MINT, transparent: true, opacity: .6 }));
    ringM.rotation.x = Math.PI / 2.2; scene.add(ringM);
    const sh = new T3.Mesh(new T3.CircleGeometry(2.2, 40), new T3.MeshBasicMaterial({ color: 0x000020, transparent: true, opacity: .35 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = -3.4; scene.add(sh);
    scene.add(new T3.HemisphereLight(0xffffff, 0x000040, .9));
    const key = new T3.DirectionalLight(0xffffff, .8); key.position.set(-4, 6, 6); scene.add(key);
    const rim = new T3.PointLight(MINT, 2, 18); rim.position.set(4, -1, -2); scene.add(rim);
    const spin = spinner($('ball3d'), ball, .9);
    return (t, dt) => {
      spin(dt);
      const b = Math.abs(Math.sin(t / 520));
      grp.position.y = -.4 + b * .7;
      sh.scale.setScalar(1.15 - b * .3); sh.material.opacity = .4 - b * .15;
      ringM.rotation.z = t / 4000;
    };
  });

  // ---------- Microciclo en barras 3D ----------
  mount3D($('bars3d'), { fov: 32, dpr: 2, still: 99999 }, api => {
    const { scene, cam } = api;
    const VAL = [.28, .78, .95, .6, .36, 1];
    const bars = VAL.map((v, i) => {
      const g = new T3.BoxGeometry(1.5, 1, 1.5); g.translate(0, .5, 0);
      const m = new T3.Mesh(g, new T3.MeshStandardMaterial({ color: i === 5 ? 0xf2fff8 : MINT, roughness: .35, emissive: i === 5 ? 0x333344 : 0x006633, emissiveIntensity: .35 }));
      m.position.x = (i - 2.5) * 2.2; m.scale.y = .001; scene.add(m); return m;
    });
    const grid = new T3.GridHelper(16, 16, MINT, 0x1a1a8a); grid.material.transparent = true; grid.material.opacity = .35; scene.add(grid);
    scene.add(new T3.HemisphereLight(0xffffff, 0x000040, .9));
    const key = new T3.DirectionalLight(0xffffff, .8); key.position.set(-5, 10, 8); scene.add(key);
    let t0 = null;
    return t => {
      if (t0 === null) t0 = t;
      bars.forEach((b, i) => {
        const k = Math.min(1, Math.max(0, (t - t0 - i * 120) / 900));
        const e = 1 - Math.pow(1 - k, 3);
        b.scale.y = Math.max(.001, VAL[i] * 7 * (REDUCE ? 1 : e));
      });
      const a = -.5 + (REDUCE ? 0 : Math.sin(t / 3000) * .25);
      cam.position.set(Math.sin(a) * 17, 8.5, Math.cos(a) * 17); cam.lookAt(0, 2.6, 0);
    };
  });
})();

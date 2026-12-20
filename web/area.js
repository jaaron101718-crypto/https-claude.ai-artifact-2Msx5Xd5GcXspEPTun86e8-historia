// Área de usuarios de GoalProject: acceso de clientes y panel de administración (Supabase)
(() => {
  const root = document.getElementById('ar-root');
  if (!root) return;
  const CFG = window.GP_AREA || {};
  const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
  const BUCKET = 'clientes';
  const MAX_MB = 50;
  const TIPOS = {
    video: { one: 'Vídeo', many: 'Vídeos', icon: '<path d="M4 6h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm12 4 5-3v10l-5-3"/>' },
    pdf: { one: 'Informe PDF', many: 'Informes', icon: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>' },
    enlace: { one: 'Enlace', many: 'Enlaces', icon: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>' },
    nota: { one: 'Nota', many: 'Notas', icon: '<path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h8M8 17h5"/>' }
  };
  const SERVICIOS = ['Videoanálisis', 'Consultoría', 'Capacitación', 'Otro'];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ico = (p, c = '') => `<svg class="ar-ico ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const $ = s => root.querySelector(s);
  const $$ = s => [...root.querySelectorAll(s)];
  const fecha = d => { try { return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
  const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 24);
  const okUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:'; } catch (e) { return false; } };
  const genPass = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint32Array(10)); return [...r].map(n => a[n % a.length]).join(''); };
  const LINK = () => location.origin + location.pathname + '#area';
  function show(html) { root.innerHTML = html; root.classList.remove('ar-in'); void root.offsetWidth; root.classList.add('ar-in'); }
  function msg(el, text, bad = true) { if (!el) return; el.textContent = text; el.classList.toggle('bad', bad); }
  function busy(btn, on, label) { if (!btn) return; if (on) { btn.dataset.l = btn.textContent; btn.textContent = label; btn.disabled = true; } else { btn.textContent = btn.dataset.l || btn.textContent; btn.disabled = false; } }
  function copy(text, btn) {
    const done = () => { if (btn) { const t = btn.textContent; btn.textContent = 'Copiado'; setTimeout(() => { btn.textContent = t; }, 1800); } };
    try { navigator.clipboard.writeText(text).then(done, () => prompt('Copia el texto:', text)); } catch (e) { prompt('Copia el texto:', text); }
  }
  const errText = e => {
    const m = String((e && (e.message || e.error_description)) || e || '');
    if (/invalid login/i.test(m)) return 'Usuario o contraseña incorrectos.';
    if (/already registered|already exists/i.test(m)) return 'Ese email ya tiene una cuenta.';
    if (/password.*(6|short|least)/i.test(m)) return 'La contraseña debe tener al menos 8 caracteres.';
    if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera un minuto y vuelve a probar.';
    if (/fetch|network|failed to/i.test(m)) return 'No hay conexión con el servidor. Revisa tu internet.';
    if (/payload too large|exceeded|maximum allowed size/i.test(m)) return `El archivo es demasiado grande (máximo ${MAX_MB} MB).`;
    return 'Algo ha fallado: ' + m;
  };

  let sb = null, sbNew = null, started = false, me = null, recovering = false;
  let cliente = null, filtro = 'todo', usuarios = [], busca = '';

  // ---------- Arranque: solo cuando alguien abre #area ----------
  const fromLink = /access_token=|type=recovery|error_description=/.test(location.hash);
  if (/type=recovery/.test(location.hash)) recovering = true;
  function onRoute() { if ((location.hash === '#area' || fromLink) && !started) start(); }
  addEventListener('hashchange', onRoute);

  function loadSDK() {
    if (window.__mockSupabase || window.supabase) return Promise.resolve();
    return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = SDK; s.onload = ok; s.onerror = () => ko(new Error('sdk')); document.head.appendChild(s); });
  }
  const loading = (t = 'Cargando…') => `<div class="ar-load" role="status"><span class="ar-spin" aria-hidden="true"></span>${esc(t)}</div>`;

  async function start() {
    started = true;
    if (!window.__mockSupabase && (!CFG.url || !CFG.key)) return pending();
    show(loading('Conectando…'));
    try { await loadSDK(); } catch (e) {
      started = false;
      show(`<div class="ar-card ar-narrow"><h2>No se ha podido conectar</h2><p class="ar-p">Revisa tu conexión a internet y vuelve a intentarlo.</p><button class="btn solid" type="button" id="ar-retry">Reintentar</button></div>`);
      $('#ar-retry').onclick = start; return;
    }
    const L = window.__mockSupabase || window.supabase;
    sb = L.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'gp-area' } });
    // Segundo cliente sin sesión guardada: crea cuentas nuevas sin cerrar la del administrador
    sbNew = L.createClient(CFG.url, CFG.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'gp-area-alta' } });
    sb.auth.onAuthStateChange(ev => {
      if (ev === 'PASSWORD_RECOVERY') { recovering = true; renderRecovery(); }
      if (ev === 'SIGNED_OUT') { me = null; cliente = null; renderLogin(); }
    });
    const { data } = await sb.auth.getSession();
    if (fromLink) { history.replaceState(null, '', location.pathname + location.search + '#area'); dispatchEvent(new HashChangeEvent('hashchange')); }
    if (recovering && data.session) return renderRecovery();
    if (data.session) await enter(data.session.user); else renderLogin();
  }

  function pending() {
    show(`<div class="ar-split">${pitch()}<div class="ar-card"><span class="ar-badge">${ico('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')}</span>
      <h2>Muy pronto</h2><p class="ar-p">Estamos preparando el acceso para nuestros clientes. Si ya trabajas con nosotros, te enviaremos tu usuario y tu contraseña.</p>
      <a class="btn solid" href="#contacto">Contactar</a></div></div>`);
  }

  function pitch() {
    const f = (i, t, d) => `<li>${ico(TIPOS[i].icon)}<div><b>${t}</b><span>${d}</span></div></li>`;
    return `<div class="ar-pitch"><p class="kicker">Para clientes de GoalProject</p><h2 class="disp">Todo tu trabajo, <span class="mint">en un solo sitio</span></h2>
      <ul class="ar-feats">${f('video', 'Videoanálisis', 'Los clips y vídeos de tus partidos, listos para ver en el móvil.')}${f('pdf', 'Informes en PDF', 'Los informes de rival, de partido y de jugador.')}${f('enlace', 'Enlaces', 'Las carpetas, las presentaciones y las pizarras que compartimos contigo.')}${f('nota', 'Notas del equipo', 'Las indicaciones y la planificación de cada semana.')}</ul></div>`;
  }

  // ---------- Acceso ----------
  function renderLogin() {
    show(`<div class="ar-split">${pitch()}<form class="ar-card" id="ar-login" novalidate>
      <span class="ar-badge">${ico('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')}</span>
      <h2>Entra en tu área</h2><p class="ar-p">Usa el usuario y la contraseña que te ha dado GoalProject.</p>
      <div class="field"><label for="ar-u">Usuario o email</label><input id="ar-u" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></div>
      <div class="field"><label for="ar-p">Contraseña</label><div class="ar-pass"><input id="ar-p" type="password" autocomplete="current-password" required><button type="button" class="ar-eye" aria-label="Mostrar la contraseña" aria-pressed="false">Ver</button></div></div>
      <button class="btn solid ar-wide" type="submit">Entrar</button>
      <p class="ar-msg" role="alert"></p>
      <button type="button" class="ar-link" id="ar-forgot">¿Has olvidado la contraseña?</button>
      <p class="ar-foot">¿Aún no tienes acceso? <a href="#contacto">Escríbenos</a></p>
    </form></div>`);
    eye();
    const f = $('#ar-login');
    f.onsubmit = async e => {
      e.preventDefault();
      const u = $('#ar-u').value.trim().toLowerCase(), p = $('#ar-p').value, out = f.querySelector('.ar-msg'), b = f.querySelector('[type=submit]');
      $('#ar-u').removeAttribute('aria-invalid'); $('#ar-p').removeAttribute('aria-invalid');
      if (!u) { $('#ar-u').setAttribute('aria-invalid', 'true'); $('#ar-u').focus(); return msg(out, 'Escribe tu usuario.'); }
      if (!p) { $('#ar-p').setAttribute('aria-invalid', 'true'); $('#ar-p').focus(); return msg(out, 'Escribe tu contraseña.'); }
      busy(b, true, 'Entrando…'); msg(out, '', false);
      try {
        let email = u;
        if (!u.includes('@')) {
          const r = await sb.rpc('email_de_usuario', { u });
          if (r.error) throw r.error;
          email = r.data;
          if (!email) throw new Error('Invalid login credentials');
        }
        const { data, error } = await sb.auth.signInWithPassword({ email, password: p });
        if (error) throw error;
        await enter(data.user);
      } catch (err) { busy(b, false); msg(out, errText(err)); $('#ar-p').select(); }
    };
    $('#ar-forgot').onclick = () => renderForgot($('#ar-u').value.trim());
    $('#ar-u').focus({ preventScroll: true });
  }

  function eye() {
    $$('.ar-eye').forEach(b => b.onclick = () => {
      const i = b.previousElementSibling, on = i.type === 'password';
      i.type = on ? 'text' : 'password'; b.textContent = on ? 'Ocultar' : 'Ver';
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Ocultar la contraseña' : 'Mostrar la contraseña');
    });
  }

  function renderForgot(pre) {
    show(`<form class="ar-card ar-narrow" id="ar-fg" novalidate>
      <h2>Recuperar la contraseña</h2><p class="ar-p">Escribe el email de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.</p>
      <div class="field"><label for="ar-fe">Email</label><input id="ar-fe" type="email" autocomplete="email" autocapitalize="none" value="${esc(pre.includes('@') ? pre : '')}" required></div>
      <button class="btn solid ar-wide" type="submit">Enviar el enlace</button>
      <p class="ar-msg" role="alert"></p>
      <button type="button" class="ar-link" id="ar-back">Volver al acceso</button></form>`);
    $('#ar-back').onclick = renderLogin;
    $('#ar-fg').onsubmit = async e => {
      e.preventDefault();
      const em = $('#ar-fe').value.trim(), out = $('#ar-fg .ar-msg'), b = $('#ar-fg [type=submit]');
      if (!/^\S+@\S+\.\S+$/.test(em)) { $('#ar-fe').setAttribute('aria-invalid', 'true'); return msg(out, 'Escribe un email válido.'); }
      busy(b, true, 'Enviando…');
      const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname });
      busy(b, false);
      if (error) return msg(out, errText(error));
      msg(out, 'Si ese email tiene acceso, te llegará un enlace en unos minutos. Mira también en «Spam».', false);
    };
    $('#ar-fe').focus({ preventScroll: true });
  }

  function passForm(id, title, text, btn) {
    return `<form class="ar-card ar-narrow" id="${id}" novalidate><h2>${title}</h2><p class="ar-p">${text}</p>
      <div class="field"><label for="${id}-1">Contraseña nueva</label><div class="ar-pass"><input id="${id}-1" type="password" autocomplete="new-password" minlength="8" required><button type="button" class="ar-eye" aria-label="Mostrar la contraseña" aria-pressed="false">Ver</button></div></div>
      <div class="field"><label for="${id}-2">Repítela</label><input id="${id}-2" type="password" autocomplete="new-password" required></div>
      <button class="btn solid ar-wide" type="submit">${btn}</button><p class="ar-msg" role="alert"></p></form>`;
  }
  function bindPass(id, after) {
    eye();
    $('#' + id).onsubmit = async e => {
      e.preventDefault();
      const a = $(`#${id}-1`).value, c = $(`#${id}-2`).value, out = $(`#${id} .ar-msg`), b = $(`#${id} [type=submit]`);
      if (a.length < 8) return msg(out, 'Usa al menos 8 caracteres.');
      if (a !== c) return msg(out, 'Las dos contraseñas no coinciden.');
      busy(b, true, 'Guardando…');
      const { data, error } = await sb.auth.updateUser({ password: a });
      busy(b, false);
      if (error) return msg(out, errText(error));
      after(data.user, out);
    };
  }
  function renderRecovery() {
    show(passForm('ar-rec', 'Crea tu contraseña nueva', 'Elige una contraseña que recuerdes. Tendrá que tener al menos 8 caracteres.', 'Guardar y entrar'));
    bindPass('ar-rec', u => { recovering = false; enter(u); });
  }

  async function salir() { await sb.auth.signOut(); me = null; cliente = null; renderLogin(); }

  // ---------- Después de entrar ----------
  async function enter(user) {
    me = user; show(loading());
    const a = await sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
    if (a.data) return listAdmin();
    const c = await sb.from('clientes').select('*').eq('user_id', user.id).maybeSingle();
    if (!c.data) {
      show(`<div class="ar-card ar-narrow"><h2>Tu acceso no está activo</h2><p class="ar-p">Tu cuenta existe, pero ahora mismo no tiene material disponible. Escríbenos y lo revisamos.</p>
        <div class="ar-row"><a class="btn solid" href="#contacto">Contactar</a><button class="btn ghost" type="button" id="ar-out">Salir</button></div></div>`);
      $('#ar-out').onclick = salir; return;
    }
    cliente = c.data; filtro = 'todo';
    renderClient();
  }

  // ---------- Vista del usuario (cliente) ----------
  async function renderClient() {
    show(loading('Cargando tu material…'));
    const r = await sb.from('items').select('*').eq('cliente_id', cliente.id).order('creado', { ascending: false });
    const items = r.data || [];
    const urls = await signed(items);
    const counts = { todo: items.length }; items.forEach(i => { counts[i.tipo] = (counts[i.tipo] || 0) + 1; });
    const tab = (k, l) => `<button type="button" class="ar-tab" role="tab" aria-selected="${filtro === k}" data-f="${k}">${l}<span>${counts[k] || 0}</span></button>`;
    show(`<div class="ar-top"><div class="ar-who"><span class="ar-av" aria-hidden="true">${esc(iniciales(cliente.nombre))}</span><div>
        <p class="kicker">Hola,</p><h2>${esc(cliente.nombre)}</h2><p class="ar-sub">${[cliente.club, cliente.servicio].filter(Boolean).map(esc).join(' · ')}</p></div></div>
      <div class="ar-row"><button class="chip-btn" type="button" id="ar-cp">Cambiar contraseña</button><button class="chip-btn" type="button" id="ar-out">Salir</button></div></div>
      ${cliente.mensaje ? `<div class="ar-note">${ico(TIPOS.nota.icon)}<div><b>Mensaje de GoalProject</b><p>${esc(cliente.mensaje)}</p></div></div>` : ''}
      <div class="ar-tabs" role="tablist" aria-label="Tipo de material">${tab('todo', 'Todo')}${['video', 'pdf', 'enlace', 'nota'].map(k => tab(k, TIPOS[k].many)).join('')}</div>
      <div class="ar-grid" id="ar-items">${items.length ? items.map(i => card(i, urls)).join('') : `<div class="ar-empty">${ico(TIPOS.video.icon)}<b>Todavía no hay material</b><span>En cuanto subamos tu primer análisis aparecerá aquí.</span></div>`}</div>`);
    $('#ar-out').onclick = salir;
    $('#ar-cp').onclick = () => { show(passForm('ar-np', 'Cambiar la contraseña', 'Elige una contraseña nueva de al menos 8 caracteres.', 'Guardar') + `<p class="ar-center"><button type="button" class="ar-link" id="ar-back">Volver</button></p>`); $('#ar-back').onclick = renderClient; bindPass('ar-np', (u, out) => { msg(out, 'Contraseña cambiada.', false); setTimeout(renderClient, 1200); }); };
    $$('.ar-tab').forEach(t => t.onclick = () => { filtro = t.dataset.f; $$('.ar-tab').forEach(x => x.setAttribute('aria-selected', x === t)); applyFilter(); });
    applyFilter(); bindPlayers();
  }
  function applyFilter() { $$('#ar-items .ar-item').forEach(c => { c.hidden = filtro !== 'todo' && c.dataset.t !== filtro; }); }

  async function signed(items) {
    const paths = items.filter(i => i.ruta).map(i => i.ruta);
    if (!paths.length) return {};
    const { data } = await sb.storage.from(BUCKET).createSignedUrls(paths, 60 * 60 * 3);
    const m = {}; (data || []).forEach(d => { if (d.signedUrl) m[d.path] = d.signedUrl; });
    return m;
  }
  function embed(u) {
    try {
      const x = new URL(u);
      if (/youtu\.be$/.test(x.hostname)) return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(x.pathname.slice(1));
      if (/youtube\.com$/.test(x.hostname) && x.searchParams.get('v')) return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(x.searchParams.get('v'));
      if (/youtube\.com$/.test(x.hostname) && /^\/(shorts|embed)\//.test(x.pathname)) return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(x.pathname.split('/')[2]);
      if (/vimeo\.com$/.test(x.hostname) && /^\/\d+/.test(x.pathname)) return 'https://player.vimeo.com/video/' + x.pathname.split('/')[1];
    } catch (e) {}
    return null;
  }
  function card(i, urls, admin = false) {
    const T = TIPOS[i.tipo] || TIPOS.nota, src = i.ruta ? urls[i.ruta] : i.url;
    let body = '';
    if (i.tipo === 'video' && i.ruta && src) body = `<video class="ar-media" controls playsinline preload="metadata" src="${esc(src)}"></video>`;
    else if (i.tipo === 'video' && src && embed(src)) body = `<button type="button" class="ar-media ar-play" data-embed="${esc(embed(src))}" aria-label="Reproducir ${esc(i.titulo)}">${ico('<path d="M8 5v14l11-7z"/>')}</button>`;
    const desc = i.descripcion ? `<p class="ar-desc">${esc(i.descripcion)}</p>` : '';
    let act = '';
    if (src && !(i.tipo === 'video' && (i.ruta || embed(src)))) act = `<a class="btn ghost ar-sm" href="${esc(src)}" target="_blank" rel="noopener">${i.tipo === 'pdf' ? 'Abrir el PDF' : i.tipo === 'video' ? 'Ver el vídeo' : 'Abrir el enlace'}</a>`;
    if (i.tipo === 'pdf' && src) act += `<a class="ar-link" href="${esc(src)}" download>Descargar</a>`;
    if (admin) act += `<button type="button" class="ar-link ar-del" data-del="${esc(i.id)}">Eliminar</button>`;
    return `<article class="ar-item" data-t="${esc(i.tipo)}">${body}<div class="ar-ib"><p class="ar-meta">${ico(T.icon)}${T.one} · ${fecha(i.creado)}</p><h3>${esc(i.titulo)}</h3>${desc}${act ? `<div class="ar-row">${act}</div>` : ''}</div></article>`;
  }
  function bindPlayers() {
    $$('.ar-play').forEach(b => b.onclick = () => {
      const f = document.createElement('iframe');
      f.className = 'ar-media'; f.src = b.dataset.embed + '?autoplay=1'; f.allow = 'autoplay; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = b.getAttribute('aria-label');
      b.replaceWith(f);
    });
  }

  // ---------- Panel de administración ----------
  async function listAdmin() {
    show(loading('Cargando usuarios…'));
    const r = await sb.from('clientes').select('*').order('creado', { ascending: false });
    usuarios = r.data || [];
    show(`<div class="ar-top"><div class="ar-who"><span class="ar-av ar-adm" aria-hidden="true">GP</span><div><p class="kicker">Panel de GoalProject</p><h2>Usuarios</h2><p class="ar-sub">${esc(me.email || '')}</p></div></div>
      <div class="ar-row"><button class="btn solid ar-sm" type="button" id="ar-new">Nuevo usuario</button><button class="chip-btn" type="button" id="ar-out">Salir</button></div></div>
      <div class="ar-tools"><div class="field"><label for="ar-q">Buscar</label><input id="ar-q" type="search" placeholder="Nombre, usuario o club" value="${esc(busca)}" autocomplete="off"></div>
      <p class="ar-count" id="ar-n"></p></div>
      <div class="ar-list" id="ar-list"></div>`);
    $('#ar-out').onclick = salir;
    $('#ar-new').onclick = renderNew;
    $('#ar-q').oninput = e => { busca = e.target.value; paintList(); };
    paintList();
  }
  function paintList() {
    const q = slug(busca).replace(/\./g, '');
    const list = usuarios.filter(u => !q || slug([u.nombre, u.usuario, u.club, u.email].join(' ')).replace(/\./g, '').includes(q));
    $('#ar-n').textContent = `${list.length} de ${usuarios.length} usuario${usuarios.length === 1 ? '' : 's'}`;
    $('#ar-list').innerHTML = list.length ? list.map(u => `<button type="button" class="ar-user" data-id="${esc(u.id)}"><span class="ar-av" aria-hidden="true">${esc(iniciales(u.nombre))}</span>
      <span class="ar-uinfo"><b>${esc(u.nombre)}</b><span>@${esc(u.usuario)}${u.club ? ' · ' + esc(u.club) : ''}</span></span>
      <span class="ar-tag">${esc(u.servicio || '')}</span><span class="ar-state ${u.activo ? 'on' : ''}">${u.activo ? 'Activo' : 'Pausado'}</span></button>`).join('')
      : `<div class="ar-empty"><b>${usuarios.length ? 'Nadie coincide con la búsqueda' : 'Todavía no hay usuarios'}</b><span>${usuarios.length ? 'Prueba con otro nombre.' : 'Pulsa «Nuevo usuario» para dar acceso a tu primer cliente.'}</span></div>`;
    $$('.ar-user').forEach(b => b.onclick = () => detail(usuarios.find(u => u.id === b.dataset.id)));
  }

  function renderNew() {
    const opts = SERVICIOS.map(s => `<option>${s}</option>`).join('');
    show(`<button type="button" class="ar-link ar-backlink" id="ar-back">← Usuarios</button>
      <form class="ar-card ar-mid" id="ar-alta" novalidate><h2>Nuevo usuario</h2><p class="ar-p">Creamos su cuenta y te damos los datos para que se los envíes.</p>
      <div class="ar-2"><div class="field"><label for="n-nom">Nombre y apellidos</label><input id="n-nom" required autocomplete="off"></div>
      <div class="field"><label for="n-club">Club o equipo</label><input id="n-club" autocomplete="off"></div></div>
      <div class="ar-2"><div class="field"><label for="n-user">Usuario</label><input id="n-user" required autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off"></div>
      <div class="field"><label for="n-mail">Email</label><input id="n-mail" type="email" required autocapitalize="none" autocomplete="off"></div></div>
      <div class="ar-2"><div class="field"><label for="n-serv">Servicio</label><select id="n-serv">${opts}</select></div>
      <div class="field"><label for="n-pass">Contraseña</label><div class="ar-pass"><input id="n-pass" value="${genPass()}" autocomplete="off" spellcheck="false"><button type="button" class="ar-eye" id="n-gen" aria-label="Generar otra contraseña">Otra</button></div></div></div>
      <button class="btn solid ar-wide" type="submit">Crear usuario</button><p class="ar-msg" role="alert"></p>
      <p class="ar-hint">El email sirve para que pueda recuperar la contraseña si la olvida. Él entra con el usuario.</p></form>`);
    $('#ar-back').onclick = listAdmin;
    $('#n-gen').onclick = () => { $('#n-pass').value = genPass(); };
    let touched = false;
    $('#n-user').oninput = () => { touched = true; };
    $('#n-nom').oninput = () => { if (!touched) $('#n-user').value = slug($('#n-nom').value); };
    $('#ar-alta').onsubmit = async e => {
      e.preventDefault();
      const out = $('#ar-alta .ar-msg'), b = $('#ar-alta [type=submit]');
      const v = { nombre: $('#n-nom').value.trim(), club: $('#n-club').value.trim(), usuario: slug($('#n-user').value), email: $('#n-mail').value.trim().toLowerCase(), servicio: $('#n-serv').value };
      const pass = $('#n-pass').value;
      $$('#ar-alta input').forEach(i => i.removeAttribute('aria-invalid'));
      const bad = (id, t) => { $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); msg(out, t); };
      if (!v.nombre) return bad('#n-nom', 'Escribe el nombre.');
      if (v.usuario.length < 3) return bad('#n-user', 'El usuario debe tener al menos 3 letras o números.');
      if (!/^\S+@\S+\.\S+$/.test(v.email)) return bad('#n-mail', 'Escribe un email válido.');
      if (pass.length < 8) return bad('#n-pass', 'La contraseña debe tener al menos 8 caracteres.');
      $('#n-user').value = v.usuario;
      busy(b, true, 'Creando…'); msg(out, '', false);
      try {
        const ya = await sb.from('clientes').select('id').eq('usuario', v.usuario).maybeSingle();
        if (ya.data) { busy(b, false); return bad('#n-user', 'Ese usuario ya existe. Elige otro.'); }
        const s = await sbNew.auth.signUp({ email: v.email, password: pass });
        if (s.error) throw s.error;
        const u = s.data && s.data.user;
        if (!u || (Array.isArray(u.identities) && u.identities.length === 0)) throw new Error('already registered');
        await sbNew.auth.signOut().catch(() => {});
        const ins = await sb.from('clientes').insert({ ...v, user_id: u.id, activo: true }).select().single();
        if (ins.error) throw ins.error;
        credentials(ins.data, pass);
      } catch (err) { busy(b, false); msg(out, errText(err)); }
    };
    $('#n-nom').focus({ preventScroll: true });
  }

  function credentials(c, pass) {
    const text = `Hola ${c.nombre.split(' ')[0]}, ya tienes acceso al Área de usuarios de GoalProject.\n\nEntra en: ${LINK()}\nUsuario: ${c.usuario}\nContraseña: ${pass}\n\nTe recomendamos cambiar la contraseña la primera vez que entres.`;
    show(`<div class="ar-card ar-mid ar-done"><span class="ar-badge ok">${ico('<path d="M5 12l5 5L19 7"/>')}</span><h2>Usuario creado</h2>
      <p class="ar-p">Envíale estos datos. <b>Guarda la contraseña ahora:</b> después no se puede volver a ver.</p>
      <dl class="ar-cred"><div><dt>Enlace</dt><dd>${esc(LINK())}</dd></div><div><dt>Usuario</dt><dd>${esc(c.usuario)}</dd></div><div><dt>Contraseña</dt><dd>${esc(pass)}</dd></div></dl>
      <div class="ar-row"><button class="btn solid ar-sm" type="button" id="c-copy">Copiar los datos</button><a class="btn ghost ar-sm" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>
      <div class="ar-row"><button class="ar-link" type="button" id="c-go">Subir material a su ficha</button><button class="ar-link" type="button" id="c-list">Volver a usuarios</button></div></div>`);
    $('#c-copy').onclick = e => copy(text, e.currentTarget);
    $('#c-go').onclick = () => detail(c);
    $('#c-list').onclick = listAdmin;
  }

  async function detail(c) {
    if (!c) return listAdmin();
    show(loading());
    const r = await sb.from('items').select('*').eq('cliente_id', c.id).order('creado', { ascending: false });
    const items = r.data || [], urls = await signed(items);
    const opts = SERVICIOS.map(s => `<option ${s === c.servicio ? 'selected' : ''}>${s}</option>`).join('');
    const seg = (k, on) => `<button type="button" class="ar-seg" role="radio" aria-checked="${on}" data-k="${k}">${ico(TIPOS[k].icon)}${TIPOS[k].one}</button>`;
    show(`<button type="button" class="ar-link ar-backlink" id="ar-back">← Usuarios</button>
      <div class="ar-top"><div class="ar-who"><span class="ar-av" aria-hidden="true">${esc(iniciales(c.nombre))}</span><div><p class="kicker">@${esc(c.usuario)}</p><h2>${esc(c.nombre)}</h2><p class="ar-sub">${esc(c.email)}</p></div></div>
        <span class="ar-state ${c.activo ? 'on' : ''}">${c.activo ? 'Activo' : 'Pausado'}</span></div>
      <div class="ar-cols">
        <div class="ar-colmain">
          <form class="ar-card" id="ar-up" novalidate><h3>Subir material</h3>
            <div class="ar-segs" role="radiogroup" aria-label="Tipo de material">${seg('video', true)}${seg('pdf', false)}${seg('enlace', false)}${seg('nota', false)}</div>
            <div class="field"><label for="u-tit">Título</label><input id="u-tit" required placeholder="Ej.: Análisis J12 · Rival"></div>
            <div class="field" data-for="video pdf"><label for="u-file">Archivo</label><input id="u-file" type="file" accept="video/*"></div>
            <div class="field" data-for="video enlace"><label for="u-url" id="u-url-l">O pega un enlace (YouTube, Vimeo, Drive…)</label><input id="u-url" type="url" inputmode="url" autocapitalize="none" placeholder="https://"></div>
            <div class="field"><label for="u-desc" id="u-desc-l">Descripción (opcional)</label><textarea id="u-desc" rows="3"></textarea></div>
            <button class="btn solid ar-wide" type="submit">Subir</button><p class="ar-msg" role="alert"></p>
            <p class="ar-hint">Archivos de hasta ${MAX_MB} MB. Para vídeos largos, súbelos a YouTube como «oculto» y pega aquí el enlace.</p></form>
          <h3 class="ar-h3">Material publicado <span>${items.length}</span></h3>
          <div class="ar-grid ar-g2">${items.length ? items.map(i => card(i, urls, true)).join('') : '<div class="ar-empty"><b>Sin material todavía</b><span>Lo que subas aparecerá aquí y en su área.</span></div>'}</div>
        </div>
        <form class="ar-card ar-side" id="ar-ed" novalidate><h3>Ficha</h3>
          <div class="field"><label for="e-nom">Nombre</label><input id="e-nom" value="${esc(c.nombre)}"></div>
          <div class="field"><label for="e-club">Club o equipo</label><input id="e-club" value="${esc(c.club || '')}"></div>
          <div class="field"><label for="e-serv">Servicio</label><select id="e-serv">${opts}</select></div>
          <div class="field"><label for="e-msg">Mensaje que verá al entrar</label><textarea id="e-msg" rows="3" placeholder="Ej.: Esta semana trabajamos la salida de balón.">${esc(c.mensaje || '')}</textarea></div>
          <label class="ar-check"><input type="checkbox" id="e-act" ${c.activo ? 'checked' : ''}><span>Acceso activo</span></label>
          <button class="btn solid ar-wide" type="submit">Guardar</button><p class="ar-msg" role="alert"></p>
          <div class="ar-sep"></div>
          <button type="button" class="ar-link" id="e-reset">Enviarle un email para cambiar la contraseña</button>
          <button type="button" class="ar-link ar-del" id="e-del">Eliminar este usuario</button>
        </form>
      </div>`);
    $('#ar-back').onclick = listAdmin;

    // Ficha
    $('#ar-ed').onsubmit = async e => {
      e.preventDefault();
      const out = $('#ar-ed .ar-msg'), b = $('#ar-ed [type=submit]');
      const v = { nombre: $('#e-nom').value.trim() || c.nombre, club: $('#e-club').value.trim(), servicio: $('#e-serv').value, mensaje: $('#e-msg').value.trim(), activo: $('#e-act').checked };
      busy(b, true, 'Guardando…');
      const { error } = await sb.from('clientes').update(v).eq('id', c.id);
      busy(b, false);
      if (error) return msg(out, errText(error));
      Object.assign(c, v); msg(out, 'Guardado.', false);
      const st = root.querySelector('.ar-top .ar-state'); st.textContent = c.activo ? 'Activo' : 'Pausado'; st.classList.toggle('on', c.activo);
      root.querySelector('.ar-top h2').textContent = c.nombre;
    };
    $('#e-reset').onclick = async e => {
      const out = $('#ar-ed .ar-msg');
      const { error } = await sb.auth.resetPasswordForEmail(c.email, { redirectTo: location.origin + location.pathname });
      msg(out, error ? errText(error) : `Enviado a ${c.email}.`, !!error);
    };
    $('#e-del').onclick = async () => {
      if (!confirm(`¿Eliminar a ${c.nombre} y todo su material? No se puede deshacer.`)) return;
      const files = items.filter(i => i.ruta).map(i => i.ruta);
      if (files.length) await sb.storage.from(BUCKET).remove(files);
      const { error } = await sb.from('clientes').delete().eq('id', c.id);
      if (error) return msg($('#ar-ed .ar-msg'), errText(error));
      listAdmin();
    };

    // Subida de material
    let tipo = 'video';
    const setTipo = k => {
      tipo = k;
      $$('.ar-seg').forEach(s => s.setAttribute('aria-checked', s.dataset.k === k));
      $$('#ar-up [data-for]').forEach(f => { f.hidden = !f.dataset.for.split(' ').includes(k); });
      $('#u-file').accept = k === 'pdf' ? 'application/pdf' : 'video/*';
      $('#u-file').value = '';
      $('#u-url-l').textContent = k === 'enlace' ? 'Enlace' : 'O pega un enlace (YouTube, Vimeo, Drive…)';
      $('#u-desc-l').textContent = k === 'nota' ? 'Texto de la nota' : 'Descripción (opcional)';
      $('#u-desc').rows = k === 'nota' ? 6 : 3;
    };
    $$('.ar-seg').forEach(s => s.onclick = () => setTipo(s.dataset.k));
    setTipo('video');
    $('#ar-up').onsubmit = async e => {
      e.preventDefault();
      const out = $('#ar-up .ar-msg'), b = $('#ar-up [type=submit]');
      const titulo = $('#u-tit').value.trim(), desc = $('#u-desc').value.trim(), url = $('#u-url').value.trim(), file = $('#u-file').files[0];
      if (!titulo) { $('#u-tit').focus(); return msg(out, 'Ponle un título.'); }
      const row = { cliente_id: c.id, tipo, titulo, descripcion: desc || null, ruta: null, url: null };
      if (tipo === 'nota' && !desc) { $('#u-desc').focus(); return msg(out, 'Escribe el texto de la nota.'); }
      if (tipo === 'enlace' || (tipo === 'video' && !file)) {
        if (!okUrl(url)) { $(tipo === 'video' ? '#u-file' : '#u-url').focus(); return msg(out, tipo === 'video' ? 'Elige un archivo de vídeo o pega un enlace.' : 'Pega un enlace que empiece por https://'); }
        row.url = url;
      }
      if (tipo === 'pdf' && !file) return msg(out, 'Elige el archivo PDF.');
      if (file && file.size > MAX_MB * 1024 * 1024) return msg(out, `Ese archivo ocupa ${Math.round(file.size / 1048576)} MB y el máximo es ${MAX_MB} MB.`);
      busy(b, true, file ? 'Subiendo… no cierres la página' : 'Guardando…'); msg(out, '', false);
      try {
        if (file) {
          const name = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').slice(-60);
          const path = `${c.id}/${Date.now()}-${name}`;
          const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false });
          if (up.error) throw up.error;
          row.ruta = path;
        }
        const ins = await sb.from('items').insert(row);
        if (ins.error) throw ins.error;
        detail(c);
      } catch (err) { busy(b, false); msg(out, errText(err)); }
    };
    $$('.ar-del[data-del]').forEach(x => x.onclick = async () => {
      const it = items.find(i => String(i.id) === x.dataset.del);
      if (!it || !confirm(`¿Eliminar «${it.titulo}»?`)) return;
      if (it.ruta) await sb.storage.from(BUCKET).remove([it.ruta]);
      await sb.from('items').delete().eq('id', it.id);
      detail(c);
    });
    bindPlayers();
  }
  onRoute();
})();

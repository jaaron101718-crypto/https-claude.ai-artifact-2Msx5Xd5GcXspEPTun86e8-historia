// Área de usuarios de GoalProject: cuentas por rol, área privada y panel de administración.
// Con Supabase configurado (area-config.js) usa la base de datos real; si no, arranca en
// «modo demostración», con cuentas de prueba guardadas solo en este dispositivo.
(() => {
  const root = document.getElementById('ar-root');
  if (!root) return;
  const CFG = window.GP_AREA || {};
  // supabase-js 2.50.0 guardado en la propia web (no depende de CDN externos, que caen con los bloqueos del fútbol)
  const SDK = 'vendor/supabase.min.js?v=2.50.0';
  const SDK_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.50.0/dist/umd/supabase.min.js';
  const BUCKET = 'clientes';
  const MAX_MB = 50;
  const BASE = 'https://jaaron101718-crypto.github.io/https-claude.ai-artifact-2Msx5Xd5GcXspEPTun86e8-historia/';
  const DEMO_PASS = 'goal2026';
  // Cuentas sin email: dirección interna con el «+» de vuestro propio correo (la persona nunca la ve)
  const INTERNO = u => `goalproject.info+${u}@gmail.com`;
  const esInterno = e => /^goalproject\.info\+.*@gmail\.com$/i.test(e || '');

  const P = {
    video: '<path d="M4 6h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm12 4 5-3v10l-5-3"/>',
    pdf: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    enlace: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    nota: '<path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    check: '<path d="M5 12l5 5L19 7"/>',
    play: '<path d="M8 5v14l11-7z"/>',
    group: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>'
  };
  const TIPOS = {
    video: { one: 'Vídeo', many: 'Vídeos', icon: P.video },
    pdf: { one: 'Informe PDF', many: 'Informes', icon: P.pdf },
    enlace: { one: 'Enlace', many: 'Enlaces', icon: P.enlace },
    nota: { one: 'Nota', many: 'Notas', icon: P.nota }
  };
  const L = {
    pizarra: { t: 'Pizarra táctica', h: BASE + 'pizarra/', ext: 1 },
    app: { t: 'App GoalProject', h: BASE, ext: 1 },
    cuadernos: { t: 'Cuadernos de análisis', h: '#cuadernos' },
    contenido: { t: 'Contenido y pizarras', h: '#contenido' },
    servicios: { t: 'Servicios', h: '#servicios' },
    contacto: { t: 'Escribir a GoalProject', h: '#contacto' }
  };
  const ROLES = {
    direccion: { one: 'Dirección', many: 'Dirección', todos: 'toda la dirección', c: '#ffd166', icon: '<path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/>', intro: 'Informes del club, planificación y seguimiento del trabajo de los equipos.', links: ['servicios', 'app', 'contacto'], pizarra: true },
    entrenador: { one: 'Entrenador', many: 'Entrenadores', todos: 'todos los entrenadores', c: '#02ff8d', icon: '<path d="M4 4h16v12H4z"/><path d="M8 20h8M12 16v4M8 8l3 3 5-4"/>', intro: 'Análisis de rivales, vídeos y tareas para preparar cada semana.', links: ['pizarra', 'app', 'cuadernos'] },
    profesor: { one: 'Profesor', many: 'Profesores', todos: 'todos los profesores', c: '#7cc4ff', icon: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>', intro: 'Material de formación y recursos para tus clases.', links: ['cuadernos', 'pizarra', 'contenido'] },
    alumno: { one: 'Alumno', many: 'Alumnos', todos: 'todos los alumnos', c: '#c3a6ff', icon: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h13"/>', intro: 'Los temas, los apuntes y los vídeos de tu curso.', links: ['cuadernos', 'contenido', 'pizarra'] },
    jugador: { one: 'Jugador', many: 'Jugadores', todos: 'todos los jugadores', c: '#ff9f6b', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>', intro: 'Tus clips, tu informe individual y las indicaciones del cuerpo técnico.', links: ['contenido'] },
    usuario: { one: 'Usuario', many: 'Usuarios', todos: 'todos los usuarios', c: '#b7bddf', icon: P.user, intro: 'Todo el material que GoalProject prepara para ti.', links: ['contenido', 'servicios'] }
  };
  const ROL_KEYS = Object.keys(ROLES);
  const SERVICIOS = ['Videoanálisis', 'Consultoría', 'Capacitación', 'Otro'];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ico = (p, c = '') => `<svg class="ar-ico ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const $ = s => root.querySelector(s);
  const $$ = s => [...root.querySelectorAll(s)];
  const R = k => ROLES[k] || ROLES.usuario;

  // ---------- Pizarra táctica 3D dentro de la web (herramienta de dirección) ----------
  const PIZ = /github\.io$/.test(location.hostname) || /^(localhost|127\.)/.test(location.hostname) ? new URL('../pizarra/', location.href).href : 'https://jaaron101718-crypto.github.io/https-claude.ai-artifact-2Msx5Xd5GcXspEPTun86e8-historia/pizarra/';
  const pizCard = () => `<section class="ar-pizcard" aria-label="Pizarra táctica 3D">
      <div class="ar-pizart" aria-hidden="true"><svg viewBox="0 0 160 100"><defs><linearGradient id="pzg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0b6e"/><stop offset="1" stop-color="#00003f"/></linearGradient></defs><path d="M28 18h104l22 72H6z" fill="url(#pzg)" stroke="#02ff8d" stroke-width="1.6"/><path d="M80 18v72M44 18l-8 72M116 18l8 72" stroke="#02ff8d" stroke-opacity=".35"/><ellipse cx="80" cy="52" rx="16" ry="8" fill="none" stroke="#02ff8d" stroke-width="1.4"/><g><ellipse cx="56" cy="64" rx="7" ry="3.4" fill="#02ff8d"/><ellipse cx="96" cy="40" rx="6" ry="3" fill="#7c7cff"/><ellipse cx="108" cy="66" rx="7" ry="3.4" fill="#7c7cff"/><ellipse cx="70" cy="38" rx="6" ry="3" fill="#02ff8d"/></g><path d="M58 62q20-22 36-20" fill="none" stroke="#f2fff8" stroke-width="1.4" stroke-dasharray="3 2.5"/></svg></div>
      <div><p class="kicker">Herramienta de análisis</p><h3>Pizarra táctica 3D</h3><p>Dibuja jugadas, mueve a los jugadores paso a paso, reprodúcelas y míralas en 3D desde la tribuna o la portería. Tus jugadas se guardan en este dispositivo.</p>
      <div class="ar-row"><button class="btn solid ar-sm" type="button" data-piz="2d">Abrir pizarra</button><button class="chip-btn" type="button" data-piz="3d">Abrir en 3D</button></div></div></section>`;
  let pizLast = null;
  function openPizarra(view, quien) {
    if (document.getElementById('ar-piz')) return;
    pizLast = document.activeElement;
    const q = new URLSearchParams({ embed: '1', u: quien.usuario || 'admin', n: quien.nombre || 'Dirección', c: quien.club || '' });
    if (view === '3d') q.set('view', '3d');
    const ov = document.createElement('div'); ov.id = 'ar-piz'; ov.className = 'ar-piz'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Pizarra táctica');
    ov.innerHTML = `<div class="ar-pizbar"><b>Pizarra <span>GoalProject</span></b><span class="ar-pizwho">${esc(quien.nombre || '')}</span><a class="chip-btn" href="${esc(PIZ)}" target="_blank" rel="noopener">Abrir aparte</a><button class="chip-btn" type="button" id="ar-pizx">Volver al área</button></div><iframe src="${esc(PIZ + '?' + q)}" title="Pizarra táctica GoalProject" allow="fullscreen; clipboard-write" allowfullscreen></iframe>`;
    document.body.append(ov); document.documentElement.classList.add('ar-pizopen');
    const close = () => { ov.remove(); document.documentElement.classList.remove('ar-pizopen'); removeEventListener('keydown', esc_); pizLast && pizLast.focus && pizLast.focus(); };
    const esc_ = e => { if (e.key === 'Escape' && document.activeElement && !ov.querySelector('iframe').contains(document.activeElement) && document.activeElement.tagName !== 'IFRAME') close(); };
    addEventListener('keydown', esc_);
    ov.querySelector('#ar-pizx').onclick = close; ov.querySelector('#ar-pizx').focus();
  }
  const bindPiz = quien => $$('[data-piz]').forEach(b => b.onclick = () => openPizarra(b.dataset.piz, quien));
  const fecha = d => { try { return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
  const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 24);
  const okUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:'; } catch (e) { return false; } };
  const genPass = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint32Array(10)); return [...r].map(n => a[n % a.length]).join(''); };
  const LINK = () => location.origin + location.pathname + '#area';
  const rolTag = k => `<span class="ar-rol" style="--rc:${R(k).c}">${ico(R(k).icon)}${R(k).one}</span>`;
  function show(html) { root.innerHTML = (DEMO ? demoBar() : '') + html; root.classList.remove('ar-in'); void root.offsetWidth; root.classList.add('ar-in'); }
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
    if (/fetch|network|failed to|load failed/i.test(m)) return 'No hay conexión con el servidor. Si hay fútbol, puede ser por los bloqueos de LaLiga: prueba con los datos del móvil o pasado el partido.';
    if (/payload too large|exceeded|maximum allowed size|quota/i.test(m)) return `El archivo es demasiado grande (máximo ${MAX_MB} MB).`;
    return 'Algo ha fallado: ' + m;
  };

  const DEMO = !window.__mockSupabase && !(CFG.url && CFG.key);
  let sb = null, sbNew = null, started = false, me = null, recovering = false;
  let cliente = null, filtro = 'todo', usuarios = [], busca = '', rolFiltro = 'todos';

  function demoBar() {
    return `<div class="ar-demo" role="note">${ico(P.shield)}<p><b>Modo demostración.</b> Las cuentas y lo que subas se guardan solo en este dispositivo. Cuando conectemos la base de datos, serán cuentas reales para todos.</p>${me ? '' : '<button type="button" class="ar-link" id="ar-demo-reset">Reiniciar la demo</button>'}</div>`;
  }

  // ---------- Arranque: solo cuando alguien abre #area ----------
  const fromLink = /access_token=|type=recovery|error_description=/.test(location.hash);
  if (/type=recovery/.test(location.hash)) recovering = true;
  function onRoute() { if ((location.hash === '#area' || fromLink) && !started) start(); }
  addEventListener('hashchange', onRoute);

  function loadSDK() {
    if (DEMO || window.__mockSupabase || window.supabase) return Promise.resolve();
    const add = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); ko(new Error('sdk')); }; document.head.appendChild(s); });
    return add(SDK).catch(() => add(SDK_CDN));
  }
  const loading = (t = 'Cargando…') => `<div class="ar-load" role="status"><span class="ar-spin" aria-hidden="true"></span>${esc(t)}</div>`;

  async function start() {
    started = true;
    show(loading('Conectando…'));
    try { await loadSDK(); } catch (e) {
      started = false;
      show(`<div class="ar-card ar-narrow"><h2>No se ha podido conectar</h2><p class="ar-p">Revisa tu conexión a internet y vuelve a intentarlo.</p><button class="btn solid" type="button" id="ar-retry">Reintentar</button></div>`);
      $('#ar-retry').onclick = start; return;
    }
    const Lib = DEMO ? demoLib() : (window.__mockSupabase || window.supabase);
    sb = Lib.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'gp-area' } });
    // Segundo cliente sin sesión guardada: crea cuentas nuevas sin cerrar la del administrador
    sbNew = Lib.createClient(CFG.url, CFG.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'gp-area-alta' } });
    sb.auth.onAuthStateChange(ev => {
      if (ev === 'PASSWORD_RECOVERY') { recovering = true; renderRecovery(); }
      if (ev === 'SIGNED_OUT') { me = null; cliente = null; renderLogin(); }
    });
    const { data } = await sb.auth.getSession();
    if (fromLink) { history.replaceState(null, '', location.pathname + location.search + '#area'); dispatchEvent(new HashChangeEvent('hashchange')); }
    if (recovering && data.session) return renderRecovery();
    if (data.session) await enter(data.session.user); else renderLogin();
  }

  // ---------- Acceso ----------
  function demoAccounts() {
    if (!DEMO) return '';
    return `<div class="ar-demoacc"><b>Cuentas de prueba</b><p>Todas tienen la contraseña <code>${DEMO_PASS}</code>.</p>
      <dl>${[['goalproject', 'Administración'], ...ROL_KEYS.map(k => [k, R(k).one])].map(([u, l]) => `<div><dt>${esc(l)}</dt><dd>${esc(u)}</dd></div>`).join('')}</dl></div>`;
  }

  function renderLogin() {
    show(`<div class="ar-solo"><form class="ar-card ar-login" id="ar-login" novalidate>
      <span class="ar-badge">${ico(P.lock)}</span>
      <h2>Entra en tu área</h2><p class="ar-p">Usa el usuario y la contraseña que te ha dado GoalProject.</p>
      <div class="field"><label for="ar-u">Usuario o email</label><input id="ar-u" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></div>
      <div class="field"><label for="ar-p">Contraseña</label><div class="ar-pass"><input id="ar-p" type="password" autocomplete="current-password" required><button type="button" class="ar-eye" aria-label="Mostrar la contraseña" aria-pressed="false">Ver</button></div></div>
      <button class="btn solid ar-wide" type="submit">Entrar</button>
      <p class="ar-msg" role="alert"></p>
      <button type="button" class="ar-link" id="ar-forgot">¿Has olvidado la contraseña?</button>
      <p class="ar-foot">¿Aún no tienes acceso? <a href="#contacto">Escríbenos</a></p>
    </form>${demoAccounts()}</div>`);
    eye();
    const f = $('#ar-login');
    f.onsubmit = async e => {
      e.preventDefault();
      const u = $('#ar-u').value.trim().toLowerCase(), p = $('#ar-p').value.trim(), out = f.querySelector('.ar-msg'), b = f.querySelector('[type=submit]');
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
    const rs = $('#ar-demo-reset');
    if (rs) rs.onclick = () => { if (confirm('¿Borrar las cuentas y el material de la demo de este dispositivo?')) { demoReset(); renderLogin(); } };
  }

  function eye() {
    $$('.ar-eye:not(#n-gen)').forEach(b => b.onclick = () => {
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
      if (DEMO) return msg(out, 'En el modo demostración no se envían emails. Las cuentas de prueba usan la contraseña ' + DEMO_PASS + '.', false);
      busy(b, true, 'Enviando…');
      const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname });
      busy(b, false);
      if (error) return msg(out, errText(error));
      msg(out, 'Si ese email tiene acceso, te llegará un enlace en unos minutos. Mira también en «Spam».', false);
    };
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
      show(`<div class="ar-card ar-narrow"><h2>Esta cuenta no tiene área asignada</h2>
        <p class="ar-p">Has entrado como <b>${esc(user.email || '')}</b>, pero esta cuenta no es de administración ni tiene una ficha activa (Dirección, Entrenador, Profesor…).</p>
        <p class="ar-hint">Si eres de GoalProject, falta añadir este email a la lista de administradores en Supabase. Si eres cliente, puede que tu acceso esté en pausa: escríbenos y lo revisamos.</p>
        <div class="ar-row"><button class="btn solid" type="button" id="ar-out">Salir</button><a class="btn ghost" href="#contacto">Contactar</a></div></div>`);
      $('#ar-out').onclick = salir; return;
    }
    cliente = c.data; filtro = 'todo';
    renderClient();
  }

  async function itemsFor(c) {
    const [a, b] = await Promise.all([
      sb.from('items').select('*').eq('cliente_id', c.id),
      sb.from('items').select('*').eq('rol', c.rol || 'usuario')
    ]);
    const seen = new Set();
    return [...(a.data || []), ...(b.data || [])].filter(i => !seen.has(i.id) && seen.add(i.id)).sort((x, y) => (x.creado < y.creado ? 1 : -1));
  }

  // ---------- Vista de cada cuenta ----------
  async function renderClient() {
    show(loading('Cargando tu material…'));
    const items = await itemsFor(cliente);
    const urls = await signed(items);
    const rol = R(cliente.rol);
    const counts = { todo: items.length }; items.forEach(i => { counts[i.tipo] = (counts[i.tipo] || 0) + 1; });
    const tab = (k, l) => `<button type="button" class="ar-tab" role="tab" aria-selected="${filtro === k}" data-f="${k}">${l}<span>${counts[k] || 0}</span></button>`;
    const links = rol.links.map(k => L[k]).map(l => `<a class="ar-qlink" href="${esc(l.h)}"${l.ext ? ' target="_blank" rel="noopener"' : ''}>${esc(l.t)}<span aria-hidden="true">→</span></a>`).join('');
    show(`<div class="ar-hello" style="--rc:${rol.c}"><div class="ar-top"><div class="ar-who"><span class="ar-av" aria-hidden="true">${esc(iniciales(cliente.nombre))}</span><div>
        ${rolTag(cliente.rol)}<h2>Hola, ${esc(cliente.nombre.split(' ')[0])}</h2><p class="ar-sub">${[cliente.club, cliente.servicio].filter(Boolean).map(esc).join(' · ') || esc(rol.intro)}</p></div></div>
      <div class="ar-row"><button class="chip-btn" type="button" id="ar-cp">Cambiar contraseña</button><button class="chip-btn" type="button" id="ar-out">Salir</button></div></div>
      <p class="ar-intro">${esc(rol.intro)}</p>${links ? `<div class="ar-qlinks">${links}</div>` : ''}</div>
      ${rol.pizarra ? pizCard() : ''}
      ${cliente.mensaje ? `<div class="ar-note">${ico(P.nota)}<div><b>Mensaje de GoalProject</b><p>${esc(cliente.mensaje)}</p></div></div>` : ''}
      <div class="ar-tabs" role="tablist" aria-label="Tipo de material">${tab('todo', 'Todo')}${['video', 'pdf', 'enlace', 'nota'].map(k => tab(k, TIPOS[k].many)).join('')}</div>
      <div class="ar-grid" id="ar-items">${items.length ? items.map(i => card(i, urls)).join('') : `<div class="ar-empty">${ico(P.video)}<b>Todavía no hay material</b><span>En cuanto subamos tu primer análisis aparecerá aquí.</span></div>`}</div>`);
    $('#ar-out').onclick = salir; bindPiz(cliente);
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
    else if (i.tipo === 'video' && src && embed(src)) body = `<button type="button" class="ar-media ar-play" data-embed="${esc(embed(src))}" aria-label="Reproducir ${esc(i.titulo)}">${ico(P.play)}</button>`;
    const desc = i.descripcion ? `<p class="ar-desc">${esc(i.descripcion)}</p>` : '';
    const para = i.rol && !admin ? `<span class="ar-para">Para ${esc(R(i.rol).todos)}</span>` : '';
    let act = '';
    const ext = src && !/^#/.test(src);
    if (src && !(i.tipo === 'video' && (i.ruta || embed(src)))) act = `<a class="btn ghost ar-sm" href="${esc(src)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${i.tipo === 'pdf' ? 'Abrir el PDF' : i.tipo === 'video' ? 'Ver el vídeo' : 'Abrir'}</a>`;
    if (i.tipo === 'pdf' && src) act += `<a class="ar-link" href="${esc(src)}" download>Descargar</a>`;
    if (admin) act += `<button type="button" class="ar-link ar-del" data-del="${esc(i.id)}">Eliminar</button>`;
    return `<article class="ar-item" data-t="${esc(i.tipo)}">${body}<div class="ar-ib"><p class="ar-meta">${ico(T.icon)}${T.one} · ${fecha(i.creado)}</p><h3>${esc(i.titulo)}</h3>${para}${desc}${act ? `<div class="ar-row">${act}</div>` : ''}</div></article>`;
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
    show(loading('Cargando cuentas…'));
    const r = await sb.from('clientes').select('*').order('creado', { ascending: false });
    usuarios = r.data || [];
    const n = k => usuarios.filter(u => (u.rol || 'usuario') === k).length;
    const chip = (k, l, c) => `<button type="button" class="ar-tab" role="tab" aria-selected="${rolFiltro === k}" data-r="${k}">${l}<span>${c}</span></button>`;
    show(`<div class="ar-top"><div class="ar-who"><span class="ar-av ar-adm" aria-hidden="true">GP</span><div><p class="kicker">Panel de GoalProject</p><h2>Cuentas</h2><p class="ar-sub">${esc(me.email || '')}</p></div></div>
      <div class="ar-row"><button class="btn solid ar-sm" type="button" id="ar-new">Nueva cuenta</button><button class="chip-btn" type="button" data-piz="3d">Pizarra 3D</button><button class="chip-btn" type="button" id="ar-out">Salir</button></div></div>
      <div class="ar-tabs" role="tablist" aria-label="Filtrar por rol">${chip('todos', 'Todas', usuarios.length)}${ROL_KEYS.map(k => chip(k, R(k).many, n(k))).join('')}</div>
      <div id="ar-rolbox"></div>
      <div class="ar-tools"><div class="field"><label for="ar-q">Buscar</label><input id="ar-q" type="search" placeholder="Nombre, usuario o club" value="${esc(busca)}" autocomplete="off"></div>
      <p class="ar-count" id="ar-n"></p></div>
      <div class="ar-list" id="ar-list"></div>`);
    bindPiz({ usuario: 'goalproject', nombre: 'GoalProject', club: 'GoalProject' });
    $('#ar-out').onclick = salir;
    $('#ar-new').onclick = () => renderNew(rolFiltro !== 'todos' ? rolFiltro : 'jugador');
    $('#ar-q').oninput = e => { busca = e.target.value; paintList(); };
    $$('.ar-tab[data-r]').forEach(t => t.onclick = () => { rolFiltro = t.dataset.r; $$('.ar-tab[data-r]').forEach(x => x.setAttribute('aria-selected', x === t)); paintList(); });
    paintList();
  }
  function paintList() {
    const q = slug(busca).replace(/\./g, '');
    const list = usuarios.filter(u => (rolFiltro === 'todos' || (u.rol || 'usuario') === rolFiltro) && (!q || slug([u.nombre, u.usuario, u.club, u.email].join(' ')).replace(/\./g, '').includes(q)));
    const box = $('#ar-rolbox');
    if (rolFiltro === 'todos') box.innerHTML = '';
    else {
      const r = R(rolFiltro);
      box.innerHTML = `<button type="button" class="ar-rolcard" id="ar-rolgo" style="--rc:${r.c}"><span class="ar-ri">${ico(P.group)}</span><span class="ar-rt"><b>Material para ${esc(r.todos)}</b><span>Lo que subas aquí lo verán todas las cuentas de ${esc(r.one.toLowerCase())} a la vez.</span></span><span aria-hidden="true" class="ar-arrow">→</span></button>`;
      $('#ar-rolgo').onclick = () => detail({ rolOnly: rolFiltro });
    }
    $('#ar-n').textContent = `${list.length} de ${usuarios.length} cuenta${usuarios.length === 1 ? '' : 's'}`;
    $('#ar-list').innerHTML = list.length ? list.map(u => `<button type="button" class="ar-user" data-id="${esc(u.id)}"><span class="ar-av" aria-hidden="true" style="--rc:${R(u.rol).c}">${esc(iniciales(u.nombre))}</span>
      <span class="ar-uinfo"><b>${esc(u.nombre)}</b><span>@${esc(u.usuario)}${u.club ? ' · ' + esc(u.club) : ''}</span></span>
      ${rolTag(u.rol)}<span class="ar-state ${u.activo ? 'on' : ''}">${u.activo ? 'Activa' : 'Pausada'}</span></button>`).join('')
      : `<div class="ar-empty"><b>${usuarios.length ? 'No hay cuentas aquí' : 'Todavía no hay cuentas'}</b><span>${usuarios.length ? 'Prueba con otro rol o con otro nombre.' : 'Pulsa «Nueva cuenta» para dar acceso a tu primer cliente.'}</span></div>`;
    $$('.ar-user').forEach(b => b.onclick = () => detail(usuarios.find(u => u.id === b.dataset.id)));
  }

  const rolOpts = sel => ROL_KEYS.map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${R(k).one}</option>`).join('');
  function renderNew(rolSel) {
    const opts = SERVICIOS.map(s => `<option>${s}</option>`).join('');
    show(`<button type="button" class="ar-link ar-backlink" id="ar-back">← Cuentas</button>
      <form class="ar-card ar-mid" id="ar-alta" novalidate><h2>Nueva cuenta</h2><p class="ar-p">Creamos la cuenta y te damos los datos para que se los envíes.</p>
      <fieldset class="ar-rolpick"><legend>Tipo de cuenta</legend><div class="ar-segs ar-segs6">${ROL_KEYS.map(k => `<label class="ar-seg" style="--rc:${R(k).c}"><input type="radio" name="n-rol" value="${k}" ${k === rolSel ? 'checked' : ''}>${ico(R(k).icon)}${R(k).one}</label>`).join('')}</div></fieldset>
      <div class="ar-2"><div class="field"><label for="n-nom">Nombre y apellidos</label><input id="n-nom" required autocomplete="off"></div>
      <div class="field"><label for="n-club">Club, equipo o curso</label><input id="n-club" autocomplete="off"></div></div>
      <div class="ar-2"><div class="field"><label for="n-user">Usuario</label><input id="n-user" required autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off"></div>
      <div class="field"><label for="n-mail">Email <span class="ar-opt">(opcional)</span></label><input id="n-mail" type="email" autocapitalize="none" autocomplete="off" placeholder="No hace falta"></div></div>
      <div class="ar-2"><div class="field"><label for="n-serv">Servicio</label><select id="n-serv">${opts}</select></div>
      <div class="field"><label for="n-pass">Contraseña</label><div class="ar-pass"><input id="n-pass" value="${genPass()}" autocomplete="off" spellcheck="false"><button type="button" class="ar-eye" id="n-gen" aria-label="Generar otra contraseña">Otra</button></div></div></div>
      <button class="btn solid ar-wide" type="submit">Crear la cuenta</button><p class="ar-msg" role="alert"></p>
      <p class="ar-hint">Entrará con el usuario y la contraseña que pongas aquí. El email no hace falta: si la olvida, se la cambiáis desde su ficha.</p></form>`);
    $('#ar-back').onclick = listAdmin;
    $('#n-gen').onclick = () => { $('#n-pass').value = genPass(); };
    let touched = false;
    $('#n-user').oninput = () => { touched = true; };
    $('#n-nom').oninput = () => { if (!touched) $('#n-user').value = slug($('#n-nom').value); };
    $('#ar-alta').onsubmit = async e => {
      e.preventDefault();
      const out = $('#ar-alta .ar-msg'), b = $('#ar-alta [type=submit]');
      const v = { rol: (root.querySelector('input[name=n-rol]:checked') || {}).value || 'usuario', nombre: $('#n-nom').value.trim(), club: $('#n-club').value.trim(), usuario: slug($('#n-user').value), email: $('#n-mail').value.trim().toLowerCase(), servicio: $('#n-serv').value };
      const pass = $('#n-pass').value.trim();
      $$('#ar-alta input').forEach(i => i.removeAttribute('aria-invalid'));
      const bad = (id, t) => { $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); msg(out, t); };
      if (!v.nombre) return bad('#n-nom', 'Escribe el nombre.');
      if (v.usuario.length < 3) return bad('#n-user', 'El usuario debe tener al menos 3 letras o números.');
      if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) return bad('#n-mail', 'Ese email no es válido. Puedes dejarlo vacío.');
      if (!v.email) v.email = INTERNO(v.usuario);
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
  }

  function credentials(c, pass) {
    const text = `Hola ${c.nombre.split(' ')[0]}, ya tienes tu cuenta de ${R(c.rol).one.toLowerCase()} en el Área de usuarios de GoalProject.\n\nEntra en: ${LINK()}\nUsuario: ${c.usuario}\nContraseña: ${pass}\n\nTe recomendamos cambiar la contraseña la primera vez que entres.`;
    show(`<div class="ar-card ar-mid ar-done"><span class="ar-badge ok">${ico(P.check)}</span><h2>Cuenta creada</h2>
      <p class="ar-p">Envíale estos datos. <b>Guarda la contraseña ahora:</b> después no se puede volver a ver.</p>
      <dl class="ar-cred"><div><dt>Tipo</dt><dd>${esc(R(c.rol).one)}</dd></div><div><dt>Enlace</dt><dd>${esc(LINK())}</dd></div><div><dt>Usuario</dt><dd>${esc(c.usuario)}</dd></div><div><dt>Contraseña</dt><dd>${esc(pass)}</dd></div></dl>
      <div class="ar-row"><button class="btn solid ar-sm" type="button" id="c-copy">Copiar los datos</button><a class="btn ghost ar-sm" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>
      <div class="ar-row"><button class="ar-link" type="button" id="c-go">Subir material a esta cuenta</button><button class="ar-link" type="button" id="c-list">Volver a cuentas</button></div></div>`);
    $('#c-copy').onclick = e => copy(text, e.currentTarget);
    $('#c-go').onclick = () => detail(c);
    $('#c-list').onclick = listAdmin;
  }

  // Ficha de una cuenta, o material común de un rol ({ rolOnly: 'alumno' })
  async function detail(c) {
    if (!c) return listAdmin();
    const isRol = !!c.rolOnly;
    show(loading());
    const r = isRol ? await sb.from('items').select('*').eq('rol', c.rolOnly).order('creado', { ascending: false })
      : await sb.from('items').select('*').eq('cliente_id', c.id).order('creado', { ascending: false });
    const items = r.data || [], urls = await signed(items);
    const rr = R(isRol ? c.rolOnly : c.rol);
    const seg = (k, on) => `<button type="button" class="ar-seg" role="radio" aria-checked="${on}" data-k="${k}">${ico(TIPOS[k].icon)}${TIPOS[k].one}</button>`;
    const head = isRol
      ? `<div class="ar-top"><div class="ar-who"><span class="ar-av" aria-hidden="true" style="--rc:${rr.c}">${ico(P.group)}</span><div>${rolTag(c.rolOnly)}<h2>Material para ${esc(rr.todos)}</h2><p class="ar-sub">Lo verán todas las cuentas de ${esc(rr.one.toLowerCase())}, además de su material personal.</p></div></div></div>`
      : `<div class="ar-top"><div class="ar-who"><span class="ar-av" aria-hidden="true" style="--rc:${rr.c}">${esc(iniciales(c.nombre))}</span><div>${rolTag(c.rol)}<h2>${esc(c.nombre)}</h2><p class="ar-sub">Usuario: <b>${esc(c.usuario)}</b>${esInterno(c.email) ? '' : ' · ' + esc(c.email)}</p></div></div>
        <span class="ar-state ${c.activo ? 'on' : ''}">${c.activo ? 'Activa' : 'Pausada'}</span></div>`;
    const ficha = isRol ? '' : `<form class="ar-card ar-side" id="ar-ed" novalidate><h3>Ficha</h3>
          <div class="field"><label for="e-rol">Tipo de cuenta</label><select id="e-rol">${rolOpts(c.rol)}</select></div>
          <div class="field"><label for="e-nom">Nombre</label><input id="e-nom" value="${esc(c.nombre)}"></div>
          <div class="field"><label for="e-club">Club, equipo o curso</label><input id="e-club" value="${esc(c.club || '')}"></div>
          <div class="field"><label for="e-serv">Servicio</label><select id="e-serv">${SERVICIOS.map(s => `<option ${s === c.servicio ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
          <div class="field"><label for="e-msg">Mensaje que verá al entrar</label><textarea id="e-msg" rows="3" placeholder="Ej.: Esta semana trabajamos la salida de balón.">${esc(c.mensaje || '')}</textarea></div>
          <label class="ar-check"><input type="checkbox" id="e-act" ${c.activo ? 'checked' : ''}><span>Acceso activo</span></label>
          <button class="btn solid ar-wide" type="submit">Guardar</button><p class="ar-msg" role="alert"></p>
          <div class="ar-sep"></div>
          <div class="ar-newpass"><b>¿Ha olvidado la contraseña?</b><p class="ar-hint">Ponle una nueva y pásasela.</p>
            <div class="field"><div class="ar-pass"><input id="e-np" aria-label="Contraseña nueva" value="${genPass()}" autocomplete="off" spellcheck="false"><button type="button" class="ar-eye" id="e-gen" aria-label="Generar otra contraseña">Otra</button></div></div>
            <button type="button" class="btn ghost ar-sm ar-wide" id="e-reset">Cambiar su contraseña</button><p class="ar-msg" id="e-np-msg" role="alert"></p></div>
          <button type="button" class="ar-link ar-del" id="e-del">Eliminar esta cuenta</button>
        </form>`;
    show(`<button type="button" class="ar-link ar-backlink" id="ar-back">← Cuentas</button>${head}
      <div class="${isRol ? 'ar-colmain' : 'ar-cols'}">
        <div class="ar-colmain">
          <form class="ar-card" id="ar-up" novalidate><h3>Subir material${isRol ? ' para ' + esc(rr.todos) : ''}</h3>
            <div class="ar-segs" role="radiogroup" aria-label="Tipo de material">${seg('video', true)}${seg('pdf', false)}${seg('enlace', false)}${seg('nota', false)}</div>
            <div class="field"><label for="u-tit">Título</label><input id="u-tit" required placeholder="Ej.: Análisis J12 · Rival"></div>
            <div class="field" data-for="video pdf"><label for="u-file">Archivo</label><input id="u-file" type="file" accept="video/*"></div>
            <div class="field" data-for="video enlace"><label for="u-url" id="u-url-l">O pega un enlace (YouTube, Vimeo, Drive…)</label><input id="u-url" type="url" inputmode="url" autocapitalize="none" placeholder="https://"></div>
            <div class="field"><label for="u-desc" id="u-desc-l">Descripción (opcional)</label><textarea id="u-desc" rows="3"></textarea></div>
            <button class="btn solid ar-wide" type="submit">Subir</button><p class="ar-msg" role="alert"></p>
            <p class="ar-hint">${DEMO ? 'En la demo, los archivos de más de 2 MB solo se ven hasta que cierras la página.' : `Archivos de hasta ${MAX_MB} MB.`} Para vídeos largos, súbelos a YouTube como «oculto» y pega aquí el enlace.</p></form>
          <h3 class="ar-h3">Material publicado <span>${items.length}</span></h3>
          <div class="ar-grid ar-g2">${items.length ? items.map(i => card(i, urls, true)).join('') : `<div class="ar-empty"><b>Sin material todavía</b><span>Lo que subas aparecerá aquí y en ${isRol ? 'las cuentas de ' + esc(rr.many.toLowerCase()) : 'su área'}.</span></div>`}</div>
        </div>${ficha}
      </div>`);
    $('#ar-back').onclick = listAdmin;

    if (!isRol) {
      $('#ar-ed').onsubmit = async e => {
        e.preventDefault();
        const out = $('#ar-ed .ar-msg'), b = $('#ar-ed [type=submit]');
        const v = { rol: $('#e-rol').value, nombre: $('#e-nom').value.trim() || c.nombre, club: $('#e-club').value.trim(), servicio: $('#e-serv').value, mensaje: $('#e-msg').value.trim(), activo: $('#e-act').checked };
        busy(b, true, 'Guardando…');
        const { error } = await sb.from('clientes').update(v).eq('id', c.id);
        busy(b, false);
        if (error) return msg(out, errText(error));
        const rolChanged = v.rol !== c.rol;
        Object.assign(c, v); msg(out, 'Guardado.', false);
        if (rolChanged) return setTimeout(() => detail(c), 600);
        const st = root.querySelector('.ar-top .ar-state'); st.textContent = c.activo ? 'Activa' : 'Pausada'; st.classList.toggle('on', c.activo);
        root.querySelector('.ar-top h2').textContent = c.nombre;
      };
      $('#e-gen').onclick = () => { $('#e-np').value = genPass(); };
      $('#e-reset').onclick = async e => {
        const out = $('#e-np-msg'), np = $('#e-np').value.trim(), b = e.currentTarget;
        if (np.length < 8) return msg(out, 'Usa al menos 8 caracteres.');
        busy(b, true, 'Cambiando…');
        const { error } = await sb.rpc('cambiar_contrasena', { cuenta: c.id, nueva: np });
        busy(b, false);
        if (error) return msg(out, /cambiar_contrasena|schema cache/.test(error.message || '') ? 'Falta activar esta función en Supabase (ver instrucciones).' : errText(error));
        const text = `Hola ${c.nombre.split(' ')[0]}, tu nueva contraseña del Área de usuarios de GoalProject.\n\nEntra en: ${LINK()}\nUsuario: ${c.usuario}\nContraseña: ${np}`;
        msg(out, `Hecho. Nueva contraseña: ${np}`, false);
        b.textContent = 'Copiar para enviársela'; b.onclick = () => copy(text, b);
      };
      $('#e-del').onclick = async () => {
        if (!confirm(`¿Eliminar la cuenta de ${c.nombre} y todo su material? No se puede deshacer.`)) return;
        const files = items.filter(i => i.ruta).map(i => i.ruta);
        if (files.length) await sb.storage.from(BUCKET).remove(files);
        const r1 = await sb.rpc('borrar_cuenta', { cuenta: c.id });
        const { error } = r1.error ? await sb.from('clientes').delete().eq('id', c.id) : { error: null };
        if (error) return msg($('#ar-ed .ar-msg'), errText(error));
        listAdmin();
      };
    }

    let tipo = 'video';
    const setTipo = k => {
      tipo = k;
      $$('.ar-seg[data-k]').forEach(s => s.setAttribute('aria-checked', s.dataset.k === k));
      $$('#ar-up [data-for]').forEach(f => { f.hidden = !f.dataset.for.split(' ').includes(k); });
      $('#u-file').accept = k === 'pdf' ? 'application/pdf' : 'video/*';
      $('#u-file').value = '';
      $('#u-url-l').textContent = k === 'enlace' ? 'Enlace' : 'O pega un enlace (YouTube, Vimeo, Drive…)';
      $('#u-desc-l').textContent = k === 'nota' ? 'Texto de la nota' : 'Descripción (opcional)';
      $('#u-desc').rows = k === 'nota' ? 6 : 3;
    };
    $$('.ar-seg[data-k]').forEach(s => s.onclick = () => setTipo(s.dataset.k));
    setTipo('video');
    $('#ar-up').onsubmit = async e => {
      e.preventDefault();
      const out = $('#ar-up .ar-msg'), b = $('#ar-up [type=submit]');
      const titulo = $('#u-tit').value.trim(), desc = $('#u-desc').value.trim(), url = $('#u-url').value.trim(), file = $('#u-file').files[0];
      if (!titulo) { $('#u-tit').focus(); return msg(out, 'Ponle un título.'); }
      const row = { cliente_id: isRol ? null : c.id, rol: isRol ? c.rolOnly : null, tipo, titulo, descripcion: desc || null, ruta: null, url: null };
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
          const path = `${isRol ? 'rol-' + c.rolOnly : c.id}/${Date.now()}-${name}`;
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

  // ---------- Modo demostración: imita Supabase guardando todo en este dispositivo ----------
  const DKEY = 'gp-area-demo-v2', SKEY = 'gp-area-demo-sesion';
  const live = {}; // archivos grandes: solo mientras la página está abierta
  const blobUrl = d => { const [h, b] = d.split(','); const bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: (h.match(/data:([^;]+)/) || [])[1] || '' })); };
  function seed() {
    const now = Date.now(), t = d => new Date(now - d * 3600e3).toISOString();
    const users = [{ id: 'adm', email: 'admin@goalproject.demo', password: DEMO_PASS, usuario: 'goalproject' }];
    const clientes = [], items = [];
    const ej = {
      direccion: ['Dirección de prueba', 'Club de ejemplo'],
      entrenador: ['Entrenador de prueba', 'Cadete A de ejemplo'],
      profesor: ['Profesor de prueba', 'Curso de ejemplo'],
      alumno: ['Alumno de prueba', 'Curso de ejemplo'],
      jugador: ['Jugador de prueba', 'Cadete A de ejemplo'],
      usuario: ['Usuario de prueba', '']
    };
    ROL_KEYS.forEach((k, n) => {
      users.push({ id: 'u-' + k, email: k + '@goalproject.demo', password: DEMO_PASS });
      clientes.push({ id: 'c-' + k, user_id: 'u-' + k, usuario: k, rol: k, nombre: ej[k][0], club: ej[k][1], email: k + '@goalproject.demo', servicio: k === 'profesor' || k === 'alumno' ? 'Capacitación' : k === 'direccion' ? 'Consultoría' : 'Videoanálisis', mensaje: 'Esto es una cuenta de prueba. Así verá el material una cuenta de ' + R(k).one.toLowerCase() + '.', activo: true, creado: t(48 + n) });
    });
    let id = 1;
    const add = (o, h) => items.push({ id: id++, cliente_id: null, rol: null, ruta: null, url: null, descripcion: null, creado: t(h), ...o });
    add({ rol: 'entrenador', tipo: 'enlace', titulo: 'Pizarra táctica GoalProject', descripcion: 'Prepara tus tareas y jugadas y grábalas en vídeo.', url: L.pizarra.h }, 3);
    add({ rol: 'entrenador', tipo: 'nota', titulo: 'Ejemplo de planificación semanal', descripcion: 'Lunes: recuperación.\nMartes: salida de balón.\nJueves: presión tras pérdida.\nViernes: balón parado.' }, 20);
    add({ rol: 'direccion', tipo: 'nota', titulo: 'Ejemplo de informe del club', descripcion: 'Aquí aparecerán los informes de seguimiento y la planificación por categorías.' }, 5);
    add({ rol: 'profesor', tipo: 'enlace', titulo: 'Cuaderno de análisis · Ancelotti', descripcion: 'Ejemplo de material para tus clases.', url: '#cuaderno-ancelotti' }, 6);
    add({ rol: 'alumno', tipo: 'enlace', titulo: 'Cuadernos de análisis', descripcion: 'Ejemplo de tema del curso.', url: '#cuadernos' }, 7);
    add({ rol: 'alumno', tipo: 'nota', titulo: 'Ejemplo de tarea', descripcion: 'Analiza la salida de balón de un partido y prepara tres clips.' }, 30);
    add({ rol: 'jugador', tipo: 'nota', titulo: 'Ejemplo de indicaciones individuales', descripcion: 'Aquí verás tus clips y lo que el cuerpo técnico quiere que trabajes.' }, 8);
    add({ rol: 'usuario', tipo: 'enlace', titulo: 'Contenido de GoalProject', descripcion: 'Ejemplo de enlace compartido.', url: '#contenido' }, 9);
    return { users, admins: [{ user_id: 'adm' }], clientes, items, files: {}, seq: 100 };
  }
  function demoLoad() { try { const d = JSON.parse(localStorage.getItem(DKEY)); if (d && d.users) return d; } catch (e) {} return seed(); }
  let DB = null;
  function demoSave() { try { localStorage.setItem(DKEY, JSON.stringify(DB)); return true; } catch (e) { return false; } }
  function demoReset() { DB = seed(); demoSave(); try { localStorage.removeItem(SKEY); } catch (e) {} }
  function demoLib() {
    DB = DB || demoLoad(); demoSave();
    const wait = v => new Promise(r => setTimeout(() => r(v), 120));
    return { createClient(u, k, opts) {
      const persist = opts.auth.persistSession;
      let session = null;
      if (persist) { try { session = JSON.parse(localStorage.getItem(SKEY)); } catch (e) {} }
      const setS = s => { session = s; if (persist) { try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch (e) {} } };
      const isAdmin = () => session && DB.admins.some(a => a.user_id === session.user.id);
      const mine = () => session && DB.clientes.find(c => c.user_id === session.user.id && c.activo);
      function q(t) {
        const st = { op: 'select', f: [], ord: null, one: 0, row: null };
        const run = () => {
          let rows = DB[t];
          if (!isAdmin()) {
            const m = mine();
            if (t === 'clientes') rows = m ? [m] : [];
            if (t === 'items') rows = m ? rows.filter(i => i.cliente_id === m.id || i.rol === m.rol) : [];
            if (t === 'admins') rows = rows.filter(a => session && a.user_id === session.user.id);
          }
          const match = r => st.f.every(([k, v]) => String(r[k]) === String(v));
          if (st.op === 'insert') {
            const r = { ...st.row, id: t === 'clientes' ? 'c' + (++DB.seq) : ++DB.seq, creado: new Date().toISOString() };
            DB[t].push(r); if (!demoSave()) { DB[t].pop(); return { data: null, error: { message: 'quota' } }; }
            return { data: st.one ? r : [r], error: null };
          }
          if (st.op === 'update') { DB[t].filter(match).forEach(r => Object.assign(r, st.row)); demoSave(); return { data: null, error: null }; }
          if (st.op === 'delete') {
            const del = DB[t].filter(match); DB[t] = DB[t].filter(r => !match(r));
            if (t === 'clientes') { DB.items = DB.items.filter(i => !del.some(d => d.id === i.cliente_id)); DB.users = DB.users.filter(x => !del.some(d => d.user_id === x.id)); }
            demoSave(); return { data: null, error: null };
          }
          let out = rows.filter(match).map(r => ({ ...r }));
          if (st.ord) out.sort((a, b) => (a[st.ord[0]] > b[st.ord[0]] ? 1 : -1) * (st.ord[1] ? 1 : -1));
          return st.one ? { data: out[0] || null, error: null } : { data: out, error: null };
        };
        const b = {
          select() { return b; }, eq(k, v) { st.f.push([k, v]); return b; },
          order(k, o) { st.ord = [k, !(o && o.ascending === false)]; return b; },
          maybeSingle() { st.one = 1; return b; }, single() { st.one = 1; return b; },
          insert(r) { st.op = 'insert'; st.row = r; return b; }, update(r) { st.op = 'update'; st.row = r; return b; }, delete() { st.op = 'delete'; return b; },
          then(res, rej) { return wait(run()).then(res, rej); }
        };
        return b;
      }
      return {
        auth: {
          async getSession() { return { data: { session: session && DB.users.some(x => x.id === session.user.id) ? session : null } }; },
          onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
          async signInWithPassword({ email, password }) { await wait(); const x = DB.users.find(y => y.email === email && y.password === password); if (!x) return { data: {}, error: { message: 'Invalid login credentials' } }; setS({ user: { id: x.id, email: x.email } }); return { data: { user: session.user, session }, error: null }; },
          async signUp({ email, password }) { await wait(); if (DB.users.some(y => y.email === email)) return { data: { user: { id: 'x', identities: [] } }, error: null }; const x = { id: 'u' + (++DB.seq), email, password }; DB.users.push(x); demoSave(); setS({ user: { id: x.id, email } }); return { data: { user: { id: x.id, email, identities: [{}] }, session }, error: null }; },
          async signOut() { setS(null); return { error: null }; },
          async updateUser({ password }) { await wait(); const x = DB.users.find(y => y.id === session.user.id); x.password = password; demoSave(); return { data: { user: session.user }, error: null }; },
          async resetPasswordForEmail() { return { error: null }; }
        },
        from: q,
        async rpc(n, args) {
          await wait();
          if (n === 'cambiar_contrasena') { const c = DB.clientes.find(y => y.id === args.cuenta); const x = c && DB.users.find(y => y.id === c.user_id); if (x) { x.password = args.nueva; demoSave(); } return { data: null, error: x ? null : { message: 'no existe' } }; }
          if (n === 'borrar_cuenta') { const c = DB.clientes.find(y => y.id === args.cuenta); if (c) { DB.users = DB.users.filter(y => y.id !== c.user_id); DB.clientes = DB.clientes.filter(y => y !== c); DB.items = DB.items.filter(i => i.cliente_id !== c.id); demoSave(); } return { data: null, error: null }; }
          const u = args.u; const c = DB.clientes.find(y => y.usuario === u && y.activo); const a = DB.users.find(y => y.usuario === u); return { data: c ? c.email : a ? a.email : null, error: null };
        },
        storage: { from() { return {
          upload(p, f) {
            return new Promise(res => {
              if (f.size <= 2 * 1048576) { const r = new FileReader(); r.onload = () => { DB.files[p] = r.result; if (!demoSave()) { delete DB.files[p]; live[p] = URL.createObjectURL(f); } res({ data: { path: p }, error: null }); }; r.readAsDataURL(f); }
              else { live[p] = URL.createObjectURL(f); res({ data: { path: p }, error: null }); }
            });
          },
          async createSignedUrls(ps) { return { data: ps.map(p => ({ path: p, signedUrl: live[p] || (DB.files[p] ? (live[p] = blobUrl(DB.files[p])) : null) })) }; },
          async remove(ps) { ps.forEach(p => { delete DB.files[p]; delete live[p]; }); demoSave(); return { error: null }; }
        }; } }
      };
    } };
  }

  onRoute();
})();

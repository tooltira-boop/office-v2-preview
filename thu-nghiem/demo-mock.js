/* BẢN THỬ NGHIỆM: dữ liệu giả chạy hoàn toàn trong trình duyệt. Không gọi máy chủ thật. */
(function () {
  'use strict';
  var F = window.__DEMO_FIXTURES__ || {};
  var BASE = location.origin + location.pathname.replace(/[^/]*$/, '') + '__demo_api__';
  try {
    localStorage.setItem('tiraai_proxy_settings_v14', JSON.stringify({ apiBaseUrl: BASE, pollingSec: 60 }));
    sessionStorage.setItem('tiraai_owner_session', 'demo-fake-session');
  } catch (e) {}
  var store = JSON.parse(JSON.stringify(F));
  var log = [];
  window.__demoLog = log;
  var NativeResponse = window.Response;
  function json(data, status) { return new NativeResponse(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json' } }); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function key(p) { return p.replace(/^\/api\//, '').replace(/\//g, '_'); }
  var stop = { active: false };

  function route(method, path, body) {
    var p = path.split('?')[0];
    if (p === '/api/owner/verify') return json({ ok: true, valid: true, expiresAt: '2099-01-01T00:00:00.000Z' });
    if (p === '/api/owner/login') return json({ ok: true, sessionToken: 'demo-fake-session', expiresAt: '2099-01-01T00:00:00.000Z' });
    if (p === '/api/safety/locks' && method === 'GET') {
      var s = clone(store.safety_locks || { ok: true, locks: {} });
      s.emergencyStop = Object.assign({}, s.emergencyStop || {}, { active: stop.active });
      return json(s);
    }
    if (p === '/api/safety/emergency-stop' && method === 'POST') {
      stop.active = !!(body && body.active);
      return json({ ok: true, emergencyStop: { active: stop.active } });
    }
    if (p === '/api/emergency-stop' && method === 'POST') return json({ ok: true, resetCount: 0 });
    var m;
    if ((m = /^\/api\/teams\/([^/]+)$/.exec(p)) && method === 'PATCH') {
      var t = (store.teams.teams || []).find(function (x) { return x.id === decodeURIComponent(m[1]); });
      if (!t) return json({ ok: false, error: 'not_found' }, 404);
      if (body && typeof body.name === 'string') t.name = body.name;
      if (body && 'leaderId' in body) t.leaderId = body.leaderId;
      if (body && Array.isArray(body.botIds)) t.botIds = body.botIds;
      return json({ ok: true, team: t });
    }
    if (p === '/api/teams' && method === 'POST') {
      var nt = { id: 'team-demo-' + Date.now(), name: (body && body.name) || 'Đội mới', leaderId: (body && body.leaderId) || null, botIds: (body && body.botIds) || [] };
      store.teams.teams.push(nt);
      return json({ ok: true, team: nt }, 201);
    }
    if (method === 'GET') {
      var k = key(p);
      if (store[k] !== undefined) return json(clone(store[k]));
      return json({ ok: true, items: [], bots: [], agents: [], events: [], notifications: [], approvals: [], ideas: [], quests: [] });
    }
    return json({ ok: true, demo: true });
  }

  var nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || String(input);
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    var u;
    try { u = new URL(url, location.href); } catch (e) { return Promise.reject(new TypeError('demo blocked')); }
    var i = u.pathname.indexOf('/api/');
    var sameOrigin = u.origin === location.origin;
    if (i >= 0 && (sameOrigin || /onrender\.com$/.test(u.hostname))) {
      var body = null;
      try { var raw = init && init.body; if (typeof raw === 'string') body = JSON.parse(raw); } catch (e) {}
      var path = u.pathname.slice(i);
      log.push(method + ' ' + path);
      return Promise.resolve(route(method, path + u.search, body));
    }
    if (!sameOrigin) { log.push('BLOCKED ' + method + ' ' + u.href); return Promise.reject(new TypeError('Bản thử nghiệm: chặn kết nối ra ngoài')); }
    return nativeFetch(input, init);
  };

  function FakeES(url) {
    this.url = url; this.readyState = 1; this.onopen = null; this.onmessage = null; this.onerror = null; this._l = {};
    var self = this;
    setTimeout(function () { if (self.onopen) self.onopen({ type: 'open' }); }, 0);
  }
  FakeES.prototype.addEventListener = function (n, f) { (this._l[n] = this._l[n] || []).push(f); };
  FakeES.prototype.removeEventListener = function () {};
  FakeES.prototype.close = function () { this.readyState = 2; };
  window.EventSource = FakeES;
  var NativeWS = window.WebSocket;
  window.WebSocket = function (url) { var u = new URL(url, location.href); if (u.origin.replace(/^ws/, 'http') !== location.origin) { log.push('BLOCKED WS ' + url); throw new DOMException('demo blocked', 'SecurityError'); } return new NativeWS(url); };
  if (navigator.sendBeacon) navigator.sendBeacon = function (url) { log.push('BLOCKED beacon ' + url); return true; };

  document.addEventListener('DOMContentLoaded', function () {
    var b = document.createElement('div');
    b.id = 'demo-banner';
    b.textContent = 'BẢN THỬ NGHIỆM · DỮ LIỆU GIẢ · không kết nối máy chủ thật';
    b.setAttribute('style', 'position:fixed;left:50%;bottom:2px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;background:rgba(120,53,15,.85);color:#fff;font:700 10px/1.4 sans-serif;padding:2px 8px;border-radius:999px;white-space:nowrap');
    document.body.appendChild(b);
  });
})();
(function(){
 var tries=0;
 var timer=setInterval(function(){
   tries++;
   if(document.querySelector('[data-testid=game-menu]') || tries>40){clearInterval(timer);return;}
   var gate=document.body && document.body.innerText;
   if(window.__demoLog && window.__demoLog.indexOf('GET /api/owner/verify')>=0 && tries>3){
     var buttons=[...document.querySelectorAll('button')].filter(function(b){return b.textContent.trim()==='Văn phòng 3D' && b.getBoundingClientRect().width>0;});
     if(buttons.length && !window.__demoOpened){ if(tries>5){window.__demoOpened=true; buttons[0].click();} else if(tries===5){ /* wait */ } }
   }
 },500);
})();

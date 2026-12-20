(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ---------- hero: rings that ripple out from a point, nudged by the cursor ---------- */
  var cv = document.getElementById('rings');
  if (cv) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1;
    var mx = 0.5, my = 0.5, sx = 0.5, sy = 0.5, ripples = [], last = 0, visible = true;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function spawn(t) { ripples.push({ t: t, s: 1 }); if (ripples.length > 9) ripples.shift(); }
    function draw(now) {
      var t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      var narrow = W < 760;
      var cx = W * (narrow ? 0.5 : 0.72) + (sx - 0.5) * 60;
      var cy = H * (narrow ? 0.3 : 0.42) + (sy - 0.5) * 40;
      var maxR = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.05;
      var i, k;
      /* steady rings drifting outwards */
      var n = 12, period = 9;
      for (i = 0; i < n; i++) {
        var p = ((t / period) + i / n) % 1;
        var r = Math.pow(p, 1.5) * maxR;
        var a = Math.sin(p * Math.PI) * 0.85;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832);
        ctx.strokeStyle = 'rgba(212,168,67,' + a.toFixed(3) + ')';
        ctx.lineWidth = 1.2; ctx.stroke();
      }
      /* click / move ripples */
      for (k = ripples.length - 1; k >= 0; k--) {
        var q = (t - ripples[k].t) / 3.2;
        if (q >= 1) { ripples.splice(k, 1); continue; }
        var e = 1 - Math.pow(1 - q, 3);
        ctx.beginPath(); ctx.arc(cx, cy, e * maxR * 0.8, 0, 6.2832);
        ctx.strokeStyle = 'rgba(240,207,122,' + ((1 - q) * 0.7).toFixed(3) + ')';
        ctx.lineWidth = 1.6; ctx.stroke();
      }
      /* the bright core */
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 130);
      g.addColorStop(0, 'rgba(240,207,122,1)'); g.addColorStop(.25, 'rgba(212,168,67,.5)'); g.addColorStop(1, 'rgba(212,168,67,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 130, 0, 6.2832); ctx.fill();
    }
    function loop(now) {
      if (visible) {
        sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06;
        draw(now);
      }
      requestAnimationFrame(loop);
    }
    size();
    window.addEventListener('resize', function () { size(); draw(reduce ? 4000 : performance.now()); });
    draw(4000);
    if (!reduce) {
      requestAnimationFrame(loop);
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
      window.addEventListener('pointermove', function (e) {
        mx = e.clientX / window.innerWidth; my = e.clientY / window.innerHeight;
        var now = performance.now() / 1000;
        if (now - last > 1.1) { last = now; spawn(now); }
      }, { passive: true });
      cv.parentNode.addEventListener('pointerdown', function () { spawn(performance.now() / 1000); });
      spawn(performance.now() / 1000 + 0.4);
    }
  }

  /* ---------- header: hide on scroll down, show on scroll up ---------- */
  var top = document.querySelector('.top'), lastY = 0;
  if (top) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      top.classList.toggle('scrolled', y > 20);
      top.classList.toggle('hide', y > lastY && y > 400);
      lastY = y;
    }, { passive: true });
  }

  /* ---------- reveal on scroll ---------- */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el, i) { el.style.setProperty('--d', (i % 4) * 0.07 + 's'); io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* ---------- custom cursor + magnetic buttons ---------- */
  var cur = document.querySelector('.cur');
  if (cur && fine && !reduce) {
    document.body.classList.add('hascur');
    var cx = 0, cy = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; cur.classList.add('on'); }, { passive: true });
    (function tick() { cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22; cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)'; requestAnimationFrame(tick); })();
    document.querySelectorAll('a,button,.row').forEach(function (el) {
      el.addEventListener('pointerenter', function () { cur.classList.add('big'); });
      el.addEventListener('pointerleave', function () { cur.classList.remove('big'); });
    });
    document.querySelectorAll('[data-mag]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.22) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- contact form: send in the background, keep the page ---------- */
  var form = document.getElementById('contact-form'), status = document.getElementById('form-status');
  if (form && window.fetch) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true; status.textContent = 'Sending...';
      fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.success) { form.reset(); status.textContent = 'Thank you. We have your message and will reply by email.'; }
          else { throw new Error('failed'); }
        })
        .catch(function () { status.innerHTML = 'Sorry, that did not send. Please email <a href="mailto:hello@goldnestmedia.com">hello@goldnestmedia.com</a>.'; })
        .then(function () { btn.disabled = false; });
    });
  }
})();

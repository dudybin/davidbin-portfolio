(function () {
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');

  if (burger && menu) {
    var closeBtn = document.getElementById('menu-close');
    var setOpen = function (open) {
      menu.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', function () {
      setOpen(!menu.classList.contains('open'));
    });
    if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });
    menu.addEventListener('click', function (e) {
      if (e.target === menu || e.target.tagName === 'A') setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) setOpen(false);
    });

    // mark the current page the way the original highlights it
    var here = (location.pathname.split('/').pop() || 'index.html');
    [].forEach.call(menu.querySelectorAll('.menu__list a'), function (a) {
      if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
    });
  }

  // The 3D scene, on the home page and on scene.html. A poster covers it until it has
  // really drawn. On the home page it starts only after the page has loaded and while the
  // visitor isn't busy, so the text, buttons and first tap never wait for it.
  // Classes on the box around it: "scene-off" = it can't run here, the poster stays and
  // everything that belongs to the live scene is hidden; "scene-lost" = it is restarting.
  var scene = document.getElementById('scene');
  if (scene) {
    var around = scene.parentNode;
    var keys = document.querySelector('.scene__keys');
    var view = scene.querySelector('iframe');
    var blank = view.cloneNode(false);
    var isHome = !around.classList.contains('scenepage');
    var restarts = 0, busy = 0, pending = false, gaveUp = false, ran = false, check = null;

    // What the visitor sees until the live scene is there.
    // A small moving "loading" box, only if it takes longer than a moment:
    var box = scene.querySelector('.scene__load'), boxTimer = 0;
    var loading = function (on) {
      if (!box) return;
      clearTimeout(boxTimer);
      if (on) {
        boxTimer = setTimeout(function () {
          box.firstElementChild.textContent = box.getAttribute('data-text');
          box.classList.add('on');
        }, 300);
      } else {
        box.classList.remove('on');
        box.firstElementChild.textContent = '';
      }
    };
    // On phones the scene is taller than the screen. Its still picture scrolls too: two flat
    // pictures of the board (_handoff/hero3d/make_strips.py), drawn with the same camera as the scene.
    var strips = (function () {
      var urls = (scene.getAttribute('data-strips') || '').split(' ');
      if (urls.length < 2) return null;
      // y1, y0: the board's height each one covers; z: the depth it is exact for (board units)
      var tiles = [{ y1: 11.6, y0: -5.6, z: 1.4 }, { y1: -5, y0: -40.4, z: 0.55 }];
      var U = 40, DX = 5.8, N = Math.tan(14.34825 * Math.PI / 180), sin = Math.sin(0.3), cos = Math.cos(0.3);
      var picture = scene.querySelector('picture'), layer = null, scroller = null, track = null;
      var W = 0, H = 0, moved = 0, touching = false, queued = false, frame = null, scene3d = null, timer = 0;

      var build = function () {
        layer = document.createElement('div');
        layer.className = 'scene__strip';
        // the upper one last, so it lies on top where they overlap
        [1, 0].forEach(function (i) {
          var img = document.createElement('img');
          img.alt = '';
          img.decoding = 'async';
          img.setAttribute('fetchpriority', 'low');
          img.style.width = 2 * DX * U + 'px';
          img.style.height = (tiles[i].y1 - tiles[i].y0) * U + 'px';
          img.onload = function () { tiles[i].ok = true; draw(); };
          tiles[i].img = img;
          layer.appendChild(img);
        });
        tiles.forEach(function (t, i) { t.img.src = urls[i]; });
        scroller = document.createElement('div');
        scroller.className = 'scene__wait';
        scroller.setAttribute('aria-hidden', 'true');
        scroller.tabIndex = -1;
        track = scroller.appendChild(document.createElement('div'));
        scene.insertBefore(layer, picture);
        scene.insertBefore(scroller, box);
        scroller.addEventListener('scroll', function () {
          moved = Date.now();
          if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; draw(); follow(); }); }
        }, { passive: true });
        scroller.addEventListener('touchstart', function () { touching = true; }, { passive: true });
        ['touchend', 'touchcancel'].forEach(function (type) {
          scroller.addEventListener(type, function (e) { touching = e.touches.length > 0; moved = Date.now(); }, { passive: true });
        });
      };
      var at = function () {
        var max = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
        return max > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / max)) : 0;
      };
      // the scene's own phone camera (travel() and rig() in main.js), as a CSS transform
      var draw = function () {
        if (!layer || !H) return;
        var p = at(), ready = tiles[0].ok && tiles[1].ok, show = ready && p > 0, gone = show ? Math.min(1, scroller.scrollTop / 40) : 0;
        var d = 4.85 * H / (N * W), f = H / 2 / N, a = Math.atan(N);
        var reach = function (e) { return d * (cos * Math.tan(0.3 + e) - sin); };
        var top = 10.75 - reach(a);
        var end = Math.min(top, -39 - reach(-a) - 72 / H * (reach(a) - reach(-a)));
        var y = top + (end - top) * p;
        layer.style.visibility = show ? 'visible' : 'hidden';
        // the opening picture lies on top, moves along and is gone after 40 px. While the strips are
        // still on their way it keeps following the finger alone
        picture.lastElementChild.style.opacity = gone ? 1 - gone : '';
        picture.style.visibility = gone === 1 ? 'hidden' : '';
        picture.style.transform = p ? 'translateY(' + (y - top) * W / 9.7 + 'px)' : '';
        if (!show) return;
        tiles.forEach(function (t) {
          var vz = t.z - 0.4 - d * cos, up = t.y1 - y + d * sin;
          var w0 = sin * up - vz * cos, w1 = -sin / U;
          t.img.style.transform = 'matrix3d(' + [
            f / U / w0, 0, 0, 0,
            W / 2 * w1 / w0, (H / 2 * w1 + f * cos / U) / w0, 0, w1 / w0,
            0, 0, 1, 0,
            W / 2 - f * DX / w0, H / 2 - f * (cos * up + vz * sin) / w0, 0, 1
          ].map(function (v) { return v.toFixed(9); }).join(',') + ')';
        });
      };
      // keep the live scene at the same place while the finger still moves the picture
      var follow = function () {
        if (!frame || !scroller.classList.contains('on')) return;
        // scrolled away from the poster: the scene's own framing, not the poster's
        if (scene3d && at() > 0) { if (scene3d.own) scene3d.own(); scene3d = null; }
        var win = frame.contentWindow, root = win && win.document.documentElement;
        if (root) win.scrollTo({ top: at() * (root.scrollHeight - win.innerHeight), behavior: 'instant' });
      };
      var busy = function () { return touching || Date.now() - moved < 150; };
      var phone = function () {
        W = scene.clientWidth;
        H = scene.clientHeight;
        return W / H < 0.85;
      };
      return {
        // p: how far down the scene was (0 to 1)
        show: function (p) {
          frame = null;
          clearInterval(timer);
          touching = false;
          if (!phone()) return;
          if (!layer) build();
          track.style.height = H * 3.15 + 'px';
          scroller.classList.add('on');
          scroller.scrollTop = p * (scroller.scrollHeight - scroller.clientHeight);
          draw();
        },
        resize: function () {
          if (!scroller || !scroller.classList.contains('on')) { if (!frame && !scene.classList.contains('live')) this.show(0); return; }
          var p = at();
          if (!phone()) {
            scroller.classList.remove('on');
            layer.style.visibility = 'hidden';
            picture.style.visibility = picture.style.transform = picture.lastElementChild.style.opacity = '';
            return;
          }
          track.style.height = H * 3.15 + 'px';
          scroller.scrollTop = p * (scroller.scrollHeight - scroller.clientHeight);
          draw();
        },
        busy: function () { return !!scroller && scroller.classList.contains('on') && busy(); },
        // the scene is built: put it where the picture is
        join: function (f, hero) {
          if (!scroller || !scroller.classList.contains('on')) return;
          frame = f;
          scene3d = hero;
          follow();
        },
        // live: the finger goes to the scene itself as soon as it lets go
        finish: function () {
          if (!scroller) return;
          scene3d = null;
          clearInterval(timer);
          timer = setInterval(function () {
            if (busy()) return;
            clearInterval(timer);
            follow();
            scroller.classList.remove('on');
            // faded out by now or soon: free the big pictures
            setTimeout(function () {
              if (!scroller.classList.contains('on')) layer.style.visibility = 'hidden';
            }, 1000);
          }, 50);
        },
        where: function () {
          if (scroller && scroller.classList.contains('on')) return at();
          try {
            var win = view.contentWindow, max = win.document.documentElement.scrollHeight - win.innerHeight;
            return max > 0 ? win.scrollY / max : 0;
          } catch (e) { return 0; }
        }
      };
    })();

    var inView = function () {
      var r = scene.getBoundingClientRect();
      return !document.hidden && r.bottom > 0 && r.top < window.innerHeight;
    };
    var canRun = function () {
      try {
        var gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return false;
        var ext = gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();   // give the test context back at once
        return true;
      } catch (e) { return false; }
    };
    var off = function () {
      scene.classList.remove('live', 'warm');
      if (keys) keys.classList.remove('ready');
      loading(false);
      around.classList.remove('scene-lost');
      around.classList.add('scene-off');
      if (view.parentNode) view.parentNode.removeChild(view);
    };
    // Where the CSS shows our row of buttons, the scene is told to hide its own set.
    var place = function () {
      try {
        view.contentWindow.document.documentElement.classList.toggle('bar-out',
          !!keys && getComputedStyle(keys).display !== 'none');
      } catch (e) { /* scene not there yet */ }
    };
    // Start again from nothing, behind the poster. Phones reset their graphics while the page
    // sits in the background; that also wipes the 2D canvases the scene's text is drawn on,
    // so bringing back only WebGL would leave the panels without text.
    var lost = function () {
      if (pending) return;
      if (strips && scene.classList.contains('live')) strips.show(strips.where());
      scene.classList.remove('live', 'warm');
      if (keys) keys.classList.remove('ready');
      check = null;
      // three in a row while the visitor is looking: rest until they come back to the page
      if (!document.hidden && ++restarts > 2) { gaveUp = true; off(); return; }
      pending = true;
      loading(true);
      around.classList.add('scene-lost');
      setTimeout(begin, 1000);
    };
    var canvases = function (hero) {
      var list = [];
      hero.scene.traverse(function (o) {
        var map = o.material && o.material.map;
        if (map && map.isCanvasTexture && list.indexOf(map.image) < 0) list.push(map.image);
      });
      return list;
    };
    // How many of the scene's text canvases still have something drawn on them.
    var inked = function (list) {
      var n = 0, x, y, i;
      var c = document.createElement('canvas'), size = 24, g = c.getContext('2d');
      c.width = size * list.length; c.height = size;
      if (!g || !list.length) return { n: 0, all: 0 };
      g.imageSmoothingQuality = 'medium';
      list.forEach(function (from, k) { g.drawImage(from, k * size, 0, size, size); });
      var d = g.getImageData(0, 0, c.width, size).data;
      for (i = 0; i < list.length; i++) {
        seek: for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
          if (d[(y * c.width + i * size + x) * 4 + 3]) { n++; break seek; }
        }
      }
      return { n: n, all: list.length };
    };
    // Back on the page: the reset may not have been announced, or only a moment later.
    var back = function () {
      if (document.hidden) return;
      if (gaveUp) {
        gaveUp = false;
        restarts = 0;
        pending = true;
        loading(true);
        around.classList.remove('scene-off');
        around.classList.add('scene-lost');
        begin();
        return;
      }
      if (check) { check(); setTimeout(function () { if (check) check(); }, 1500); }
    };
    var mount = function () {
      var frame = blank.cloneNode(false), loaded = false, waited = 0;
      frame.addEventListener('load', function () { loaded = true; place(); });
      frame.src = frame.getAttribute('data-src');
      if (view.parentNode) view.parentNode.replaceChild(frame, view);
      else scene.insertBefore(frame, scene.firstChild);
      view = frame;
      pending = false;
      var since = 0, watched = null, warm = 0, ready = 0, joined = 0;
      var reset = function () {
        if (view !== frame) return;
        if (since && Date.now() - since > 60000) restarts = 0;
        lost();
      };
      (function wait() {
        if (view !== frame || pending) return;
        var hero = null, failed = false;
        try {
          // from the start: a reset can also come while the scene is still being built
          if (watched !== frame.contentWindow.document) {
            watched = frame.contentWindow.document;
            watched.addEventListener('webglcontextlost', function (e) {
              if (e.target.isConnected) reset();
            }, true);
          }
          hero = frame.contentWindow.__hero;
          var err = frame.contentWindow.document.getElementById('err');
          failed = !!err && err.style.display === 'grid';
        } catch (e) { failed = loaded; }
        // loaded, on screen and still nothing after about 30 seconds: give up
        if (loaded && inView()) waited += isHome ? 1 : 0.3;
        if (failed || waited > 300) { if (ran) lost(); else off(); return; }
        // The browser shows nothing of the scene while an opaque picture covers it, and then
        // needs a moment: without this the dark page shows through in the middle of the fade.
        if (!warm && (hero || !isHome)) { warm = Date.now(); scene.classList.add('warm'); }
        // shown: frames the graphics card has really finished, not just been given
        if (hero && !isHome && hero.shown > 1) {
          if (!ready) ready = Date.now();
          // let a swipe finish first, but not for ever
          if (strips && strips.busy() && Date.now() - ready < 600) { setTimeout(wait, 30); return; }
          if (strips && !joined) { joined = hero.shown; strips.join(frame, hero); }
        }
        if (hero && (isHome ? Date.now() - warm > 900 && hero.shown > 1
          : hero.shown > 1 && (!strips || hero.shown > joined + 1))) {
          var ink = { n: 0, all: 0 }, texts = canvases(hero);
          try { ink = inked(texts); } catch (e) { /* can't be read here: no text check */ }
          // wiped while it was being built (once only: never loop on this test)
          if (ink.n < ink.all && !restarts) { restarts = 1; lost(); return; }
          ran = true;
          texts.forEach(function (c) { c.addEventListener('contextlost', reset); });
          since = Date.now();
          check = function () {
            if (view !== frame) return;
            var gone = hero.renderer.getContext().isContextLost();
            try { gone = gone || inked(texts).n < ink.n; } catch (e) { /* as above */ }
            if (gone) reset();
          };
          place();
          scene.classList.add('live');
          around.classList.remove('scene-lost');
          if (keys) keys.classList.add('ready');
          loading(false);
          if (strips) strips.finish();
          else ahead();
          // the scene holds the poster's frame until the poster has faded, then eases into motion
          setTimeout(function () { if (hero.start) hero.start(); }, 950);
          // the last textures go to the graphics card in the first seconds
          setTimeout(function () { if (check) check(); }, 5000);
          return;
        }
        setTimeout(wait, isHome ? 100 : 30);
      })();
    };
    // Home, on phones: once everything is quiet, fetch what the full scene's page needs. The scene
    // itself is the same file, so it's already there. Not when the visitor saves data.
    var ahead = function () {
      var link = document.querySelector('.scene__more a'), net = navigator.connection;
      if (!link || !link.getClientRects().length || (net && net.saveData)) return;
      [link.href].concat((scene.getAttribute('data-ahead') || '').split(' ')).forEach(function (url) {
        if (!url || document.querySelector('link[rel="prefetch"][href="' + url + '"]')) return;
        var l = document.createElement('link');
        l.rel = 'prefetch';
        l.href = url;
        document.head.appendChild(l);
      });
    };
    // wait until the scene is on screen and the menu is closed. Home also waits for a quiet moment,
    // but not for long: light scrolling must not keep putting it off
    var opened = 0;
    var begin = function () {
      if (!inView() || (isHome && ((Date.now() - busy < 700 && Date.now() - opened < 1200) || (menu && menu.classList.contains('open'))))) {
        setTimeout(begin, 250);
        return;
      }
      // Safari has no requestIdleCallback
      if (isHome && window.requestIdleCallback) window.requestIdleCallback(mount, { timeout: 300 });
      else setTimeout(mount, 0);
    };

    window.addEventListener('resize', place);
    if (strips) window.addEventListener('resize', function () { strips.resize(); });
    document.addEventListener('visibilitychange', back);
    window.addEventListener('pageshow', function (e) { if (e.persisted) back(); });
    if (keys) keys.addEventListener('click', function (e) {
      if (!scene.classList.contains('live')) return;
      var i = [].indexOf.call(keys.children, e.target);
      var own = view.contentWindow.document.querySelectorAll('nav .act')[i];
      if (own) own.click();
    });

    if (strips) strips.show(0);
    if (!window.WebGL2RenderingContext) off();
    else if (!isHome) { if (canRun()) { loading(true); begin(); } else off(); }
    else {
      loading(true);
      ['pointerdown', 'touchmove', 'wheel', 'scroll', 'keydown'].forEach(function (type) {
        window.addEventListener(type, function () { busy = Date.now(); }, { passive: true, capture: true });
      });
      var start = function () {
        opened = Date.now();
        if (location.hash) busy = Date.now();   // opened at a lower section: let it scroll there first
        // one paint first, then the test
        requestAnimationFrame(function () {
          setTimeout(function () { if (canRun()) begin(); else off(); }, 0);
        });
      };
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start);
    }
  }

  // Home, phones in portrait: hide the menu icon while the scene's title panel is
  // under it. The panel sits at 4% to 34% of the scene's width from its top.
  if (scene && burger) {
    var portrait = window.matchMedia('(max-width:600px) and (orientation:portrait)');
    var clearTitle = function () {
      var s = scene.getBoundingClientRect(), b = burger.getBoundingClientRect();
      burger.classList.toggle('burger--away', portrait.matches &&
        b.bottom > s.top + s.width * 0.04 && b.top < s.top + s.width * 0.34);
    };
    window.addEventListener('scroll', clearTitle, { passive: true });
    window.addEventListener('resize', clearTitle);
    clearTitle();
  }

  // Click-to-load Vimeo: keeps the page light and means a blocked embed
  // degrades to the "Watch on Vimeo" link rather than a dead grey box.
  var facade = document.querySelector('.facade');
  if (facade) {
    facade.addEventListener('click', function () {
      var id = facade.getAttribute('data-vimeo');
      var frame = document.createElement('iframe');
      frame.src = 'https://player.vimeo.com/video/' + id +
        '?title=0&byline=0&portrait=0&autoplay=1';
      frame.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
      frame.setAttribute('allowfullscreen', '');
      frame.setAttribute('title', facade.getAttribute('aria-label') || 'Video');
      facade.replaceWith(frame);
    });
  }

  // Contact: show the original's confirmation after a successful send
  var thanks = document.getElementById('thanks');
  if (thanks && /[?&]sent=1/.test(location.search)) {
    thanks.hidden = false;
    var form = document.querySelector('.contact');
    if (form) form.reset();
  }

  // Serve the phone-sized still on narrow screens
  if (window.matchMedia('(max-width: 900px)').matches) {
    [].forEach.call(document.querySelectorAll('.shots img[data-m]'), function (img) {
      img.src = img.getAttribute('data-m');
    });
  }

  // Gallery tiles: open the video in a lightbox, as the original does
  var lightbox = document.getElementById('lightbox');
  if (lightbox) {
    var frame = lightbox.querySelector('.lightbox__frame');
    var shut = function () {
      lightbox.classList.remove('open');
      lightbox.setAttribute('aria-hidden', 'true');
      frame.innerHTML = '';
      document.body.style.overflow = '';
    };
    [].forEach.call(document.querySelectorAll('.tile__open'), function (btn) {
      btn.addEventListener('click', function () {
        var label = btn.getAttribute('aria-label') || 'Video';
        var vimeo = btn.getAttribute('data-vimeo');
        var yt = btn.getAttribute('data-youtube');
        var media = btn.getAttribute('data-media');
        var html;
        if (vimeo) {
          html = '<iframe src="https://player.vimeo.com/video/' + vimeo +
            '?title=0&byline=0&portrait=0&autoplay=1" allow="autoplay; fullscreen; ' +
            'picture-in-picture" allowfullscreen title="' + label + '"></iframe>';
        } else if (yt) {
          html = '<iframe src="https://www.youtube.com/embed/' + yt +
            '?autoplay=1&rel=0&modestbranding=1" allow="autoplay; fullscreen; ' +
            'picture-in-picture" allowfullscreen title="' + label + '"></iframe>';
        } else if (media && /\.mp4$/.test(media)) {
          html = '<video src="' + media + '" controls autoplay loop playsinline></video>';
        } else if (media) {
          html = '<img src="' + media + '" alt="' + label + '">';
        }
        if (!html) return;
        frame.innerHTML = html;
        lightbox.classList.add('open');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      });
    });
    lightbox.querySelector('.lightbox__close').addEventListener('click', shut);
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) shut(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lightbox.classList.contains('open')) shut();
    });
  }

  // Home page only: section dot navigation
  var panels = [].slice.call(document.querySelectorAll('.panel'));
  if (!panels.length) return;

  var dots = [].slice.call(document.querySelectorAll('.dots a'));
  if (dots.length) {
    // The current section is the last one whose top has passed 40% of the window.
    var queued = false;
    var mark = function () {
      queued = false;
      var line = window.innerHeight * 0.4;
      var current = panels[0];
      panels.forEach(function (p) {
        if (p.getBoundingClientRect().top <= line) current = p;
      });
      dots.forEach(function (d) {
        d.classList.toggle('active', d.getAttribute('href') === '#' + current.id);
      });
    };
    var queue = function () {
      if (!queued) { queued = true; requestAnimationFrame(mark); }
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', mark);
    mark();
  }

})();

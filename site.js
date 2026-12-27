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

  // Home: the poster covers the 3D scene until it has really drawn. If the scene
  // can't run (no WebGL 2, or it fails) the poster simply stays.
  var scene = document.getElementById('scene');
  if (scene) {
    var win = scene.querySelector('iframe').contentWindow, tries = 0;
    (function wait() {
      var hero = null, failed = false;
      try {
        hero = win.__hero;
        var err = win.document.getElementById('err');
        failed = !!err && err.style.display === 'grid';
      } catch (e) { failed = true; }
      if (failed) return;
      if (hero && hero.renderer.info.render.frame > 20) {
        scene.classList.add('live');
        var canvas = hero.renderer.domElement;
        canvas.addEventListener('webglcontextlost', function () { scene.classList.remove('live'); });
        canvas.addEventListener('webglcontextrestored', function () { scene.classList.add('live'); });
        return;
      }
      setTimeout(wait, ++tries < 200 ? 100 : 1000);
    })();
  }

  // The scene's three buttons, in a row under it. Where the CSS shows the row, the scene
  // is told to hide its own set.
  var keys = document.querySelector('.scene__keys');
  if (keys) {
    var view = document.querySelector('iframe[src*="hero3d"]');
    var place = function () {
      try {
        view.contentWindow.document.documentElement.classList.toggle('bar-out',
          getComputedStyle(keys).display !== 'none');
        keys.classList.toggle('ready', !!view.contentWindow.__hero);
      } catch (e) { /* scene not there: the row stays hidden */ }
    };
    view.addEventListener('load', place);
    window.addEventListener('resize', place);
    (function soon() {
      place();
      if (!keys.classList.contains('ready')) setTimeout(soon, 250);
    })();
    keys.addEventListener('click', function (e) {
      var i = [].indexOf.call(keys.children, e.target);
      var own = view.contentWindow.document.querySelectorAll('nav .act')[i];
      if (own) own.click();
    });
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

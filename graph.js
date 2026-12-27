/* Tools & AI page: turns a tool's steps into a node graph that can be moved.
   Mouse on a wide window: free nodes joined by curved wires (graph--live).
   Phones, touch screens and narrow windows: the same nodes stacked by the CSS
   (graph--stack). There the coloured header drags a node, touch included; a
   swipe anywhere else scrolls the page.
   No JS: the plain ordered list, top to bottom. */
(function () {
  'use strict';

  var EDGE = 10;         // closest a node gets to the panel edge
  var ICON = 38;         // room kept above a node for its info icon
  var TIP_GAP = 6;       // between an info icon and its text
  var STAGGER = [40, 130, 0, 108, 28, 118];
  var ROW_GAP = 20;      // branching graphs: from a node to the icon under it
  var COL_GAP = 300;     // branching graphs: widest space between columns
  var BEND = 52;         // stacked: height of the curve that ends a wire
  var ENDS = 24;         // stacked: room for a wire above and below a moved node
  var SVG = 'http://www.w3.org/2000/svg';
  var wide = window.matchMedia('(min-width:901px) and (hover:hover) and (pointer:fine)');

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  [].slice.call(document.querySelectorAll('.graph')).forEach(function (graph) {
    var panel = graph.querySelector('.graph__panel');
    var svg = graph.querySelector('.graph__wires');
    var live = false;
    var dragging = null;
    var open = null;
    var closeTimer = 0;

    var all = [].slice.call(graph.querySelectorAll('.node')).map(function (el) {
      return {
        el: el,
        col: +el.getAttribute('data-col'), row: +el.getAttribute('data-row'),
        card: el.querySelector('.node__card'),
        info: el.querySelector('.node__info'),
        tip: el.querySelector('.node__tip'),
        pin: el.querySelector('.node__pin'),
        x: 0, y: 0, fx: 0, fy: 0, moved: false,
        sx: 0, sy: 0         // stacked: distance from its own place, x as a part of the panel width
      };
    });
    // A step repeated in the plain list is drawn once, but its info works too.
    var nodes = all.filter(function (n) { return !n.el.classList.contains('node--again'); });
    // A branching graph names its steps and where each one leads (build.py);
    // otherwise every node leads to the one after it.
    var branching = nodes[0].el.hasAttribute('data-next');
    var links = [];
    var stacked = [];    // the same for the stacked nodes, where a repeated step is drawn again
    if (branching) {
      nodes.forEach(function (a) {
        var next = a.el.getAttribute('data-next').split('|');
        nodes.forEach(function (b) {
          if (next.indexOf(b.el.getAttribute('data-step')) >= 0) links.push([a, b]);
        });
      });
      all.slice(1).forEach(function (b, i) {
        stacked.push([b.el.previousElementSibling ? all[i] : all[0], b]);
      });
    } else {
      nodes.slice(1).forEach(function (b, i) { links.push([nodes[i], b]); });
      stacked = links;
    }
    var cols = branching ? Math.max.apply(null, nodes.map(function (n) { return n.col; })) + 1 : nodes.length;
    var wires = [];
    function setWires(pairs) {
      svg.textContent = '';
      wires = pairs.map(function () {
        return svg.appendChild(document.createElementNS(SVG, 'path'));
      });
    }

    graph.classList.add('graph--js');
    all.forEach(function (n) { n.tip.hidden = true; });

    /* ---- nodes and wires ---- */

    function room(n) {
      return {
        x: Math.max(EDGE, panel.clientWidth - n.el.offsetWidth - EDGE),
        y: Math.max(ICON, panel.clientHeight - n.el.offsetHeight - EDGE)
      };
    }

    function place(n, x, y) {
      var r = room(n);
      n.x = clamp(x, EDGE, r.x);
      n.y = clamp(y, ICON, r.y);
      n.fx = (n.x - EDGE) / Math.max(1, r.x - EDGE);
      n.fy = (n.y - ICON) / Math.max(1, r.y - ICON);
      n.el.style.left = n.x + 'px';
      n.el.style.top = n.y + 'px';
    }

    function draw() {
      wires.forEach(function (path, i) {
        var a = links[i][0], b = links[i][1];
        var x1 = a.x + a.el.offsetWidth, y1 = a.y + a.pin.offsetTop + a.pin.offsetHeight / 2;
        var x2 = b.x, y2 = b.y + b.pin.offsetTop + b.pin.offsetHeight / 2;
        var d = clamp(Math.abs(x2 - x1) / 2, 34, 160);
        path.setAttribute('d', 'M' + x1 + ' ' + y1 + 'C' + (x1 + d) + ' ' + y1 + ' ' +
          (x2 - d) + ' ' + y2 + ' ' + x2 + ' ' + y2);
      });
    }

    /* Stacked: the CSS places the nodes; dragging only shifts one from its place. */

    function shift(n, x, y) {
      var el = n.el, W = panel.clientWidth, H = panel.clientHeight;
      n.x = clamp(x, EDGE - el.offsetLeft, W - EDGE - el.offsetWidth - el.offsetLeft);
      n.y = clamp(y, ENDS - el.offsetTop, H - ENDS - el.offsetHeight - el.offsetTop);
      el.style.transform = n.x || n.y ? 'translate(' + n.x + 'px,' + n.y + 'px)' : '';
    }

    function drawStacked() {
      all.forEach(function (n) {
        if (n !== dragging && (n.sx || n.sy)) shift(n, n.sx * panel.clientWidth, n.sy);
      });
      var o = svg.getBoundingClientRect();
      wires.forEach(function (path, i) {
        var a = stacked[i][0], b = stacked[i][1].el;
        var ra = a.el.getBoundingClientRect(), rb = b.getBoundingClientRect();
        var pin = a.pin.getBoundingClientRect(), dot = getComputedStyle(b, '::before');
        var x1 = pin.left + pin.width / 2 - o.left, y1 = pin.top + pin.height / 2 - o.top;
        var x2 = rb.left + b.clientLeft + parseFloat(dot.left) + parseFloat(dot.width) / 2 - o.left;
        var y2 = rb.top - o.top;
        var d = 'M' + x1 + ' ' + y1;
        if (y2 - y1 > 16) {
          // To a branch: straight down the left side, then a curve in.
          var toBranch = branching && a === all[0];
          var from = toBranch ? Math.max(y1, y2 - BEND) : y1, mid = (from + y2) / 2;
          d += 'V' + from + 'C' + x1 + ' ' + mid + ' ' + x2 + ' ' + mid + ' ' + x2 + ' ' + y2;
        } else {
          // Moved beside or above: out below, up between the two or round them, in from the top.
          var side, gap = Math.max(rb.left - ra.right, ra.left - rb.right);
          if (gap >= 12) {
            side = (rb.left > ra.right ? ra.right : rb.right) + gap / 2 - o.left;
          } else {
            var left = Math.min(ra.left, rb.left) - o.left, right = o.right - Math.max(ra.right, rb.right);
            side = left > right ? Math.max(4, left - 16) : o.width - Math.max(4, right - 16);
          }
          d += 'C' + x1 + ' ' + (y1 + 28) + ' ' + side + ' ' + (y1 + 28) + ' ' + side + ' ' + (y1 + y2) / 2 +
            'C' + side + ' ' + (y2 - 28) + ' ' + x2 + ' ' + (y2 - 28) + ' ' + x2 + ' ' + y2;
        }
        path.setAttribute('d', d);
      });
    }

    function refresh() {
      if (live) layout(false); else drawStacked();
    }

    function layout(reset) {
      if (!live) return;
      var W = panel.clientWidth;
      var pad = W < 1000 ? 20 : 36;
      var gap = Math.max(24, W * 0.045);
      var w = clamp((W - 2 * pad - gap * (cols - 1)) / cols, 138, 230);
      nodes.forEach(function (n) { n.el.style.width = w + 'px'; });
      var tall = Math.max.apply(null, nodes.map(function (n) { return n.el.offsetHeight; }));
      // Too many nodes for one line: two rows, the wires zigzag between them.
      var zigzag = !branching && (W - 2 * pad - w) / (cols - 1) - w < 24;
      function dropOf(n, i) {
        if (zigzag) return (i % 2) * (tall + ICON + ROW_GAP);
        return branching ? n.row * (tall + ICON + ROW_GAP) : STAGGER[i % STAGGER.length];
      }
      // Start low enough for every info text to open above its icon.
      var top = ICON + 22, low = 0;
      nodes.forEach(function (n, i) {
        var drop = dropOf(n, i);
        var shut = n.tip.hidden;
        n.tip.hidden = false;
        top = Math.max(top, EDGE + n.tip.offsetHeight + TIP_GAP - n.info.offsetTop - drop);
        n.tip.hidden = shut;
        low = Math.max(low, drop + n.el.offsetHeight);
      });
      top = Math.ceil(top) + 2;
      panel.style.height = Math.round(top + low + (top - ICON) * 0.7) + 'px';
      var step = (W - 2 * pad - w) / (cols - 1);
      if (branching) step = Math.min(step, w + COL_GAP);
      var left = (W - w - step * (cols - 1)) / 2;
      nodes.forEach(function (n, i) {
        if (reset) n.moved = false;
        if (n.moved) {
          var r = room(n);
          place(n, EDGE + n.fx * (r.x - EDGE), ICON + n.fy * (r.y - ICON));
        } else {
          place(n, left + step * (branching ? n.col : i), top + dropOf(n, i));
        }
      });
      draw();
      if (open) positionTip(open);
    }

    /* ---- dragging ----
       Movable graph: mouse and pen, anywhere on a node. Stacked: any pointer, but
       only on the header, which the CSS gives touch-action:none. */

    var dragId = null, dragged = false;

    all.forEach(function (n) {
      var startX, startY, fromX, fromY;
      var head = n.el.querySelector('.node__head');
      n.card.addEventListener('pointerdown', function (e) {
        if (!dragging) dragged = false;
        if (dragging || e.button !== 0) return;
        if (live ? e.pointerType === 'touch' : !head.contains(e.target)) return;
        e.preventDefault();
        if (live) hide();            // stacked, closing a text would move the node away
        dragging = n;
        dragId = e.pointerId;
        startX = e.pageX; startY = e.pageY;
        fromX = live || n.sx || n.sy ? n.x : 0; fromY = live || n.sx || n.sy ? n.y : 0;
        all.forEach(function (o) { o.el.classList.toggle('node--front', o === n); });
        graph.classList.add('graph--dragging');
        n.card.setPointerCapture(e.pointerId);
      });
      n.card.addEventListener('pointermove', function (e) {
        if (dragging !== n || e.pointerId !== dragId) return;
        var dx = e.pageX - startX, dy = e.pageY - startY;
        if (Math.abs(dx) + Math.abs(dy) > 4) dragged = true;
        if (live) {
          n.moved = true;
          place(n, fromX + dx, fromY + dy);
          draw();
        } else {
          shift(n, fromX + dx, fromY + dy);
          n.sx = n.x / panel.clientWidth;
          n.sy = n.y;
          drawStacked();
        }
      });
      function drop(e) {
        if (dragging !== n || e.pointerId !== dragId) return;
        dragging = null;
        graph.classList.remove('graph--dragging');
      }
      n.card.addEventListener('pointerup', drop);
      n.card.addEventListener('pointercancel', drop);
      n.card.addEventListener('lostpointercapture', drop);
      // Without this, Chrome takes a quick drag for a flick and ignores the next tap.
      head.addEventListener('touchmove', function (e) {
        if (!live && dragging === n && e.cancelable) e.preventDefault();
      }, { passive: false });
    });

    graph.querySelector('.graph__reset').addEventListener('click', function () {
      hide();
      if (live) { layout(true); return; }
      all.forEach(function (n) { n.sx = n.sy = 0; n.el.style.transform = ''; });
      drawStacked();
    });

    /* ---- info ---- */

    function positionTip(n) {
      n.tip.style.left = n.tip.style.top = '';
      if (!live) { drawStacked(); return; }
      var iconTop = n.y + n.info.offsetTop, iconH = n.info.offsetHeight;
      var w = n.tip.offsetWidth, h = n.tip.offsetHeight;
      var x = clamp(n.x + n.info.offsetLeft - 12, EDGE, panel.clientWidth - w - EDGE);
      var y = iconTop - h - TIP_GAP;                       // above the icon if it fits
      if (y < EDGE) y = iconTop + iconH + TIP_GAP;         // otherwise below it
      y = clamp(y, EDGE, Math.max(EDGE, panel.clientHeight - h - EDGE));
      n.tip.style.left = (x - n.x) + 'px';
      n.tip.style.top = (y - n.y) + 'px';
    }

    function show(n) {
      clearTimeout(closeTimer);
      if (dragging || open === n) return;
      hide();
      open = n;
      n.tip.hidden = false;
      n.info.setAttribute('aria-expanded', 'true');
      n.el.classList.add('node--open');
      positionTip(n);
    }

    function hide() {
      clearTimeout(closeTimer);
      if (!open) return;
      open.tip.hidden = true;
      open.info.setAttribute('aria-expanded', 'false');
      open.el.classList.remove('node--open');
      open = null;
      if (!live) drawStacked();
    }

    // Stacked, the text pushes the page down, so closing it at once
    // would move the next button away from under a finger mid-tap.
    function hideSoon(n) {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () { if (open === n) hide(); }, 160);
    }

    all.forEach(function (n) {
      var wasOpen = false;                           // state when the press began
      [n.info, n.tip].forEach(function (el) {
        el.addEventListener('pointerenter', function (e) {
          if (e.pointerType !== 'touch' && (live || el === n.info)) show(n);
        });
        el.addEventListener('pointerleave', function (e) {
          if (e.pointerType === 'touch') return;
          hideSoon(n);                               // time to reach the text
        });
      });
      n.info.addEventListener('pointerdown', function (e) {
        wasOpen = e.pointerType === 'touch' && open === n;
      });
      n.info.addEventListener('focus', function () {
        if (n.info.matches(':focus-visible')) show(n);
      });
      n.info.addEventListener('blur', function () { hideSoon(n); });
      n.info.addEventListener('click', function () {  // a second tap closes it
        if (wasOpen) hide(); else show(n);
        wasOpen = false;
      });
    });
    function outside(e) {
      return open && !open.info.contains(e.target) && !open.tip.contains(e.target);
    }
    document.addEventListener('pointerdown', function (e) { if (live && outside(e)) hide(); });
    document.addEventListener('pointerup', function (e) { if (!live && !dragging && !dragged && outside(e)) hideSoon(open); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hide();
    });

    /* ---- switch between the movable graph and stacked nodes ---- */

    function mode() {
      hide();
      dragging = null;
      graph.classList.remove('graph--dragging');
      live = wide.matches;
      graph.classList.toggle('graph--live', live);
      graph.classList.toggle('graph--stack', !live);
      setWires(live ? links : stacked);
      all.forEach(function (n) { n.el.style.transform = ''; });
      if (live) { layout(false); return; }
      panel.style.height = '';
      nodes.forEach(function (n) { n.el.style.width = n.el.style.left = n.el.style.top = ''; });
      drawStacked();
    }
    if (wide.addEventListener) wide.addEventListener('change', mode); else wide.addListener(mode);
    window.addEventListener('resize', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    mode();
    if (window.ResizeObserver) {       // any other change in size, such as larger text
      var watch = new ResizeObserver(function () { if (!live) drawStacked(); });
      all.forEach(function (n) { watch.observe(n.el); });
      watch.observe(panel);
    }
  });
})();

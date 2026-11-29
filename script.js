// Luvnish Mahalwal · portfolio
// Small, plain JavaScript. The page still works if this file fails to load:
// videos keep their native controls and every link still jumps to its section.

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var root = document.documentElement;

  /* ---------- 1. Videos: a red PLAY badge starts each one ---------- */
  var cards = document.querySelectorAll('.vid');

  cards.forEach(function (card) {
    var video = card.querySelector('video');
    var badge = card.querySelector('.playbadge');
    // Hide the native controls until the video starts, so the badge doesn't sit on top of them.
    video.removeAttribute('controls');

    function start() {
      card.classList.add('started');
      video.controls = true;
      video.play();
      video.focus({ preventScroll: true });
    }
    badge.addEventListener('click', start);
    video.addEventListener('click', function () {
      if (!card.classList.contains('started')) start();
    });

    video.addEventListener('play', function () {
      // only one video plays at a time
      cards.forEach(function (other) {
        var v = other.querySelector('video');
        if (v !== video && !v.paused) v.pause();
      });
      updateDim();
    });
    video.addEventListener('pause', updateDim);
    video.addEventListener('ended', updateDim);
  });

  /* ---------- 2. The pinned timeline ---------- */
  var timeline = document.querySelector('.timeline');
  var bar = timeline.querySelector('.tl');
  var playhead = bar.querySelector('.ph');
  var barLinks = bar.querySelectorAll('a');
  var mTrack = timeline.querySelector('.m-track');
  var mFill = mTrack.querySelector('.m-fill');
  var mHead = mTrack.querySelector('.m-ph');
  var curNum = timeline.querySelector('.cur em');
  var curName = timeline.querySelector('.cur-name');
  var jumpBtn = timeline.querySelector('.jump');
  var menu = timeline.querySelector('.jump-menu');
  var menuLinks = menu.querySelectorAll('a');
  var sections = Array.prototype.map.call(barLinks, function (a) {
    return document.querySelector(a.getAttribute('href'));
  });
  var names = Array.prototype.map.call(menuLinks, function (a) {
    return a.textContent.replace(/^\d+\s*/, '');
  });
  var n = sections.length;

  // Where each section "starts" in scroll terms: when its top reaches 40% down the screen.
  function layout() {
    var vh = window.innerHeight;
    var max = Math.max(0, root.scrollHeight - vh);
    var starts = sections.map(function (sec, i) {
      return i === 0 ? 0 : Math.min(max, Math.max(0, sec.offsetTop - vh * 0.4));
    });
    return { starts: starts, max: max };
  }
  // Desktop bar: every section gets an equal block, so the playhead position (0 to 1)
  // depends on which section you're in and how far through it you are.
  function posFromScroll(y, L) {
    var i = 0;
    for (var k = 0; k < n; k++) { if (L.starts[k] <= y) i = k; }
    var a = L.starts[i];
    var b = i + 1 < n ? L.starts[i + 1] : L.max;
    var frac = b > a ? (y - a) / (b - a) : 1;
    return (i + Math.min(1, Math.max(0, frac))) / n;
  }
  // The reverse: a playhead position back to a scroll position.
  function scrollFromPos(p, L) {
    p = Math.min(1, Math.max(0, p));
    var q = p * n;
    var i = Math.min(n - 1, Math.floor(q));
    var a = L.starts[i];
    var b = i + 1 < n ? L.starts[i + 1] : L.max;
    return a + (q - i) * (b - a);
  }

  var drag = null;      // set while the pointer is held on the timeline
  var ticking = false;
  var lastActive = -1;

  // Position 0–1 to a pixel on the bar, measured from the real tiles,
  // so the playhead lines up exactly with each tile's edges (the 2px gaps included).
  function barX(p) {
    var q = Math.min(1, Math.max(0, p)) * n;
    var i = Math.min(n - 1, Math.floor(q));
    var tile = barLinks[i];
    return tile.offsetLeft + (q - i) * tile.offsetWidth;
  }
  function barPos(x) {
    for (var i = n - 1; i >= 0; i--) {
      var tile = barLinks[i];
      if (x >= tile.offsetLeft || i === 0) {
        var f = (x - tile.offsetLeft) / tile.offsetWidth;
        return (i + Math.min(1, Math.max(0, f))) / n;
      }
    }
    return 0;
  }
  function setBarHead(p) {
    playhead.style.transform = 'translateX(' + barX(p).toFixed(1) + 'px)';
    playhead.setAttribute('aria-valuenow', Math.round(p * 100));
  }
  function setPhoneHead(p) {
    // one shared value; CSS places both the red fill and the knob from it
    mTrack.style.setProperty('--p', p.toFixed(4));
    mHead.setAttribute('aria-valuenow', Math.round(p * 100));
  }

  function render() {
    ticking = false;
    var L = layout();
    var y = window.scrollY;
    var p = posFromScroll(y, L);
    var lin = L.max > 0 ? Math.min(1, y / L.max) : 0;

    // While you drag, the playhead follows your pointer instead, so they never fight.
    var dragging = drag && drag.active;
    if (!dragging || drag.mode !== 'bar') setBarHead(p);
    if (!dragging || drag.mode !== 'phone') setPhoneHead(lin);

    var active = Math.min(n - 1, Math.floor(p * n));
    if (active !== lastActive) {
      lastActive = active;
      curNum.textContent = String(active + 1).padStart(2, '0');
      curName.textContent = names[active];
      barLinks.forEach(function (a, k) { a.setAttribute('aria-current', k === active ? 'true' : 'false'); });
      menuLinks.forEach(function (a, k) { a.setAttribute('aria-current', k === active ? 'true' : 'false'); });
    }
  }
  function requestRender() {
    if (!ticking) { ticking = true; requestAnimationFrame(render); }
  }

  // Fade the timeline while a video plays; bring it back while you scroll or scrub.
  var scrollTimer;
  var scrolling = false;
  function updateDim() {
    var playing = Array.prototype.some.call(cards, function (c) { return !c.querySelector('video').paused; });
    timeline.classList.toggle('dim', playing && !scrolling && !(drag && drag.active));
  }
  window.addEventListener('scroll', function () {
    requestRender();
    scrolling = true;
    updateDim();
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { scrolling = false; updateDim(); }, 1200);
  }, { passive: true });
  window.addEventListener('resize', requestRender);
  window.addEventListener('load', requestRender);
  render();

  /* ---------- 3. Scrubbing: hold the playhead, or drag along the track ---------- */
  var scrubFrame = 0;
  var pendingY = 0;
  var swallowClick = false;

  function beginScrub(e) {
    drag.active = true;
    root.classList.add('scrubbing');
    root.style.scrollBehavior = 'auto'; // instant jumps, so scrubbing keeps up with the pointer
    drag.head.classList.add('held');
    timeline.classList.remove('dim');
    try { drag.track.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    scrubTo(e);
  }
  function scrubTo(e) {
    var r = drag.track.getBoundingClientRect();
    var L = layout();
    var p;
    if (drag.mode === 'bar') {
      // measure from inside the bar's border, the same box the tiles sit in
      p = barPos(e.clientX - r.left - drag.track.clientLeft);
      setBarHead(p);
      pendingY = scrollFromPos(p, L);
    } else {
      p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      setPhoneHead(p);
      pendingY = p * L.max;
    }
    if (!scrubFrame) {
      scrubFrame = requestAnimationFrame(function () {
        scrubFrame = 0;
        window.scrollTo(0, pendingY);
      });
    }
  }
  function endScrub() {
    if (!drag) return;
    if (drag.active) {
      swallowClick = drag.mode === 'bar'; // a drag that ends on a block shouldn't also jump
      drag.head.classList.remove('held');
      root.classList.remove('scrubbing');
      root.style.scrollBehavior = ''; // smooth scrolling is back for normal block clicks
      setTimeout(function () { swallowClick = false; }, 0);
    }
    drag = null;
    updateDim();
    requestRender();
  }
  function startPointer(mode, track, head) {
    return function (e) {
      if (e.button > 0) return;
      drag = { mode: mode, track: track, head: head, x: e.clientX, id: e.pointerId, active: false };
      // Grabbing the playhead (or the thin phone track) scrubs straight away.
      // Pressing a section block only scrubs once you move, so a plain click still jumps.
      if (e.target === head || mode === 'phone') { e.preventDefault(); beginScrub(e); }
    };
  }
  bar.addEventListener('pointerdown', startPointer('bar', bar, playhead));
  mTrack.addEventListener('pointerdown', startPointer('phone', mTrack, mHead));
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.active) {
      if (Math.abs(e.clientX - drag.x) > 5) beginScrub(e);
      return;
    }
    e.preventDefault();
    scrubTo(e);
  });
  window.addEventListener('pointerup', endScrub);
  window.addEventListener('pointercancel', endScrub);
  bar.addEventListener('click', function (e) {
    if (swallowClick) { e.preventDefault(); swallowClick = false; }
  });
  bar.addEventListener('dragstart', function (e) { e.preventDefault(); }); // links can't be dragged off

  // Keyboard: focus the playhead, then use the arrow keys, Page Up/Down, Home or End.
  function keyScrub(mode) {
    return function (e) {
      var L = layout();
      var y = window.scrollY;
      var p = mode === 'bar' ? posFromScroll(y, L) : (L.max ? y / L.max : 0);
      var steps = { ArrowRight: 0.02, ArrowUp: 0.02, ArrowLeft: -0.02, ArrowDown: -0.02, PageUp: -0.1, PageDown: 0.1 };
      if (e.key === 'Home') p = 0;
      else if (e.key === 'End') p = 1;
      else if (steps[e.key]) p += steps[e.key];
      else return;
      e.preventDefault();
      p = Math.min(1, Math.max(0, p));
      window.scrollTo({ top: mode === 'bar' ? scrollFromPos(p, L) : p * L.max, behavior: 'instant' });
    };
  }
  playhead.addEventListener('keydown', keyScrub('bar'));
  mHead.addEventListener('keydown', keyScrub('phone'));

  /* ---------- 4. Phone Jump menu ---------- */
  function closeMenu() {
    menu.hidden = true;
    jumpBtn.setAttribute('aria-expanded', 'false');
  }
  jumpBtn.addEventListener('click', function () {
    var open = menu.hidden;
    menu.hidden = !open;
    jumpBtn.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('a[aria-current="true"]').focus();
  });
  menuLinks.forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { closeMenu(); jumpBtn.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (!menu.hidden && !timeline.contains(e.target)) closeMenu();
  });

  /* ---------- 5. Copy email ---------- */
  var copyBtn = document.querySelector('.copy');
  var status = document.querySelector('.copied');
  copyBtn.addEventListener('click', function () {
    var email = copyBtn.dataset.email;
    function done(ok) {
      copyBtn.textContent = ok ? 'Copied!' : 'Copy email';
      status.textContent = ok ? 'Email address copied.' : 'Copy failed. The address is ' + email + '.';
      setTimeout(function () { copyBtn.textContent = 'Copy email'; status.textContent = ''; }, 1800);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(false); });
    } else {
      done(false);
    }
  });

  /* ---------- 6. Text fades in as it enters the screen and out as it leaves ---------- */
  // Skipped completely with reduced motion on: then all text simply stays visible.
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    var fadeSel = '.hero-name, .headline, .skills, .hero-top, .num, h2, .meta, .sub, .body, .tags, ' +
                  '.teaser, .showcase-side, .cloud, .tools-head, .chips, .email, .btns';
    var fadeIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle('vis', entry.isIntersecting);
      });
    // The 6% margins mean text only fades once it is right at the top or bottom edge,
    // so it is always fully visible across the middle of the screen where you read.
    }, { rootMargin: '-6% 0px -6% 0px', threshold: 0 });

    document.querySelectorAll('main section').forEach(function (section) {
      var order = 0;
      section.querySelectorAll(fadeSel).forEach(function (el) {
        if (el.parentElement.closest('.fade')) return; // its wrapper already fades
        el.classList.add('fade');
        // small stagger: number, then title, then body copy
        el.style.setProperty('--d', Math.min(order, 4) * 75 + 'ms');
        order++;
        fadeIO.observe(el);
      });
    });
  }

  /* ---------- 7. One-time pop-in reveals (video cards, artwork, sticker, starburst) ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target); // only once
        }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }
})();

/* Евгений Рябышев — интерактив: появление типографики, лёгкий параллакс,
   смена ракурса портрета (анфас ↔ затылок). Всё уважает prefers-reduced-motion. */
(function () {
  'use strict';

  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = reduceQuery.matches;

  /* ------------------------- появление типографики ------------------------ */
  var revealTargets = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var io = null;

  function showAll() {
    revealTargets.forEach(function (el) { el.classList.add('is-in'); });
  }

  if (reduce || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    revealTargets.forEach(function (el) { io.observe(el); });
  }

  /* --------------------- портрет: анфас ↔ затылок ------------------------- */
  var portrait = document.getElementById('portrait');
  var toggle = document.getElementById('portrait-toggle');
  var stateLabel = document.getElementById('portrait-state');

  var showingBack = false;
  var portraitTimer = null;
  var PORTRAIT_INTERVAL = 4000;

  function render() {
    if (!portrait) return;
    var swap = showingBack ? 1 : 0;
    portrait.style.setProperty('--swap', swap.toFixed(3));
    var back = swap > 0.5;
    var word = back ? 'затылок' : 'анфас';
    if (stateLabel && stateLabel.textContent !== word) stateLabel.textContent = word;
    if (toggle) toggle.setAttribute('aria-pressed', back ? 'true' : 'false');
  }

  function stopPortraitTimer() {
    if (portraitTimer !== null) {
      window.clearInterval(portraitTimer);
      portraitTimer = null;
    }
  }

  function startPortraitTimer() {
    stopPortraitTimer();
    if (!portrait || reduce || document.hidden) return;
    portraitTimer = window.setInterval(function () {
      showingBack = !showingBack;
      render();
    }, PORTRAIT_INTERVAL);
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      showingBack = !showingBack;
      render();
      startPortraitTimer();
    });
  }

  /* -------------------------- скролл: параллакс --------------------------- */
  var parallaxItems = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;

  function onFrame() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop;

    for (var i = 0; i < parallaxItems.length; i++) {
      var el = parallaxItems[i];
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.05;
      var rect = el.getBoundingClientRect();
      var offset = (rect.top - window.innerHeight * 0.5) * -speed;
      el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
    }
  }

  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onFrame); }
  }

  function bindScroll() {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onFrame();
  }

  function unbindScroll() {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    parallaxItems.forEach(function (el) { el.style.transform = ''; });
  }

  if (!reduce) {
    bindScroll();
    startPortraitTimer();
  } else {
    render();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopPortraitTimer();
    else startPortraitTimer();
  });

  /* если пользователь меняет системную настройку на ходу */
  function onPrefChange() {
    reduce = reduceQuery.matches;
    if (reduce) {
      showAll();
      unbindScroll();
      stopPortraitTimer();
      showingBack = false;
      render();
    } else {
      bindScroll();
      startPortraitTimer();
    }
  }
  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', onPrefChange);
  else if (reduceQuery.addListener) reduceQuery.addListener(onPrefChange);
})();

/* ==========================================================================
   IV PRODUCTION v3 — Dynamic Theme, Mode, Time-of-Day, Period & Shape Engine
   ========================================================================== */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'iv_theme_policy_v3';

  var DEFAULT_POLICY = {
    mode: 'auto',         // 'auto' | 'light' | 'dark' | 'oled' | 'studio' | 'ceremony'
    timeMode: 'auto',     // 'auto' | 'dawn' | 'morning' | 'afternoon' | 'sunset' | 'night'
    periodMode: 'auto',   // 'auto' | 'default' | 'ramadan' | 'eid' | 'national' | 'founding' | 'winter'
    shape: 'rounded',     // 'rounded' | 'sharp' | 'pill' | 'bevel'
    surface: 'soft',      // 'soft' | 'glass' | 'editorial' | 'gold-foil'
    density: 'cozy',      // 'cozy' | 'compact' | 'masonry-3'
    accentOverride: '',   // Optional hex e.g. '#e8c36a'
    // Programmable schedule rules (editable from Admin Panel -> saved once in iv_config/theme_policy)
    schedule: {
      dawnStart: 4,
      morningStart: 7,
      afternoonStart: 12,
      sunsetStart: 17,
      nightStart: 19,
      darkStart: 19,
      darkEnd: 6
    },
    // Date-range period rules (MM-DD)
    periodRules: [
      { id: 'founding', label: 'يوم التأسيس', from: '02-20', to: '02-24' },
      { id: 'national', label: 'اليوم الوطني', from: '09-20', to: '09-25' },
      { id: 'winter',   label: 'موسم الشتاء', from: '12-01', to: '02-15' }
    ]
  };

  function safeLoad() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return Object.assign({}, DEFAULT_POLICY, JSON.parse(raw));
    } catch (e) {}
    return Object.assign({}, DEFAULT_POLICY);
  }

  function safeSave(policy) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(policy)); } catch (e) {}
  }

  function resolveTimeBucket(hour, sched) {
    if (hour >= sched.dawnStart && hour < sched.morningStart) return 'dawn';
    if (hour >= sched.morningStart && hour < sched.afternoonStart) return 'morning';
    if (hour >= sched.afternoonStart && hour < sched.sunsetStart) return 'afternoon';
    if (hour >= sched.sunsetStart && hour < sched.nightStart) return 'sunset';
    return 'night';
  }

  function mmdd(d) {
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return m + '-' + day;
  }

  function inRange(cur, from, to) {
    if (from <= to) return cur >= from && cur <= to;
    return cur >= from || cur <= to; // wraps across New Year (e.g. 12-01..02-15)
  }

  function resolvePeriod(date, rules) {
    var cur = mmdd(date);
    for (var i = 0; i < (rules || []).length; i++) {
      if (inRange(cur, rules[i].from, rules[i].to)) return rules[i].id;
    }
    return 'default';
  }

  function resolveTheme(policy, now) {
    var hour = now.getHours();
    var s = policy.schedule || DEFAULT_POLICY.schedule;
    var activeTime = policy.timeMode === 'auto' ? resolveTimeBucket(hour, s) : policy.timeMode;
    var activePeriod = policy.periodMode === 'auto' ? resolvePeriod(now, policy.periodRules) : policy.periodMode;

    var activeTheme = policy.mode;
    if (activeTheme === 'auto') {
      var isNight = (s.darkStart > s.darkEnd)
        ? (hour >= s.darkStart || hour < s.darkEnd)
        : (hour >= s.darkStart && hour < s.darkEnd);
      activeTheme = isNight ? 'dark' : 'light';
    }

    return {
      theme: activeTheme,
      time: activeTime,
      period: activePeriod,
      shape: policy.shape || 'rounded',
      surface: policy.surface || 'soft',
      density: policy.density || 'cozy',
      accentOverride: policy.accentOverride || ''
    };
  }

  var _policy = safeLoad();
  var _timer = null;

  function apply(customDate) {
    var now = customDate instanceof Date ? customDate : new Date();
    var resolved = resolveTheme(_policy, now);
    var root = document.documentElement;
    root.setAttribute('data-theme', resolved.theme);
    root.setAttribute('data-time', resolved.time);
    root.setAttribute('data-period', resolved.period);
    root.setAttribute('data-shape', resolved.shape);
    root.setAttribute('data-surface', resolved.surface);
    root.setAttribute('data-density', resolved.density);

    if (resolved.accentOverride) {
      root.style.setProperty('--a', resolved.accentOverride);
      root.style.setProperty('--gold', resolved.accentOverride);
    } else {
      root.style.removeProperty('--a');
      root.style.removeProperty('--gold');
    }

    // Update <meta name="theme-color"> for iOS/Android status bar
    try {
      var bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta && bg) meta.setAttribute('content', bg);
    } catch (e) {}

    return resolved;
  }

  function update(patch) {
    _policy = Object.assign({}, _policy, patch || {});
    safeSave(_policy);
    return apply();
  }

  function startAutoTicker() {
    if (_timer) clearInterval(_timer);
    apply();
    _timer = setInterval(function () { apply(); }, 60 * 1000);
  }

  global.IVThemeEngine = {
    getPolicy: function () { return Object.assign({}, _policy); },
    update: update,
    apply: apply,
    start: startAutoTicker,
    reset: function () { _policy = Object.assign({}, DEFAULT_POLICY); safeSave(_policy); return apply(); }
  };
})(window);

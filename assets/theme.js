/**
 * Theme core: mobile nav / ranking tabs / cloud cost simulation / product gallery
 */
(function () {
  'use strict';

  var nf = new Intl.NumberFormat('ja-JP');
  function yen(n) {
    var v = Math.round(Number(n) || 0);
    return (v < 0 ? '-¥' : '¥') + nf.format(Math.abs(v));
  }

  /* ---------- Mobile navigation ---------- */
  function initNav(scope) {
    scope.querySelectorAll('[data-nav-toggle]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      var nav = document.getElementById(btn.getAttribute('aria-controls'));
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open));
        if (nav) nav.classList.toggle('is-open', !open);
      });
    });
  }

  /* ---------- Tabs (ranking) ---------- */
  function initTabs(scope) {
    scope.querySelectorAll('[data-tabs]').forEach(function (wrap) {
      if (wrap.dataset.bound) return;
      wrap.dataset.bound = '1';
      var tabs = Array.prototype.slice.call(wrap.querySelectorAll('[data-tab]'));

      function activate(tab, focus) {
        tabs.forEach(function (t) {
          var selected = t === tab;
          t.setAttribute('aria-selected', String(selected));
          t.tabIndex = selected ? 0 : -1;
          var panel = document.getElementById(t.getAttribute('aria-controls'));
          if (panel) panel.hidden = !selected;
        });
        if (focus) tab.focus();
      }

      tabs.forEach(function (tab, i) {
        tab.addEventListener('click', function () { activate(tab); });
        tab.addEventListener('keydown', function (e) {
          var next = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
          if (e.key === 'Home') next = tabs[0];
          if (e.key === 'End') next = tabs[tabs.length - 1];
          if (next) {
            e.preventDefault();
            activate(next, true);
          }
        });
      });

      // Theme editor: select block -> show its tab
      wrap.addEventListener('shopify:block:select', function (e) {
        var tab = e.target.closest('[data-tab]');
        if (tab) activate(tab);
      });
    });
  }

  /* ---------- Cloud GPU vs on-prem cost simulation ---------- */
  function initCostSim(scope) {
    scope.querySelectorAll('[data-cost-sim]').forEach(function (sim) {
      if (sim.dataset.bound) return;
      sim.dataset.bound = '1';
      var kwh = parseFloat(sim.dataset.kwh) || 31;
      var months = parseFloat(sim.dataset.months) || 24;
      var inputs = {
        hours: sim.querySelector('[data-sim-input="hours"]'),
        days: sim.querySelector('[data-sim-input="days"]')
      };

      function calc() {
        var hours = parseFloat(inputs.hours.value) || 0;
        var days = parseFloat(inputs.days.value) || 0;
        sim.querySelector('[data-sim-out="hours"]').textContent = hours;
        sim.querySelector('[data-sim-out="days"]').textContent = days;
        var runHours = hours * days * months;

        sim.querySelectorAll('[data-sim-row]').forEach(function (row) {
          var price = parseFloat(row.dataset.price) || 0;
          var watts = parseFloat(row.dataset.watts) || 0;
          var cloud = parseFloat(row.dataset.cloud) || 0;
          var onprem = price + (watts / 1000) * runHours * kwh;
          var cloudTotal = cloud * runHours;
          var diff = cloudTotal - onprem;
          var monthlyGain = cloud * hours * days - (watts / 1000) * hours * days * kwh;

          row.querySelector('[data-sim-cell="onprem"]').textContent = yen(onprem);
          row.querySelector('[data-sim-cell="cloud"]').textContent = yen(cloudTotal);
          var diffCell = row.querySelector('[data-sim-cell="diff"]');
          diffCell.textContent = diff > 0 ? '約' + yen(diff) + ' 削減' : 'クラウド有利';
          diffCell.classList.toggle('is-saving', diff > 0);
          diffCell.classList.toggle('is-loss', diff <= 0);
          row.querySelector('[data-sim-cell="breakeven"]').textContent =
            monthlyGain > 0 ? '約' + Math.ceil(price / monthlyGain) + 'ヶ月' : '—';
        });
      }

      if (inputs.hours && inputs.days) {
        inputs.hours.addEventListener('input', calc);
        inputs.days.addEventListener('input', calc);
        calc();
      }
    });
  }

  /* ---------- Product gallery ---------- */
  function initGallery(scope) {
    scope.querySelectorAll('[data-gallery]').forEach(function (gallery) {
      if (gallery.dataset.bound) return;
      gallery.dataset.bound = '1';
      var main = gallery.querySelector('[data-gallery-main]');
      gallery.querySelectorAll('[data-gallery-thumb]').forEach(function (thumb) {
        thumb.addEventListener('click', function () {
          if (!main) return;
          main.removeAttribute('srcset');
          main.src = thumb.dataset.galleryThumb;
          gallery.querySelectorAll('[data-gallery-thumb]').forEach(function (t) {
            t.classList.toggle('is-active', t === thumb);
          });
        });
      });
    });
  }

  function init(scope) {
    scope = scope || document;
    initNav(scope);
    initTabs(scope);
    initCostSim(scope);
    initGallery(scope);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }
  document.addEventListener('shopify:section:load', function (e) { init(e.target); });
})();

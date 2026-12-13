/**
 * 中小企業経営強化税制（A類型）節税シミュレーター
 * 即時償却（初年度 全額損金）と税額控除（10% / 7%、法人税額の20%上限）を比較
 */
(function () {
  'use strict';

  var nf = new Intl.NumberFormat('ja-JP');
  // 200%定率法の償却率（平成24年4月以後取得）
  var DB_RATE = { 4: 0.5, 5: 0.4 };

  function yen(n) {
    return '¥' + nf.format(Math.max(0, Math.round(n)));
  }

  function parseYen(str) {
    var n = parseInt(String(str || '').replace(/[^\d]/g, ''), 10);
    return isNaN(n) ? 0 : n;
  }

  function init(root) {
    if (root.dataset.bound) return;
    root.dataset.bound = '1';
    var get = function (k) { return root.querySelector('[data-tax-input="' + k + '"]'); };
    var out = function (k, v) {
      var el = root.querySelector('[data-tax-out="' + k + '"]');
      if (el) el.textContent = v;
    };
    var priceInput = get('price');
    var corpInput = get('corp');

    var params = new URLSearchParams(window.location.search);
    if (params.get('price')) priceInput.value = parseYen(params.get('price'));

    function formatField(input) {
      var n = parseYen(input.value);
      input.value = n ? nf.format(n) : '';
    }

    function calc() {
      var price = parseYen(priceInput.value);
      var rate = parseFloat(get('rate').value) / 100;
      var checked = root.querySelector('[data-tax-input="credit"]:checked');
      var creditRate = (checked ? parseFloat(checked.value) : 10) / 100;
      var corp = parseYen(corpInput.value);
      var life = parseInt(get('life').value, 10);

      out('rate-label', (rate * 100).toFixed(1).replace(/\.0$/, ''));

      var normalDep = price * (DB_RATE[life] || 0.5);
      var immediateTax = price * rate;
      var normalTax = normalDep * rate;
      var creditRaw = price * creditRate;
      var cap = corp > 0 ? corp * 0.2 : Infinity;
      var credit = Math.min(creditRaw, cap);
      var creditTotal = credit + normalTax; // 税額控除を選んでも通常償却は可能

      out('immediate', yen(immediateTax));
      out('immediate-diff', '+' + yen(immediateTax - normalTax));
      out('credit', yen(credit));
      out('credit-note', creditRaw > cap
        ? '上限（法人税額の20%）により ' + yen(creditRaw - cap) + ' は翌年度へ繰越し'
        : '取得価額 ' + yen(price) + ' × 控除率 ' + Math.round(creditRate * 100) + '%');

      out('t-imm-dep', yen(price));
      out('t-cr-dep', yen(normalDep));
      out('t-norm-dep', yen(normalDep));
      out('t-imm-tax', yen(immediateTax));
      out('t-cr-tax', yen(creditTotal) + '（控除' + yen(credit) + '＋償却' + yen(normalTax) + '）');
      out('t-norm-tax', yen(normalTax));

      var reco = price <= 0 ? '' : (
        immediateTax >= creditTotal
          ? '初年度の節税額は「即時償却」が ' + yen(immediateTax - creditTotal) + ' 大きくなります。導入初年度の資金繰りを重視する場合に有利です。'
          : '初年度の節税額は「税額控除」が ' + yen(creditTotal - immediateTax) + ' 大きくなります。税額そのものが減るため、トータルの減税額を重視する場合に有利です。'
      ) + (price > 0 ? ' 通常の減価償却（初年度 ' + yen(normalTax) + '）と比べると、即時償却で初年度 ' + yen(immediateTax - normalTax) + ' 多く節税できます。' : '');
      out('reco', reco);
    }

    root.addEventListener('input', calc);
    root.addEventListener('change', calc);
    [priceInput, corpInput].forEach(function (input) {
      input.addEventListener('blur', function () { formatField(input); });
    });
    root.querySelectorAll('[data-tax-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        priceInput.value = nf.format(parseYen(btn.dataset.taxPreset));
        calc();
      });
    });

    formatField(priceInput);
    calc();
  }

  function initAll(scope) {
    (scope || document).querySelectorAll('[data-tax-sim]').forEach(init);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); });
  } else {
    initAll();
  }
  document.addEventListener('shopify:section:load', function (e) { initAll(e.target); });
})();

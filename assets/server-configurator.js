/**
 * Server Configurator
 * - 選択中の構成から 税抜/税込 合計・概算消費電力・型番 をリアルタイム再計算
 * - アドオン商品バリアント連動でカート投入
 * Vanilla JS / no dependencies
 */
(function () {
  'use strict';

  var yenFormatter = new Intl.NumberFormat('ja-JP');

  function yen(n) {
    var v = Math.round(Number(n) || 0);
    return (v < 0 ? '-¥' : '¥') + yenFormatter.format(Math.abs(v));
  }

  function num(v, fallback) {
    var n = parseFloat(v);
    return isNaN(n) ? (fallback || 0) : n;
  }

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  function ServerConfigurator(form) {
    this.form = form;
    this.root = form.closest('[data-section-id]') || document;
    this.basePrice = num(form.dataset.basePrice);
    this.baseWatts = num(form.dataset.baseWatts);
    this.taxRate = num(form.dataset.taxRate, 10);
    this.variantId = form.dataset.variantId;
    this.baseModel = form.dataset.model || '';
    this.psuWarning = num(form.dataset.psuWarning, 1500);
    this.state = null;
    this.bind();
    this.update();
  }

  ServerConfigurator.prototype.bind = function () {
    var self = this;

    this.form.addEventListener('change', function (e) {
      if (e.target.matches('[data-cfg-variant]')) {
        var opt = e.target.options[e.target.selectedIndex];
        self.variantId = opt.value;
        self.basePrice = num(opt.dataset.price);
        if (opt.dataset.sku) self.baseModel = opt.dataset.sku;
      }
      self.update();
    });

    this.form.addEventListener('input', function (e) {
      if (e.target.matches('[data-cfg-qty-input], [data-cfg-units]')) self.update();
    });

    this.form.addEventListener('submit', function (e) {
      e.preventDefault();
    });

    this.form.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-step]');
      if (!btn) return;
      var input = btn.parentElement.querySelector('input[type="number"]');
      if (!input) return;
      var min = num(input.min, 0);
      var max = num(input.max, 99);
      input.value = clamp(num(input.value, min) + num(btn.dataset.step), min, max);
      self.update();
    });

    this.root.querySelectorAll('[data-quote-mail]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        window.location.href = self.buildMailto(link.dataset.mailTo, link.dataset.mailSubject);
      });
    });

    this.root.querySelectorAll('[data-cfg-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.addToCart(btn);
      });
    });
  };

  ServerConfigurator.prototype.readGroups = function () {
    var groups = [];
    this.form.querySelectorAll('[data-cfg-group]').forEach(function (fs) {
      var opt = fs.querySelector('input[type="radio"]:checked');
      if (!opt) {
        var select = fs.querySelector('[data-cfg-select]');
        if (select) opt = select.options[select.selectedIndex];
      }
      if (!opt) return;
      groups.push({
        key: fs.dataset.key,
        group: fs.dataset.label,
        label: opt.dataset.label,
        price: num(opt.dataset.price),
        watts: num(opt.dataset.watts),
        code: opt.dataset.code || '',
        variantId: opt.dataset.variant || '',
        ask: opt.dataset.ask === 'true'
      });
    });
    return groups;
  };

  ServerConfigurator.prototype.update = function () {
    var self = this;
    var groups = this.readGroups();
    var selectedCodes = groups.map(function (g) { return g.code; }).join(' ');
    var multipliers = {};
    var qtyLines = [];

    this.form.querySelectorAll('[data-cfg-qty]').forEach(function (el) {
      var input = el.querySelector('[data-cfg-qty-input]');
      var cond = el.dataset.visibleIf;
      var visible = !cond || selectedCodes.indexOf(cond) !== -1;
      el.hidden = !visible;
      var min = num(input.min, 0);
      var max = num(input.max, 99);
      var value = clamp(Math.round(num(input.value, min)), min, max);
      if (String(value) !== input.value && document.activeElement !== input) input.value = value;

      if (el.dataset.mode === 'multiply') {
        multipliers[el.dataset.target] = visible ? value : 1;
      } else if (visible && value > 0) {
        qtyLines.push({
          key: el.dataset.key,
          group: el.dataset.label,
          label: el.dataset.label + ' ' + value + (el.dataset.unit || ''),
          unitPrice: num(el.dataset.unitPrice),
          qty: value,
          amount: num(el.dataset.unitPrice) * value,
          watts: num(el.dataset.unitWatts) * value,
          code: '',
          variantId: el.dataset.unitVariant || ''
        });
      }
    });

    var lines = [{
      key: 'base',
      group: 'ベースモデル',
      label: '本体（筐体・マザーボード・電源ユニット・標準構成）',
      unitPrice: this.basePrice,
      qty: 1,
      amount: this.basePrice,
      watts: this.baseWatts,
      code: this.baseModel,
      variantId: ''
    }];

    groups.forEach(function (g) {
      var mult = multipliers[g.key] || 1;
      lines.push({
        key: g.key,
        group: g.group,
        label: g.label + (mult > 1 ? ' ×' + mult : ''),
        unitPrice: g.price,
        qty: mult,
        amount: g.price * mult,
        watts: g.watts * mult,
        code: g.code + (mult > 1 && g.code ? 'x' + mult : ''),
        variantId: g.variantId,
        ask: g.ask
      });
    });

    lines = lines.concat(qtyLines);

    var unitsInput = this.form.querySelector('[data-cfg-units]');
    var units = unitsInput ? clamp(Math.round(num(unitsInput.value, 1)), 1, 99) : 1;

    var unitPrice = 0;
    var watts = 0;
    var unpriced = 0;
    var hasAsk = false;
    lines.forEach(function (l) {
      unitPrice += l.amount;
      watts += l.watts;
      if (l.ask) hasAsk = true;
      if (l.key !== 'base' && l.amount !== 0 && !l.variantId) unpriced += l.amount;
    });

    var subtotal = unitPrice * units;
    var tax = Math.floor(subtotal * this.taxRate / 100);
    var codes = lines.slice(1).map(function (l) { return l.code; }).filter(Boolean);
    var model = [this.baseModel].concat(codes).filter(Boolean).join('-');
    var psu = Math.ceil((watts * 1.25) / 100) * 100;

    this.state = {
      variantId: this.variantId,
      model: model,
      lines: lines,
      units: units,
      unitPrice: unitPrice,
      subtotal: subtotal,
      tax: tax,
      total: subtotal + tax,
      taxRate: this.taxRate,
      watts: Math.round(watts),
      psu: psu,
      unpricedDiff: unpriced,
      hasAsk: hasAsk
    };

    this.render();
    this.form.dispatchEvent(new CustomEvent('cfg:change', { bubbles: true, detail: self.state }));
  };

  ServerConfigurator.prototype.setOut = function (name, value) {
    this.root.querySelectorAll('[data-cfg-out="' + name + '"]').forEach(function (el) {
      el.textContent = value;
    });
  };

  ServerConfigurator.prototype.render = function () {
    var s = this.state;
    this.setOut('subtotal', yen(s.subtotal));
    this.setOut('tax', yen(s.tax));
    this.setOut('total', yen(s.total));
    this.setOut('unit', yen(s.unitPrice));
    this.setOut('watts', yenFormatter.format(s.watts));
    this.setOut('psu', yenFormatter.format(s.psu));
    this.setOut('model', s.model);

    var bar = this.root.querySelector('[data-cfg-out="watts-bar"]');
    if (bar) {
      var pct = clamp((s.watts / 3000) * 100, 3, 100);
      bar.style.width = pct + '%';
      bar.classList.toggle('is-high', s.watts > this.psuWarning);
    }
    var warn = this.root.querySelector('[data-cfg-out="power-warn"]');
    if (warn) warn.hidden = s.watts <= this.psuWarning;

    var hint = this.root.querySelector('[data-cfg-volume-hint]');
    if (hint) hint.hidden = s.units < 3;
  };

  ServerConfigurator.prototype.buildMailto = function (to, subject) {
    var s = this.state;
    var lines = [
      'お見積りを依頼します。',
      '',
      '■ 型番：' + s.model,
      '■ 台数：' + s.units + '台'
    ];
    s.lines.slice(1).forEach(function (l) {
      lines.push('■ ' + l.group + '：' + l.label);
    });
    lines.push('■ 概算消費電力：約' + s.watts + 'W／台');
    lines.push('■ 商品ページ：' + window.location.href.split('?')[0]);
    lines.push('', '御社名：', 'ご担当者名：', 'ご希望納期：', '税制（A類型）の利用予定：有／無', 'その他ご要望：');
    return 'mailto:' + to + '?subject=' + encodeURIComponent(subject || 'お見積り依頼') + '&body=' + encodeURIComponent(lines.join('\n'));
  };

  ServerConfigurator.prototype.getState = function () {
    return this.state;
  };

  ServerConfigurator.prototype.buildCartItems = function () {
    var s = this.state;
    var ref = 'CFG-' + Date.now().toString(36).toUpperCase();
    var props = { '型番': s.model };
    s.lines.slice(1).forEach(function (l) {
      var key = l.group;
      if (props[key]) key = key + '（' + l.key + '）';
      props[key] = l.label + (l.ask ? '（別途お見積り）' : '');
    });
    props['概算消費電力'] = s.watts + 'W';
    if (s.unpricedDiff !== 0) {
      props['構成差額（税抜・1台）'] = yen(s.unpricedDiff) + '（ご注文確認時に確定・ご請求）';
    }
    props._cfg_ref = ref;

    var items = [{ id: Number(s.variantId), quantity: s.units, properties: props }];
    s.lines.slice(1).forEach(function (l) {
      if (!l.variantId || !/^\d+$/.test(l.variantId)) return;
      items.push({
        id: Number(l.variantId),
        quantity: Math.max(1, l.qty) * s.units,
        properties: { _cfg_ref: ref, '構成型番': s.model }
      });
    });
    return items;
  };

  ServerConfigurator.prototype.addToCart = function (btn) {
    var self = this;
    var errorEl = this.root.querySelector('[data-cfg-error]');
    if (errorEl) errorEl.hidden = true;
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-loading');
    }
    var root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';

    return fetch(root + 'cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items: self.buildCartItems() })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data.description || data.message || 'カートに追加できませんでした');
          return data;
        });
      })
      .then(function () {
        window.location.href = root + 'cart';
      })
      .catch(function (err) {
        if (errorEl) {
          errorEl.textContent = err.message + '。時間をおいて再度お試しいただくか、メールでお問い合わせください。';
          errorEl.hidden = false;
        }
        if (btn) {
          btn.disabled = false;
          btn.classList.remove('is-loading');
        }
      });
  };

  function init(scope) {
    (scope || document).querySelectorAll('form[data-cfg]').forEach(function (form) {
      if (!form.serverConfigurator) form.serverConfigurator = new ServerConfigurator(form);
    });
  }

  window.ServerConfigurator = ServerConfigurator;
  window.ServerFormat = { yen: yen };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }
  document.addEventListener('shopify:section:load', function (e) { init(e.target); });
})();

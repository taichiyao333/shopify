/**
 * Quote Generator - ワンクリック見積書（社内稟議用）
 * - 現在の構成・型番・金額・納期目安・有効期限から御見積書をブラウザ上で生成
 * - 宛名（御社名）入力をリアルタイム反映
 * - window.print() + 印刷専用CSSで 印刷 / PDF保存
 * 入力内容はサーバーへ送信しない（localStorage にのみ保存）
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'serverEc.quoteRecipient';
  var nf = new Intl.NumberFormat('ja-JP');

  function yen(n) {
    var v = Math.round(Number(n) || 0);
    return (v < 0 ? '-¥' : '¥') + nf.format(Math.abs(v));
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function nl2br(str) {
    return esc(str).replace(/\r?\n/g, '<br>');
  }

  function formatDate(d) {
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function quoteNumber(prefix, d) {
    var rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return (prefix || 'QT') + '-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + rand;
  }

  function loadRecipient() {
    try {
      return JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function saveRecipient(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      /* storage unavailable (private mode etc.) */
    }
  }

  function getPrintRoot() {
    var root = document.getElementById('QuotePrintRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'QuotePrintRoot';
      root.className = 'quote-print-root';
      root.setAttribute('aria-hidden', 'true');
      document.body.appendChild(root);
    }
    return root;
  }

  function QuoteGenerator(section) {
    this.section = section;
    this.modal = section.querySelector('[data-quote-modal]');
    this.preview = section.querySelector('[data-quote-preview]');
    this.form = section.querySelector('form[data-cfg]');
    var cfgEl = section.querySelector('script[data-quote-config]');
    try {
      this.config = cfgEl ? JSON.parse(cfgEl.textContent) : {};
    } catch (e) {
      this.config = {};
    }
    this.recipient = loadRecipient();
    this.meta = null;
    this.lastFocus = null;
    this.bind();
  }

  QuoteGenerator.prototype.configurator = function () {
    if (this.form && !this.form.serverConfigurator && window.ServerConfigurator) {
      this.form.serverConfigurator = new window.ServerConfigurator(this.form);
    }
    return this.form ? this.form.serverConfigurator : null;
  };

  QuoteGenerator.prototype.bind = function () {
    var self = this;

    this.section.querySelectorAll('[data-quote-open]').forEach(function (btn) {
      btn.addEventListener('click', function () { self.open(btn); });
    });

    if (!this.modal) return;

    this.modal.querySelectorAll('[data-quote-close]').forEach(function (btn) {
      btn.addEventListener('click', function () { self.close(); });
    });

    this.modal.querySelectorAll('[data-quote-input]').forEach(function (input) {
      var key = input.dataset.quoteInput;
      if (self.recipient[key]) input.value = self.recipient[key];
      input.addEventListener('input', function () {
        self.recipient[key] = input.value.trim();
        saveRecipient(self.recipient);
        self.render();
      });
    });

    var form = this.modal.querySelector('[data-quote-form]');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); self.print(); });

    var printBtn = this.modal.querySelector('[data-quote-print]');
    if (printBtn) printBtn.addEventListener('click', function () { self.print(); });

    var cartBtn = this.modal.querySelector('[data-quote-cart]');
    if (cartBtn) {
      cartBtn.addEventListener('click', function () {
        var c = self.configurator();
        if (c) c.addToCart(cartBtn);
      });
    }

    this.modal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        self.close();
        return;
      }
      if (e.key === 'Tab') self.trapFocus(e);
    });

    if (this.form) {
      this.form.addEventListener('cfg:change', function () {
        if (!self.modal.hidden) self.render();
      });
    }
  };

  QuoteGenerator.prototype.trapFocus = function (e) {
    var focusables = this.modal.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  QuoteGenerator.prototype.open = function (trigger) {
    if (!this.modal) return;
    var now = new Date();
    var valid = new Date(now.getTime());
    valid.setDate(valid.getDate() + (Number(this.config.validDays) || 14));
    this.meta = { number: quoteNumber(this.config.prefix, now), issued: now, valid: valid };
    this.lastFocus = trigger || document.activeElement;
    this.render();
    this.modal.hidden = false;
    document.documentElement.classList.add('is-modal-open');
    var firstInput = this.modal.querySelector('[data-quote-input]');
    if (firstInput) firstInput.focus();
  };

  QuoteGenerator.prototype.close = function () {
    if (!this.modal) return;
    this.modal.hidden = true;
    document.documentElement.classList.remove('is-modal-open');
    if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
  };

  QuoteGenerator.prototype.buildHTML = function () {
    var c = this.configurator();
    var s = c ? c.getState() : null;
    if (!s) return '<p>構成情報を読み込めませんでした。ページを再読み込みしてください。</p>';

    var cfg = this.config;
    var r = this.recipient;
    var m = this.meta;
    var units = s.units;

    var rows = s.lines.map(function (l, i) {
      var qty = (l.key === 'base' ? 1 : Math.max(1, l.qty)) * units;
      var unitPrice = l.key === 'base' ? l.unitPrice : (l.qty > 0 ? l.amount / Math.max(1, l.qty) : l.amount);
      var amount = l.amount * units;
      return '<tr>' +
        '<td class="qdoc__c">' + (i + 1) + '</td>' +
        '<td><span class="qdoc__group">' + esc(l.group) + '</span>' + esc(l.label) + '</td>' +
        '<td class="qdoc__code">' + esc(l.code || '—') + '</td>' +
        '<td class="qdoc__r">' + nf.format(qty) + '</td>' +
        '<td class="qdoc__r">' + (l.ask ? '別途見積' : (unitPrice === 0 && l.key !== 'base' ? '標準' : yen(unitPrice))) + '</td>' +
        '<td class="qdoc__r">' + (l.ask ? '別途見積' : yen(amount)) + '</td>' +
        '</tr>';
    }).join('');

    var company = r.company ? esc(r.company) : '<span class="qdoc__blank">　</span>';
    var personLine = [r.dept, r.person ? r.person + ' 様' : ''].filter(Boolean).map(esc).join('　');

    var stamp = cfg.stampUrl
      ? '<img class="qdoc__stamp" src="' + esc(cfg.stampUrl) + '" alt="社印" width="72" height="72">'
      : '<span class="qdoc__stamp qdoc__stamp--box">印</span>';

    var diffNote = s.unpricedDiff !== 0
      ? '<li>一部オプションの構成差額（1台あたり ' + yen(s.unpricedDiff) + '）は本見積金額に含まれており、ご注文確認時に確定いたします。</li>'
      : '';
    if (s.hasAsk) {
      diffNote += '<li>「別途見積」の項目（オンサイト保守等）は設置場所・条件を伺ったうえで別途お見積りいたします。</li>';
    }

    return '' +
      '<article class="qdoc" lang="ja">' +
        '<header class="qdoc__head">' +
          '<h1 class="qdoc__title">御 見 積 書</h1>' +
          '<table class="qdoc__meta"><tbody>' +
            '<tr><th>見積番号</th><td>' + esc(m.number) + '</td></tr>' +
            '<tr><th>発行日</th><td>' + formatDate(m.issued) + '</td></tr>' +
            '<tr><th>有効期限</th><td>' + formatDate(m.valid) + '</td></tr>' +
          '</tbody></table>' +
        '</header>' +
        '<div class="qdoc__parties">' +
          '<div class="qdoc__to">' +
            '<p class="qdoc__company">' + company + ' <span>御中</span></p>' +
            (personLine ? '<p class="qdoc__person">' + personLine + '</p>' : '') +
            '<p class="qdoc__lead">下記の通り御見積申し上げます。ご査収のほどよろしくお願い申し上げます。</p>' +
            '<table class="qdoc__summary"><tbody>' +
              '<tr><th>件名</th><td>' + esc(cfg.productTitle) + '（' + nf.format(units) + '台）</td></tr>' +
              '<tr class="qdoc__amount"><th>御見積金額</th><td>' + yen(s.total) + '<small>（税込）</small></td></tr>' +
              '<tr><th>納期目安</th><td>' + esc(cfg.leadTime) + '</td></tr>' +
              '<tr><th>有効期限</th><td>' + formatDate(m.valid) + '（発行日より' + esc(cfg.validDays) + '日間）</td></tr>' +
            '</tbody></table>' +
          '</div>' +
          '<div class="qdoc__from">' +
            '<p class="qdoc__seller">' + esc(cfg.sellerName) + '</p>' +
            '<p>' + esc(cfg.sellerPostal) + '<br>' + nl2br(cfg.sellerAddress) + '</p>' +
            '<p>' + [cfg.sellerTel ? 'TEL ' + esc(cfg.sellerTel) : '', cfg.sellerEmail ? esc(cfg.sellerEmail) : ''].filter(Boolean).join('<br>') + '</p>' +
            (cfg.invoiceNumber ? '<p>登録番号：' + esc(cfg.invoiceNumber) + '</p>' : '') +
            stamp +
          '</div>' +
        '</div>' +
        '<table class="qdoc__items">' +
          '<thead><tr><th class="qdoc__c">No.</th><th>品名・仕様</th><th>型番/コード</th><th class="qdoc__r">数量</th><th class="qdoc__r">単価（税抜）</th><th class="qdoc__r">金額（税抜）</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
        '<div class="qdoc__bottom">' +
          '<div class="qdoc__notes">' +
            '<p class="qdoc__notes-title">構成情報</p>' +
            '<ul>' +
              '<li>構成型番：' + esc(s.model) + '</li>' +
              '<li>概算消費電力：約' + nf.format(s.watts) + 'W／台（推奨電源容量 ' + nf.format(s.psu) + 'W）</li>' +
              '<li>保守：' + esc(cfg.maintenance) + '</li>' +
              '<li>出荷前エージングテスト（OCCT / MemTest86 等）実施・証明書同梱</li>' +
              diffNote +
            '</ul>' +
          '</div>' +
          '<table class="qdoc__totals"><tbody>' +
            '<tr><th>小計（税抜）</th><td>' + yen(s.subtotal) + '</td></tr>' +
            '<tr><th>消費税（' + esc(s.taxRate) + '%）</th><td>' + yen(s.tax) + '</td></tr>' +
            '<tr class="qdoc__grand"><th>合計（税込）</th><td>' + yen(s.total) + '</td></tr>' +
            '<tr class="qdoc__taxline"><th>' + esc(s.taxRate) + '%対象</th><td>' + yen(s.subtotal) + '（消費税 ' + yen(s.tax) + '）</td></tr>' +
          '</tbody></table>' +
        '</div>' +
        '<div class="qdoc__remarks">' +
          '<p class="qdoc__notes-title">備考</p>' +
          '<p>' + nl2br(cfg.remarks) + '</p>' +
          '<p class="qdoc__url">構成ページ：' + esc(cfg.productUrl) + '</p>' +
        '</div>' +
      '</article>';
  };

  QuoteGenerator.prototype.render = function () {
    if (!this.preview || !this.meta) return;
    this.preview.innerHTML = this.buildHTML();
  };

  QuoteGenerator.prototype.print = function () {
    if (!this.meta) return;
    this.render();
    var root = getPrintRoot();
    root.innerHTML = this.preview.innerHTML;
    var html = document.documentElement;
    var originalTitle = document.title;
    var company = (this.recipient.company || '').replace(/[\\/:*?"<>|]/g, '');
    document.title = '御見積書_' + (company ? company + '_' : '') + this.meta.number;
    html.classList.add('is-quote-printing');

    var cleanup = function () {
      html.classList.remove('is-quote-printing');
      document.title = originalTitle;
      root.innerHTML = '';
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    // Fallback only for browsers without the afterprint event
    if (!('onafterprint' in window)) {
      window.setTimeout(function () {
        if (html.classList.contains('is-quote-printing')) cleanup();
      }, 1000);
    }
  };

  function init(scope) {
    (scope || document).querySelectorAll('[data-section-id]').forEach(function (section) {
      if (section.querySelector('[data-quote-modal]') && !section.quoteGenerator) {
        section.quoteGenerator = new QuoteGenerator(section);
      }
    });
  }

  window.QuoteGenerator = QuoteGenerator;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }
  document.addEventListener('shopify:section:load', function (e) { init(e.target); });
})();

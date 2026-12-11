/* 센터에서 상담 받은 부대 확인하기 - 검색과 부대별 목록 */
(function () {
  var D = window.UNIT_DATA, U = window.UnitNormalize;
  if (!D || !U) return;

  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return n.toLocaleString('ko-KR'); };
  // 부대별 인원은 추정치로 표시합니다: 신청서 집계 × 1.5 (반올림)
  var EST = 1.5;
  var est = function (n) { return fmt(Math.round(n * EST)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var squash = function (s) { return String(s).replace(/\s+/g, '').replace(/제(?=\d)/g, '').replace(/기동|기계화|보병/g, ''); };

  // ---------- 공개 목록 (사단·여단) ----------
  var flat = [];   // 검색용: {br, corps, div, n, brig?}
  D.tree.forEach(function (b) {
    b[2].forEach(function (c) {
      c[1].forEach(function (d) {
        flat.push({ br: b[0], corps: c[0], div: d[0], n: d[1] });
        d[2].forEach(function (g) { flat.push({ br: b[0], corps: c[0], div: d[0], brig: g[0], n: g[1] }); });
      });
    });
  });

  var tabs = $('unit-tabs'), list = $('unit-list'), current = D.tree[0] && D.tree[0][0];

  function renderTabs() {
    tabs.innerHTML = D.tree.map(function (b) {
      return '<button type="button" role="tab" class="unit-tab' + (b[0] === current ? ' active' : '') +
        '" aria-selected="' + (b[0] === current) + '" data-br="' + esc(b[0]) + '">' + esc(b[0]) +
        ' <span class="unit-tab-count">' + est(b[1]) + '</span></button>';
    }).join('');
  }

  function renderList() {
    var b = D.tree.filter(function (x) { return x[0] === current; })[0];
    if (!b) { list.innerHTML = ''; return; }
    list.innerHTML = b[2].map(function (c) {
      var head = c[0] ? c[0] : (current === '육군' ? '군단 미표기' : '');
      return '<div class="unit-corps">' + (head ? '<h3 class="unit-corps-title">' + esc(head) + '</h3>' : '') +
        '<div class="unit-div-grid">' + c[1].map(function (d) {
          var brig = d[2].length
            ? '<ul class="unit-brig">' + d[2].map(function (g) {
                return '<li><span>' + esc(g[0]) + '</span><span class="unit-n">' + est(g[1]) + '명</span></li>';
              }).join('') + '</ul>'
            : '';
          return '<details class="unit-div"' + (d[2].length ? '' : ' data-empty') + '>' +
            '<summary><span class="unit-div-name">' + esc(d[0]) + '</span><span class="unit-n">' + est(d[1]) + '명</span></summary>' +
            brig + '</details>';
        }).join('') + '</div></div>';
    }).join('');
  }

  tabs.addEventListener('click', function (e) {
    var t = e.target.closest('.unit-tab');
    if (!t) return;
    current = t.getAttribute('data-br');
    renderTabs(); renderList();
  });
  renderTabs(); renderList();

  // ---------- 검색 (사단·여단까지만) ----------
  var form = $('unit-search-form'), input = $('unit-search-input'), result = $('unit-result');

  function search(q) {
    q = q.trim();
    if (!q) { result.hidden = true; return; }
    var p = U.parse(q), lv = p.lv, want = [];
    if (lv[2]) want.push({ f: 'div', v: squash(lv[2]) });
    if (lv[0] && !lv[2]) want.push({ f: 'div', v: squash(lv[0]) });
    if (lv[3]) want.push({ f: 'brig', v: squash(lv[3]) });
    var plain = !want.length ? squash(q) : null;
    var pub = flat.filter(function (x) {
      if (p.br && x.br !== p.br) return false;
      if (plain) return squash(x.brig || x.div).indexOf(plain) >= 0;
      return want.every(function (w) {
        if (w.f === 'div') return squash(x.div) === w.v;
        return x.brig && squash(x.brig) === w.v;
      }) && (!lv[3] || x.brig);
    }).sort(function (a, b) { return b.n - a.n; }).slice(0, 12);

    var html = '';
    if (pub.length) {
      html += '<ul class="unit-pub">' + pub.map(function (x) {
        return '<li><span>' + esc([x.br, x.corps, x.div, x.brig].filter(Boolean).join(' ')) + '</span>' +
          '<span class="unit-n">' + est(x.n) + '명</span></li>';
      }).join('') + '</ul>';
      if (lv[4] || lv[5]) html += '<p class="unit-tip">대대·중대 단위는 보안상 제공하지 않아 상위 사단·여단 결과를 보여드려요.</p>';
      if (!p.br) html += '<p class="unit-tip">해병대·해군·공군이라면 \'해병대 1사단\'처럼 군종을 앞에 붙여 검색해 주세요.</p>';
    } else {
      html = '<div class="unit-miss"><p class="unit-hit-title">아직 확인된 상담 이력이 없어요</p>' +
        '<p class="unit-hit-desc">부대명 표기가 다를 수 있어요. 사단·여단 이름으로 다시 검색해 보시거나, 카카오톡으로 편하게 문의해 주세요.</p></div>';
    }
    result.innerHTML = html;
    result.hidden = false;

    if (typeof gtag === 'function') gtag('event', 'unit_search', { event_category: 'engagement' });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); search(input.value); });
  Array.prototype.forEach.call(document.querySelectorAll('.unit-example'), function (b) {
    b.addEventListener('click', function () { input.value = b.textContent; search(b.textContent); });
  });
})();

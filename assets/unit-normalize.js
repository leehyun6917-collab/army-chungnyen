/* 부대명 정규화: 자유 입력된 소속(예: "육군 제 5보병사단 36여단 2대대")을 단계별로 나눕니다.
   사이트 검색과 데이터 생성 스크립트가 같은 규칙을 쓰도록 브라우저·Node 양쪽에서 동작합니다. */
(function (root) {
  var BRANCHES = ['육군', '해군', '공군', '해병대'];
  var ALIAS = [
    [/수도기계화보병사단|수도기계화사단|수기사단|수기사/g, ' 수도기계화사단 '],
    [/지상작전사령부|지작사/g, ' 지상작전사령부 '],
    [/제\s*(?=\d)/g, ''],
    [/보병(?=사단|여단|대대|연대)/g, ''],
    [/기계화보병(?=대대|여단|사단)/g, '기계화'],
    [/기보(?=대대|여단|사단)/g, '기계화'],
    [/해병(?!대)/g, '해병대']
  ];
  var SUF = '(사령부|본부|군단|사단|비행단|함대|여단|전단|연대|단|대대|중대|포대|소대|분대|대|창|부대)';

  function norm(s) {
    s = String(s || '').replace(/[()\[\]·,./]/g, ' ');
    ALIAS.forEach(function (a) { s = s.replace(a[0], a[1]); });
    s = s.replace(new RegExp(SUF + '(?=\\d)', 'g'), '$1 ');       // 39사단119여단 → 39사단 119여단
    s = s.replace(/(육군|해군|공군|해병대)(?=\S)/g, '$1 ');
    return s.replace(/\s+/g, ' ').trim();
  }

  // 0 사령부, 1 군단, 2 사단·비행단·함대·창, 3 여단·연대·단, 4 대대, 5 중대·포대, 9 그 이하(무시)
  function level(t) {
    if (/(소대|분대|반|팀|과|실|병|계)$/.test(t)) return 9;
    if (/(중대|포대)$/.test(t)) return 5;
    if (/대대$/.test(t)) return 4;
    if (/군단$/.test(t)) return 1;
    if (/(사단|비행단|함대|탄약창|정비창|보급창|훈련소|사관학교|학교|병원)$/.test(t)) return 2;
    if (/사령부$/.test(t)) return 0;
    if (/(여단|연대|전단|단|교육대|대|부대|본부)$/.test(t)) return 3;
    return null;
  }

  // 같은 부대의 다른 표기를 하나로: "11기동사단"=“11사단”, "108기계화대대"=“108대대”, "1포대"=“1중대”
  function canon(t, L) {
    if (L >= 4) {
      var m = t.match(/^(\d+)/);
      if (m) return m[1] + (L === 4 ? '대대' : '중대');
      return t.replace(/포대$/, '중대');
    }
    return t.replace(/기동|기계화|보병/g, '');
  }

  function parse(raw) {
    var n = norm(raw), toks = n.split(' '), br = null, lv = {};
    toks.forEach(function (t) {
      if (BRANCHES.indexOf(t) >= 0) { if (!br) br = t; return; }
      var L = level(t);
      if (L === null || L === 9) return;
      if (!(L in lv)) lv[L] = t;
    });
    if (br === '해병대' && lv[0] === '사령부') lv[0] = '해병대사령부';
    return { br: br, lv: lv };
  }

  var api = { BRANCHES: BRANCHES, norm: norm, level: level, canon: canon, parse: parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.UnitNormalize = api;
})(this);

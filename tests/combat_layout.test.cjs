'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {checkCombat} = require('../tools/combat_fit_smoke.cjs');
const {loadChecker} = require('../tools/combat_layout.cjs');
const toolkit = process.env.AGENT_TOOLKIT_DIR;
const checker = toolkit ? loadChecker(toolkit) : null;

function fixture() {
  const viewport = {width:1280, height:720};
  const elements = [];
  function region(id, top, height = 30) {
    const rect = {left:0, top, right:900, bottom:top + height, width:900, height};
    const style = {display:'block', visibility:'visible', opacity:'1'};
    elements.push({id, rect, style, inBattle:id !== 'topbar',
      scrollWidth:900, clientWidth:900, scrollHeight:height, clientHeight:height});
    return {rect, visible:true, overflow:false};
  }
  return {
    label:'test', viewport, snapshot:{viewport, elements},
    topbar:region('topbar', 0), table:region('table', 32, 600),
    header:region('header', 32), guide:region('guide', 100),
    controls:region('controls', 140), hint:{...region('hint', 180), fontSize:12},
    cards:[], forecastCards:[], feedItems:[], overflow:[],
    lifeBars:[0,1].map(i => ({
      ...region('gauge' + i, 32), label:'bar' + i, points:'5/10', pointsSize:18,
      labelSize:10, track:{width:120, height:10}, fill:{width:60}, fillRatio:0.5,
    })),
  };
}

test('le bandeau et chaque jauge exigent séparément 2 px de dégagement', () => {
  for (const id of ['header', 'gauge0', 'gauge1']) {
    for (const gap of [0, 1, 2]) {
      const m = fixture();
      const {rect} = m.snapshot.elements.find(e => e.id === id);
      rect.top = m.topbar.rect.bottom + gap;
      rect.bottom = rect.top + rect.height;
      const native = checkCombat(m);
      assert.equal(native.length, gap < 2 ? 1 : 0, id + ' gap ' + gap);
      if (gap < 2) assert.match(native[0], id === 'header' ? /bandeau de combat masqué/ : /jauge sous la barre/);
      if (checker) {
        assert.equal(checker(m.snapshot).ok, true);
        assert.deepEqual(checkCombat(m, checker), native);
      }
    }
  }
});

test('accès manquant explicite', () => {
  assert.throws(() => loadChecker(__filename));
});

test('parité des verdicts sur les contrôles communs', {skip:!checker}, () => {
  const cases = [
    [null, () => {}],
    ['overflow', m => { m.table.overflow = true; m.snapshot.elements[1].scrollHeight += 3; }],
    ['not-visible', m => { m.guide.visible = false; m.snapshot.elements[3].style.opacity = '0'; }],
    ['vertical-overlap', m => { m.guide.rect.top = 59; m.guide.rect.bottom = 89; }],
    [null, m => { m.guide.rect.top = 60; m.guide.rect.bottom = 90; }],
    ['intersection', m => { m.hint.rect.top = 169; m.hint.rect.bottom = 199; }],
    ['viewport-overflow', m => { m.table.rect.left = -2.01; m.table.rect.right -= 2.01; m.overflow.push('table'); }],
    [null, m => { m.table.rect.left = -2; m.table.rect.right -= 2; }],
  ];
  for (const [kind, mutate] of cases) {
    const m = fixture();
    mutate(m);
    const report = checker(m.snapshot);
    assert.deepEqual(report.failures.map(f => f.kind), kind ? [kind] : []);
    assert.equal(report.ok, checkCombat(m).length === 0);
    assert.equal(checkCombat(m, checker).length, kind ? 2 : 0);
  }
  const m = fixture();
  m.snapshot.elements.push(m.snapshot.elements[0]);
  assert.throws(() => checkCombat(m, checker), TypeError);
});

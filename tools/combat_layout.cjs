'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const REVISION = '523e0e49f1f8b31658f267d4bbf9733318e4a02c';

function loadChecker(toolkit) {
  function blob(file) {
    return execFileSync('git', ['--no-replace-objects', '-C', toolkit, 'cat-file',
      'blob', REVISION + ':' + file], {
      encoding:'utf8', stdio:['ignore', 'pipe', 'pipe'],
      env:{...process.env, GIT_ALLOW_PROTOCOL:'', GIT_NO_LAZY_FETCH:'1'},
    });
  }
  const catalog = JSON.parse(blob('catalog/capabilities.json'));
  const entry = catalog.capabilities.find(item => item.id === 'web-layout-snapshot-qa');
  if (entry?.status !== 'available' || entry.entrypoints.length !== 1) {
    throw new Error('Contrôle de placement indisponible dans le catalogue épinglé.');
  }
  const [file] = entry.entrypoints;
  const local = path.resolve(toolkit, file);
  if (fs.readFileSync(local, 'utf8').replace(/\r\n/g, '\n') !== blob(file)) {
    throw new Error('Module différent de la révision ' + REVISION);
  }
  const {audit} = require(local);
  return snapshot => audit(snapshot, profile(snapshot));
}

// The native validator still owns the minimum gap below the top bar, including both gauges.
function profile({elements}) {
  const present = new Set(elements.map(element => element.id));
  const order = ['header', 'forecast', 'lane', 'enemy', 'player', 'guide', 'feed', 'controls', 'hint'];
  return {
    required:['table', 'topbar', 'header'],
    requiredVisible:['guide', 'hint'],
    overflowChecks:['table', 'guide', 'hint'].filter(id => present.has(id)),
    viewportChecks:elements.filter(element => element.inBattle).map(element => element.id),
    disjointPairs:[['piles', 'resources'], ['controls', 'hint']].filter(pair => pair.every(id => present.has(id))),
    verticalOrder:order.filter(id => present.has(id)),
    tolerance:2,
  };
}

module.exports = {loadChecker, profile};

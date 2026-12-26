// Exécuter avec node scripts/test.js. Aucun appel réseau.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '../public', file),'utf8');
const src = read('app.js').split('function render(){')[0];
const {calc, defaults, scenario, goalMet} = vm.runInNewContext(src + '\n({calc,defaults,scenario,goalMet})');
const c = {...defaults, goal:30, cut:15, fees:10, tax:20, vat:0, rate:11.08, budget:400};
const sample = {fr:160.32,shipping:0,ma:2919,seen:'2026-12-26',state:'À étudier'};
const mic = calc(sample,c);
assert.equal(mic.noDuty.toFixed(2), '53.61');
assert.equal(mic.net.toFixed(2), '33.61');
assert.equal(mic.target, 163.93);
assert.equal(mic.freeTarget, 183.93);
const changed = calc({...sample, shipping:5}, {...c, vat:8.6, tax:0});
assert.equal(changed.net, changed.noDuty);
assert.equal(changed.net.toFixed(2),'40.01');
assert.equal(changed.target,changed.freeTarget);
assert.equal(calc({...sample,validUntil:'2000-01-01'},c).state,'Ancien');
assert.equal(scenario(200,1500,c).target,400);
assert(goalMet(30,c) && !goalMet(29.99,c));
const db = JSON.parse(read('market.json'));
for (const p of db.products) {
  const x = calc(p, c);
  assert(Math.abs(x.noDuty - x.net - c.tax) < 1e-8);
  assert(x.target <= x.freeTarget && x.freeTarget <= c.budget);
  if (x.target>0) assert(goalMet(scenario(x.target,x.sale,c).net,c));
  if (x.freeTarget>0) assert(goalMet(scenario(x.freeTarget,x.sale,c).noDuty,c));
}
console.log('Calculs vérifiés pour',db.products.length,'produits.');

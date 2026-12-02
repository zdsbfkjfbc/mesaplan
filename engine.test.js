import {test} from 'node:test';import assert from 'node:assert/strict';import {calculate,generate,recipes,cost} from './engine.js';test('stock offsets purchases',()=>{assert.equal(calculate([0],2,{frango:300},{}).find(x=>x.name==='frango').packs,0)});test('package rounding',()=>{assert.equal(calculate([0],2,{},{}).find(x=>x.name==='frango').cents,2000)});test('restrictions and count',()=>{const c={days:2,meals:2,people:2,budget:500,time:40,exclude:'frango'};const p=generate(c,{},{});assert.equal(p.ids.length,4);assert.ok(p.ids.every(i=>!recipes[i].items.frango));assert.ok(cost(p.ids,2,{},{})<=50000)});test('impossible exclusions',()=>assert.equal(generate({days:1,meals:1,people:1,budget:10,time:60,exclude:'sal'}, {},{}),null));
test('diet, ingredient spelling, oven and cooking time constrain the whole candidate pool', () => {
  const plan = generate({people: 2.5, days: 3, meals: 2, budget: 250, time: 45, exclude: 'oleo', diet: 'vegan', oven: 'no'}, {}, {});
  assert.equal(plan, null, 'all recipes use óleo');
  const vegan = generate({people: 2.5, days: 3, meals: 2, budget: 250, time: 45, exclude: '', diet: 'vegan', oven: 'no'}, {}, {});
  assert.equal(vegan.ids.length, 6);
  assert.ok(vegan.allowed.every(id => [4, 14].includes(id)));
  const noOven = generate({people: 2, days: 2, meals: 1, budget: 250, time: 45, exclude: '', oven: 'no'}, {}, {});
  assert.ok(!noOven.allowed.includes(7) && !noOven.allowed.includes(12));
  assert.ok(!noOven.allowed.includes(19));
});

test('a protein target and simple preparation also constrain substitutes', () => {
  const plan = generate({people: 2, days: 2, meals: 1, budget: 250, time: 60, protein: '40', skill: 'easy'}, {}, {});
  assert.ok(plan.allowed.length > 0);
  assert.ok(plan.allowed.every(id => [0, 8].includes(id)));
  assert.equal(generate({people: 2, days: 2, meals: 1, budget: 250, time: 60, protein: '40', diet: 'vegan'}, {}, {}), null);
});

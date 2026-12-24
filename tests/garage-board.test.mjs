import test from 'node:test';
import assert from 'node:assert/strict';
import { adjust, estimate, bays, stages, pounds } from '../assets/js/garage.js';
import { read } from './helpers.mjs';

test('demo uses half hours, adds the part once and can put it back', () => {
  const job = bays[0];
  assert.equal(pounds(estimate(job)), '£82.50');
  const fitted = adjust(job, 'fit');
  assert.equal(estimate(fitted), 12450);
  assert.equal(estimate(adjust(fitted, 'fit')), estimate(job));
  assert.equal(estimate(adjust(fitted, 'minus')), 9700);
  assert.equal(job.fitted, undefined);
});
test('bounds and final job state hold under repeated clicks', () => {
  let job = bays[0];
  for (let i = 0; i < 23; i++) job = adjust(adjust(job, 'advance'), 'plus');
  assert.equal(job.units, 16);
  assert.equal(job.step, stages.length - 1);
  for (let i = 0; i < 23; i++) job = adjust(job, 'minus');
  assert.equal(job.units, 1);
});
test('the demo is labelled, keyboard accessible, local and resettable', () => {
  const html = read('garages/index.html');
  assert.match(html, /Interactive demo · Fictional jobs/);
  assert.match(html, /Reset demo/);
  assert.equal((html.match(/<button type="button" data-bay=/g) ?? []).length, 3);
  assert.doesNotMatch(read('assets/js/garage.js'), /fetch\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|document\.cookie|innerHTML/);
});

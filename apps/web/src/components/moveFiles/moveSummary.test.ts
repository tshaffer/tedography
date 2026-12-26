import assert from 'node:assert/strict';
import { it } from 'node:test';
import type { MoveFilesItem } from '@tedography/domain';
import { joinFolder, movingLine, stayingGroups } from './moveSummary';

const item = (status: MoveFilesItem['status'], files = ['a.jpg'], added = false): MoveFilesItem => ({ assetId: 'a', filename: 'a.jpg', from: 'Old', status, message: '', files, added });

it('says how many photos move, and what goes with them', () => {
  assert.equal(movingLine([item('ready'), item('slide')], 'ready'), '1 photo will move.');
  assert.equal(movingLine([item('ready', ['a.jpg', 'a.NEF'])], 'ready'), '1 photo will move, with 1 other file belonging to it.');
  assert.equal(movingLine([item('moved'), item('moved', ['b.jpg', 'b.NEF', 'b.MOV'], true)], 'moved'), "2 photos moved, including 1 edited copy or original you didn't select, with 2 other files belonging to them.");
});

it('groups the photos that stay by reason, problems first', () => {
  const groups = stayingGroups([item('alreadyThere'), item('ready'), item('nameTaken'), item('nameTaken')]);
  assert.deepEqual(groups.map((g) => [g.heading, g.items.length]), [['2 have names that are already taken there', 2], ['1 already in this folder', 1]]);
});

it('joins a new folder to the current one', () => {
  assert.equal(joinFolder('', ' PNW '), 'PNW');
  assert.equal(joinFolder('Trips/2024', 'PNW'), 'Trips/2024/PNW');
});

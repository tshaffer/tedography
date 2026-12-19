import assert from 'node:assert/strict';
import { test } from 'node:test';
import { frameCaptionDate } from './frameCaption.js';

test('writes the date out, and leaves out missing, unreadable and wrong dates', () => {
  assert.equal(frameCaptionDate({ captureDateTime: '2019-06-04T14:00:00' }), 'June 4, 2019');
  assert.equal(frameCaptionDate({ captureDateTime: null }), undefined);
  assert.equal(frameCaptionDate({ captureDateTime: 'unknown' }), undefined);
  assert.equal(
    frameCaptionDate({ captureDateTime: '2019-06-04T14:00:00', captureDateTimeMarkedWrong: true }),
    undefined
  );
});

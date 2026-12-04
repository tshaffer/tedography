import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MediaType } from '@tedography/domain';
import { buildDisplayFilePlan } from './displayFilePlanning.js';
import { getMediaSupport } from './supportedMedia.js';

describe('getMediaSupport', () => {
  it('recognizes RAW formats as photos, in any case', () => {
    for (const name of ['DSC02587.ARW', 'dsc02587.arw', 'IMG_1.NEF', 'IMG_2.dng']) {
      const support = getMediaSupport(name);
      assert.equal(support.isSupportedMedia, true, name);
      assert.equal(support.mediaType, MediaType.Photo, name);
    }
    assert.equal(getMediaSupport('DSC02587.ARW').extension, '.arw');
  });

  it('still rejects RAW formats it has no support for', () => {
    for (const name of ['IMG_1.CR2', 'IMG_1.RAF', 'clip.mov']) {
      assert.equal(getMediaSupport(name).isSupportedMedia, false, name);
    }
  });
});

describe('buildDisplayFilePlan', () => {
  const base = { originalStorageRootId: 'root', originalArchivePath: 'Slides/DSC02587.ARW', originalContentHash: 'a'.repeat(64) };

  it('gives ARW a derived display JPEG, like NEF and DNG', () => {
    for (const format of ['arw', 'ARW', 'nef', 'dng']) {
      const plan = buildDisplayFilePlan({ ...base, originalFileFormat: format });
      assert.equal(plan.requiresDerivedDisplayFile, true, format);
      assert.equal(plan.displayStorageType, 'derived-root', format);
      assert.equal(plan.displayFileFormat, 'jpg', format);
      assert.equal(plan.displayArchivePath, null, format);
      assert.ok(plan.displayDerivedPath, format);
    }
  });

  it('serves JPEGs as-is', () => {
    const plan = buildDisplayFilePlan({ ...base, originalArchivePath: 'Slides/DSC02587.JPG', originalFileFormat: 'jpg' });
    assert.equal(plan.requiresDerivedDisplayFile, false);
    assert.equal(plan.displayArchivePath, 'Slides/DSC02587.JPG');
  });
});

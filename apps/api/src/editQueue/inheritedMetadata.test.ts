import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  resolveEditedAssetMetadata,
  type EditedFileMetadata,
  type EditSourceAsset
} from './inheritedMetadata.js';

// The Sony scanner's clock: what every edited copy of a slide carries in EXIF.
const SCANNER_CLOCK = new Date('2026-03-19T10:15:00Z');

function editedFile(extra: Partial<EditedFileMetadata> = {}): EditedFileMetadata {
  return {
    captureDateTime: SCANNER_CLOCK,
    captureDateTimeTag: 'DateTimeOriginal',
    cameraMake: 'SONY',
    cameraModel: 'ILCE-7RM4',
    locationLabel: null,
    locationLatitude: null,
    locationLongitude: null,
    city: null,
    state: null,
    country: null,
    ...extra
  };
}

function source(extra: Partial<EditSourceAsset> = {}): EditSourceAsset {
  return {
    captureDateTime: null,
    captureDateTimeSource: 'none',
    captureDateTimeMarkedWrong: null,
    cameraRole: null,
    displaySource: null,
    locationLabel: null,
    locationLatitude: null,
    locationLongitude: null,
    city: null,
    state: null,
    country: null,
    locationSource: 'none',
    placeName: null,
    locationDisplayMode: null,
    customLocationLabel: null,
    ...extra
  };
}

describe('Edit Queue: capture date of an edited slide', () => {
  it('keeps an unknown slide date unknown instead of taking the scanner clock', () => {
    const slide = source({ cameraRole: 'scanner', displaySource: 'supplied', captureDateTimeMarkedWrong: true });
    const result = resolveEditedAssetMetadata(slide, editedFile());
    assert.equal(result.captureDateTime, null);
    assert.equal(result.captureDateTimeSource, 'none');
    assert.equal(result.captureDateTimeMarkedWrong, true);
  });

  it('keeps a manually corrected slide date', () => {
    const slide = source({
      cameraRole: 'scanner',
      displaySource: 'supplied',
      captureDateTime: '1978-07-04T00:00:00.000Z',
      captureDateTimeSource: 'manual'
    });
    const result = resolveEditedAssetMetadata(slide, editedFile());
    assert.equal(result.captureDateTime?.toISOString(), '1978-07-04T00:00:00.000Z');
    assert.equal(result.captureDateTimeSource, 'manual');
  });

  it('distrusts the scanner clock even if only cameraRole marks the source', () => {
    const result = resolveEditedAssetMetadata(source({ cameraRole: 'scanner' }), editedFile());
    assert.equal(result.captureDateTime, null);
  });

  it('keeps a manual date on an ordinary photo', () => {
    const photo = source({ captureDateTime: '2019-05-01T12:00:00.000Z', captureDateTimeSource: 'manual' });
    const result = resolveEditedAssetMetadata(photo, editedFile({ captureDateTime: new Date('2019-04-30T08:00:00Z') }));
    assert.equal(result.captureDateTime?.toISOString(), '2019-05-01T12:00:00.000Z');
    assert.equal(result.captureDateTimeSource, 'manual');
  });

  // DCP_0675: no date in the original file, so the finished JPEG had only Photoshop's own.
  for (const [what, extra] of [
    ['a creation date', { captureDateTimeTag: 'CreateDate', cameraMake: null, cameraModel: null }],
    ['a creation date in a file that names a camera', { captureDateTimeTag: 'CreateDate' }],
    ['a modification date', { captureDateTimeTag: 'ModifyDate' }]
  ] as Array<[string, Partial<EditedFileMetadata>]>) {
    it(`keeps the original's date when the edited file has only ${what}`, () => {
      const photo = source({ captureDateTime: '1999-11-26T08:55:02.000Z', captureDateTimeSource: 'changed-after-import' });
      const result = resolveEditedAssetMetadata(photo, editedFile({ captureDateTime: new Date('2026-12-26T21:03:31Z'), ...extra }));
      assert.equal(result.captureDateTime?.toISOString(), '1999-11-26T08:55:02.000Z');
      assert.equal(result.captureDateTimeSource, 'changed-after-import');
    });
  }

  it('still takes a date fixed in Lightroom (DateTimeOriginal)', () => {
    const photo = source({ captureDateTime: '1999-11-26T08:55:02.000Z', captureDateTimeSource: 'exif-original' });
    const result = resolveEditedAssetMetadata(photo, editedFile({ captureDateTime: new Date('1998-11-26T08:55:02Z') }));
    assert.equal(result.captureDateTime?.toISOString(), '1998-11-26T08:55:02.000Z');
  });

  it('keeps a date the user marked wrong, and the flag', () => {
    const photo = source({
      captureDateTime: '2010-01-01T00:00:00.000Z',
      captureDateTimeSource: 'exif-original',
      captureDateTimeMarkedWrong: true
    });
    const result = resolveEditedAssetMetadata(photo, editedFile());
    assert.equal(result.captureDateTime?.toISOString(), '2010-01-01T00:00:00.000Z');
    assert.equal(result.captureDateTimeMarkedWrong, true);
  });
});

describe('Edit Queue: ordinary photos keep the existing behavior', () => {
  it("uses the edited file's EXIF date when the source date came from EXIF", () => {
    const photo = source({ captureDateTime: '2019-05-01T12:00:00.000Z', captureDateTimeSource: 'exif-original' });
    const lightroomFix = new Date('2019-05-01T13:00:00Z');
    const result = resolveEditedAssetMetadata(photo, editedFile({ captureDateTime: lightroomFix }));
    assert.equal(result.captureDateTime?.toISOString(), lightroomFix.toISOString());
    assert.equal(result.captureDateTimeSource, 'exif-original');
    assert.equal(result.captureDateTimeMarkedWrong, undefined);
  });

  it('falls back to the source date and provenance when the edited file has none', () => {
    const photo = source({ captureDateTime: '2019-05-01T12:00:00.000Z', captureDateTimeSource: 'exif-weak' });
    const result = resolveEditedAssetMetadata(photo, editedFile({ captureDateTime: null, captureDateTimeTag: null }));
    assert.equal(result.captureDateTime?.toISOString(), '2019-05-01T12:00:00.000Z');
    assert.equal(result.captureDateTimeSource, 'exif-weak');
  });

  it("uses the edited file's GPS, falling back to the source's", () => {
    const photo = source({ locationLatitude: 1, locationLongitude: 2, city: 'Old', locationSource: 'exif' });
    const withGps = resolveEditedAssetMetadata(
      photo,
      editedFile({ locationLatitude: 10, locationLongitude: 20, city: 'New' })
    );
    assert.deepEqual([withGps.locationLatitude, withGps.locationLongitude, withGps.city], [10, 20, 'New']);
    assert.equal(withGps.locationSource, undefined);

    const withoutGps = resolveEditedAssetMetadata(photo, editedFile());
    assert.deepEqual([withoutGps.locationLatitude, withoutGps.locationLongitude, withoutGps.city], [1, 2, 'Old']);
  });
});

describe('Edit Queue: established locations', () => {
  it('keeps a manual location whole, including how it is displayed', () => {
    const photo = source({
      locationLatitude: 36.4,
      locationLongitude: -121.9,
      locationLabel: 'Garrapata State Park',
      placeName: 'Garrapata State Park',
      city: 'Carmel',
      state: 'California',
      country: 'United States',
      locationSource: 'manual',
      locationDisplayMode: 'placeNameAndCity'
    });
    const result = resolveEditedAssetMetadata(photo, editedFile({ locationLatitude: 0, locationLongitude: 0, city: 'Elsewhere' }));
    assert.equal(result.locationLatitude, 36.4);
    assert.equal(result.city, 'Carmel');
    assert.equal(result.placeName, 'Garrapata State Park');
    assert.equal(result.locationSource, 'manual');
    assert.equal(result.locationDisplayMode, 'placeNameAndCity');
  });

  it('keeps a location inherited from a sibling', () => {
    const photo = source({ locationLatitude: 5, locationLongitude: 6, city: 'Sibling', locationSource: 'inherited' });
    const result = resolveEditedAssetMetadata(photo, editedFile({ locationLatitude: 7, locationLongitude: 8 }));
    assert.deepEqual([result.locationLatitude, result.city, result.locationSource], [5, 'Sibling', 'inherited']);
  });

  it('never takes a location from an edited slide', () => {
    const slide = source({ cameraRole: 'scanner' });
    const result = resolveEditedAssetMetadata(slide, editedFile({ locationLatitude: 7, locationLongitude: 8 }));
    assert.equal(result.locationLatitude, null);
    assert.equal(result.locationSource, 'none');
  });
});

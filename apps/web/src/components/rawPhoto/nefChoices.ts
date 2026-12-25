import type { NefProposal } from '@tedography/domain';

export interface NefChoice {
  selected: boolean;
  assetId: string;
}
export type NefChoices = Record<string, NefChoice>;

/** Sure matches start ticked; anything to check starts unticked. */
export function initialChoices(proposals: NefProposal[]): NefChoices {
  return Object.fromEntries(
    proposals.map((p) => [p.nefPath, { selected: p.confidence === 'sure', assetId: p.candidates[0]?.assetId ?? '' }])
  );
}

export function selectedPairs(proposals: NefProposal[], choices: NefChoices): Array<{ nefPath: string; assetId: string }> {
  return proposals.flatMap((p) => {
    const choice = choices[p.nefPath];
    return choice?.selected && choice.assetId ? [{ nefPath: p.nefPath, assetId: choice.assetId }] : [];
  });
}

/** Photos chosen for more than one RAW file: only one can be attached. */
export function doublyChosen(pairs: Array<{ assetId: string }>): Set<string> {
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const { assetId } of pairs) (seen.has(assetId) ? twice : seen).add(assetId);
  return twice;
}

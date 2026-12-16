// The seven resin identification codes the app knows, with the facts shown after a scan.
// Every number here comes from the source named next to it (data/sources.ts); tests/content.test.ts checks them.
import type { SourceKey } from './sources';

export type ResinCode = 'PET' | 'HDPE' | 'PVC' | 'LDPE' | 'PP' | 'PS' | 'Other';
export const RESIN_CODES: ResinCode[] = ['PET', 'HDPE', 'PVC', 'LDPE', 'PP', 'PS', 'Other'];

// WARM v16, Exhibit 5-3 (MTCO2E per short ton). "sourceReduction" is the emission avoided by not making new
// material; "recycling" is the net emission of recycling (negative = saving). One short ton = 0.90718 tonnes.
export const SHORT_TON_IN_TONNES = 0.90718474;
export const WARM: Record<Exclude<ResinCode, 'Other'>, { sourceReduction: number; recycling: number | null; landfilling: number }> = {
  PET: { sourceReduction: -2.17, recycling: -1.04, landfilling: 0.02 },
  HDPE: { sourceReduction: -1.42, recycling: -0.76, landfilling: 0.02 },
  PVC: { sourceReduction: -1.93, recycling: null, landfilling: 0.02 },
  LDPE: { sourceReduction: -1.80, recycling: null, landfilling: 0.02 },
  PP: { sourceReduction: -1.52, recycling: -0.79, landfilling: 0.02 },
  PS: { sourceReduction: -2.50, recycling: null, landfilling: 0.02 },
};

/** kg CO2e emitted to make 1 kg of new resin, from WARM's source-reduction factor. */
export const productionKgCo2ePerKg = (code: Exclude<ResinCode, 'Other'>) => -WARM[code].sourceReduction / SHORT_TON_IN_TONNES;

/** kg CO2e saved per kg recycled instead of landfilled (WARM); null where WARM has no recycling pathway. */
export function recyclingSavingKgPerKg(code: ResinCode): number | null {
  if (code === 'Other') return null;
  const w = WARM[code];
  return w.recycling === null ? null : (w.landfilling - w.recycling) / SHORT_TON_IN_TONNES;
}

// Typical single items, with a published weight.
export const TYPICAL_ITEM: Partial<Record<ResinCode, { item: string; grams: number; source: SourceKey }>> = {
  PET: { item: '500 ml water bottle', grams: 9.25, source: 'ibwa' },
  HDPE: { item: 'single-use carrier bag', grams: 8.12, source: 'eaBags' },
  PP: { item: '670 ml takeaway container', grams: 31.5, source: 'unepTakeaway' },
};

/**
 * CO2e saved (kg) by recycling one typical item of this resin instead of landfilling it:
 * published item weight x WARM recycling saving. 0 when there is no published weight or WARM recycling factor.
 */
export function co2SavedPerItemKg(code: ResinCode): number {
  const item = TYPICAL_ITEM[code];
  const saving = recyclingSavingKgPerKg(code);
  return item && saving !== null ? (item.grams / 1000) * saving : 0;
}

export interface Resin {
  code: ResinCode;
  number: number;           // resin identification code 1-7
  name: string;
  icon: string;
  examples: string;
  recyclability: string;
  decompositionTime: string;
  sources: SourceKey[];
}

const fmt = (n: number) => n.toFixed(1);

export const RESINS: Record<ResinCode, Resin> = {
  PET: {
    code: 'PET', number: 1, name: 'Polyethylene Terephthalate', icon: '🍾',
    examples: 'drink bottles, food trays, clear jars',
    recyclability: 'Widely recycled: most household collections accept PET bottles and jars. Empty and rinse them first.',
    decompositionTime: 'About 450 years for a drink bottle to break into tiny pieces (a rough estimate; plastic never fully disappears).',
    sources: ['epaRecycle', 'epaPackaging', 'msuNoaa', 'wardReddy'],
  },
  HDPE: {
    code: 'HDPE', number: 2, name: 'High-Density Polyethylene', icon: '🧴',
    examples: 'milk jugs, detergent and shampoo bottles, thin carrier bags',
    recyclability: 'Widely recycled as bottles and jugs. Thin HDPE bags usually do not go in the home recycling bin.',
    decompositionTime: 'About 10 to 20 years for a thin grocery bag to break into tiny pieces (a rough estimate; plastic never fully disappears).',
    sources: ['epaRecycle', 'epaPackaging', 'msuNoaa', 'wardReddy'],
  },
  PVC: {
    code: 'PVC', number: 3, name: 'Polyvinyl Chloride', icon: '💳',
    examples: 'pipes, window frames, cling film, blister packs, cards',
    recyclability: 'Rarely accepted in household recycling. Building offcuts can sometimes go to specialist take-back schemes.',
    decompositionTime: 'No reliable figure exists. Like other plastics it breaks into smaller pieces rather than disappearing.',
    sources: ['epaRecycle', 'wardReddy'],
  },
  LDPE: {
    code: 'LDPE', number: 4, name: 'Low-Density Polyethylene', icon: '🛍️',
    examples: 'bread bags, shrink wrap, squeezable bottles, bags for life',
    recyclability: 'Usually not accepted in home recycling bins because film tangles sorting machines. Many supermarkets collect clean bags and film.',
    decompositionTime: 'No reliable figure exists. Like other plastics it breaks into smaller pieces rather than disappearing.',
    sources: ['epaRecycle', 'wardReddy'],
  },
  PP: {
    code: 'PP', number: 5, name: 'Polypropylene', icon: '🥡',
    examples: 'takeaway tubs, yogurt pots, bottle caps, microwave containers',
    recyclability: 'Accepted by a growing number of local collections, but not everywhere. Check your local rules.',
    decompositionTime: 'No reliable figure exists. Like other plastics it breaks into smaller pieces rather than disappearing.',
    sources: ['epaRecycle', 'wardReddy'],
  },
  PS: {
    code: 'PS', number: 6, name: 'Polystyrene', icon: '☕',
    examples: 'foam cups and food boxes, packing peanuts, yogurt pots, disposable cutlery',
    recyclability: 'Rarely recycled. Foam is bulky and light, so most collections do not accept it.',
    decompositionTime: 'About 50 years for a foam cup to break into tiny pieces (a rough estimate; plastic never fully disappears).',
    sources: ['epaRecycle', 'msuNoaa', 'wardReddy'],
  },
  Other: {
    code: 'Other', number: 7, name: 'Miscellaneous Plastics', icon: '❓',
    examples: 'mixed-material packaging, polycarbonate, acrylic, some bioplastics',
    recyclability: 'Generally not recyclable at home. Reuse it, or look for a manufacturer take-back scheme.',
    decompositionTime: 'Depends on the material; no single figure applies.',
    sources: ['epaRecycle', 'astmRic'],
  },
};

/** The carbon line shown after a scan, from the WARM production factor. */
export function carbonImpact(code: ResinCode): string {
  if (code === 'Other') return 'Depends on the material. Reusing the item avoids making a new one.';
  const make = productionKgCo2ePerKg(code);
  const save = recyclingSavingKgPerKg(code);
  return `Making 1 kg of new ${code} releases about ${fmt(make)} kg of CO₂e.` +
    (save !== null ? ` Recycling 1 kg instead of landfilling it saves about ${fmt(save)} kg.` : ' Reuse saves the most.');
}

/** "PET (Polyethylene Terephthalate)": the label the scanner shows; its first word is the code the dashboard counts. */
export const resinLabel = (code: ResinCode) => (code === 'Other' ? 'Other (Miscellaneous Plastics)' : `${code} (${RESINS[code].name})`);

/** Accepts "PET", "pet", "PETE", "#1", "HDPE (High-Density ...)", "PE-HD", "styrofoam"... */
export function toResinCode(text: string): ResinCode | null {
  const t = text.trim().toLowerCase();
  const head = t.split(/[\s(]/)[0].replace(/^#/, '');
  const byHead: Record<string, ResinCode> = {
    pet: 'PET', pete: 'PET', '1': 'PET', hdpe: 'HDPE', 'pe-hd': 'HDPE', '2': 'HDPE', pvc: 'PVC', v: 'PVC', '3': 'PVC',
    ldpe: 'LDPE', 'pe-ld': 'LDPE', lldpe: 'LDPE', '4': 'LDPE', pp: 'PP', '5': 'PP', ps: 'PS', eps: 'PS', '6': 'PS', other: 'Other', '7': 'Other', o: 'Other',
  };
  if (byHead[head]) return byHead[head];
  if (/polyethylene terephthalate|polyester bottle/.test(t)) return 'PET';
  if (/high[- ]density/.test(t)) return 'HDPE';
  if (/low[- ]density/.test(t)) return 'LDPE';
  if (/vinyl/.test(t)) return 'PVC';
  if (/polypropyl|polypropene/.test(t)) return 'PP';
  if (/polystyrene|styrofoam|foam/.test(t)) return 'PS';
  if (/miscellaneous|polycarbonate|acrylic/.test(t)) return 'Other';
  return null;
}

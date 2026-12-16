// Written facts, insights, recycling guidance and material alternatives. Each item names its sources
// (data/sources.ts). Nothing here is "live" news: insights are past, dated events and evergreen tips.
import type { InsightDetails, MaterialDatabaseItem } from '../types';
import type { ResinCode } from './resins';
import type { SourceKey } from './sources';

export interface Fact { text: string; sources: SourceKey[] }

export const FUN_FACTS: Record<ResinCode, Fact[]> = {
  PET: [
    { text: 'Did you know... the average 500 ml PET water bottle got 51% lighter between 2000 and 2014, down to about 9.25 grams?', sources: ['ibwa'] },
    { text: 'Did you know... in the US only 29.1% of PET bottles and jars were recycled in 2018?', sources: ['epaPackaging'] },
    { text: 'Did you know... in 2016 scientists in Japan found a bacterium, Ideonella sakaiensis, that can feed on PET?', sources: ['yoshida'] },
  ],
  HDPE: [
    { text: 'Did you know... a standard single-use HDPE carrier bag weighs only about 8 grams?', sources: ['eaBags'] },
    { text: 'Did you know... in the US 29.3% of natural HDPE bottles, like milk jugs, were recycled in 2018?', sources: ['epaPackaging'] },
  ],
  PVC: [
    { text: 'Did you know... making 1 kg of new PVC releases about 2.1 kg of CO₂e, according to the US EPA\'s WARM model?', sources: ['warm'] },
    { text: 'Did you know... the US EPA\'s WARM model has no recycling figures for PVC, because there is not enough data on recycling it?', sources: ['warm'] },
  ],
  LDPE: [
    { text: 'Did you know... a heavier LDPE "bag for life" has to be used at least 4 times to have a lower carbon footprint than a single-use carrier bag used once?', sources: ['eaBags'] },
    { text: 'Did you know... a cotton tote has to be used at least 131 times to beat a single-use plastic carrier bag on carbon footprint?', sources: ['eaBags'] },
  ],
  PP: [
    { text: 'Did you know... recycling a tonne of polypropylene instead of landfilling it avoids roughly 0.9 tonnes of CO₂e?', sources: ['warm'] },
    { text: 'Did you know... a typical single-use PP takeaway container weighs about 31.5 grams, four times more than a foam one?', sources: ['unepTakeaway'] },
  ],
  PS: [
    { text: 'Did you know... a foam cup is estimated to take about 50 years to break into tiny pieces, but scientists say such figures are only rough guesses?', sources: ['msuNoaa', 'wardReddy'] },
    { text: 'Did you know... the EU banned foam (expanded polystyrene) food and drink containers and cups from 3 July 2021?', sources: ['euSup'] },
  ],
  Other: [
    { text: 'Did you know... the world threw away about 353 million tonnes of plastic in 2019, and only about 9% of it was recycled?', sources: ['oecdGpo', 'oecdData'] },
    { text: 'Did you know... the resin number inside the triangle tells you what a plastic is made of, not whether your area recycles it?', sources: ['astmRic'] },
  ],
};

export interface InsightEntry {
  id: string;
  type: 'news' | 'tip' | 'community';
  title: string;
  description: string;
  details: InsightDetails;
  sources: SourceKey[];
}

export const INSIGHTS: InsightEntry[] = [
  {
    id: 'pet-enzymes', type: 'news',
    title: 'Enzymes That Break Down PET Bottles',
    description: 'From a bacterium found at a bottle recycling site in 2016 to an engineered enzyme that breaks down 90% of PET in 10 hours.',
    details: {
      title: 'Enzymes That Break Down PET Bottles',
      summary: 'In 2016 researchers reported a bacterium, Ideonella sakaiensis, that uses two enzymes to break PET down and live on it. Later teams studied and improved such enzymes, and in 2020 an engineered enzyme broke down at least 90% of PET into its building blocks in 10 hours, which were then made into new bottles.',
      keyPoints: [
        'Ideonella sakaiensis was found in samples from a PET bottle recycling site in Japan.',
        'The building blocks recovered by the 2020 enzyme were turned back into bottle-grade PET.',
        'Enzymatic recycling works on PET; it does not solve plastics in general.',
      ],
      timeline: [
        { date: 'March 2016', description: 'Yoshida et al. publish the PET-eating bacterium in Science.' },
        { date: 'April 2018', description: 'Austin et al. describe the structure of the PETase enzyme and an engineered version in PNAS.' },
        { date: 'April 2020', description: 'Tournier et al. report an engineered enzyme that breaks down at least 90% of PET in 10 hours (Nature).' },
      ],
    },
    sources: ['yoshida', 'austin', 'tournier'],
  },
  {
    id: 'oecd-outlook', type: 'news',
    title: 'Only 9% of Plastic Waste Is Recycled',
    description: 'The OECD found the world made 353 million tonnes of plastic waste in 2019, more than twice as much as in 2000.',
    details: {
      title: 'Only 9% of Plastic Waste Is Recycled',
      summary: 'The OECD Global Plastics Outlook (February 2022) estimated 353 million tonnes of plastic waste in 2019. About 9% was recycled, 19% burned, about half went to landfill and about 22% was mismanaged, meaning dumped, burned in the open or leaked into the environment.',
      keyPoints: [
        'Plastic waste grew from about 156 million tonnes in 2000 to 353 million tonnes in 2019.',
        'About 22% of plastic waste was mismanaged in 2019.',
        'The globe in this app uses the same OECD data for each world region.',
      ],
      timeline: [
        { date: '2000', description: 'About 156 million tonnes of plastic waste worldwide (OECD estimate).' },
        { date: '2019', description: 'About 353 million tonnes, 9% recycled (OECD estimate).' },
        { date: 'February 2022', description: 'The OECD publishes the Global Plastics Outlook.' },
      ],
    },
    sources: ['oecdGpo', 'oecdData'],
  },
  {
    id: 'plastics-treaty', type: 'news',
    title: 'Talks on a Global Plastics Treaty',
    description: 'UN member states agreed in 2022 to negotiate a treaty to end plastic pollution. The talks have not yet reached agreement.',
    details: {
      title: 'Talks on a Global Plastics Treaty',
      summary: 'In March 2022 the UN Environment Assembly agreed to negotiate a legally binding treaty to end plastic pollution. Sessions in Busan (2024) and Geneva (August 2025) ended without agreement, and a new chair was elected in Geneva in February 2026. Check UNEP for the current state of the talks.',
      keyPoints: [
        'The treaty would cover the whole life of plastic, from production to waste.',
        'Countries disagree mainly about limits on plastic production and about funding.',
        'This summary is not live news: see UNEP for the latest.',
      ],
      timeline: [
        { date: 'March 2022', description: 'UN Environment Assembly resolution 5/14 starts the negotiations.' },
        { date: 'Nov-Dec 2024', description: 'The session in Busan, Republic of Korea, ends without a treaty.' },
        { date: 'August 2025', description: 'The resumed session in Geneva ends without agreement.' },
        { date: 'February 2026', description: 'A new chair of the negotiating committee is elected in Geneva.' },
      ],
    },
    sources: ['unepInc'],
  },
  {
    id: 'eu-single-use', type: 'news',
    title: 'The EU Single-Use Plastics Rules',
    description: 'Since 3 July 2021 the EU has banned plastic cutlery, plates, straws, stirrers and foam food containers and cups.',
    details: {
      title: 'The EU Single-Use Plastics Rules',
      summary: 'Directive (EU) 2019/904 targets the single-use plastic items most often found on European beaches. Some are banned, others must carry labels, and drinks bottles must contain recycled plastic and have caps that stay attached.',
      keyPoints: [
        'Banned from 3 July 2021: plastic cutlery, plates, straws, stirrers, cotton bud sticks, balloon sticks, foam food and drink containers and cups, and oxo-degradable plastics.',
        'Caps must stay attached to drinks containers up to 3 litres from 3 July 2024.',
        'PET bottles must contain at least 25% recycled plastic from 2025, and all drinks bottles 30% from 2030.',
      ],
      timeline: [
        { date: 'June 2019', description: 'The directive is adopted.' },
        { date: '3 July 2021', description: 'Bans on the listed single-use items apply.' },
        { date: '3 July 2024', description: 'Attached caps become required.' },
      ],
    },
    sources: ['euSup'],
  },
  {
    id: 'india-single-use', type: 'news',
    title: 'India\'s Ban on Single-Use Plastic Items',
    description: 'India banned a list of single-use plastic items, such as plastic cutlery, straws and earbuds with plastic sticks, from 1 July 2022.',
    details: {
      title: 'India\'s Ban on Single-Use Plastic Items',
      summary: 'Under the Plastic Waste Management Amendment Rules 2021, India banned the manufacture, import, sale and use of identified single-use plastic items with low usefulness and high littering potential from 1 July 2022, and raised the minimum thickness of plastic carry bags.',
      keyPoints: [
        'Banned items include earbuds with plastic sticks, plastic flags, candy and ice-cream sticks, plastic plates, cups, cutlery and straws, and polystyrene decorations.',
        'Plastic carry bags had to be at least 120 microns thick from 31 December 2022.',
        'Check current local rules, as states may add their own.',
      ],
      timeline: [
        { date: 'August 2021', description: 'The Plastic Waste Management Amendment Rules are notified.' },
        { date: '1 July 2022', description: 'The ban on identified single-use items applies.' },
        { date: '31 December 2022', description: 'Minimum carry bag thickness rises to 120 microns.' },
      ],
    },
    sources: ['indiaPwm'],
  },
  {
    id: 'empty-clean-dry', type: 'tip',
    title: 'Empty, Clean, Dry',
    description: 'Food and liquid left in containers can spoil a whole load of recycling. A quick rinse is enough.',
    details: {
      title: 'Empty, Clean, Dry',
      summary: 'Recycling works best when containers arrive empty, clean and dry. Leftover food and liquid can make other material, like paper, unusable.',
      keyPoints: [
        'Empty bottles and tubs completely.',
        'Give them a quick rinse; they do not need to be spotless.',
        'Let them dry before putting them in the bin.',
        'Do not put items inside each other; sorting machines need to see each one.',
      ],
    },
    sources: ['epaRecycle'],
  },
  {
    id: 'bags-out', type: 'tip',
    title: 'Keep Bags Out of the Recycling Bin',
    description: 'Plastic bags and film wrap around sorting machines. Take clean bags to a store collection point instead.',
    details: {
      title: 'Keep Bags Out of the Recycling Bin',
      summary: 'Plastic bags and film usually should not go in household recycling bins, because they get tangled in the sorting equipment. Many supermarkets collect clean, dry bags and film.',
      keyPoints: [
        'Never bag your recycling: put items in the bin loose.',
        'Collect clean bags and film at home and drop them at a store collection point.',
        'Reuse bags as many times as you can first.',
      ],
    },
    sources: ['epaRecycle'],
  },
  {
    id: 'resin-number', type: 'tip',
    title: 'The Number Is Not a Promise',
    description: 'The number in the triangle shows the type of plastic, not whether your area recycles it.',
    details: {
      title: 'The Number Is Not a Promise',
      summary: 'The resin identification code (1 to 7 in a triangle) is defined by the standard ASTM D7611 and tells recyclers what a plastic is made of. Whether it can be recycled depends on what your local collection accepts.',
      keyPoints: [
        '1 is PET, 2 HDPE, 3 PVC, 4 LDPE, 5 PP, 6 PS and 7 everything else.',
        'Codes 1 and 2 are the most widely accepted.',
        'Check your local collection rules for the rest.',
      ],
    },
    sources: ['astmRic', 'epaRecycle'],
  },
  {
    id: 'coastal-cleanup', type: 'community',
    title: 'The International Coastal Cleanup',
    description: 'Since the first cleanup in Texas in 1986, more than 19 million volunteers have collected over 400 million pounds of trash.',
    details: {
      title: 'The International Coastal Cleanup',
      summary: 'Every year Ocean Conservancy\'s International Coastal Cleanup brings volunteers together to pick up litter from beaches and waterways and to record what they find. The data helps show which items end up on coasts most often.',
      keyPoints: [
        'It began with a cleanup in Texas in 1986.',
        'More than 19 million volunteers have taken part since.',
        'Anyone can join a local cleanup or organise one.',
      ],
      timeline: [
        { date: '1986', description: 'The first cleanup takes place in Texas.' },
        { date: 'Today', description: 'More than 19 million volunteers and over 400 million pounds of trash collected in total.' },
      ],
    },
    sources: ['oceanConservancy'],
  },
  {
    id: 'plastic-free-july', type: 'community',
    title: 'Plastic Free July',
    description: 'A yearly challenge to cut single-use plastic that, according to its organisers, has inspired over 170 million participants in 190 countries.',
    details: {
      title: 'Plastic Free July',
      summary: 'Plastic Free July is run by the Plastic Free Foundation, a charity based in Western Australia. Each July participants choose to avoid some or all single-use plastic, and many keep the habits afterwards.',
      keyPoints: [
        'You choose your own goal: one item, all takeaway packaging, or everything single-use.',
        'Common first steps are a reusable bottle, a coffee cup and shopping bags.',
        'The organisers report over 170 million participants in 190 countries.',
      ],
    },
    sources: ['plasticFreeJuly'],
  },
];

export interface MaterialEntry extends MaterialDatabaseItem { sources: SourceKey[] }

export const MATERIALS: Partial<Record<ResinCode, MaterialEntry[]>> = {
  PET: [
    {
      id: 'rpet', name: 'Recycled PET (rPET)',
      description: 'PET made from collected bottles instead of new oil-based material.',
      suitability: 'It works in the same bottles and trays as new PET, and EU rules require PET bottles to contain at least 25% recycled plastic from 2025.',
      specs: [{ property: 'Feedstock', value: 'Collected PET bottles and trays' }, { property: 'Uses', value: 'Drink bottles, food trays, polyester fibre' }, { property: 'Recyclable again', value: 'Yes, in normal PET recycling' }],
      suppliers: ['Local PET recyclers', 'Bottle makers offering recycled-content bottles'],
      lifecycle: { biodegradability: 'Not biodegradable, same as PET.', carbonFootprint: 'Recycling PET instead of landfilling saves about 1.2 kg CO₂e per kg (US EPA WARM).', recyclingInfo: 'Goes in normal PET bottle recycling.' },
      sources: ['euSup', 'warm'],
    },
    {
      id: 'pef', name: 'PEF (Polyethylene Furanoate)',
      description: 'A plant-based polyester made from sugars, developed as a bio-based alternative to PET.',
      suitability: 'It is aimed at the same uses as PET, such as bottles and films, and its developer reports better gas barrier properties than PET.',
      specs: [{ property: 'Feedstock', value: 'Plant sugars' }, { property: 'Type', value: 'Polyester, like PET' }, { property: 'Status', value: 'Early commercial production' }],
      suppliers: ['Avantium'],
      lifecycle: { biodegradability: 'Not designed to biodegrade in nature.', carbonFootprint: 'Bio-based carbon; depends on production. No independent figure is quoted here.', recyclingInfo: 'Recycling routes are still being developed.' },
      sources: ['avantium'],
    },
  ],
  HDPE: [
    {
      id: 'bio-pe-hd', name: 'Bio-based Polyethylene',
      description: 'Polyethylene made from sugarcane ethanol instead of fossil fuels. Chemically it is the same as normal polyethylene.',
      suitability: 'It can replace HDPE in bottles, caps and containers without changing how they are made or recycled.',
      specs: [{ property: 'Feedstock', value: 'Sugarcane ethanol' }, { property: 'Chemistry', value: 'Same as fossil polyethylene' }, { property: 'Uses', value: 'Bottles, caps, bags, containers' }],
      suppliers: ['Braskem (I\'m green)'],
      lifecycle: { biodegradability: 'Not biodegradable: it is ordinary polyethylene.', carbonFootprint: 'The carbon comes from plants; the full footprint depends on farming and processing.', recyclingInfo: 'Recycled together with normal HDPE.' },
      sources: ['braskem', 'europeanBioplastics'],
    },
    {
      id: 'refill', name: 'Refillable Containers',
      description: 'Durable bottles you refill at a store or from bulk packs, instead of buying a new bottle each time.',
      suitability: 'Detergent, shampoo and milk are increasingly sold in refill formats, which avoid making a new bottle for each purchase.',
      specs: [{ property: 'Material', value: 'Durable HDPE, glass or steel' }, { property: 'Uses', value: 'Detergents, toiletries, milk' }, { property: 'Lifetime', value: 'Many refills' }],
      suppliers: ['Local refill shops', 'Brands with refill packs'],
      lifecycle: { biodegradability: 'Depends on the container material.', carbonFootprint: 'Not making a new bottle avoids about 1.6 kg CO₂e per kg of HDPE (US EPA WARM, source reduction).', recyclingInfo: 'Recycle the container at the end of its life.' },
      sources: ['warm'],
    },
  ],
  LDPE: [
    {
      id: 'starch-film', name: 'Compostable Starch-based Film',
      description: 'Bags and films made from starch-based bioplastics such as Mater-Bi.',
      suitability: 'Good for food-waste caddy liners and produce bags where the bag goes into industrial composting with the food.',
      specs: [{ property: 'Feedstock', value: 'Starch and compostable polyesters' }, { property: 'Certification', value: 'Look for EN 13432 (industrial compost)' }, { property: 'Uses', value: 'Compost bin liners, produce bags' }],
      suppliers: ['Novamont (Mater-Bi)'],
      lifecycle: { biodegradability: 'Compostable in industrial composting if certified; check whether your area accepts it.', carbonFootprint: 'Depends on the product; no single figure is quoted here.', recyclingInfo: 'Do not put it in plastic recycling: it belongs in food-waste collection where accepted.' },
      sources: ['novamont', 'europeanBioplastics'],
    },
    {
      id: 'reusable-bags', name: 'Reusable Bags',
      description: 'Sturdy bags used again and again instead of new single-use bags.',
      suitability: 'They only pay off when reused: an LDPE bag for life needs at least 4 uses, and a cotton bag at least 131, to beat a single-use bag on carbon.',
      specs: [{ property: 'LDPE bag for life', value: 'At least 4 uses' }, { property: 'Non-woven PP bag', value: 'At least 11 uses' }, { property: 'Cotton bag', value: 'At least 131 uses' }],
      suppliers: ['Any supermarket or local shop'],
      lifecycle: { biodegradability: 'Depends on the material.', carbonFootprint: 'Lower than single-use bags once reused enough times (Environment Agency, 2011).', recyclingInfo: 'Worn-out LDPE bags can go to store film collection where available.' },
      sources: ['eaBags'],
    },
  ],
  PP: [
    {
      id: 'pla', name: 'PLA (Polylactic Acid)',
      description: 'A plant-based plastic made from fermented sugars, used for cold cups, clear containers and cutlery.',
      suitability: 'It suits cold food and drink packaging. Standard PLA softens at around 55-60 °C, so it is not for hot food unless specially made for it.',
      specs: [{ property: 'Feedstock', value: 'Plant sugars (e.g. corn, sugarcane)' }, { property: 'Heat', value: 'Standard grades soften around 55-60 °C' }, { property: 'Uses', value: 'Cold cups, clear tubs, cutlery' }],
      suppliers: ['NatureWorks (Ingeo)', 'TotalEnergies Corbion (Luminy)'],
      lifecycle: { biodegradability: 'Compostable in industrial composting, not in a home compost heap or in nature.', carbonFootprint: 'Depends on production; no single figure is quoted here.', recyclingInfo: 'Usually not accepted in plastic recycling; follow the label.' },
      sources: ['natureworks', 'totalCorbion', 'europeanBioplastics'],
    },
    {
      id: 'reusable-pp', name: 'Reusable Food Containers',
      description: 'Durable lunch boxes and food savers used many times instead of single-use takeaway tubs.',
      suitability: 'A reusable container replaces many single-use tubs, but it is heavier (about 141 g against 31.5 g in one study), so it must be reused many times.',
      specs: [{ property: 'Single-use PP tub', value: 'About 31.5 g' }, { property: 'Reusable PP food saver', value: 'About 141 g' }, { property: 'Uses', value: 'Takeaways, lunches, leftovers' }],
      suppliers: ['Kitchenware shops', 'Restaurant container-return schemes'],
      lifecycle: { biodegradability: 'Not biodegradable.', carbonFootprint: 'Lower than single-use only after many reuses (UNEP, 2020).', recyclingInfo: 'Recycle as PP at the end of its life where accepted.' },
      sources: ['unepTakeaway'],
    },
  ],
  PS: [
    {
      id: 'mycelium', name: 'Mycelium Packaging',
      description: 'Protective packaging grown from mushroom roots (mycelium) and farm by-products.',
      suitability: 'It can replace foam corner blocks and inserts that protect products in shipping.',
      specs: [{ property: 'Feedstock', value: 'Mycelium and agricultural by-products' }, { property: 'Uses', value: 'Protective packaging inserts' }, { property: 'Shape', value: 'Grown in moulds' }],
      suppliers: ['Ecovative'],
      lifecycle: { biodegradability: 'The maker describes it as home compostable.', carbonFootprint: 'Depends on the product; no single figure is quoted here.', recyclingInfo: 'Compost it or break it up into garden soil.' },
      sources: ['ecovative'],
    },
    {
      id: 'seaweed', name: 'Seaweed-based Packaging',
      description: 'Packaging and coatings made from seaweed, used for sachets and grease-proof takeaway boxes.',
      suitability: 'It replaces plastic linings in takeaway boxes and small sachets, where foam or plastic coatings were used.',
      specs: [{ property: 'Feedstock', value: 'Seaweed and plants' }, { property: 'Uses', value: 'Takeaway box coatings, sachets' }, { property: 'Status', value: 'Commercial in some markets' }],
      suppliers: ['Notpla'],
      lifecycle: { biodegradability: 'The maker states it breaks down naturally.', carbonFootprint: 'Depends on the product; no single figure is quoted here.', recyclingInfo: 'Follow the label: often food-waste or general waste.' },
      sources: ['notpla'],
    },
  ],
};

export interface Rule { isRecyclable: boolean; instructions: string[]; notes: string[]; sources: SourceKey[] }

export const RULES: Record<ResinCode, Rule> = {
  PET: { isRecyclable: true, sources: ['epaRecycle', 'apr'],
    instructions: ['Empty the bottle or jar completely.', 'Give it a quick rinse.', 'Put the cap back on before recycling: most recyclers sort caps out later.', 'Put it in the recycling bin loose, not in a bag.'],
    notes: ['PET food trays and clamshells are not accepted everywhere: check your local list.'] },
  HDPE: { isRecyclable: true, sources: ['epaRecycle'],
    instructions: ['Empty and rinse milk jugs and detergent or shampoo bottles.', 'Leave the label on; recyclers remove it.', 'Squash bottles to save space if your area allows it.', 'Put them in the recycling bin loose.'],
    notes: ['Thin HDPE carrier bags are film: keep them out of the bin and take them to a store collection point.'] },
  PVC: { isRecyclable: false, sources: ['epaRecycle'],
    instructions: ['Do not put PVC in your household recycling bin.', 'Reuse or repair PVC items where you can.', 'Ask your local recycling centre whether it takes PVC pipes or window frames.', 'Never burn PVC: it releases harmful gases.'],
    notes: ['Building offcuts can sometimes go to specialist take-back schemes.'] },
  LDPE: { isRecyclable: false, sources: ['epaRecycle'],
    instructions: ['Keep bags and film out of the household recycling bin.', 'Collect clean, dry bags and film at home.', 'Take them to a supermarket or store film collection point if there is one near you.', 'Reuse bags as many times as you can first.'],
    notes: ['Squeezable LDPE bottles are sometimes accepted with other bottles: check locally.'] },
  PP: { isRecyclable: true, sources: ['epaRecycle'],
    instructions: ['Check whether your local collection accepts PP tubs and pots: more and more do.', 'Empty and rinse tubs and pots.', 'Remove film lids and put them in general waste.', 'Put accepted items in the bin loose.'],
    notes: ['Acceptance of PP varies more than PET and HDPE, so check your local list.'] },
  PS: { isRecyclable: false, sources: ['epaRecycle', 'euSup'],
    instructions: ['Do not put foam (polystyrene) in the household recycling bin unless your area says it accepts it.', 'Reuse packing foam and peanuts for posting parcels.', 'Ask local shipping shops whether they take clean packing peanuts.', 'Put used food foam in general waste.'],
    notes: ['Foam food containers and cups have been banned in the EU since July 2021.'] },
  Other: { isRecyclable: false, sources: ['epaRecycle', 'astmRic'],
    instructions: ['Do not put code 7 plastics in the household recycling bin unless your area says so.', 'Reuse sturdy items for storage.', 'Look for a brand take-back scheme on the label or website.', 'Put what is left in general waste.'],
    notes: ['Compostable plastics also carry code 7: they go in food-waste collection only where accepted.'] },
};

// National notes, added when a recycling-rules search names one of these countries (ISO 3166-1 alpha-2).
export const COUNTRY_NOTES: Record<string, Fact> = {
  IN: { text: 'In India, a list of single-use plastic items (such as plastic cutlery, straws and earbuds with plastic sticks) has been banned since 1 July 2022.', sources: ['indiaPwm'] },
  GB: { text: 'In the UK, look for the On-Pack Recycling Label ("Recycle" or "Don\'t Recycle") on packaging, and check your council\'s website.', sources: ['oprl'] },
  DE: { text: 'In Germany, plastic packaging goes in the yellow bag or yellow bin (Gelber Sack / Gelbe Tonne).', sources: ['verpackungsregister'] },
  US: { text: 'In the US, what is accepted depends on your city or county: check its website. Bags and film usually go to store drop-off points.', sources: ['epaRecycle'] },
};
export const EU_NOTE: Fact = { text: 'In the EU, single-use plastic cutlery, plates, straws and foam food containers have been banned since 3 July 2021.', sources: ['euSup'] };
export const EU_COUNTRIES = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' '));

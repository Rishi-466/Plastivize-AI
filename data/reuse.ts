// Written reuse ideas and step-by-step guides, per resin. These are craft instructions, not factual claims;
// the safety notes follow common sense (no sharp edges left exposed, adult help with cutting and heat).
import type { ResinCode } from './resins';

export interface ReuseGuide { title: string; description: string; materials: string[]; steps: string[] }

const cutSafely = 'Ask an adult to help with any cutting, and sand or tape every cut edge so it is not sharp.';

export const REUSE: Record<ResinCode, ReuseGuide[]> = {
  PET: [
    {
      title: 'Self-Watering Planter',
      description: 'Cut a bottle in two and turn the top upside down into the base so a cotton wick keeps herbs watered.',
      materials: ['1 empty PET bottle (1-2 litres), label removed', 'Scissors or a craft knife', 'A strip of cotton cloth or string (about 20 cm)', 'Potting soil', 'Herb seeds or a small seedling', 'Sandpaper or tape'],
      steps: [
        'Rinse the bottle and peel off the label.',
        'Cut the bottle around its middle, a little above halfway. ' + cutSafely,
        'Make a small hole in the cap and thread the cotton strip through it so half hangs out each side.',
        'Screw the cap back on and turn the top half upside down into the bottom half, like a funnel.',
        'Fill the bottom half with water up to just below the cap, so the wick dangles in the water.',
        'Fill the top half with soil, plant your seeds or seedling and water once from above.',
        'Top up the water in the base when it runs low. The wick keeps the soil moist.',
      ],
    },
    {
      title: 'Bottle Bird Feeder',
      description: 'Add two wooden spoons as perches and seed holes, then hang it in the garden or on a balcony.',
      materials: ['1 empty PET bottle with cap', '2 wooden spoons', 'Craft knife', 'Strong string', 'Bird seed'],
      steps: [
        'Wash the bottle and let it dry completely so the seed does not go mouldy.',
        'About a third of the way up, cut a small hole on one side and a matching hole straight across. ' + cutSafely,
        'Push a wooden spoon through both holes so the bowl sticks out on one side.',
        'Make the hole by the spoon bowl a little bigger so seed can trickle onto the spoon.',
        'Repeat higher up with the second spoon, at a right angle to the first.',
        'Fill the bottle with seed, screw on the cap and tie string around the neck.',
        'Hang it from a branch out of reach of cats, and clean it every couple of weeks.',
      ],
    },
    {
      title: 'Desk Organiser',
      description: 'Cut bottle bases to different heights and group them into a pen, brush and ruler holder.',
      materials: ['3-4 empty PET bottles', 'Scissors', 'Strong glue or double-sided tape', 'A piece of card for the base', 'Washi tape or paint (optional)'],
      steps: [
        'Rinse and dry the bottles and remove the labels.',
        'Cut the bottoms off at different heights, for example 8, 10 and 12 cm. ' + cutSafely,
        'Decorate the outside with washi tape or paint if you like.',
        'Glue the pieces side by side onto the card base.',
        'Let the glue dry fully, then fill with pens, brushes and rulers.',
      ],
    },
  ],
  HDPE: [
    {
      title: 'Milk Jug Watering Can',
      description: 'Poke small holes in the cap of a clean milk jug for a gentle sprinkler for seedlings.',
      materials: ['1 empty HDPE milk jug with cap', 'A thick needle or small nail', 'A cork or wooden board to work on'],
      steps: [
        'Rinse the jug well with warm water so no milk smell is left.',
        'Put the cap on a cork or board with its top facing up.',
        'Push the needle through the cap 8 to 12 times to make small holes. Ask an adult to help if you use a heated nail.',
        'Fill the jug with water and screw the cap on.',
        'Tip it gently over seedlings: the handle makes it easy to hold.',
      ],
    },
    {
      title: 'Garden Scoop',
      description: 'Cut a jug at an angle under the handle to make a scoop for soil, compost or pet food.',
      materials: ['1 empty HDPE jug with a handle and cap', 'Marker pen', 'Scissors or craft knife', 'Sandpaper or tape'],
      steps: [
        'Rinse and dry the jug. Keep the cap on: it becomes the end of the handle.',
        'Draw a slanted line from just below the handle down to the opposite bottom corner.',
        'Cut along the line. ' + cutSafely,
        'Hold the handle and use the open side to scoop soil, compost, bird seed or pet food.',
      ],
    },
    {
      title: 'Storage Caddy',
      description: 'Cut the top off a detergent bottle to make a sturdy holder for brushes, tools or cleaning cloths.',
      materials: ['1 empty, well-rinsed HDPE detergent or shampoo bottle', 'Scissors or craft knife', 'Sandpaper or tape', 'Stickers or paint (optional)'],
      steps: [
        'Rinse the bottle several times until no soap is left, then let it dry.',
        'Draw a line around the bottle at the height you want, keeping the handle if there is one.',
        'Cut along the line. ' + cutSafely,
        'Decorate it if you like, then use it for brushes, garden tools or cloths.',
      ],
    },
  ],
  PVC: [
    {
      title: 'Pipe Offcut Organiser',
      description: 'Short pieces of leftover PVC pipe make a tidy rack for cables, rolled papers or garden tools.',
      materials: ['Several short offcuts of PVC pipe', 'A fine-tooth saw (adult use)', 'Strong glue or cable ties', 'Sandpaper', 'A board for the base (optional)'],
      steps: [
        'Clean the offcuts with soapy water and let them dry.',
        'Ask an adult to cut them to the lengths you want with a fine-tooth saw. Do not burn or heat PVC.',
        'Sand the cut edges smooth.',
        'Stand them upright and glue or tie them together, or glue them onto a board.',
        'Use the tubes to hold rolled-up cables, posters, pencils or small garden tools.',
      ],
    },
    {
      title: 'Keep It in Use',
      description: 'PVC items like hoses, raincoats and pipes last for years: repairing them beats replacing them.',
      materials: ['The worn PVC item', 'A repair kit that matches the item (hose connector, vinyl patch or pipe coupling)', 'Clean cloth'],
      steps: [
        'Find the damaged spot and clean and dry it.',
        'For a hose, cut out the leaking part and join the ends with a hose connector.',
        'For a raincoat or inflatable, apply a vinyl repair patch following its instructions.',
        'For a cracked pipe, ask a plumber or an experienced adult to fit a coupling.',
        'Test the repair before using it again.',
      ],
    },
  ],
  LDPE: [
    {
      title: 'Bin Liners and Reuse',
      description: 'Use clean bread and shopping bags again for shopping, then as small bin liners.',
      materials: ['Clean LDPE bags (bread bags, bags for life)', 'A small kitchen or bathroom bin'],
      steps: [
        'Keep a few folded bags in your coat, car or backpack so they get reused for shopping.',
        'When a bag can no longer carry shopping, shake it out and use it to line a small bin.',
        'If it is clean and dry and has no use left, take it to a supermarket film collection point if there is one near you.',
      ],
    },
    {
      title: 'Plastic Yarn (Plarn)',
      description: 'Cut old bags into loops and link them into yarn you can crochet into a sturdy tote or mat.',
      materials: ['10-20 clean plastic bags', 'Scissors', 'A large crochet hook (8-10 mm)'],
      steps: [
        'Flatten a bag and fold it lengthwise a few times.',
        'Cut off the handles and the bottom seam.',
        'Cut across the folded bag into strips about 3 cm wide. Each strip opens into a loop.',
        'Link loops together: put one loop through another and pull the end through itself.',
        'Keep linking to make a long strand and wind it into a ball.',
        'Crochet the plarn with a large hook into a tote bag, a mat or a basket.',
      ],
    },
  ],
  PP: [
    {
      title: 'Seed Starter Tray',
      description: 'Poke drainage holes in takeaway tubs and use them to start seeds on a windowsill.',
      materials: ['Clean PP takeaway tubs or yogurt pots', 'A skewer or small nail', 'Seed compost', 'Seeds', 'The tub lids, as drip trays'],
      steps: [
        'Wash the tubs in warm soapy water.',
        'Make 4 to 6 small holes in the bottom of each tub with a skewer.',
        'Put each tub on its own lid to catch water.',
        'Fill with seed compost, sow the seeds at the depth on the packet and water gently.',
        'Keep them on a bright windowsill and move the seedlings to bigger pots once they have a few leaves.',
      ],
    },
    {
      title: 'Freezer and Pantry Containers',
      description: 'Sturdy PP tubs with lids are good for leftovers, freezer portions and dry food like rice or pasta.',
      materials: ['PP tubs with matching lids', 'Masking tape and a marker', 'Warm soapy water'],
      steps: [
        'Wash the tubs and lids and check the lids still close tightly.',
        'Label each tub with what is inside and the date.',
        'Use them for leftovers, freezer portions or dry food.',
        'Leave space at the top when freezing liquids.',
        'Retire a tub when it cracks or the lid no longer seals.',
      ],
    },
    {
      title: 'Drawer Dividers',
      description: 'Line up takeaway tubs of different sizes in a drawer to keep small things sorted.',
      materials: ['PP takeaway tubs of a few sizes, without lids', 'Double-sided tape (optional)'],
      steps: [
        'Wash and dry the tubs.',
        'Measure your drawer and pick tubs that fit side by side.',
        'Arrange them and fix them with a little double-sided tape if they slide.',
        'Sort batteries, chargers, stationery or hair ties into the sections.',
      ],
    },
  ],
  PS: [
    {
      title: 'Paint Palette',
      description: 'A clean foam food tray makes a handy palette for mixing paints at a craft table.',
      materials: ['A clean foam tray', 'Paints and brushes'],
      steps: [
        'Wash the tray with warm soapy water and dry it.',
        'Squeeze small amounts of paint around the edge and mix colours in the middle.',
        'Rinse it after use and reuse it for the next session.',
      ],
    },
    {
      title: 'Reuse Packing Peanuts',
      description: 'Keep foam peanuts and blocks to protect fragile items the next time you post a parcel.',
      materials: ['Foam packing peanuts or blocks', 'A bag or box to store them', 'A parcel to post'],
      steps: [
        'Collect foam packing from deliveries in one bag so it does not spread around.',
        'When you post something fragile, put a layer in the bottom of the box.',
        'Place the item in the middle and fill the gaps around it so it cannot move.',
        'Some local shipping shops accept clean packing peanuts for reuse: ask before you throw them away.',
      ],
    },
  ],
  Other: [
    {
      title: 'Find a Second Use',
      description: 'Sturdy mixed plastics like old containers, cases and toys can be cleaned and reused for storage.',
      materials: ['The item', 'Warm soapy water'],
      steps: [
        'Clean the item and check it is not cracked or sharp.',
        'Use it for storage: screws, craft supplies, toys or cables.',
        'Offer working items to a swap group, charity shop or neighbour before throwing them away.',
      ],
    },
    {
      title: 'Ask for a Take-Back',
      description: 'Some brands take back their own packaging or products: check the label or the brand website.',
      materials: ['The item or its packaging', 'Phone or computer'],
      steps: [
        'Look on the packaging for a recycling or take-back logo.',
        'Search the brand website for "take back" or "recycling programme".',
        'Collect several items and send or drop them off together.',
      ],
    },
  ],
};

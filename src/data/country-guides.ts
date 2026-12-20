export type BudgetTier = 'pocket' | 'moderate' | 'higher';

export type VisaCategory = 'easy' | 'evisa' | 'sticker' | 'domestic' | 'special';

export interface CountryGuide {
  /** Traditional local dishes that rarely change */
  mustTryDishes: string[];
  /** Best weather months to visit */
  bestTime: string;
  /** Broad cost tier for budget backpackers traveling from India */
  budgetTier: BudgetTier;
  /** Approximate ground/trip range label (shown with fluctuation disclaimer) */
  budgetApprox: string;
  /** Short general visa note for Indian passport holders (always verify officially) */
  visaGuide: string;
  /** High-level visa category for filtering */
  visaCategory: VisaCategory;
}

export const BUDGET_TIER_META: Record<
  BudgetTier,
  { label: string; badgeClass: string }
> = {
  pocket: {
    label: 'Pocket-Friendly',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-700',
  },
  moderate: {
    label: 'Mid-Range',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-700',
  },
  higher: {
    label: 'Higher / Long-Haul',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-700',
  },
};

export const VISA_DISCLAIMER_TEXT =
  'Guide only — visa rules, fees, and travel costs change often. Always confirm with official embassies or local authorities before booking.';

/**
 * Keyed by 3-digit zero-padded ISO numeric countryCode from world-atlas / youtube-synced.json.
 * Note: Must-try dishes & best weather months are stable long-term.
 * Budget ranges and visa notes are rough guides only for Indian budget travelers.
 */
export const COUNTRY_GUIDES: Record<string, CountryGuide> = {
  // Middle East / West Asia
  '760': {
    mustTryDishes: ['Kibbeh', 'Shawarma', 'Kunafa', 'Fatteh'],
    bestTime: 'Mar–May & Sep–Nov (mild)',
    budgetTier: 'moderate',
    budgetApprox: 'Varies widely by entry & tour rules',
    visaGuide: 'Check official embassy rules & safety advisories',
    visaCategory: 'sticker',
  },
  '414': {
    mustTryDishes: ['Machboos', 'Mutabbaq Samak', 'Gers Ogaily'],
    bestTime: 'Nov–Mar (pleasant winter)',
    budgetTier: 'moderate',
    budgetApprox: '~₹50k–₹85k (excl. peak flights)',
    visaGuide: 'Usually e-visa / sticker visa — check latest',
    visaCategory: 'evisa',
  },
  '368': {
    mustTryDishes: ['Masgouf Fish', 'Dolma', 'Kleicha', 'Tepsi Baytinijan'],
    bestTime: 'Oct–Nov & Mar–Apr (cool)',
    budgetTier: 'moderate',
    budgetApprox: '~₹55k–₹90k (excl. fluctuating flights)',
    visaGuide: 'Check official rules (VOA / e-visa policies vary)',
    visaCategory: 'evisa',
  },

  // Indian Ocean & Africa
  '480': {
    mustTryDishes: ['Dholl Puri', 'Rougaille', 'Gateau Piment'],
    bestTime: 'May–Dec (cool & dry)',
    budgetTier: 'moderate',
    budgetApprox: '~₹60k–₹95k (budget stay)',
    visaGuide: 'Historically visa-free for short stays — verify',
    visaCategory: 'easy',
  },
  '450': {
    mustTryDishes: ['Romazava', 'Ravitoto', 'Mofo Gasy'],
    bestTime: 'Apr–Nov (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹95k–₹1.5L (flights drive cost)',
    visaGuide: 'Often e-visa / VOA — verify before flying',
    visaCategory: 'evisa',
  },
  '800': {
    mustTryDishes: ['Rolex Wrap', 'Luwombo', 'Matoke'],
    bestTime: 'Jun–Aug & Dec–Feb (dry)',
    budgetTier: 'moderate',
    budgetApprox: '~₹75k–₹1.2L (safari varies)',
    visaGuide: 'Usually e-visa (or East Africa Tourist Visa)',
    visaCategory: 'evisa',
  },
  '646': {
    mustTryDishes: ['Brochettes', 'Ugali & Isombe', 'Ibiharage'],
    bestTime: 'Jun–Sep (dry season)',
    budgetTier: 'moderate',
    budgetApprox: '~₹75k–₹1.2L (excl. gorilla permit)',
    visaGuide: 'Historically easy VOA / e-visa — verify',
    visaCategory: 'easy',
  },
  '454': {
    mustTryDishes: ['Chambo Fish', 'Nsima', 'Kondowole'],
    bestTime: 'May–Oct (dry & sunny)',
    budgetTier: 'moderate',
    budgetApprox: '~₹75k–₹1.2L',
    visaGuide: 'Usually e-visa — confirm officially',
    visaCategory: 'evisa',
  },
  '508': {
    mustTryDishes: ['Peri-Peri Chicken', 'Matapa', 'Pãozinho'],
    bestTime: 'May–Nov (cool & dry)',
    budgetTier: 'moderate',
    budgetApprox: '~₹80k–₹1.3L',
    visaGuide: 'Usually e-visa / VOA — verify rules',
    visaCategory: 'evisa',
  },
  '834': {
    mustTryDishes: ['Zanzibar Pizza', 'Nyama Choma', 'Urojo Soup'],
    bestTime: 'Jun–Oct (dry & safari peak)',
    budgetTier: 'moderate',
    budgetApprox: '~₹75k–₹1.25L (budget safari)',
    visaGuide: 'Usually e-visa / VOA — confirm officially',
    visaCategory: 'evisa',
  },
  '404': {
    mustTryDishes: ['Nyama Choma', 'Ugali & Sukuma Wiki', 'Mandazi'],
    bestTime: 'Jun–Oct (migration & dry)',
    budgetTier: 'moderate',
    budgetApprox: '~₹75k–₹1.2L (safari adds cost)',
    visaGuide: 'Usually eTA online — verify before travel',
    visaCategory: 'evisa',
  },
  '516': {
    mustTryDishes: ['Kapana Street Grill', 'Biltong', 'Potjiekos'],
    bestTime: 'May–Oct (dry wildlife season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Check Namibia e-visa / sticker rules',
    visaCategory: 'evisa',
  },
  '710': {
    mustTryDishes: ['Bunny Chow', 'Braai', 'Bobotie', 'Gatsby'],
    bestTime: 'May–Sep (safari) · Nov–Feb (coast)',
    budgetTier: 'higher',
    budgetApprox: '~₹90k–₹1.5L',
    visaGuide: 'Usually e-visa / embassy visa — check latest',
    visaCategory: 'evisa',
  },
  '894': {
    mustTryDishes: ['Nshima', 'Ifisashi', 'Bream Fish'],
    bestTime: 'May–Oct (Victoria Falls & dry)',
    budgetTier: 'moderate',
    budgetApprox: '~₹85k–₹1.35L',
    visaGuide: 'Usually e-visa / KAZA UniVisa — verify',
    visaCategory: 'evisa',
  },
  '716': {
    mustTryDishes: ['Sadza', 'Nyama (braai)', 'Dovi Peanut Stew'],
    bestTime: 'May–Oct (dry season)',
    budgetTier: 'moderate',
    budgetApprox: '~₹85k–₹1.35L',
    visaGuide: 'Usually e-visa / VOA — confirm officially',
    visaCategory: 'evisa',
  },

  // Oceania & Pacific
  '036': {
    mustTryDishes: ['Meat Pie', 'Vegemite Toast', 'Lamingtons', 'Fish & Chips'],
    bestTime: 'Sep–Nov & Mar–May (mild)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.2L–₹2L+',
    visaGuide: 'Advance visitor visa required — verify',
    visaCategory: 'sticker',
  },
  '184': {
    mustTryDishes: ['Ika Mata', 'Rukau', 'Umukai Feast'],
    bestTime: 'May–Oct (dry & warm)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.4L–₹2.2L+',
    visaGuide: 'Often visa-free for short stays — verify',
    visaCategory: 'easy',
  },
  '554': {
    mustTryDishes: ['Hangi Feast', 'Lamb Roast', 'Pavlova', 'Meat Pie'],
    bestTime: 'Dec–Feb (summer) · Mar–May (autumn)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.3L–₹2.1L+',
    visaGuide: 'Advance visitor visa required — verify',
    visaCategory: 'sticker',
  },
  '090': {
    mustTryDishes: ['Poi & Cassava', 'Fresh Reef Fish', 'Kokoda'],
    bestTime: 'May–Oct (drier trade winds)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.3L–₹2L+',
    visaGuide: 'Check latest permit / visa requirements',
    visaCategory: 'sticker',
  },
  '548': {
    mustTryDishes: ['Laplap', 'Tuluk', 'Coconut Crab'],
    bestTime: 'May–Oct (dry & comfortable)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.2L–₹1.9L+',
    visaGuide: 'Check latest visa-free / entry rules',
    visaCategory: 'easy',
  },
  '242': {
    mustTryDishes: ['Kokoda', 'Lovo Feast', 'Palusami'],
    bestTime: 'May–Oct (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1L–₹1.6L+',
    visaGuide: 'Historically visa-free / VOA — verify',
    visaCategory: 'easy',
  },
  '882': {
    mustTryDishes: ['Oka', 'Palusami', 'Faiai Eleni'],
    bestTime: 'May–Oct (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.2L–₹1.9L+',
    visaGuide: 'Historically entry permit on arrival — verify',
    visaCategory: 'easy',
  },
  '598': {
    mustTryDishes: ['Mumu Pit Roast', 'Kaukau', 'Saksak'],
    bestTime: 'May–Oct (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.3L–₹2.1L+',
    visaGuide: 'Usually e-visa / embassy visa — verify',
    visaCategory: 'evisa',
  },

  // East, South & Southeast Asia
  '392': {
    mustTryDishes: ['Ramen', 'Sushi', 'Takoyaki', 'Okonomiyaki'],
    bestTime: 'Mar–May (sakura) & Oct–Nov (autumn)',
    budgetTier: 'higher',
    budgetApprox: '~₹90k–₹1.4L (hostels & JR passes)',
    visaGuide: 'Advance e-visa / sticker visa — verify',
    visaCategory: 'sticker',
  },
  '496': {
    mustTryDishes: ['Buuz Dumplings', 'Khuushuur', 'Tsuivan Noodles'],
    bestTime: 'Jun–Sep (mild summer)',
    budgetTier: 'moderate',
    budgetApprox: '~₹65k–₹1.1L',
    visaGuide: 'Usually e-visa — verify current list',
    visaCategory: 'evisa',
  },
  '156': {
    mustTryDishes: ['Hot Pot', 'Xiao Long Bao', 'Peking Duck', 'Lamian'],
    bestTime: 'Apr–May & Sep–Oct (mild)',
    budgetTier: 'moderate',
    budgetApprox: '~₹65k–₹1.1L (flights vary)',
    visaGuide: 'Advance sticker visa required — verify',
    visaCategory: 'sticker',
  },
  '158': {
    mustTryDishes: ['Beef Noodle Soup', 'Bubble Tea', 'Stinky Tofu', 'Gua Bao'],
    bestTime: 'Oct–Apr (cool & less humid)',
    budgetTier: 'moderate',
    budgetApprox: '~₹60k–₹95k',
    visaGuide: 'E-visa / TAC if eligible — verify rules',
    visaCategory: 'evisa',
  },
  '410': {
    mustTryDishes: ['Kimchi Jjigae', 'Tteokbokki', 'Bibimbap', 'Korean BBQ'],
    bestTime: 'Apr–May & Sep–Nov (mild)',
    budgetTier: 'moderate',
    budgetApprox: '~₹75k–₹1.2L',
    visaGuide: 'Advance sticker visa usually needed — verify',
    visaCategory: 'sticker',
  },
  '704': {
    mustTryDishes: ['Pho', 'Banh Mi', 'Bun Cha', 'Egg Coffee'],
    bestTime: 'Feb–Apr & Aug–Oct (varies by region)',
    budgetTier: 'pocket',
    budgetApprox: '~₹35k–₹55k (great for budget)',
    visaGuide: 'Usually e-visa — confirm officially',
    visaCategory: 'evisa',
  },
  '608': {
    mustTryDishes: ['Adobo', 'Sinigang', 'Lechon', 'Halo-Halo'],
    bestTime: 'Dec–May (dry season)',
    budgetTier: 'pocket',
    budgetApprox: '~₹40k–₹65k (island hops add cost)',
    visaGuide: 'E-visa / sticker visa (waivers vary) — verify',
    visaCategory: 'evisa',
  },
  '458': {
    mustTryDishes: ['Nasi Lemak', 'Laksa', 'Kolo Mee', 'Satay'],
    bestTime: 'Mar–Oct (drier in Borneo)',
    budgetTier: 'pocket',
    budgetApprox: '~₹35k–₹55k',
    visaGuide: 'Check latest visa-free / MDAC rules',
    visaCategory: 'easy',
  },
  '356': {
    mustTryDishes: ['Dal Baati Churma', 'Idli Dosa', 'Biryani', 'Thukpa'],
    bestTime: 'Oct–Mar (plains) · May–Sep (mountains)',
    budgetTier: 'pocket',
    budgetApprox: '₹8k–₹25k per state (domestic)',
    visaGuide: 'Domestic travel (ID proof only)',
    visaCategory: 'domestic',
  },
  '586': {
    mustTryDishes: ['Nihari', 'Chapli Kebab', 'Karahi', 'Paya'],
    bestTime: 'Oct–Mar (plains) · May–Sep (north)',
    budgetTier: 'pocket',
    budgetApprox: 'Varies — special permit rules apply',
    visaGuide: 'Strict embassy / pilgrimage rules — verify',
    visaCategory: 'sticker',
  },

  // Central Asia & Eurasia
  '860': {
    mustTryDishes: ['Plov', 'Samsa', 'Lagman', 'Shashlik'],
    bestTime: 'Apr–May & Sep–Oct (ideal)',
    budgetTier: 'pocket',
    budgetApprox: '~₹45k–₹70k',
    visaGuide: 'Usually e-visa — verify current portal',
    visaCategory: 'evisa',
  },
  '762': {
    mustTryDishes: ['Qurutob', 'Osh Palov', 'Mantu', 'Non Bread'],
    bestTime: 'Jun–Sep (Pamir passes open)',
    budgetTier: 'pocket',
    budgetApprox: '~₹50k–₹80k (Pamir 4x4 varies)',
    visaGuide: 'Usually e-visa (+ GBAO permit if Pamirs)',
    visaCategory: 'evisa',
  },
  '417': {
    mustTryDishes: ['Beshbarmak', 'Lagman', 'Manty', 'Kymyz'],
    bestTime: 'Jun–Sep (green mountains)',
    budgetTier: 'pocket',
    budgetApprox: '~₹45k–₹75k',
    visaGuide: 'Usually e-visa / sticker — verify latest',
    visaCategory: 'evisa',
  },
  '004': {
    mustTryDishes: ['Kabuli Pulao', 'Mantu', 'Bolani', 'Ashak'],
    bestTime: 'Apr–May & Sep–Oct',
    budgetTier: 'moderate',
    budgetApprox: 'Varies — check local safety & permits',
    visaGuide: 'Check official embassy & advisories strictly',
    visaCategory: 'sticker',
  },
  '398': {
    mustTryDishes: ['Beshbarmak', 'Baursak', 'Kurt', 'Kazy'],
    bestTime: 'May–Sep (summer) · Dec–Feb (snow)',
    budgetTier: 'pocket',
    budgetApprox: '~₹45k–₹70k',
    visaGuide: 'Historically visa-free short stays — verify',
    visaCategory: 'easy',
  },
  '643': {
    mustTryDishes: ['Pelmeni', 'Borscht', 'Blini', 'Pirozhki'],
    bestTime: 'May–Sep (pleasant) · Dec–Feb (winter)',
    budgetTier: 'moderate',
    budgetApprox: '~₹65k–₹1.1L',
    visaGuide: 'Usually e-visa / sticker visa — verify',
    visaCategory: 'evisa',
  },
  '792': {
    mustTryDishes: ['Doner Kebab', 'Baklava', 'Menemen', 'Pide', 'Turkish Tea'],
    bestTime: 'Apr–May & Sep–Oct (mild)',
    budgetTier: 'moderate',
    budgetApprox: '~₹60k–₹95k',
    visaGuide: 'E-visa (if eligible) or sticker — verify',
    visaCategory: 'evisa',
  },

  // Europe & Balkans
  '498': {
    mustTryDishes: ['Mamaliga', 'Placinta', 'Zeama Soup'],
    bestTime: 'May–Sep (warm & sunny)',
    budgetTier: 'pocket',
    budgetApprox: '~₹60k–₹90k (low local costs)',
    visaGuide: 'Usually e-visa — confirm officially',
    visaCategory: 'evisa',
  },
  '008': {
    mustTryDishes: ['Byrek', 'Tave Kosi', 'Fërgesë', 'Trilece'],
    bestTime: 'May–Sep (coast & Alps)',
    budgetTier: 'moderate',
    budgetApprox: '~₹65k–₹1L (budget Europe)',
    visaGuide: 'Usually e-visa / Schengen waiver — verify',
    visaCategory: 'evisa',
  },
  '807': {
    mustTryDishes: ['Tavče Gravče', 'Ajvar', 'Burek', 'Shopska Salad'],
    bestTime: 'May–Sep (lake & mountain season)',
    budgetTier: 'moderate',
    budgetApprox: '~₹65k–₹1L',
    visaGuide: 'Advance sticker visa (or Schengen) — verify',
    visaCategory: 'sticker',
  },
  '688': {
    mustTryDishes: ['Ćevapi', 'Pljeskavica', 'Burek', 'Sarma'],
    bestTime: 'May–Sep (warm & lively)',
    budgetTier: 'moderate',
    budgetApprox: '~₹65k–₹1L',
    visaGuide: 'Check latest Serbia visa rules for Indians',
    visaCategory: 'sticker',
  },
  '499': {
    mustTryDishes: ['Njeguški Pršut', 'Kačamak', 'Burek', 'Black Risotto'],
    bestTime: 'May–Sep (Adriatic coast)',
    budgetTier: 'moderate',
    budgetApprox: '~₹70k–₹1.1L',
    visaGuide: 'Advance visa (or valid Schengen/US) — verify',
    visaCategory: 'sticker',
  },
  '070': {
    mustTryDishes: ['Ćevapi in Somun', 'Burek', 'Begova Čorba', 'Bosnian Coffee'],
    bestTime: 'May–Sep (warm days)',
    budgetTier: 'moderate',
    budgetApprox: '~₹65k–₹1L',
    visaGuide: 'Advance visa (or eligible Schengen) — verify',
    visaCategory: 'sticker',
  },

  // Americas & Caribbean
  '076': {
    mustTryDishes: ['Feijoada', 'Pão de Queijo', 'Açaí Bowl', 'Churrasco'],
    bestTime: 'Apr–Sep (drier in most regions)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L (long-haul flights)',
    visaGuide: 'Advance visitor visa required — verify',
    visaCategory: 'sticker',
  },
  '328': {
    mustTryDishes: ['Pepperpot', 'Cook-Up Rice', 'Roti & Curry'],
    bestTime: 'Feb–Apr & Aug–Nov (drier)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Check latest Guyana visa/VOA rules',
    visaCategory: 'sticker',
  },
  '740': {
    mustTryDishes: ['Pom', 'Mokisi Alesi', 'Saoto Soup', 'Roti'],
    bestTime: 'Feb–Apr & Aug–Nov (drier)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Usually e-visa / tourist card — verify',
    visaCategory: 'evisa',
  },
  '388': {
    mustTryDishes: ['Jerk Chicken', 'Ackee & Saltfish', 'Beef Patty'],
    bestTime: 'Nov–Apr (dry & sunny)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Historically visa-free short stays — verify',
    visaCategory: 'easy',
  },
  '214': {
    mustTryDishes: ['Mofongo', 'La Bandera', 'Tostones'],
    bestTime: 'Dec–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.6L',
    visaGuide: 'Sticker visa (or US/Schengen waiver) — verify',
    visaCategory: 'sticker',
  },
  '084': {
    mustTryDishes: ['Rice & Beans', 'Fry Jacks', 'Ceviche'],
    bestTime: 'Nov–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Sticker visa (or US/Schengen waiver) — verify',
    visaCategory: 'sticker',
  },
  '484': {
    mustTryDishes: ['Tacos al Pastor', 'Tamales', 'Mole', 'Elote'],
    bestTime: 'Nov–Apr (dry & pleasant)',
    budgetTier: 'higher',
    budgetApprox: '~₹1L–₹1.6L',
    visaGuide: 'Embassy visa (or valid US/Schengen) — verify',
    visaCategory: 'sticker',
  },
  '192': {
    mustTryDishes: ['Ropa Vieja', 'Moros y Cristianos', 'Tostones'],
    bestTime: 'Nov–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Usually tourist card / e-visa — verify',
    visaCategory: 'evisa',
  },
  '591': {
    mustTryDishes: ['Sancocho', 'Ceviche', 'Patacones'],
    bestTime: 'Dec–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1L–₹1.6L',
    visaGuide: 'Sticker visa (or US/Schengen waiver) — verify',
    visaCategory: 'sticker',
  },
  '188': {
    mustTryDishes: ['Gallo Pinto', 'Casado', 'Patacones'],
    bestTime: 'Dec–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Sticker visa (or US/Schengen waiver) — verify',
    visaCategory: 'sticker',
  },
  '558': {
    mustTryDishes: ['Gallo Pinto', 'Nacatamal', 'Quesillo'],
    bestTime: 'Nov–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1L–₹1.5L',
    visaGuide: 'Check CA-4 / US visa waiver rules officially',
    visaCategory: 'sticker',
  },
  '340': {
    mustTryDishes: ['Baleadas', 'Sopa de Caracol', 'Plato Típico'],
    bestTime: 'Dec–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1L–₹1.5L',
    visaGuide: 'Check CA-4 / US visa waiver rules officially',
    visaCategory: 'sticker',
  },
  '222': {
    mustTryDishes: ['Pupusas', 'Yuca Frita', 'Sopa de Pata'],
    bestTime: 'Nov–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹95k–₹1.5L',
    visaGuide: 'Check CA-4 / US visa waiver rules officially',
    visaCategory: 'sticker',
  },
  '320': {
    mustTryDishes: ['Pepián', 'Kak\'ik', 'Chuchitos', 'Rellenitos'],
    bestTime: 'Nov–Apr (dry season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1L–₹1.5L',
    visaGuide: 'Check CA-4 / US visa waiver rules officially',
    visaCategory: 'sticker',
  },
  '032': {
    mustTryDishes: ['Empanadas', 'Asado', 'Milanesa', 'Choripán'],
    bestTime: 'Oct–Apr (spring/summer)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.8L (long-haul flights)',
    visaGuide: 'Embassy visa (or AVE with US visa) — verify',
    visaCategory: 'sticker',
  },
  '152': {
    mustTryDishes: ['Completo', 'Pastel de Choclo', 'Cazuela', 'Empanadas'],
    bestTime: 'Oct–Mar (Patagonia & north)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.2L–₹1.9L',
    visaGuide: 'Embassy visa (or valid US visa) — verify',
    visaCategory: 'sticker',
  },
  '068': {
    mustTryDishes: ['Salteñas', 'Silpancho', 'Api con Pastel'],
    bestTime: 'May–Oct (dry & Uyuni clear skies)',
    budgetTier: 'higher',
    budgetApprox: '~₹1L–₹1.6L (low local prices)',
    visaGuide: 'Often VOA / embassy visa — verify latest',
    visaCategory: 'evisa',
  },
  '604': {
    mustTryDishes: ['Ceviche', 'Lomo Saltado', 'Anticuchos', 'Aji de Gallina'],
    bestTime: 'May–Sep (dry Andes season)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Embassy visa (or valid US/Schengen) — verify',
    visaCategory: 'sticker',
  },
  '170': {
    mustTryDishes: ['Bandeja Paisa', 'Arepas', 'Ajiaco', 'Empanadas'],
    bestTime: 'Dec–Mar & Jul–Aug (drier)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.1L–₹1.7L',
    visaGuide: 'Embassy visa (or valid US/Schengen) — verify',
    visaCategory: 'sticker',
  },
  '840': {
    mustTryDishes: ['Poke Bowl', 'Kalua Pork', 'Shave Ice', 'Loco Moco'],
    bestTime: 'Apr–May & Sep–Nov (less crowded)',
    budgetTier: 'higher',
    budgetApprox: '~₹1.5L–₹2.5L+ (Hawaii USA)',
    visaGuide: 'Valid US B1/B2 visa required — verify',
    visaCategory: 'sticker',
  },

  // Polar
  '010': {
    mustTryDishes: ['Expedition ship meals (no native cuisine)'],
    bestTime: 'Nov–Mar (austral summer)',
    budgetTier: 'higher',
    budgetApprox: '₹5L+ (expedition cruise)',
    visaGuide: 'No country visa; Argentina/Chile transit visa needed',
    visaCategory: 'special',
  },
};

export function getCountryGuide(countryCode?: string): CountryGuide | null {
  if (!countryCode) return null;
  const code = String(countryCode).padStart(3, '0');
  return COUNTRY_GUIDES[code] ?? null;
}

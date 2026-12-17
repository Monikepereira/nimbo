/**
 * Destinos que o Nimbo Assistant conhece. Lugares e passeios reais e conhecidos
 * (o app avisa: "check before you travel"). Cada um tem um aeroporto do app.
 */
export type Tag = 'beach' | 'mountains' | 'cosy' | 'evenings' | 'romantic' | 'culture' | 'hiking' | 'nightlife' | 'city'

export const TAG_LABEL: Record<Tag, string> = {
  beach: 'Beach',
  mountains: 'Mountains',
  cosy: 'Cosy small town',
  evenings: 'Restaurants at night',
  romantic: 'Romantic',
  culture: 'History and culture',
  hiking: 'Hiking and nature',
  nightlife: 'Nightlife',
  city: 'Big city',
}

export type Destination = {
  id: string
  placeId: string // aeroporto ou "city:..." do app
  name: string
  country: string
  tags: Tag[]
  /** Meses bons (1 a 12). */
  months: number[]
  blurb: string
  plan: { title: string; text: string }[]
}

const SUMMER = [5, 6, 7, 8, 9, 10]
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

export const DESTINATIONS: Destination[] = [
  {
    id: 'mallorca', placeId: 'PMI', name: 'Palma de Mallorca', country: 'Spain',
    tags: ['beach', 'mountains', 'cosy', 'evenings', 'romantic', 'hiking'], months: [4, ...SUMMER],
    blurb: 'Beaches, the Tramuntana mountains and the stone village of Sóller for slow evenings.',
    plan: [
      { title: 'Palma', text: 'Walk the old town to La Seu cathedral by the sea. Dinner in the Santa Catalina neighbourhood.' },
      { title: 'Sóller', text: 'Take the old wooden train from Palma to Sóller, then the tram down to the port for a swim and sunset.' },
      { title: 'Tramuntana', text: 'Visit the hill villages of Valldemossa and Deià, and finish at a small cove on the coast.' },
    ],
  },
  {
    id: 'nice', placeId: 'NCE', name: 'Nice', country: 'France',
    tags: ['beach', 'mountains', 'cosy', 'evenings', 'romantic', 'culture'], months: [4, ...SUMMER],
    blurb: 'The French Riviera: sea, hill villages like Èze and a lively old town at night.',
    plan: [
      { title: 'Nice', text: 'Walk the Promenade des Anglais, then the old town and Castle Hill for the view. Dinner in Vieux Nice.' },
      { title: 'Èze', text: 'Visit the hilltop village of Èze and walk the path down to the sea at Èze-sur-Mer.' },
      { title: 'Villefranche', text: 'Swim in the bay of Villefranche-sur-Mer, then an evening in Saint-Paul-de-Vence.' },
    ],
  },
  {
    id: 'amalfi', placeId: 'NAP', name: 'Amalfi Coast (via Naples)', country: 'Italy',
    tags: ['beach', 'mountains', 'cosy', 'evenings', 'romantic', 'hiking'], months: SUMMER,
    blurb: 'Cliffside towns like Positano and Ravello, with sea views at every dinner.',
    plan: [
      { title: 'Positano', text: 'Get settled in Positano, swim at the main beach and have dinner with a view of the town.' },
      { title: 'Path of the Gods', text: 'Hike the Sentiero degli Dei above the coast, then rest in Amalfi town.' },
      { title: 'Ravello', text: 'Visit the gardens of Villa Rufolo in Ravello. On the way back, a pizza night in Naples.' },
    ],
  },
  {
    id: 'kotor', placeId: 'TIV', name: 'Kotor Bay (via Tivat)', country: 'Montenegro',
    tags: ['beach', 'mountains', 'cosy', 'evenings', 'romantic', 'culture', 'hiking'], months: SUMMER,
    blurb: 'A walled old town under steep mountains, on a calm bay.',
    plan: [
      { title: 'Kotor', text: 'Wander the old town streets and have dinner in one of its small squares.' },
      { title: 'Fortress', text: 'Climb to the Fortress of San Giovanni early in the morning for the view of the bay.' },
      { title: 'Perast', text: 'Visit the small town of Perast and take a boat to Our Lady of the Rocks.' },
    ],
  },
  {
    id: 'dubrovnik', placeId: 'DBV', name: 'Dubrovnik', country: 'Croatia',
    tags: ['beach', 'mountains', 'evenings', 'romantic', 'culture'], months: SUMMER,
    blurb: 'Stone city walls over the sea, islands nearby and sunsets from Mount Srđ.',
    plan: [
      { title: 'Old town', text: 'Walk the city walls in the morning, when it is cooler. Dinner inside the old town.' },
      { title: 'Lokrum', text: 'Take the short boat to Lokrum island to swim, then the cable car up Mount Srđ for sunset.' },
      { title: 'Cavtat', text: 'A quiet day in the small seaside town of Cavtat.' },
    ],
  },
  {
    id: 'split', placeId: 'SPU', name: 'Split', country: 'Croatia',
    tags: ['beach', 'evenings', 'culture', 'nightlife', 'cosy'], months: SUMMER,
    blurb: 'A Roman palace full of cafés, and islands one boat away.',
    plan: [
      { title: 'Split', text: "Explore Diocletian's Palace and the Riva promenade. Sunset on Marjan hill." },
      { title: 'Hvar', text: 'Take a boat to Hvar for beaches by day and a lively evening.' },
      { title: 'Trogir', text: 'Visit the small island town of Trogir.' },
    ],
  },
  {
    id: 'santorini', placeId: 'JTR', name: 'Santorini', country: 'Greece',
    tags: ['beach', 'romantic', 'evenings', 'cosy', 'hiking'], months: SUMMER,
    blurb: 'White villages on a volcano cliff and some of the most famous sunsets in Europe.',
    plan: [
      { title: 'Fira', text: 'Walk along the caldera in Fira and have dinner facing the sea.' },
      { title: 'Caldera walk', text: 'Hike the cliff path from Fira to Oia and stay for the sunset in Oia.' },
      { title: 'Beaches', text: 'A day at the dark-sand beaches of Kamari or Perissa, and a local wine tasting.' },
    ],
  },
  {
    id: 'madeira', placeId: 'FNC', name: 'Madeira (Funchal)', country: 'Portugal',
    tags: ['mountains', 'hiking', 'cosy', 'evenings', 'romantic'], months: ALL,
    blurb: 'Green mountains, walks along the levadas and mild weather all year.',
    plan: [
      { title: 'Funchal', text: 'Walk the old town and its painted doors on Rua de Santa Maria. Dinner nearby.' },
      { title: 'Monte', text: 'Take the cable car up to Monte and ride down in a traditional wicker toboggan.' },
      { title: 'Mountains', text: 'Go up Pico do Arieiro for the view, or walk a levada through the forest.' },
    ],
  },
  {
    id: 'tenerife', placeId: 'TFS', name: 'Tenerife', country: 'Spain',
    tags: ['beach', 'mountains', 'hiking', 'nightlife'], months: ALL,
    blurb: 'Sun in winter, a volcano to climb and black-sand beaches.',
    plan: [
      { title: 'Coast', text: 'A beach day in the south of the island.' },
      { title: 'Teide', text: 'Visit Teide National Park and take the cable car up the volcano.' },
      { title: 'La Laguna', text: 'Walk the colourful old town of San Cristóbal de La Laguna.' },
    ],
  },
  {
    id: 'malaga', placeId: 'AGP', name: 'Málaga', country: 'Spain',
    tags: ['beach', 'mountains', 'evenings', 'culture', 'cosy', 'hiking'], months: [3, 4, ...SUMMER],
    blurb: 'A sunny city by the sea, with white mountain villages close by.',
    plan: [
      { title: 'Málaga', text: 'Visit the Alcazaba and the old town, then tapas for dinner.' },
      { title: 'Nerja and Frigiliana', text: 'Swim in Nerja and walk the white village of Frigiliana at sunset.' },
      { title: 'Caminito del Rey', text: 'Walk the Caminito del Rey through the gorge (book ahead).' },
    ],
  },
  {
    id: 'sicily', placeId: 'CTA', name: 'Taormina (via Catania)', country: 'Italy',
    tags: ['beach', 'mountains', 'cosy', 'evenings', 'romantic', 'culture'], months: [4, ...SUMMER],
    blurb: 'A hill town over the sea, with Mount Etna in the background.',
    plan: [
      { title: 'Taormina', text: 'Visit the ancient theatre and walk Corso Umberto in the evening.' },
      { title: 'Isola Bella', text: 'Go down to the small beach of Isola Bella for a swim.' },
      { title: 'Etna', text: 'A guided trip up Mount Etna, Europe’s most active volcano.' },
    ],
  },
  {
    id: 'corfu', placeId: 'CFU', name: 'Corfu', country: 'Greece',
    tags: ['beach', 'cosy', 'evenings', 'romantic', 'culture'], months: SUMMER,
    blurb: 'A Venetian old town and green coves on the Ionian Sea.',
    plan: [
      { title: 'Corfu Town', text: 'Walk the old town and the Liston arcades. Dinner in a small taverna.' },
      { title: 'Paleokastritsa', text: 'Swim in the coves of Paleokastritsa on the west coast.' },
      { title: 'Villages', text: 'Drive up to the hill villages and the view from Mount Pantokrator.' },
    ],
  },
  {
    id: 'algarve', placeId: 'FAO', name: 'Algarve (via Faro)', country: 'Portugal',
    tags: ['beach', 'cosy', 'evenings', 'hiking'], months: [4, ...SUMMER],
    blurb: 'Golden cliffs, sea caves and calm fishing towns.',
    plan: [
      { title: 'Lagos', text: 'Walk the cliffs at Ponta da Piedade and have dinner in Lagos.' },
      { title: 'Benagil', text: 'Take a boat or kayak to the Benagil sea cave.' },
      { title: 'Tavira', text: 'A slow day in the riverside town of Tavira.' },
    ],
  },
  {
    id: 'lisbon', placeId: 'LIS', name: 'Lisbon', country: 'Portugal',
    tags: ['city', 'beach', 'evenings', 'culture', 'nightlife', 'romantic'], months: ALL,
    blurb: 'Hills, trams, fado at night and beaches a short train away.',
    plan: [
      { title: 'Alfama', text: 'Ride tram 28, walk Alfama and listen to fado at dinner.' },
      { title: 'Sintra', text: 'Visit Pena Palace and the gardens of Sintra.' },
      { title: 'Cascais', text: 'Take the train along the coast to the beaches of Cascais.' },
    ],
  },
  {
    id: 'porto', placeId: 'OPO', name: 'Porto', country: 'Portugal',
    tags: ['city', 'evenings', 'romantic', 'culture', 'cosy'], months: ALL,
    blurb: 'A riverside city of tiled houses and port wine cellars.',
    plan: [
      { title: 'Ribeira', text: 'Walk down to the Ribeira and cross the Dom Luís I bridge at sunset.' },
      { title: 'Gaia', text: 'Visit a port wine cellar in Vila Nova de Gaia.' },
      { title: 'Douro', text: 'A day trip to the vineyards of the Douro Valley.' },
    ],
  },
  {
    id: 'barcelona', placeId: 'BCN', name: 'Barcelona', country: 'Spain',
    tags: ['city', 'beach', 'evenings', 'culture', 'nightlife'], months: [3, 4, ...SUMMER],
    blurb: 'Gaudí, beaches in the city and late dinners.',
    plan: [
      { title: 'Gaudí', text: 'Visit the Sagrada Família (book ahead) and Park Güell.' },
      { title: 'Gothic Quarter', text: 'Walk the Gothic Quarter and El Born, then dinner and drinks.' },
      { title: 'Montjuïc', text: 'Go up Montjuïc, then a sunset at Barceloneta beach.' },
    ],
  },
  {
    id: 'venice', placeId: 'VCE', name: 'Venice', country: 'Italy',
    tags: ['romantic', 'culture', 'evenings', 'cosy'], months: [3, 4, 5, 6, 9, 10, 11],
    blurb: 'Canals with no cars, and quiet islands when the crowds go home.',
    plan: [
      { title: 'San Marco', text: "Visit St Mark's Square early, then get lost in the small streets." },
      { title: 'Islands', text: 'Take the vaporetto to the colourful houses of Burano.' },
      { title: 'Evening', text: 'A gondola ride or a walk along the Zattere at sunset.' },
    ],
  },
  {
    id: 'paris', placeId: 'city:Paris|FR', name: 'Paris', country: 'France',
    tags: ['city', 'romantic', 'evenings', 'culture'], months: ALL,
    blurb: 'Museums, cafés and evening walks along the Seine.',
    plan: [
      { title: 'Seine', text: 'Walk from Notre-Dame along the Seine to the Eiffel Tower.' },
      { title: 'Montmartre', text: 'Explore Montmartre and the Sacré-Cœur, dinner in a small bistro.' },
      { title: 'Museums', text: "Choose the Louvre or the Musée d'Orsay, then the Marais in the evening." },
    ],
  },
  {
    id: 'prague', placeId: 'PRG', name: 'Prague', country: 'Czechia',
    tags: ['city', 'culture', 'romantic', 'evenings', 'nightlife'], months: ALL,
    blurb: 'A fairy-tale old town, a castle on the hill and cosy beer halls.',
    plan: [
      { title: 'Old Town', text: 'See the Astronomical Clock and cross Charles Bridge early in the morning.' },
      { title: 'Castle', text: 'Visit Prague Castle and walk down through Malá Strana.' },
      { title: 'Views', text: 'Walk up Petřín hill, then dinner in a traditional beer hall.' },
    ],
  },
  {
    id: 'innsbruck', placeId: 'INN', name: 'Innsbruck', country: 'Austria',
    tags: ['mountains', 'hiking', 'cosy', 'evenings'], months: ALL,
    blurb: 'An Alpine town where a cable car takes you from the centre to the peaks.',
    plan: [
      { title: 'Old town', text: 'Walk the old town and see the Golden Roof.' },
      { title: 'Nordkette', text: 'Take the funicular and cable car up the Nordkette for the Alps view (or skiing in winter).' },
      { title: 'Hall in Tirol', text: 'A short trip to the medieval town of Hall in Tirol.' },
    ],
  },
]

export const destinationById = (id: string) => DESTINATIONS.find((d) => d.id === id)

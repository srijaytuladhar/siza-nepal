'use server';

import { createClient } from '@supabase/supabase-js';

// Types representing our DB entities
export interface Review {
  author: string;
  rating: number;
  text: string;
  date: string;
}

export interface LocationMetadata {
  is_laptop_friendly?: boolean;
  has_live_music?: boolean;
  cuisine_type?: string;
  has_hostel_dorms?: boolean;
  is_boutique?: boolean;
  trekking_permits_required?: boolean;
  difficulty?: 'easy' | 'moderate' | 'challenging';
  best_season?: string;
  local_payment_tips?: string;
  airport_transport?: string;
  entry_fee_usd?: number;
  entry_fee_npr?: number;
  fonepay_supported?: boolean;
  esewa_supported?: boolean;
  is_weekend_getaway?: boolean;
  altitude_meters?: number;
  google_map_embed?: string;
  reviews?: Review[];
  image_url?: string;
}

export interface Location {
  id: string;
  name: string;
  description: string;
  category: 'place' | 'hotel' | 'restaurant';
  latitude: number;
  longitude: number;
  region: string;
  price_tier: '$' | '$$' | '$$$';
  target_audience: 'local' | 'tourist' | 'both';
  metadata: LocationMetadata;
  created_at?: string;
}

export interface Itinerary {
  id: string;
  title: string;
  description: string;
  duration_days: number;
  budget_category: 'budget' | 'mid-range' | 'luxury';
  created_by: string;
  target_audience: 'local' | 'tourist' | 'both';
  created_at?: string;
}

export interface ItineraryStep {
  id: string;
  itinerary_id: string;
  day_number: number;
  sequence_number: number;
  location_id: string;
  notes: string;
  location?: Location;
}

export interface ItineraryWithSteps extends Itinerary {
  steps: ItineraryStep[];
}

export interface FilterParams {
  audience?: 'local' | 'tourist';
  category?: 'all' | 'place' | 'hotel' | 'restaurant';
  priceTier?: 'all' | '$' | '$$' | '$$$';
  isLaptopFriendly?: boolean;
  needsPermits?: boolean;
  isBudgetFriendly?: boolean;
  searchQuery?: string;
}

// -------------------------------------------------------------
// Seed / Mock Data for Offline Sandbox Mode (WOW details & premium copy)
// -------------------------------------------------------------
const MOCK_LOCATIONS: Location[] = [
  {
    id: 'loc-1',
    name: 'Boudhanath Stupa',
    description: 'One of the largest spherical stupas in the world. A spiritual sanctuary filled with peaceful chanting, spinning prayer wheels, and rich Tibetan butter tea fragrance.',
    category: 'place',
    latitude: 27.7215,
    longitude: 85.3620,
    region: 'Kathmandu',
    price_tier: '$',
    target_audience: 'both',
    metadata: {
      entry_fee_usd: 4.00,
      entry_fee_npr: 100,
      local_payment_tips: 'Cash only at gates. Card payments are not accepted at the entry booth.',
      is_weekend_getaway: false,
      esewa_supported: false,
      fonepay_supported: true,
      airport_transport: 'Taxi available from airport (approx 20 mins)',
      google_map_embed: 'https://maps.google.com/maps?q=Boudhanath%20Stupa%20Kathmandu&t=&z=15&ie=UTF8&iwloc=&output=embed',
      image_url: '/boudhanath_stupa.png',
      reviews: [
        { author: 'Tenzing Sherpa', rating: 5, text: 'A truly divine and peaceful environment. Best time to visit is around sunset.', date: '2026-05-12' },
        { author: 'Clara Oswald', rating: 5, text: 'Incredibly peaceful! The chanting from surrounding monasteries is beautiful.', date: '2026-04-20' }
      ]
    }
  },
  {
    id: 'loc-2',
    name: 'Himalayan Java Cafe, Pokhara',
    description: 'A cozy premium coffee sanctuary overlooking Fewa Lake. Excellent high-speed WiFi, plenty of power outlets, and single-origin Nepalese coffee beans.',
    category: 'restaurant',
    latitude: 28.2096,
    longitude: 83.9584,
    region: 'Pokhara',
    price_tier: '$$',
    target_audience: 'both',
    metadata: {
      is_laptop_friendly: true,
      cuisine_type: 'Coffee & Bakery',
      local_payment_tips: 'Fonepay/eSewa scanning available directly at the billing counter.',
      fonepay_supported: true,
      esewa_supported: true,
      airport_transport: '10 mins drive from Pokhara International Airport',
      entry_fee_npr: 0,
      entry_fee_usd: 0,
      google_map_embed: 'https://maps.google.com/maps?q=Himalayan%20Java%20Lakeside%20Pokhara&t=&z=15&ie=UTF8&iwloc=&output=embed',
      image_url: '/himalayan_cafe.png',
      reviews: [
        { author: 'Aayush Shrestha', rating: 5, text: 'Great place to work with laptop. The lake view is stunning.', date: '2026-06-01' },
        { author: 'David Miller', rating: 4, text: 'Solid iced latte and dependable high-speed internet.', date: '2026-05-24' }
      ]
    }
  },
  {
    id: 'loc-3',
    name: 'The Dwarika Hotel',
    description: 'A luxury sanctuary mimicking a royal palace. Houses a monumental collection of 14th-century woodwork. Offers a high-end cultural immersion.',
    category: 'hotel',
    latitude: 27.7015,
    longitude: 85.3456,
    region: 'Kathmandu',
    price_tier: '$$$',
    target_audience: 'tourist',
    metadata: {
      is_boutique: true,
      airport_transport: 'Complimentary private VIP airport shuttle included.',
      local_payment_tips: 'Accepts all major international credit cards (Visa, Mastercard, Amex).',
      entry_fee_usd: 250,
      entry_fee_npr: 32000,
      has_live_music: true,
      google_map_embed: 'https://maps.google.com/maps?q=The%20Dwarika%27s%20Hotel%20Kathmandu&t=&z=15&ie=UTF8&iwloc=&output=embed',
      image_url: '/dwarika_hotel.png',
      reviews: [
        { author: 'Evelyn Bennett', rating: 5, text: 'An absolute masterpiece of preservation and hospitality. Felt like royalty.', date: '2026-03-15' },
        { author: 'Ramesh Thapa', rating: 5, text: 'Superb cultural heritage hotel. Worth every single cent.', date: '2026-04-10' }
      ]
    }
  },
  {
    id: 'loc-4',
    name: 'Namche Bazaar Heritage Lodge',
    description: 'A warm Sherpa boutique lodge perched in the horseshoe-shaped Namche Bazaar. Perfect acclimatization base with gorgeous views of Kongde Ri.',
    category: 'hotel',
    latitude: 27.8069,
    longitude: 86.7140,
    region: 'Solukhumbu',
    price_tier: '$$',
    target_audience: 'both',
    metadata: {
      has_hostel_dorms: false,
      trekking_permits_required: true,
      difficulty: 'moderate',
      best_season: 'Autumn / Spring',
      local_payment_tips: 'Cash highly recommended; satellite internet terminals support Fonepay intermittently.',
      entry_fee_usd: 30,
      entry_fee_npr: 2000,
      altitude_meters: 3440,
      google_map_embed: 'https://maps.google.com/maps?q=Namche%20Bazaar&t=&z=14&ie=UTF8&iwloc=&output=embed',
      image_url: '/dwarika_hotel.png',
      reviews: [
        { author: 'Pierre Dubois', rating: 5, text: 'Warm rooms, electric blankets, and breathtaking Everest vistas.', date: '2026-05-02' },
        { author: 'Pasang Lhamu', rating: 4, text: 'Comfortable lodge with great Sherpa hospitality in Namche.', date: '2026-04-29' }
      ]
    }
  },
  {
    id: 'loc-5',
    name: 'Dhulikhel Boutique Resort',
    description: 'A beautiful hillside retreat for catching sunrise panoramas over 20 Himalayan peaks. Famous for organic farm-to-table dining and peaceful meditation decks.',
    category: 'hotel',
    latitude: 27.6189,
    longitude: 85.5388,
    region: 'Kavre',
    price_tier: '$$',
    target_audience: 'local',
    metadata: {
      is_weekend_getaway: true,
      fonepay_supported: true,
      esewa_supported: true,
      local_payment_tips: 'Get 10% discount if paying via Fonepay direct transfer.',
      entry_fee_npr: 0,
      entry_fee_usd: 0,
      google_map_embed: 'https://maps.google.com/maps?q=Dhulikhel&t=&z=14&ie=UTF8&iwloc=&output=embed',
      image_url: '/dwarika_hotel.png',
      reviews: [
        { author: 'Binod Adhikari', rating: 5, text: 'Perfect weekend escape with family. Scenic views and delicious food.', date: '2026-05-18' },
        { author: 'Sita Pandey', rating: 5, text: 'Quiet, clean, and has amazing sunrise views.', date: '2026-06-03' }
      ]
    }
  },
  {
    id: 'loc-6',
    name: 'Lhakpa Sherpa Restaurant, Lukla',
    description: 'Known for nourishing Dal Bhat power meals that fuel hikers for Everest Base Camp. Very friendly atmosphere and trekking guidance.',
    category: 'restaurant',
    latitude: 27.6878,
    longitude: 86.7314,
    region: 'Solukhumbu',
    price_tier: '$',
    target_audience: 'both',
    metadata: {
      cuisine_type: 'Sherpa & Nepalese Traditional',
      trekking_permits_required: true,
      local_payment_tips: 'Accepts cash or local bank transfers via eSewa.',
      fonepay_supported: false,
      esewa_supported: true,
      entry_fee_npr: 0,
      entry_fee_usd: 0,
      google_map_embed: 'https://maps.google.com/maps?q=Tenzing-Hillary%20Airport%20Lukla&t=&z=15&ie=UTF8&iwloc=&output=embed',
      image_url: '/himalayan_cafe.png',
      reviews: [
        { author: 'John Doe', rating: 5, text: 'The fuel (Dal Bhat) you need before and after the trek! Lhakpa is super friendly.', date: '2026-05-10' }
      ]
    }
  },
  {
    id: 'loc-7',
    name: 'Chitwan Wildlife Safari Park',
    description: 'A lush subtropical jungle sanctuary home to rare single-horn rhinos, Royal Bengal Tigers, and colorful exotic birds. Best explored by canoe or guided foot safari.',
    category: 'place',
    latitude: 27.5312,
    longitude: 84.4503,
    region: 'Chitwan',
    price_tier: '$$',
    target_audience: 'both',
    metadata: {
      entry_fee_usd: 15.00,
      entry_fee_npr: 150,
      local_payment_tips: 'Fonpay accepted at most tourist counters. National park permit is required before entering.',
      is_weekend_getaway: true,
      fonepay_supported: true,
      esewa_supported: true,
      google_map_embed: 'https://maps.google.com/maps?q=Chitwan%20National%20Park&t=&z=14&ie=UTF8&iwloc=&output=embed',
      image_url: '/chitwan.png',
      reviews: [
        { author: 'Emily Watson', rating: 5, text: 'Saw three rhinos and a crocodile! Incredible biodiversity.', date: '2026-05-30' },
        { author: 'Sujan Thapa', rating: 5, text: 'Very pleasant boat ride and deep wilderness immersion. Excellent weekend destination.', date: '2026-06-02' }
      ]
    }
  },
  {
    id: 'loc-8',
    name: 'Sarangkot Sunrise Point',
    description: 'A legendary hilltop look-out in Pokhara. Witness the golden sun rays lighting up the entire Annapurna, Dhaulagiri, and Machapuchare (Fishtail) range.',
    category: 'place',
    latitude: 28.2439,
    longitude: 83.9486,
    region: 'Pokhara',
    price_tier: '$',
    target_audience: 'both',
    metadata: {
      entry_fee_usd: 1.00,
      entry_fee_npr: 50,
      local_payment_tips: 'Carry small change in NPR cash for the gate entry ticket.',
      is_weekend_getaway: false,
      fonepay_supported: true,
      esewa_supported: false,
      google_map_embed: 'https://maps.google.com/maps?q=Sarangkot%20View%20Tower&t=&z=14&ie=UTF8&iwloc=&output=embed',
      image_url: '/boudhanath_stupa.png',
      reviews: [
        { author: 'Alex Rivera', rating: 5, text: 'Unbelievable sunrise scenery. Paragliding from here is a peak adventure.', date: '2026-05-25' }
      ]
    }
  },
  {
    id: 'loc-9',
    name: 'Swayambhunath Stupa (Monkey Temple)',
    description: 'An ancient religious complex atop a hill in Kathmandu Valley. Offers 360-degree views of the capital city and features resident holy monkeys.',
    category: 'place',
    latitude: 27.7149,
    longitude: 85.2905,
    region: 'Kathmandu',
    price_tier: '$',
    target_audience: 'both',
    metadata: {
      entry_fee_usd: 2.50,
      entry_fee_npr: 50,
      local_payment_tips: 'Payment is cash only. Prepare for climbing a steep stone staircase.',
      is_weekend_getaway: false,
      fonepay_supported: false,
      esewa_supported: false,
      google_map_embed: 'https://maps.google.com/maps?q=Swayambhunath%20Stupa%20Kathmandu&t=&z=15&ie=UTF8&iwloc=&output=embed',
      image_url: '/boudhanath_stupa.png',
      reviews: [
        { author: 'Liam Gallagher', rating: 5, text: 'Stunning cultural site. The monkeys are active so hold onto your snacks!', date: '2026-04-18' }
      ]
    }
  }
];

const MOCK_ITINERARIES: ItineraryWithSteps[] = [
  {
    id: 'iti-1',
    title: 'Spiritual Kathmandu & Hill Escape',
    description: 'A classic introduction to Kathmandu Valley’s ancient heritage combined with a refreshing weekend getaway to the hills.',
    duration_days: 3,
    budget_category: 'mid-range',
    created_by: 'Platform Curator',
    target_audience: 'both',
    steps: [
      {
        id: 'step-1-1',
        itinerary_id: 'iti-1',
        day_number: 1,
        sequence_number: 1,
        location_id: 'loc-1',
        notes: 'Arrive early at Boudhanath Stupa to join locals for kora (circumambulation) as monks chant morning prayers.',
        location: MOCK_LOCATIONS[0],
      },
      {
        id: 'step-1-2',
        itinerary_id: 'iti-1',
        day_number: 2,
        sequence_number: 1,
        location_id: 'loc-3',
        notes: 'Indulge in a royal high tea or cultural dinner tour at Dwarika’s Hotel.',
        location: MOCK_LOCATIONS[2],
      },
      {
        id: 'step-1-3',
        itinerary_id: 'iti-1',
        day_number: 3,
        sequence_number: 1,
        location_id: 'loc-5',
        notes: 'Head out to Dhulikhel Resort to witness an unforgettable Himalayan sunrise.',
        location: MOCK_LOCATIONS[4],
      }
    ]
  },
  {
    id: 'iti-2',
    title: 'Everest Gateway Trekking & Acclimatization Route',
    description: 'Designed specifically for adventure explorers embarking on Everest Base Camp, starting with landing in Lukla and trekking to Namche.',
    duration_days: 4,
    budget_category: 'luxury',
    created_by: 'Mountain Guide Association',
    target_audience: 'tourist',
    steps: [
      {
        id: 'step-2-1',
        itinerary_id: 'iti-2',
        day_number: 1,
        sequence_number: 1,
        location_id: 'loc-6',
        notes: 'Land at Lukla, stock up on gear, and enjoy a hearty Dal Bhat at Lhakpa Restaurant.',
        location: MOCK_LOCATIONS[5],
      },
      {
        id: 'step-2-2',
        itinerary_id: 'iti-2',
        day_number: 2,
        sequence_number: 1,
        location_id: 'loc-4',
        notes: 'Hike up to Namche Bazaar and check into the Heritage Lodge. Spend the afternoon hydrating.',
        location: MOCK_LOCATIONS[3],
      }
    ]
  }
];

// Initialize Supabase Client dynamically
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Boolean check to see if database queries are active
const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey) : null;

// -------------------------------------------------------------
// Server Action: Get Suggested Locations
// -------------------------------------------------------------
export async function getSuggestions(filters: FilterParams = {}): Promise<Location[]> {
  const {
    audience = 'tourist',
    category = 'all',
    priceTier = 'all',
    isLaptopFriendly = false,
    needsPermits = false,
    isBudgetFriendly = false,
    searchQuery = ''
  } = filters;

  if (!isSupabaseConfigured) {
    // Return filtered Mock Data in offline/sandbox mode
    let results = [...MOCK_LOCATIONS];

    // Filter by text search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      results = results.filter(
        (loc) =>
          loc.name.toLowerCase().includes(query) ||
          loc.description.toLowerCase().includes(query) ||
          loc.region.toLowerCase().includes(query)
      );
    }

    // Filter by category
    if (category !== 'all') {
      results = results.filter((loc) => loc.category === category);
    }

    // Filter by price tier
    if (priceTier !== 'all') {
      results = results.filter((loc) => loc.price_tier === priceTier);
    }

    // Filter by target audience prioritizations
    // If 'tourist', show all except items marked exclusively for 'local' unless they match 'both'
    // If 'local', show items marked for 'local' or 'both'
    // Also, we sort them so that items targeting the selected audience specifically come first!
    results = results.filter((loc) => {
      if (audience === 'tourist') {
        return loc.target_audience === 'tourist' || loc.target_audience === 'both';
      } else {
        return loc.target_audience === 'local' || loc.target_audience === 'both';
      }
    });

    // Sort to prioritize exact target audience matches
    results.sort((a, b) => {
      if (a.target_audience === audience && b.target_audience !== audience) return -1;
      if (a.target_audience !== audience && b.target_audience === audience) return 1;
      return 0;
    });

    // High intent filters
    if (isLaptopFriendly) {
      results = results.filter((loc) => loc.metadata.is_laptop_friendly === true);
    }

    if (needsPermits) {
      results = results.filter((loc) => loc.metadata.trekking_permits_required === true);
    }

    if (isBudgetFriendly) {
      results = results.filter((loc) => loc.price_tier === '$' || loc.metadata.entry_fee_usd === 0 || (loc.metadata.entry_fee_npr !== undefined && loc.metadata.entry_fee_npr <= 100));
    }

    return results;
  }

  // -------------------------------------------------------------
  // Live Supabase / PostgreSQL Query Implementation
  // -------------------------------------------------------------
  try {
    let queryBuilder = supabase!.from('locations').select('*');

    // 1. Text Search
    if (searchQuery.trim()) {
      queryBuilder = queryBuilder.or(`name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,region.ilike.%${searchQuery}%`);
    }

    // 2. Category Filter
    if (category !== 'all') {
      queryBuilder = queryBuilder.eq('category', category);
    }

    // 3. Price Tier Filter
    if (priceTier !== 'all') {
      queryBuilder = queryBuilder.eq('price_tier', priceTier);
    }

    // 4. Audience Filter (Fetch items for matching audience or both)
    queryBuilder = queryBuilder.in('target_audience', [audience, 'both']);

    // 5. JSONB High-Intent Filters
    if (isLaptopFriendly) {
      queryBuilder = queryBuilder.eq('metadata->>is_laptop_friendly', 'true');
    }
    if (needsPermits) {
      queryBuilder = queryBuilder.eq('metadata->>trekking_permits_required', 'true');
    }

    let { data, error } = await queryBuilder;

    if (error) throw error;
    if (!data) return [];

    let locations = data as Location[];

    // 6. Local Budget-Friendly fallback filters
    if (isBudgetFriendly) {
      locations = locations.filter(
        (loc) =>
          loc.price_tier === '$' ||
          loc.metadata.entry_fee_usd === 0 ||
          (loc.metadata.entry_fee_npr !== undefined && loc.metadata.entry_fee_npr <= 100)
      );
    }

    // 7. Sort by audience priority: exact target audience matches first
    locations.sort((a, b) => {
      if (a.target_audience === audience && b.target_audience !== audience) return -1;
      if (a.target_audience !== audience && b.target_audience === audience) return 1;
      return 0;
    });

    return locations;
  } catch (err) {
    console.error('Supabase query error, falling back to mock data:', err);
    return MOCK_LOCATIONS;
  }
}

// -------------------------------------------------------------
// Server Action: Get Suggested Itineraries
// -------------------------------------------------------------
export async function getItineraries(audience: 'local' | 'tourist' = 'tourist'): Promise<ItineraryWithSteps[]> {
  if (!isSupabaseConfigured) {
    // Filter itineraries by matching audience
    let results = MOCK_ITINERARIES.filter(
      (iti) => iti.target_audience === audience || iti.target_audience === 'both'
    );

    // Prioritize target_audience matches
    results.sort((a, b) => {
      if (a.target_audience === audience && b.target_audience !== audience) return -1;
      if (a.target_audience !== audience && b.target_audience === audience) return 1;
      return 0;
    });

    return results;
  }

  try {
    // Query itineraries
    const { data: itinerariesData, error: itiError } = await supabase!
      .from('itineraries')
      .select('*')
      .in('target_audience', [audience, 'both']);

    if (itiError) throw itiError;
    if (!itinerariesData) return [];

    // Query itinerary steps with joined locations
    const itineraryIds = itinerariesData.map((iti) => iti.id);
    const { data: stepsData, error: stepsError } = await supabase!
      .from('itinerary_steps')
      .select(`
        id,
        itinerary_id,
        day_number,
        sequence_number,
        location_id,
        notes,
        location:locations(*)
      `)
      .in('itinerary_id', itineraryIds)
      .order('day_number', { ascending: true })
      .order('sequence_number', { ascending: true });

    if (stepsError) throw stepsError;

    // Map steps back to itineraries
    const itinerariesWithSteps: ItineraryWithSteps[] = itinerariesData.map((iti) => {
      const steps = (stepsData || [])
        .filter((step: any) => step.itinerary_id === iti.id)
        .map((step: any) => ({
          id: step.id,
          itinerary_id: step.itinerary_id,
          day_number: step.day_number,
          sequence_number: step.sequence_number,
          location_id: step.location_id,
          notes: step.notes,
          location: step.location as Location,
        }));

      return {
        ...iti,
        steps,
      };
    });

    // Prioritize exact audience match
    itinerariesWithSteps.sort((a, b) => {
      if (a.target_audience === audience && b.target_audience !== audience) return -1;
      if (a.target_audience !== audience && b.target_audience === audience) return 1;
      return 0;
    });

    return itinerariesWithSteps;
  } catch (err) {
    console.error('Supabase itineraries query error, falling back to mock data:', err);
    return MOCK_ITINERARIES.filter(
      (iti) => iti.target_audience === audience || iti.target_audience === 'both'
    );
  }
}

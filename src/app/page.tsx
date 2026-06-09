'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { 
  Search, 
  MapPin, 
  Compass, 
  DollarSign, 
  Wallet, 
  Coffee, 
  Hotel, 
  Map, 
  Calendar, 
  Wifi, 
  FileText, 
  Info, 
  Globe, 
  MapPinIcon, 
  ChevronRight,
  Sparkles,
  X,
  Star,
  Navigation
} from 'lucide-react';
import { 
  getSuggestions, 
  getItineraries, 
  Location, 
  ItineraryWithSteps 
} from '@/app/actions/suggestions';

// Distance calculation using Haversine formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

interface LocationWithDistance extends Location {
  distance?: number;
}

// Default images for category fallback robustness
const DEFAULT_CATEGORY_IMAGES = {
  place: '/boudhanath_stupa.png', // Stupa/Temple
  hotel: '/dwarika_hotel.png', // Dwarika/Hotel
  restaurant: '/himalayan_cafe.png', // Coffee/Cafe
};

export default function Home() {
  // States
  const [audience, setAudience] = useState<'tourist' | 'local'>('tourist');
  const [category, setCategory] = useState<'all' | 'place' | 'hotel' | 'restaurant'>('all');
  const [priceTier, setPriceTier] = useState<'all' | '$' | '$$' | '$$$'>('all');
  const [isLaptopFriendly, setIsLaptopFriendly] = useState(false);
  const [needsPermits, setNeedsPermits] = useState(false);
  const [isBudgetFriendly, setIsBudgetFriendly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Geolocation states
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Location detailed modal view
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);

  const [locations, setLocations] = useState<Location[]>([]);
  const [itineraries, setItineraries] = useState<ItineraryWithSteps[]>([]);
  const [activeItineraryId, setActiveItineraryId] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState<number>(1);
  const [isPending, startTransition] = useTransition();

  // Geolocation retrieval function
  const enableLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      return;
    }
    setIsLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
        setIsLocating(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        setLocationError('Unable to access location. Please check your browser permissions.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  // Load locations and itineraries based on selections
  useEffect(() => {
    const fetchData = async () => {
      const fetchedLocations = await getSuggestions({
        audience,
        category,
        priceTier,
        isLaptopFriendly,
        needsPermits,
        isBudgetFriendly,
        searchQuery
      });
      const fetchedItineraries = await getItineraries(audience);
      
      setLocations(fetchedLocations);
      setItineraries(fetchedItineraries);
      
      // Auto-select first itinerary
      if (fetchedItineraries.length > 0) {
        if (!activeItineraryId || !fetchedItineraries.some(i => i.id === activeItineraryId)) {
          setActiveItineraryId(fetchedItineraries[0].id);
          setActiveDay(1);
        }
      } else {
        setActiveItineraryId(null);
      }
    };

    startTransition(() => {
      fetchData();
    });
  }, [audience, category, priceTier, isLaptopFriendly, needsPermits, isBudgetFriendly, searchQuery]);

  const activeItinerary = itineraries.find(i => i.id === activeItineraryId);
  const daysInItinerary = activeItinerary 
    ? Array.from({ length: activeItinerary.duration_days }, (_, i) => i + 1)
    : [];

  const activeSteps = activeItinerary
    ? activeItinerary.steps.filter(step => step.day_number === activeDay)
    : [];

  // Helper: Format price based on audience mode
  const renderPrice = (priceTierSymbol: string, loc: Location) => {
    if (audience === 'tourist') {
      const feeUsd = loc.metadata.entry_fee_usd;
      if (feeUsd !== undefined && feeUsd > 0) {
        return `$${feeUsd.toFixed(2)} USD`;
      }
      return priceTierSymbol === '$' ? 'Budget ($)' : priceTierSymbol === '$$' ? 'Mid-range ($$)' : 'Premium ($$$)';
    } else {
      const feeNpr = loc.metadata.entry_fee_npr;
      if (feeNpr !== undefined) {
        return feeNpr === 0 ? 'Free' : `Rs. ${feeNpr} NPR`;
      }
      return priceTierSymbol === '$' ? 'किफायती ($)' : priceTierSymbol === '$$' ? 'मध्यम ($$)' : 'विलासी ($$$)';
    }
  };

  // Compute and sort by distance if location coordinates are active
  let displayedLocations: LocationWithDistance[] = [...locations];
  if (userCoords) {
    displayedLocations = displayedLocations.map((loc) => ({
      ...loc,
      distance: calculateDistance(userCoords.latitude, userCoords.longitude, loc.latitude, loc.longitude)
    })).sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-24 selection:bg-orange-200 selection:text-orange-900">
      
      {/* Colorful background glow */}
      <div className="absolute top-0 left-0 w-full h-[320px] bg-gradient-to-r from-blue-500/10 via-red-500/10 to-yellow-500/10 pointer-events-none blur-3xl" />

      {/* Vibrant Header / Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm transition-all duration-300">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-orange-500 via-rose-500 to-indigo-600 flex items-center justify-center shadow-md">
              <Compass className="w-5 h-5 text-white animate-spin-slow" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-orange-600 via-rose-600 to-indigo-600 bg-clip-text text-transparent">
                Sajilo Nepal
              </span>
              <span className="text-[9px] block text-slate-400 font-mono tracking-wider uppercase">Discovery Hub</span>
            </div>
          </div>

          {/* Color Switcher for Visitor Mode */}
          <div className="flex items-center bg-slate-100 p-1 rounded-full border border-slate-200 shadow-inner">
            <button
              onClick={() => setAudience('tourist')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-250 ${
                audience === 'tourist' 
                  ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow shadow-orange-500/10' 
                  : 'text-slate-555 hover:text-slate-800'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>International Explorer 🌍</span>
            </button>
            <button
              onClick={() => setAudience('local')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-250 ${
                audience === 'local' 
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow shadow-emerald-500/10' 
                  : 'text-slate-555 hover:text-slate-800'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Local Resident 🇳🇵</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-6 mt-8">
        
        {/* Welcome Section */}
        <section className="mb-8 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-orange-500/10 via-rose-500/10 to-indigo-500/10 border border-orange-500/20 shadow-sm relative overflow-hidden">
          <div className="absolute right-0 top-0 w-32 h-32 bg-orange-400/20 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10 max-w-3xl">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase bg-orange-500 text-white mb-3">
              <Sparkles className="w-3 h-3" />
              {audience === 'tourist' ? 'Acclimatize & Trek' : 'स्थानिय घुमघाम'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
              {audience === 'tourist' ? (
                <>Explore Curated Sugers in <span className="bg-gradient-to-r from-orange-600 to-rose-600 bg-clip-text text-transparent">Nepal</span></>
              ) : (
                <>आफ्नै मातृभूमि चिनौँ, <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">नयाँ गन्तव्यहरू</span> बुझौँ</>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium mb-4">
              {audience === 'tourist' 
                ? 'Uncover local cafes, lodges, and walking tours without middlemen commissions. Discover real time transport and entrance requirements.'
                : 'नेपाली दाजुभाइ दिदीबहिनीहरूका लागि मात्रै मिल्ने ट्रेकिङ रुट, बजेट कफी शप र फोनपे/ईसेवा चल्ने उत्कृष्ट रिसोर्टहरू।'}
            </p>

            {/* Geolocation Button */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={enableLocation}
                disabled={isLocating}
                className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-450 rounded-xl text-xs font-bold transition shadow-md shadow-slate-900/10"
              >
                <Navigation className="w-3.5 h-3.5 animate-pulse" />
                <span>{isLocating ? 'Accessing location...' : 'Find Nearest Places 📍'}</span>
              </button>
              {userCoords && (
                <span className="text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-150 px-3 py-1 rounded-lg">
                  Location active: Sorting by nearest destinations
                </span>
              )}
              {locationError && (
                <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-150 px-3 py-1 rounded-lg">
                  {locationError}
                </span>
              )}
            </div>

          </div>
        </section>

        {/* Clean, Colorful Filters Bar */}
        <section className="bg-white border border-slate-200/80 rounded-2xl p-5 mb-8 shadow-sm">
          <div className="space-y-4">
            {/* Main filters */}
            <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3.5 top-3.5 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder={audience === 'tourist' ? "Search places, lodges, cafes..." : "क्षेत्र वा ठाउँको नाम खोज्नुहोस्..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20 transition"
                />
              </div>

              {/* Category */}
              <div className="flex bg-slate-50 border border-slate-200 p-1 rounded-xl">
                {(['all', 'place', 'hotel', 'restaurant'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold capitalize transition ${
                      category === cat 
                        ? (audience === 'tourist' ? 'bg-orange-500 text-white shadow-sm' : 'bg-emerald-500 text-white shadow-sm')
                        : 'text-slate-555 hover:text-slate-800'
                    }`}
                  >
                    {cat === 'all' ? (audience === 'tourist' ? 'All' : 'सबै विधा') : cat}
                  </button>
                ))}
              </div>

              {/* Price */}
              <div className="flex bg-slate-50 border border-slate-200 p-1 rounded-xl">
                {(['all', '$', '$$', '$$$'] as const).map((tier) => (
                  <button
                    key={tier}
                    onClick={() => setPriceTier(tier)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                      priceTier === tier 
                        ? (audience === 'tourist' ? 'bg-orange-500 text-white shadow-sm' : 'bg-emerald-500 text-white shadow-sm')
                        : 'text-slate-555 hover:text-slate-800'
                    }`}
                  >
                    {tier === 'all' ? (audience === 'tourist' ? 'Price' : 'बजेट') : tier}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick tag switches */}
            <div className="flex flex-wrap gap-2 pt-3.5 border-t border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 self-center tracking-wider uppercase mr-2">
                {audience === 'tourist' ? 'Filters:' : 'गन्तव्य फिल्टर:'}
              </span>
              
              <button
                onClick={() => setIsLaptopFriendly(!isLaptopFriendly)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  isLaptopFriendly 
                    ? 'bg-amber-100 border-amber-300 text-amber-800 font-bold' 
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300'
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>Laptop Spot 💻</span>
              </button>

              <button
                onClick={() => setNeedsPermits(!needsPermits)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  needsPermits 
                    ? 'bg-rose-100 border-rose-300 text-rose-800 font-bold' 
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Needs Permits 🏔️</span>
              </button>

              <button
                onClick={() => setIsBudgetFriendly(!isBudgetFriendly)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  isBudgetFriendly 
                    ? 'bg-teal-100 border-teal-300 text-teal-800 font-bold' 
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300'
                }`}
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>Budget Friendly 🏷️</span>
              </button>
            </div>
          </div>
        </section>

        {/* Discovery Grid */}
        <section className="mb-14">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Compass className="w-5 h-5 text-orange-500 animate-spin-slow" />
              {audience === 'tourist' ? 'Recommended Discoveries' : 'सिफारिस गरिएका उत्कृष्ट गन्तव्यहरू'}
            </h2>
            <span className="text-xs text-slate-500 font-bold">
              {displayedLocations.length} results
            </span>
          </div>

          {isPending ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-72 bg-white rounded-2xl border border-slate-200" />
              ))}
            </div>
          ) : displayedLocations.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl">
              <p className="text-sm text-slate-500 font-semibold">No results match the current filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedLocations.map((loc) => {
                // Get the image URL with fallback checks to make it highly robust
                const imageUrl = loc.metadata.image_url || DEFAULT_CATEGORY_IMAGES[loc.category];

                return (
                  <div 
                    key={loc.id} 
                    onClick={() => setSelectedLocation(loc)}
                    className="bg-white border border-slate-200/80 hover:border-orange-300 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      {/* Cover image displaying fallback if database row is null */}
                      {imageUrl && (
                        <div className="w-full h-44 overflow-hidden relative">
                          <img 
                            src={imageUrl} 
                            alt={loc.name} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                        </div>
                      )}

                      <div className="p-5">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[9px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {loc.category}
                          </span>
                          <span className="text-xs font-bold text-orange-600">
                            {renderPrice(loc.price_tier, loc)}
                          </span>
                        </div>

                        {/* Title */}
                        <h3 className="text-base font-bold text-slate-950 group-hover:text-orange-600 transition mb-1">
                          {loc.name}
                        </h3>
                        
                        {/* Region & Distance Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-1 text-[11px] text-slate-550">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{loc.region}, Nepal</span>
                          </div>
                        </div>

                        {/* Prominent Geolocation distance indicator if location is active */}
                        {loc.distance !== undefined && (
                          <div className="text-[11px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200/80 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 my-2.5 w-fit">
                            <Navigation className="w-3 h-3 rotate-45 fill-current text-rose-600" />
                            <span>{loc.distance.toFixed(1)} km away from you</span>
                          </div>
                        )}

                        {/* Description */}
                        <p className="text-xs text-slate-655 leading-relaxed font-light mt-2.5">
                          {loc.description}
                        </p>
                      </div>
                    </div>

                    {/* Badges footer */}
                    <div className="px-5 pb-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex flex-wrap gap-1">
                        {loc.metadata.is_laptop_friendly && (
                          <span className="text-[9px] font-bold bg-amber-55 text-amber-800 px-2 py-0.5 rounded-md border border-amber-100">
                            Laptop spots
                          </span>
                        )}
                        {loc.metadata.trekking_permits_required && (
                          <span className="text-[9px] font-bold bg-rose-50 text-rose-850 px-2 py-0.5 rounded-md border border-rose-100">
                            Permits
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-orange-600 group-hover:translate-x-1 transition duration-200">
                        View details →
                      </span>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Detailed Modal Overlay (Vivid Colorful theme) */}
        {selectedLocation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[85vh] md:h-[65vh] transition duration-300">
              
              {/* Left Column */}
              <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col justify-between overflow-y-auto border-r border-slate-150">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[9px] font-extrabold tracking-wider uppercase px-2.5 py-0.5 rounded bg-orange-100 text-orange-800">
                      {selectedLocation.category}
                    </span>
                    <button 
                      onClick={() => setSelectedLocation(null)}
                      className="md:hidden p-1 text-slate-400 hover:text-slate-800"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-1">{selectedLocation.name}</h2>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-4">
                    <MapPin className="w-3.5 h-3.5 text-orange-500" />
                    <span>{selectedLocation.region}, Nepal</span>
                    <span className="text-slate-355">•</span>
                    <span className="text-orange-600">
                      {renderPrice(selectedLocation.price_tier, selectedLocation)}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-655 leading-relaxed font-light mb-6">
                    {selectedLocation.description}
                  </p>
                </div>

                {/* Map */}
                <div className="w-full flex-1 min-h-[180px] rounded-xl overflow-hidden bg-slate-50 border border-slate-200 relative">
                  {selectedLocation.metadata.google_map_embed ? (
                    <iframe
                      src={selectedLocation.metadata.google_map_embed}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen={false}
                      loading="lazy"
                      title={`Google Map view of ${selectedLocation.name}`}
                      className="absolute inset-0"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-slate-455 text-xs">
                      No coordinates configured.
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column */}
              <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col justify-between overflow-y-auto bg-slate-50/50">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Visitor Experiences
                  </h3>
                  <button 
                    onClick={() => setSelectedLocation(null)}
                    className="hidden md:block p-1 text-slate-400 hover:text-slate-700 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Reviews */}
                <div className="space-y-3.5 flex-1 overflow-y-auto mb-6 pr-1">
                  {selectedLocation.metadata.reviews && selectedLocation.metadata.reviews.length > 0 ? (
                    selectedLocation.metadata.reviews.map((rev, idx) => (
                      <div key={idx} className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-900">{rev.author}</span>
                          <span className="text-slate-450 font-mono">{rev.date}</span>
                        </div>
                        <div className="flex items-center gap-0.5 text-amber-550">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star 
                              key={i} 
                              className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-current' : 'text-slate-200'}`} 
                            />
                          ))}
                        </div>
                        <p className="text-xs text-slate-655 leading-relaxed font-light">
                          "{rev.text}"
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      Be the first to review this place!
                    </div>
                  )}
                </div>

                {/* Local advice */}
                <div className="bg-orange-50 border border-orange-200 p-4 rounded-xl">
                  <div className="flex gap-3 items-start">
                    <Info className="w-4.5 h-4.5 text-orange-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-orange-950">
                        {audience === 'tourist' ? 'Explorer Advisory' : 'महत्वपूर्ण सुझावहरू'}
                      </h4>
                      <p className="text-xs text-orange-850 mt-1 leading-normal font-medium">
                        {selectedLocation.metadata.local_payment_tips || 'Cash / Cards accepted.'}
                      </p>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* Curated Itinerary Plan */}
        {itineraries.length > 0 && (
          <section className="border-t border-slate-250 pt-10">
            <div className="mb-6">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Map className="w-5 h-5 text-orange-500" />
                {audience === 'tourist' ? 'Explorer Itineraries' : 'विशेष यात्रा कार्ययोजना'}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {audience === 'tourist' 
                  ? 'Expert crafted routes ensuring smooth acclimatization, travel logistics, and sightseeing order.'
                  : 'नेपालका प्रमुख गन्तव्यहरूको पूर्ण यात्रा कार्ययोजना, दैनिक भ्रमण तालिका सहित।'}
              </p>
            </div>

            {/* Selection Options */}
            <div className="flex flex-wrap gap-2.5 mb-6">
              {itineraries.map((iti) => (
                <button
                  key={iti.id}
                  onClick={() => {
                    setActiveItineraryId(iti.id);
                    setActiveDay(1);
                  }}
                  className={`px-4 py-3.5 rounded-2xl text-left border transition ${
                    activeItineraryId === iti.id
                      ? 'bg-white border-orange-400 text-slate-900 shadow'
                      : 'bg-slate-100/50 border-slate-200 text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span className="font-bold text-xs block">{iti.title}</span>
                  <span className="text-[10px] text-slate-455 font-mono mt-1 block">
                    {iti.duration_days} Days • {iti.budget_category} budget
                  </span>
                </button>
              ))}
            </div>

            {/* Timeline Graphic Layout */}
            {activeItinerary && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
                
                {/* Day Selectors Column */}
                <div className="lg:col-span-3">
                  <h4 className="text-[9px] font-black uppercase tracking-wider text-slate-400 mb-3">
                    Days Schedule
                  </h4>
                  <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
                    {daysInItinerary.map((day) => (
                      <button
                        key={day}
                        onClick={() => setActiveDay(day)}
                        className={`flex-shrink-0 flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border transition ${
                          activeDay === day
                            ? 'bg-orange-50 border-orange-300 text-orange-950 font-bold'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-850'
                        }`}
                      >
                        <span>Day {day}</span>
                        <ChevronRight className="w-3.5 h-3.5 hidden lg:block text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Day Timelines details */}
                <div className="lg:col-span-9 bg-slate-50 p-5 rounded-xl border border-slate-155 relative">
                  <h3 className="text-xs font-bold text-slate-500 mb-4 uppercase tracking-wide border-b border-slate-200 pb-2.5">
                    Day {activeDay} Route
                  </h3>

                  {activeSteps.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-xs">
                      No points scheduled for this day
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="absolute left-[13px] top-4 bottom-4 w-0.5 bg-orange-300" />

                      <div className="space-y-5 relative">
                        {activeSteps.map((step) => (
                          <div 
                            key={step.id} 
                            onClick={() => step.location && setSelectedLocation(step.location)}
                            className="flex gap-4 relative group cursor-pointer animate-fade-in"
                          >
                            <div className="w-7 h-7 rounded-full bg-orange-500 text-white border-2 border-white flex items-center justify-center font-bold text-xs z-10 shrink-0 shadow">
                              {step.sequence_number}
                            </div>

                            <div className="bg-white border border-slate-200 hover:border-orange-300 rounded-xl p-4 flex-1 transition shadow-sm hover:shadow">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <h4 className="text-xs sm:text-sm font-bold text-slate-950 group-hover:text-orange-655 transition flex items-center gap-1">
                                  <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  {step.location?.name || 'Destination'}
                                </h4>
                                <span className="text-[9px] font-mono font-bold bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 uppercase">
                                  {step.location?.category}
                                </span>
                              </div>

                              <p className="text-xs text-slate-655 leading-relaxed font-light">
                                {step.notes}
                              </p>
                              
                              <span className="text-[9px] block text-orange-600 mt-2 font-bold group-hover:underline">
                                View reviews & map details →
                              </span>
                            </div>

                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}
          </section>
        )}

      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-200 bg-white py-8 relative z-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-sm font-extrabold bg-gradient-to-r from-orange-600 to-rose-600 bg-clip-text text-transparent">
              Sajilo Nepal
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5 font-bold">
              High performance suggestion engine for Nepal travel & trails.
            </p>
          </div>
          <div className="flex gap-5 text-xs text-slate-550 font-medium">
            <span className="hover:text-slate-800 cursor-pointer">Acclimatization Advisory</span>
            <span className="hover:text-slate-800 cursor-pointer">Permitting Guide</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

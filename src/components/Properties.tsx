import { useState, useRef } from "react";
import { motion, useInView, AnimatePresence } from "motion/react";
import { ChevronRight, ChevronLeft, MapPin, Maximize, BedDouble, Bath, SlidersHorizontal, Home, DollarSign, Ruler, X } from "lucide-react";

const categoryFilters = ["הכל", "למכירה", "להשכרה", "יוקרה"];

const propertyTypeOptions = ["הכל", "דירה", "פנטהאוז", "וילה", "דירת גן", "לופט", "דירת גג"];

const priceRangeOptions = [
  { label: "הכל", min: 0, max: Infinity },
  { label: "עד ₪5,000,000", min: 0, max: 5000000 },
  { label: "₪5,000,000 – ₪10,000,000", min: 5000000, max: 10000000 },
  { label: "₪10,000,000 – ₪20,000,000", min: 10000000, max: 20000000 },
  { label: "מעל ₪20,000,000", min: 20000000, max: Infinity },
  { label: "עד ₪15,000 / חודש", min: 0, max: 15000 },
  { label: "₪15,000 – ₪25,000 / חודש", min: 15000, max: 25000 },
];

const sizeOptions = [
  { label: "הכל", min: 0, max: Infinity },
  { label: "עד 100 מ״ר", min: 0, max: 100 },
  { label: "100 – 200 מ״ר", min: 100, max: 200 },
  { label: "200 – 350 מ״ר", min: 200, max: 350 },
  { label: "מעל 350 מ״ר", min: 350, max: Infinity },
];

const allProperties = [
  {
    id: 1, image: "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?q=80&w=2070&auto=format&fit=crop", title: "פנטהאוז בצפון תל אביב",
    price: "₪12,500,000", numericPrice: 12500000, type: "למכירה", propertyType: "פנטהאוז", location: "תל אביב, צפון הישן",
    beds: 5, baths: 3, sqm: 220,
  },
  {
    id: 2, image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070&auto=format&fit=crop", title: "וילה עם בריכה בהרצליה פיתוח",
    price: "₪28,000,000", numericPrice: 28000000, type: "למכירה", propertyType: "וילה", location: "הרצליה פיתוח",
    beds: 7, baths: 5, sqm: 450,
  },
  {
    id: 3, image: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=2070&auto=format&fit=crop", title: "דירת גן במגדל יוקרה",
    price: "₪18,000 / חודש", numericPrice: 18000, type: "להשכרה", propertyType: "דירת גן", location: "תל אביב, לב העיר",
    beds: 3, baths: 2, sqm: 130,
  },
  {
    id: 4, image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=2070&auto=format&fit=crop", title: "דירת גג עם נוף לים",
    price: "₪9,800,000", numericPrice: 9800000, type: "יוקרה", propertyType: "דירת גג", location: "נתניה, חוף הים",
    beds: 4, baths: 2, sqm: 180,
  },
  {
    id: 5, image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=2070&auto=format&fit=crop", title: "לופט תעשייתי מעוצב",
    price: "₪15,000 / חודש", numericPrice: 15000, type: "להשכרה", propertyType: "לופט", location: "תל אביב, פלורנטין",
    beds: 2, baths: 2, sqm: 140,
  },
  {
    id: 6, image: "https://images.unsplash.com/photo-1512915922686-57c11dde9b6b?q=80&w=2073&auto=format&fit=crop", title: "דירת גן מפנקת",
    price: "₪6,500,000", numericPrice: 6500000, type: "למכירה", propertyType: "דירת גן", location: "רמת השרון",
    beds: 4, baths: 2, sqm: 160,
  }
];

interface FilterRowProps {
  label: string;
  icon: React.ReactNode;
  options: string[];
  value: string;
  onChange: (val: string) => void;
}

function FilterRow({ label, icon, options, value, onChange }: FilterRowProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2 text-gray-700 font-bold text-sm">
        {icon}
        <span>{label}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer border whitespace-nowrap ${value === opt
                ? "bg-accent text-white border-accent shadow-sm"
                : "bg-white text-gray-600 border-gray-200 hover:border-accent/40 hover:text-accent"
              }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Properties() {
  const [activeFilter, setActiveFilter] = useState("הכל");
  const [propertyTypeFilter, setPropertyTypeFilter] = useState("הכל");
  const [priceFilter, setPriceFilter] = useState("הכל");
  const [sizeFilter, setSizeFilter] = useState("הכל");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });

  const activeCount = [propertyTypeFilter, priceFilter, sizeFilter].filter(f => f !== "הכל").length;

  const filtered = allProperties.filter((p) => {
    // Category filter
    if (activeFilter !== "הכל" && p.type !== activeFilter) return false;

    // Property type filter
    if (propertyTypeFilter !== "הכל" && p.propertyType !== propertyTypeFilter) return false;

    // Price range filter
    if (priceFilter !== "הכל") {
      const range = priceRangeOptions.find(r => r.label === priceFilter);
      if (range) {
        if (p.numericPrice < range.min || p.numericPrice > range.max) return false;
      }
    }

    // Size filter
    if (sizeFilter !== "הכל") {
      const range = sizeOptions.find(r => r.label === sizeFilter);
      if (range) {
        if (p.sqm < range.min || p.sqm > range.max) return false;
      }
    }

    return true;
  });

  const scroll = (dir: "right" | "left") => {
    if (!scrollRef.current) return;
    const amount = dir === "left" ? -380 : 380;
    scrollRef.current.scrollBy({ left: amount, behavior: "smooth" });
  };

  const clearAllFilters = () => {
    setPropertyTypeFilter("הכל");
    setPriceFilter("הכל");
    setSizeFilter("הכל");
  };

  return (
    <section id="properties" className="py-24 px-4 sm:px-6 md:px-12 lg:px-24 bg-premium-gradient" ref={ref}>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="max-w-7xl mx-auto"
      >
        <span className="text-accent font-bold tracking-wider uppercase text-sm mb-2 block">הנכסים שלנו</span>
        <div className="flex flex-col mb-10 md:mb-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-4">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight">
              נכסי פרימיום <span className="text-accent">בבלעדיות</span>
            </h2>
          </div>
          <p className="text-gray-600 max-w-2xl text-lg mb-6">
            קולקציית הנכסים הייחודית שלנו שלא תמצאו בלוחות הרגילים. חלק מהנכסים שלנו נמצאים בשיווק שקט (Off-Market) מטעמי דיסקרטיות.
          </p>

          {/* Category Filters + Advanced Filter Toggle */}
          <div className="flex flex-wrap items-center gap-2 pb-2">
            {categoryFilters.map((f) => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`px-5 sm:px-6 py-2.5 rounded-full text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${activeFilter === f
                  ? "bg-accent text-white shadow-md shadow-accent/20"
                  : "bg-white/80 text-gray-500 hover:text-gray-900 border border-gray-200 hover:border-gray-300"
                  }`}
              >
                {f}
              </button>
            ))}

            {/* Advanced Filters Toggle */}
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={`flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full text-sm font-bold transition-all whitespace-nowrap cursor-pointer border ${showAdvanced || activeCount > 0
                  ? "bg-gray-900 text-white border-gray-900 shadow-md"
                  : "bg-white/80 text-gray-500 border-gray-200 hover:text-gray-900 hover:border-gray-300"
                }`}
            >
              <SlidersHorizontal size={16} />
              <span>סינון מתקדם</span>
              {activeCount > 0 && (
                <span className="bg-accent text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                  {activeCount}
                </span>
              )}
            </button>
          </div>

          {/* Advanced Filter Panel — Inline pills, no dropdowns */}
          <AnimatePresence>
            {showAdvanced && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                style={{ overflow: "clip" }}
              >
                <div className="mt-4 p-5 sm:p-6 bg-white/80 backdrop-blur-xl rounded-2xl border border-gray-100 shadow-sm">
                  <div className="flex flex-col gap-5">
                    <FilterRow
                      label="סוג נכס"
                      icon={<Home size={16} />}
                      options={propertyTypeOptions}
                      value={propertyTypeFilter}
                      onChange={setPropertyTypeFilter}
                    />

                    <div className="border-t border-gray-100" />

                    <FilterRow
                      label="טווח מחיר"
                      icon={<DollarSign size={16} />}
                      options={priceRangeOptions.map(r => r.label)}
                      value={priceFilter}
                      onChange={setPriceFilter}
                    />

                    <div className="border-t border-gray-100" />

                    <FilterRow
                      label="גודל (מ״ר)"
                      icon={<Ruler size={16} />}
                      options={sizeOptions.map(r => r.label)}
                      value={sizeFilter}
                      onChange={setSizeFilter}
                    />

                    {activeCount > 0 && (
                      <>
                        <div className="border-t border-gray-100" />
                        <button
                          onClick={clearAllFilters}
                          className="flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-accent transition-colors cursor-pointer px-4 py-2.5 rounded-xl hover:bg-accent/5 self-start"
                        >
                          <X size={14} />
                          <span>נקה את כל הסינונים</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <div className="relative max-w-7xl mx-auto">
        <div ref={scrollRef} className="flex gap-6 overflow-x-auto pb-8 scroll-smooth hide-scrollbar" style={{ scrollbarWidth: "none" }}>
          {filtered.length > 0 ? filtered.map((property, i) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.4, delay: i * 0.1, ease: "easeOut" }}
              className="min-w-[300px] sm:min-w-[340px] md:min-w-[380px] group"
            >
              <div className="rounded-[2rem] overflow-hidden bg-white/90 backdrop-blur-sm border border-white hover:border-accent/30 transition-all duration-500 hover:shadow-xl hover:shadow-accent/10">
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={property.image}
                    alt={property.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute top-4 right-4 flex gap-2">
                    <span className="px-4 py-1.5 rounded-full bg-accent text-white text-xs font-bold shadow-sm">
                      {property.type}
                    </span>
                    <span className="px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-sm text-white text-xs font-medium">
                      {property.propertyType}
                    </span>
                  </div>
                </div>
                <div className="p-5 sm:p-6">
                  <h3 className="text-xl font-bold mb-2 text-gray-900">{property.title}</h3>
                  <div className="flex items-center gap-1.5 text-gray-500 text-sm mb-4">
                    <MapPin size={16} />
                    {property.location}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-6 pb-6 border-b border-gray-100">
                    <span className="flex items-center gap-1.5"><BedDouble size={16} /> {property.beds}</span>
                    <span className="flex items-center gap-1.5"><Bath size={16} /> {property.baths}</span>
                    <span className="flex items-center gap-1.5"><Maximize size={16} /> {property.sqm} מ״ר</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-accent">{property.price}</span>
                    <button className="px-5 py-2.5 rounded-full bg-gray-50 text-gray-900 text-sm font-bold hover:bg-accent hover:text-white transition-colors cursor-pointer">
                      פרטים נוספים
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )) : (
            <div className="w-full text-center py-16">
              <p className="text-gray-500 text-lg font-medium">לא נמצאו נכסים התואמים לסינון שלך</p>
              <button
                onClick={() => { setActiveFilter("הכל"); clearAllFilters(); }}
                className="mt-4 text-accent font-bold hover:underline cursor-pointer"
              >
                נקה סינון
              </button>
            </div>
          )}
        </div>

        {/* Arrows - repositioned on mobile to be below the cards */}
        {filtered.length > 0 && (
          <>
            {/* Desktop arrows - absolute positioned on sides */}
            <button onClick={() => scroll("right")} aria-label="גלול ימינה" className="hidden md:flex absolute top-1/2 -translate-y-1/2 -right-6 w-12 h-12 rounded-full bg-white shadow-lg border border-gray-100 items-center justify-center hover:bg-accent hover:text-white hover:border-accent transition-colors z-10 text-gray-600 cursor-pointer">
              <ChevronRight size={24} />
            </button>
            <button onClick={() => scroll("left")} aria-label="גלול שמאלה" className="hidden md:flex absolute top-1/2 -translate-y-1/2 -left-6 w-12 h-12 rounded-full bg-white shadow-lg border border-gray-100 items-center justify-center hover:bg-accent hover:text-white hover:border-accent transition-colors z-10 text-gray-600 cursor-pointer">
              <ChevronLeft size={24} />
            </button>

            {/* Mobile arrows - centered below the cards */}
            <div className="flex md:hidden justify-center gap-4 mt-2">
              <button onClick={() => scroll("right")} aria-label="גלול ימינה" className="w-12 h-12 rounded-full bg-white shadow-lg border border-gray-100 flex items-center justify-center hover:bg-accent hover:text-white hover:border-accent transition-colors text-gray-600 cursor-pointer">
                <ChevronRight size={24} />
              </button>
              <button onClick={() => scroll("left")} aria-label="גלול שמאלה" className="w-12 h-12 rounded-full bg-white shadow-lg border border-gray-100 flex items-center justify-center hover:bg-accent hover:text-white hover:border-accent transition-colors text-gray-600 cursor-pointer">
                <ChevronLeft size={24} />
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

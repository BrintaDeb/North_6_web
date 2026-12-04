import type { MenuItem, North6Database } from "../shared/types";
import { PDF_FULL_MENU } from "./pdfMenuCatalog.js";

function inferAllergensAndDeals(items: MenuItem[]): MenuItem[] {
  return items.map((item) => {
    const text = `${item.name} ${item.ingredients} ${item.description}`.toLowerCase();
    const allergens: string[] = [];
    if (/(paneer|cheese|butter|cream|ghee|milk|malai|curd|yogurt|mozzarella|parmesan|cheddar)/.test(text)) {
      allergens.push("Dairy");
    }
    if (/(naan|bread|roti|kulcha|pasta|spaghetti|noodle|bao|bun|crust|flour|wheat|toast|sandwich|tart|pastry)/.test(text)) {
      allergens.push("Gluten");
    }
    if (/(cashew|almond|pistachio|walnut|peanut|nut|kaju|badam)/.test(text)) {
      allergens.push("Nuts");
    }
    if (/(prawn|shrimp|crab|lobster|fish|seafood)/.test(text)) {
      allergens.push("Seafood / Shellfish");
    }
    if (/(soy|tofu|teriyaki|kung pao|manchurian|chilli|oyster)/.test(text)) {
      allergens.push("Soy");
    }
    if (/(egg|mayo|mayonnaise|carbonara|omelette)/.test(text)) {
      allergens.push("Egg");
    }
    if (/(sesame|tahini)/.test(text)) {
      allergens.push("Sesame");
    }

    const dealLabel =
      item.dealLabel ||
      (item.featured
        ? "Chef's Deal · 2x Rewards"
        : item.price <= 220 && item.availableRestaurant
        ? "Cafe & Table Saver"
        : undefined);

    return {
      ...item,
      allergens: item.allergens || (allergens.length > 0 ? allergens : ["Allergen-Friendly"]),
      dealLabel,
    };
  });
}

const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const nextWeek = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

export const CURRENT_SCHEMA_VERSION = 2;

export const INITIAL_DB: North6Database = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  siteContent: {
    brandName: "NORTH 6",
    tagline: "Where Culinary Art Meets Heritage Hospitality",
    heroEyebrow: "Refined Hospitality · Akhaura Border, Agartala",
    heroTitle: "NORTH 6: Where Culinary Art Meets Heritage Hospitality",
    heroSubtitle:
      "Experience the unique intersection of artisanal coffee culture, multi-cuisine dining (Olive & Rosemary, Mehfil-E-Angaar, Noor-E-Zaiqa, Mandarin Court), and grand celebration at the historic Akhaura Border.",
    legacyEyebrow: "Refined Hospitality",
    legacyTitle: "A Legacy on the Akhaura Border",
    legacyParagraph1:
      "Situated at the storied Akhaura Border in Tripura, NORTH 6 is more than a destination; it's a bridge between tradition and modern luxury. Inspired by the rich cultural heritage of our location, we've created a sanctuary where international standards meet local warmth.",
    legacyParagraph2:
      "Every detail, from the selection of our coffee beans to the architectural sweep of our 650m² banquet hall, tells a story of refined hospitality. We invite you to be part of our journey at the edge of the map.",
    heritageTitle: "Tripura's Local Essence",
    heritageDescription:
      "At NORTH 6, we honor our roots. Our 'Heritage Menu' is a modern re-imagining of traditional Tripuri flavors, utilizing indigenous bamboo shoots, local herbs, and age-old slow-cooking techniques.",
    dailyHours: "Available Daily | 10:00 AM – 10:30 PM",
    address: "Akhaura Rd, Border, Ram Nagar, Agartala, Tripura 799002",
    phone: "+91 87778 45949",
    whatsappNumber: "918777845949",
    whatsappWebhookUrl: "",
    email: "concierge@north6.in",
    testimonialQuote:
      "The level of detail in the decor and the seamless coordination made our wedding night absolutely magical. NORTH 6 isn't just a venue; it's an experience of true hospitality.",
    testimonialAuthor: "Sarah & Michael",
    testimonialEvent: "Wedding Reception · Grand Majestic Hall",
    socialLinks: {
      facebook: "https://www.facebook.com/",
      instagram: "https://www.instagram.com/",
      youtube: "https://www.youtube.com/",
      twitter: "https://x.com/",
      yelp: "https://www.yelp.com/",
    },
    wifiSsid: "NORTH6_GUEST_5G",
    wifiPassword: "N6BorderEstate",
  },
  menuItems: inferAllergensAndDeals(PDF_FULL_MENU),
  banquetHalls: [
    {
      id: "hall-grand-majestic",
      name: "The Grand Majestic Hall",
      tagline: "Crystal Chandeliers & Acoustic Grandeur",
      capacityMin: 80,
      capacityMax: 500,
      areaSqm: "650 m²",
      baseHallFee: 45000,
      image: "/media/banquet-grand-majestic-hall.jpg",
      gallery: [
        "/media/banquet-grand-majestic-hall.jpg",
        "/media/banquet-royal-wedding.webp",
        "/media/banquet-floral-union.jpg",
      ],
      features: [
        "Capacity: Up to 500 Guests",
        "State-of-the-Art Stage & Acoustic Treatment",
        "4K Laser Projection & Intelligent Lighting",
        "Private Bridal & VIP Green Suite",
      ],
      description:
        "Our crown jewel indoor sanctuary featuring lotus-carved ceilings, bespoke chandeliers, marble flooring, and full concert-grade AV acoustics.",
    },
    {
      id: "hall-akhaura-lawn",
      name: "Akhaura Courtyard Lawn & Arch",
      tagline: "Open-Air Botanical Gardens Under Twilight",
      capacityMin: 60,
      capacityMax: 350,
      areaSqm: "900 m²",
      baseHallFee: 32000,
      image: "/media/hero-aerial-twilight.png",
      gallery: [
        "/media/hero-aerial-twilight.png",
        "/media/banquet-haldi-celebration.jpg",
        "/media/hero-exterior-facade.png",
      ],
      features: [
        "Capacity: Up to 350 Guests",
        "Illuminated Bamboo Lattice & Floral Arch",
        "Live Open-Flame Grill & Mocktail Stations",
        "Dedicated Valet & Lawn Lighting Grid",
      ],
      description:
        "Lush manicured gardens framing the iconic NORTH 6 facade—crafted for golden-hour Haldi ceremonies, starry receptions, and festive garden soirées.",
    },
    {
      id: "hall-canopy-terrace",
      name: "The Canopy Terrace & Lounge",
      tagline: "Lantern-Lit Intimate Soirées",
      capacityMin: 20,
      capacityMax: 80,
      areaSqm: "240 m²",
      baseHallFee: 16000,
      image: "/media/cafe-garden-terrace.jpg",
      gallery: [
        "/media/cafe-garden-terrace.jpg",
        "/media/cafe-interior-topview.jpg",
        "/media/banquet-bridal-ceremony.jpg",
      ],
      features: [
        "Capacity: 20 to 80 Guests",
        "Artisanal Espresso & Patisserie Bar",
        "Custom Ambient Playlist & Acoustic Rig",
        "High-Speed Fiber Wi-Fi for Executive Mixers",
      ],
      description:
        "Tucked beneath lush banyan canopies and warm hanging lanterns, ideal for intimate anniversaries, milestone birthdays, and executive briefings.",
    },
  ],
  banquetPackages: [
    {
      id: "pkg-eternal-unions",
      name: "Eternal Unions",
      subtitle: "Weddings & Grand Receptions",
      description:
        "A full-service wedding experience including floral arrangements, gourmet catering, and a dedicated coordinator.",
      highlights: [
        "Customizable Multi-Cuisine Menu",
        "Private Bridal Suite Access",
        "Premium Floral & Stage Decor",
      ],
      perksFee: 18000,
      image: "/media/banquet-floral-union.jpg",
      ctaLabel: "Select Wedding Package",
    },
    {
      id: "pkg-corporate-elite",
      name: "Corporate Elite",
      subtitle: "Seminars, Conclaves & Galas",
      description:
        "Empower your team with professional seminars, workshops, or grand annual celebrations in a high-tech environment.",
      highlights: [
        "Enterprise High-Speed Wi-Fi",
        "Dedicated 4K AV & Technical Team",
        "Artisanal Coffee & Networking Bar",
      ],
      perksFee: 9500,
      image: "/media/banquet-grand-majestic-hall.jpg",
      ctaLabel: "Select Corporate Package",
    },
    {
      id: "pkg-private-soiree",
      name: "Private Soirée",
      subtitle: "Birthdays, Haldi & Anniversaries",
      description:
        "Birthdays, anniversaries, or achievements. An intimate setup with artisanal food and a vibrant atmosphere.",
      highlights: [
        "Personalized Sound & Playlist",
        "Custom Patisserie Cake Options",
        "Bespoke Themed Table Decor",
      ],
      perksFee: 7500,
      image: "/media/banquet-haldi-celebration.jpg",
      ctaLabel: "Select Soirée Package",
    },
  ],
  banquetSlots: [
    {
      id: "slot-morning",
      label: "Morning Ritual",
      window: "08:00 AM – 12:30 PM",
      type: "banquet",
      multiplier: 0.85,
    },
    {
      id: "slot-afternoon",
      label: "Afternoon Sovereign",
      window: "01:00 PM – 05:00 PM",
      type: "banquet",
      multiplier: 1.0,
    },
    {
      id: "slot-evening",
      label: "Evening Grandeur",
      window: "06:30 PM – 11:30 PM",
      type: "banquet",
      multiplier: 1.15,
    },
    {
      id: "slot-fullday",
      label: "Full-Day Exclusive",
      window: "08:00 AM – 11:30 PM",
      type: "banquet",
      multiplier: 2.1,
    },
  ],
  diningSlots: [
    { id: "dine-now", label: "Immediate Table Service", window: "Serving Now (Dine-In)", type: "dining" },
    { id: "dine-morning", label: "Morning Cafe", window: "10:00 AM – 12:00 PM", type: "dining" },
    { id: "dine-lunch-1", label: "Midday Lunch", window: "12:00 PM – 02:30 PM", type: "dining" },
    { id: "dine-lunch-2", label: "Afternoon Lounge", window: "02:30 PM – 05:00 PM", type: "dining" },
    { id: "dine-sunset", label: "Golden Hour Coffee", window: "05:00 PM – 07:00 PM", type: "dining" },
    { id: "dine-dinner-1", label: "Prime Dinner", window: "07:00 PM – 09:00 PM", type: "dining" },
    { id: "dine-dinner-2", label: "Late Supper", window: "09:00 PM – 10:30 PM", type: "dining" },
  ],
  banquetBookings: [
    {
      id: "bk-seed-1",
      referenceCode: "N6-BNQ-4821",
      hallId: "hall-grand-majestic",
      hallName: "The Grand Majestic Hall",
      packageId: "pkg-eternal-unions",
      packageName: "Eternal Unions",
      eventType: "Wedding Reception",
      date: tomorrow,
      slotId: "slot-evening",
      slotLabel: "Evening Grandeur",
      slotWindow: "06:30 PM – 11:30 PM",
      guestCount: 280,
      customerName: "Ananya & Debashish Roy",
      customerPhone: "+91 98621 11408",
      customerEmail: "roy.celebrations@example.com",
      notes: "Champagne floral stage backdrop with live Tandoor & Oriental counter.",
      orderedMenu: [
        {
          menuItemId: "dish-banquet-royal-feast",
          name: "Grand Majestic Celebration Buffet",
          cuisine: "Artisanal Cafe & Tripura Heritage",
          category: "Banquet Signature Platters",
          unitPrice: 975,
          quantity: 280,
          image: "/media/banquet-royal-wedding.webp",
        },
        {
          menuItemId: "ma-mutton-galawati-kebab",
          name: "Mutton Galawati Kebab",
          cuisine: "Mehfil-E-Angaar (Tandoor)",
          category: "Lamb & Poultry Tandoor",
          unitPrice: 428,
          quantity: 280,
          image: "/media/banquet-royal-wedding.webp",
        },
      ],
      hallTotal: 69750,
      cateringTotal: 392840,
      grandTotal: 462590,
      status: "Confirmed",
      createdAt: new Date(Date.now() - 3600000 * 14).toISOString(),
    },
    {
      id: "bk-seed-2",
      referenceCode: "N6-BNQ-7319",
      hallId: "hall-akhaura-lawn",
      hallName: "Akhaura Courtyard Lawn & Arch",
      packageId: "pkg-corporate-elite",
      packageName: "Corporate Elite",
      eventType: "Corporate Summit",
      date: nextWeek,
      slotId: "slot-afternoon",
      slotLabel: "Afternoon Sovereign",
      slotWindow: "01:00 PM – 05:00 PM",
      guestCount: 120,
      customerName: "Tripura Trade & Innovation Forum",
      customerPhone: "+91 94361 20884",
      customerEmail: "events@tripuratrade.org",
      notes: "Need 4K podium mic check 45 mins prior and N6 Signature Latte networking bar.",
      orderedMenu: [
        {
          menuItemId: "dish-n6-latte",
          name: "N6 Signature Latte",
          cuisine: "Artisanal Cafe & Tripura Heritage",
          category: "Artisanal Coffee & Cold Brews",
          unitPrice: 203,
          quantity: 120,
          image: "/media/dish-n6-signature-latte.webp",
        },
        {
          menuItemId: "dish-bamboo-croquettes",
          name: "Bamboo Shoot Croquettes",
          cuisine: "Artisanal Cafe & Tripura Heritage",
          category: "Tripura Heritage Menu",
          unitPrice: 281,
          quantity: 120,
          image: "/media/dish-patisserie-overlay.png",
        },
      ],
      hallTotal: 41500,
      cateringTotal: 58080,
      grandTotal: 99580,
      status: "Confirmed",
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
  ],
  restaurantOrders: [
    {
      id: "ord-seed-1",
      orderCode: "N6-CAFE-1094",
      serviceType: "Dine-In Table",
      tableNumber: "Table 04",
      date: new Date().toISOString().slice(0, 10),
      slotWindow: "Serving Now (Dine-In)",
      tableGuests: 4,
      customerName: "Rohan Bhattacharjee",
      customerPhone: "+91 98629 33210",
      customerEmail: "rohan.b@example.com",
      notes: "Extra garlic aioli & mint chutney.",
      items: [
        {
          menuItemId: "or-chelo-kebab-sizzler",
          name: "Chelo Kebab Sizzler",
          cuisine: "Olive & Rosemary (European)",
          category: "Main Course & Sizzlers",
          unitPrice: 549,
          quantity: 1,
          image: "/media/about-legacy-bg.jpg",
        },
        {
          menuItemId: "ma-garlic-naan",
          name: "Garlic Naan",
          cuisine: "Mehfil-E-Angaar (Tandoor)",
          category: "Indian Breads",
          unitPrice: 89,
          quantity: 2,
          image: "/media/dish-sourdough-toast.png",
        },
      ],
      totalAmount: 727,
      status: "Confirmed",
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
  ],
  blockedSlots: [],
};

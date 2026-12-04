export type CuisineName =
  | "Olive & Rosemary (European)"
  | "Mehfil-E-Angaar (Tandoor)"
  | "Noor-E-Zaiqa (Indian Heritage)"
  | "Mandarin Court (Oriental)"
  | "Artisanal Cafe & Tripura Heritage";

export type MenuCategory = string;

export interface DishVariant {
  label: string;
  price: number;
  banquetPrice?: number;
  dietary?: "Veg" | "Non-Veg" | "Vegan" | "Eggitarian";
}

export interface MenuItem {
  id: string;
  name: string;
  cuisine: CuisineName;
  category: MenuCategory;
  ingredients: string;
  description: string;
  price: number;
  banquetPricePerPlate: number;
  variants?: DishVariant[];
  sauceChoices?: string[];
  badge?: string;
  dietary: "Veg" | "Non-Veg" | "Vegan" | "Eggitarian";
  spicyLevel?: 0 | 1 | 2;
  allergens?: string[];
  dealLabel?: string;
  image: string;
  availableRestaurant: boolean;
  availableBanquet: boolean;
  featured: boolean;
  sortOrder: number;
}

export interface BanquetHall {
  id: string;
  name: string;
  tagline: string;
  capacityMin: number;
  capacityMax: number;
  areaSqm: string;
  baseHallFee: number;
  image: string;
  gallery: string[];
  features: string[];
  description: string;
}

export interface TimeSlotDefinition {
  id: string;
  label: string;
  window: string;
  type: "banquet" | "dining";
  multiplier?: number;
}

export interface BanquetPackage {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  highlights: string[];
  perksFee: number;
  image: string;
  ctaLabel: string;
}

export interface OrderedMenuEntry {
  menuItemId: string;
  name: string;
  cuisine?: string;
  category: string;
  variantLabel?: string;
  unitPrice: number;
  quantity: number;
  image: string;
}

export type BookingStatus = "Confirmed" | "Pending Review" | "Completed" | "Cancelled";

export interface BanquetBooking {
  id: string;
  referenceCode: string;
  hallId: string;
  hallName: string;
  packageId: string;
  packageName: string;
  eventType: string;
  date: string;
  slotId: string;
  slotLabel: string;
  slotWindow: string;
  guestCount: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  orderedMenu: OrderedMenuEntry[];
  hallTotal: number;
  cateringTotal: number;
  grandTotal: number;
  status: BookingStatus;
  createdAt: string;
}

export interface RestaurantOrder {
  id: string;
  orderCode: string;
  serviceType: "Dine-In Table" | "Dine-In Slot" | "Takeaway Pickup";
  tableNumber?: string;
  date: string;
  slotWindow: string;
  tableGuests?: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  notes: string;
  items: OrderedMenuEntry[];
  totalAmount: number;
  whatsappMessage?: string;
  whatsappUrl?: string;
  whatsappAutoDispatched?: boolean;
  status: "Confirmed" | "Preparing" | "Ready" | "Completed" | "Cancelled";
  kitchenStartedAt?: string;
  paymentStatus?: "Unpaid" | "Paid";
  paymentMethod?: "Cash" | "Card" | "UPI / Google Pay" | "Apple Pay" | "Bank Transfer";
  tipAmount?: number;
  splitCount?: number;
  receiptEmail?: string;
  receiptId?: string;
  rewardPointsEarned?: number;
  createdAt: string;
}

export interface BlockedSlot {
  id: string;
  hallId: string;
  date: string;
  slotId: string;
  reason: string;
}

export interface SiteContent {
  brandName: string;
  tagline: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  legacyEyebrow: string;
  legacyTitle: string;
  legacyParagraph1: string;
  legacyParagraph2: string;
  heritageTitle: string;
  heritageDescription: string;
  dailyHours: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  whatsappWebhookUrl?: string;
  email: string;
  testimonialQuote: string;
  testimonialAuthor: string;
  testimonialEvent: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    youtube?: string;
    twitter?: string;
    yelp?: string;
  };
  wifiSsid?: string;
  wifiPassword?: string;
}

export interface WaiterCall {
  id: string;
  tableNumber: string;
  requestType: "Need Waiter" | "Water & Ice" | "Cutlery & Napkins" | "Request Bill" | "Chef Assistance";
  note?: string;
  status: "Active" | "Acknowledged" | "Resolved";
  createdAt: string;
}

export interface TableGameMatch {
  id: string;
  gameType: "tictactoe" | "trivia";
  hostTable: string;
  guestTable?: string;
  status: "Waiting" | "Active" | "Finished";
  board?: (string | null)[];
  turn?: "X" | "O";
  winner?: string;
  scores: Record<string, number>;
  updatedAt: string;
}

export interface GuestReview {
  id: string;
  tableNumber: string;
  rating: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
}

export interface BackupMetadata {
  filename: string;
  createdAt: string;
  checksumSha256: string;
  sizeBytes: number;
}

export interface North6Database {
  schemaVersion: number;
  siteContent: SiteContent;
  menuItems: MenuItem[];
  banquetHalls: BanquetHall[];
  banquetPackages: BanquetPackage[];
  banquetSlots: TimeSlotDefinition[];
  diningSlots: TimeSlotDefinition[];
  banquetBookings: BanquetBooking[];
  restaurantOrders: RestaurantOrder[];
  blockedSlots: BlockedSlot[];
  contactInquiries?: ContactInquiry[];
  waiterCalls?: WaiterCall[];
  tableGames?: TableGameMatch[];
  guestReviews?: GuestReview[];
}

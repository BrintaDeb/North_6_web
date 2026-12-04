import { z } from "zod";
import { isSafePublicHttpsUrl } from "./security.js";

// Strip ASCII control characters and dangerous HTML angle brackets for clean storage
export function cleanText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

const SafeString = (min: number, max: number) =>
  z.string().transform(cleanText).pipe(z.string().min(min).max(max));

const OptionalSafeString = (max: number) =>
  z
    .string()
    .optional()
    .default("")
    .transform((s) => cleanText(s || ""))
    .pipe(z.string().max(max));

const PhoneString = z
  .string()
  .transform((s) => cleanText(s))
  .pipe(
    z
      .string()
      .min(8, "Please enter a valid phone number.")
      .max(18, "Phone number is too long.")
      .regex(/^\+?[0-9\s()-]{8,18}$/, "Invalid phone number format.")
  );

const OptionalEmailString = z
  .string()
  .optional()
  .default("")
  .transform((s) => cleanText(s || ""))
  .pipe(z.string().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email address."));

const DateYMD = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.");

const HttpsOrMediaImage = z
  .string()
  .trim()
  .min(1)
  .max(400)
  .refine(
    (v) => v.startsWith("/media/") || isSafePublicHttpsUrl(v),
    "Image URL must be a verified /media/ asset or HTTPS URL."
  );

const OptionalPublicHttps = z
  .string()
  .optional()
  .default("")
  .transform((s) => (s || "").trim())
  .pipe(
    z
      .string()
      .max(300)
      .refine((v) => v === "" || isSafePublicHttpsUrl(v), "URL must be a public HTTPS endpoint.")
  );

export const LoginSchema = z.object({
  username: SafeString(3, 64),
  password: z.string().min(8, "Invalid credentials.").max(128, "Invalid credentials."),
  _hp: z.string().optional(),
});

export const SlotQuerySchema = z.object({
  hallId: SafeString(3, 80).pipe(z.string().regex(/^[a-zA-Z0-9_-]+$/)),
  date: DateYMD,
});

export const OrderSchema = z.object({
  serviceType: z.enum(["Dine-In Table", "Dine-In Slot", "Takeaway Pickup"]),
  tableNumber: OptionalSafeString(40),
  date: DateYMD,
  slotWindow: SafeString(3, 80),
  tableGuests: z.coerce.number().int().min(1).max(30).optional(),
  customerName: SafeString(2, 80),
  customerPhone: PhoneString,
  customerEmail: OptionalEmailString,
  notes: OptionalSafeString(400),
  _hp: z.string().optional(),
  items: z
    .array(
      z.object({
        menuItemId: SafeString(2, 100),
        quantity: z.coerce.number().int().min(1).max(50),
        variantLabel: OptionalSafeString(80).transform((v) => (v ? v : undefined)),
      })
    )
    .min(1, "Please select at least one dish.")
    .max(50),
});

export const BanquetBookingSchema = z.object({
  hallId: SafeString(3, 80),
  packageId: SafeString(3, 80),
  eventType: SafeString(2, 80),
  date: DateYMD,
  slotId: SafeString(3, 60),
  guestCount: z.coerce.number().int().min(10).max(1200),
  customerName: SafeString(2, 80),
  customerPhone: PhoneString,
  customerEmail: OptionalEmailString,
  notes: OptionalSafeString(500),
  _hp: z.string().optional(),
  orderedMenu: z
    .array(
      z.object({
        menuItemId: SafeString(2, 100),
        quantity: z.coerce.number().int().min(1).max(2000),
        variantLabel: OptionalSafeString(80).transform((v) => (v ? v : undefined)),
      })
    )
    .max(120)
    .default([]),
});

export const ContactInquirySchema = z.object({
  name: SafeString(2, 80),
  phone: PhoneString,
  message: SafeString(5, 1200),
  _hp: z.string().optional(),
});

export const CuisineEnum = z.enum([
  "Olive & Rosemary (European)",
  "Mehfil-E-Angaar (Tandoor)",
  "Noor-E-Zaiqa (Indian Heritage)",
  "Mandarin Court (Oriental)",
  "Artisanal Cafe & Tripura Heritage",
]);

export const DietaryEnum = z.enum(["Veg", "Non-Veg", "Vegan", "Eggitarian"]);

export const AdminMenuItemSchema = z.object({
  id: SafeString(2, 100).optional(),
  name: SafeString(2, 120),
  cuisine: CuisineEnum,
  category: SafeString(2, 80),
  ingredients: OptionalSafeString(300),
  description: OptionalSafeString(600),
  price: z.coerce.number().min(0).max(500000),
  banquetPricePerPlate: z.coerce.number().min(0).max(500000),
  variants: z
    .array(
      z.object({
        label: SafeString(1, 80),
        price: z.coerce.number().min(0).max(500000),
        banquetPrice: z.coerce.number().min(0).max(500000).optional(),
        dietary: DietaryEnum.optional(),
      })
    )
    .max(20)
    .optional(),
  sauceChoices: z.array(SafeString(1, 50)).max(20).optional(),
  badge: OptionalSafeString(50).transform((v) => (v ? v : undefined)),
  dietary: DietaryEnum,
  spicyLevel: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
  image: HttpsOrMediaImage,
  availableRestaurant: z.boolean(),
  availableBanquet: z.boolean(),
  featured: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(99999).default(999),
});

export const AdminSiteContentSchema = z.object({
  brandName: SafeString(1, 80).optional(),
  tagline: SafeString(1, 160).optional(),
  heroEyebrow: SafeString(1, 120).optional(),
  heroTitle: SafeString(1, 180).optional(),
  heroSubtitle: SafeString(1, 500).optional(),
  legacyEyebrow: SafeString(1, 120).optional(),
  legacyTitle: SafeString(1, 160).optional(),
  legacyParagraph1: SafeString(1, 600).optional(),
  legacyParagraph2: SafeString(1, 600).optional(),
  heritageTitle: SafeString(1, 160).optional(),
  heritageDescription: SafeString(1, 600).optional(),
  dailyHours: SafeString(2, 120).optional(),
  address: SafeString(4, 240).optional(),
  phone: PhoneString.optional(),
  whatsappNumber: z
    .string()
    .transform((s) => s.replace(/\D/g, ""))
    .pipe(z.string().min(8).max(16))
    .optional(),
  whatsappWebhookUrl: OptionalPublicHttps.optional(),
  email: OptionalEmailString.optional(),
  testimonialQuote: SafeString(4, 500).optional(),
  testimonialAuthor: SafeString(2, 80).optional(),
  testimonialEvent: SafeString(2, 120).optional(),
  socialLinks: z
    .object({
      facebook: OptionalPublicHttps.optional(),
      instagram: OptionalPublicHttps.optional(),
      youtube: OptionalPublicHttps.optional(),
      twitter: OptionalPublicHttps.optional(),
      yelp: OptionalPublicHttps.optional(),
    })
    .optional(),
  wifiSsid: SafeString(2, 60).optional(),
  wifiPassword: SafeString(4, 64).optional(),
});

export const WaiterCallSchema = z.object({
  tableNumber: SafeString(2, 40),
  requestType: z.enum([
    "Need Waiter",
    "Water & Ice",
    "Cutlery & Napkins",
    "Request Bill",
    "Chef Assistance",
  ]),
  note: OptionalSafeString(200),
  _hp: z.string().optional(),
});

export const WaiterCallStatusSchema = z.object({
  status: z.enum(["Active", "Acknowledged", "Resolved"]),
});

export const PaymentSettleSchema = z.object({
  orderIds: z.array(SafeString(3, 100)).min(1).max(30),
  paymentMethod: z.enum([
    "UPI / Google Pay",
    "Apple Pay",
    "Card",
    "Bank Transfer",
    "Cash",
  ]),
  tipAmount: z.coerce.number().min(0).max(50000).default(0),
  splitCount: z.coerce.number().int().min(1).max(20).default(1),
  receiptEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address for your receipt.")
    .max(120),
  _hp: z.string().optional(),
});

export const TableGameActionSchema = z.object({
  action: z.enum(["create_ttt", "join_ttt", "move_ttt", "trivia_score"]),
  matchId: SafeString(3, 100).optional(),
  tableNumber: SafeString(2, 40),
  cellIndex: z.coerce.number().int().min(0).max(8).optional(),
  scoreDelta: z.coerce.number().int().min(0).max(100).optional(),
});

export const GuestReviewSchema = z.object({
  tableNumber: SafeString(2, 40),
  rating: z.coerce.number().int().min(1).max(5),
  tags: z.array(SafeString(2, 40)).max(6).default([]),
  _hp: z.string().optional(),
});

export const BookingStatusSchema = z.object({
  status: z.enum(["Confirmed", "Pending Review", "Completed", "Cancelled"]),
});

export const OrderStatusSchema = z.object({
  status: z.enum(["Confirmed", "Preparing", "Ready", "Completed", "Cancelled"]),
});

export const ToggleSlotSchema = z.object({
  hallId: SafeString(3, 80),
  date: DateYMD,
  slotId: SafeString(3, 60),
  reason: OptionalSafeString(160).transform((v) => v || "Reserved by Venue Management"),
});

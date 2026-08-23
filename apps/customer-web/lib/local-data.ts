export type PricingRule = {
  id: string;
  name: string;
  kind: "TIME" | "WEEKEND";
  startTime?: string;
  endTime?: string;
  adjustmentPercent: number;
  enabled: boolean;
};

export type Facility = {
  id: string;
  venue: string;
  name: string;
  sports: string[];
  slotMinutes: 15 | 30 | 60;
  basePricePaise: number;
  rules: PricingRule[];
  active: boolean;
};

export type StoredBooking = {
  id: string;
  venue: string;
  facilityId: string;
  facility: string;
  sport: string;
  date: string;
  time: string;
  durationMinutes: number;
  amountPaise: number;
  customerName: string;
  customerMobile: string;
  source: "ONLINE" | "OFFLINE";
  status: "CONFIRMED" | "CANCELLED";
  paymentStatus: "PAID" | "PAY_AT_VENUE" | "REFUND_PENDING";
  createdAt: string;
};

const FACILITIES_KEY = "getbooking.facilities.v1";
const BOOKINGS_KEY = "getbooking.bookings.v1";
const PROFILE_KEY = "getbooking.customer.v1";

export const defaultFacilities: Facility[] = [
  {
    id: "velocity-turf-a",
    venue: "Velocity Sports Arena",
    name: "Turf A",
    sports: ["Box Cricket", "Football"],
    slotMinutes: 60,
    basePricePaise: 120000,
    active: true,
    rules: [
      {
        id: "evening",
        name: "Evening demand",
        kind: "TIME",
        startTime: "18:00",
        endTime: "23:00",
        adjustmentPercent: 20,
        enabled: true,
      },
      {
        id: "weekend",
        name: "Saturday & Sunday",
        kind: "WEEKEND",
        adjustmentPercent: 15,
        enabled: true,
      },
    ],
  },
  {
    id: "velocity-court-1",
    venue: "Velocity Sports Arena",
    name: "Court 1",
    sports: ["Badminton", "Pickleball"],
    slotMinutes: 30,
    basePricePaise: 50000,
    active: true,
    rules: [],
  },
];

const seedBookings: StoredBooking[] = [
  {
    id: "GB-A8K21",
    venue: "Velocity Sports Arena",
    facilityId: "velocity-turf-a",
    facility: "Turf A",
    sport: "Box Cricket",
    date: "2026-08-23",
    time: "19:30",
    durationMinutes: 60,
    amountPaise: 120000,
    customerName: "Aarav Mehta",
    customerMobile: "9876543210",
    source: "ONLINE",
    status: "CONFIRMED",
    paymentStatus: "PAID",
    createdAt: new Date().toISOString(),
  },
];

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("getbooking:data"));
  }
}

export const getFacilities = () => read(FACILITIES_KEY, defaultFacilities);
export const saveFacilities = (value: Facility[]) =>
  write(FACILITIES_KEY, value);
export const getBookings = () => read(BOOKINGS_KEY, seedBookings);
export const saveBookings = (value: StoredBooking[]) =>
  write(BOOKINGS_KEY, value);
export const getProfile = () =>
  read(PROFILE_KEY, { name: "", mobile: "", email: "" });
export const saveProfile = (value: {
  name: string;
  mobile: string;
  email: string;
}) => write(PROFILE_KEY, value);

export function calculatePricePaise(
  facility: Facility,
  date: string,
  time: string,
) {
  let amount = facility.basePricePaise;
  const day = new Date(`${date}T00:00:00`).getDay();
  for (const rule of facility.rules.filter((rule) => rule.enabled)) {
    const applies =
      rule.kind === "WEEKEND"
        ? day === 0 || day === 6
        : Boolean(
            rule.startTime &&
            rule.endTime &&
            time >= rule.startTime &&
            time < rule.endTime,
          );
    if (applies)
      amount += Math.round(
        (facility.basePricePaise * rule.adjustmentPercent) / 100,
      );
  }
  return amount;
}

export const formatRupees = (paise: number) =>
  `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;


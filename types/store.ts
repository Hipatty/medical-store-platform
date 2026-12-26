export type StoreCategory = "Human" | "Veterinary" | "Both";

export interface DailyHours {
  open: string;
  close: string;
  closed?: boolean;
}

export interface WeeklyHours {
  monday?: DailyHours;
  tuesday?: DailyHours;
  wednesday?: DailyHours;
  thursday?: DailyHours;
  friday?: DailyHours;
  saturday?: DailyHours;
  sunday?: DailyHours;
}

export interface StoreProfile {
  id: string;
  owner_id: string;
  store_name: string;
  slug: string;
  category: StoreCategory;
  address: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  phone: string;
  whatsapp: string | null;
  google_maps_url: string | null;
  opening_time: string | null;
  closing_time: string | null;
  weekly_hours: WeeklyHours;
  emergency_contact: string | null;
  logo_url: string | null;
  is_hospital_pharmacy: boolean;
  is_active: boolean;
  stock_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoreLicence {
  id: string;
  store_id: string;
  licence_number: string;
  licence_type: string;
  licence_holder_name: string;
  issue_date: string | null;
  validity_details: string | null;
  retention_details: string | null;
  is_verified?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Pharmacist {
  id: string;
  store_id: string;
  pharmacist_name: string;
  registration_number: string;
  council_name: string;
  photo_url: string | null;
  photo_consent?: boolean;
  is_active: boolean;
  is_verified?: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoreWithDetails extends StoreProfile {
  store_licences: StoreLicence[];
  pharmacists: Pharmacist[];
}
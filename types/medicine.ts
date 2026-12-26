export type MedicineCategory = "Human" | "Veterinary";
export type StockStatus = "In Stock" | "Out of Stock";

// Store Owner / Admin Panel ke liye complete record (MRP + PTR + PTC)
export interface Medicine {
  id: string;
  store_id: string;
  brand_name: string;
  generic_name: string;
  manufacturer: string | null;
  strength: string | null;
  dosage_form: string | null;
  pack_size: string | null;
  category: MedicineCategory;
  stock_status: StockStatus;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  created_at: string;
  updated_at: string;
}

// Public Website ke liye safe record (PTR sirf Hospital Pharmacy Mode mein include hota hai)
export interface PublicMedicine {
  id: string;
  store_id: string;
  brand_name: string;
  generic_name: string;
  manufacturer: string | null;
  strength: string | null;
  dosage_form: string | null;
  pack_size: string | null;
  category: MedicineCategory;
  stock_status: StockStatus;
  mrp: number | null;
  ptr?: number | null;
  ptc: number | null;
  updated_at: string;
}

export type StockUploadMode = "Replace" | "Merge";
export type StockUploadStatus = "Success" | "Failed";

export interface StockUploadHistory {
  id: string;
  store_id: string;
  uploaded_by: string;
  file_name: string;
  total_records: number;
  valid_records: number;
  invalid_records: number;
  upload_mode: StockUploadMode;
  upload_status: StockUploadStatus;
  created_at: string;
}
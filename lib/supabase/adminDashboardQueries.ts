import { createClient } from "@/lib/supabase/server";
import { getStockOutdatedThresholdDays } from "@/lib/config/pharmacyDisclosure";

export interface AdminDashboardSummary {
  totalMedicines: number;
  inStockMedicines: number;
  outOfStockMedicines: number;
  lastStockUpdated: string | null;
  storeStatus: "Active" | "Inactive";
  websiteStatus: "Live" | "Offline";
  stockUpdateDueDate: string | null;
  isStockUpdateOverdue: boolean;
  updateThresholdDays: number;
}

export async function getAdminDashboardSummary(
  storeId: string,
  isActive: boolean,
  stockUpdatedAt: string | null
): Promise<AdminDashboardSummary> {
  const supabase = await createClient();

  const [totalResult, inStockResult, outOfStockResult] = await Promise.all([
    supabase
      .from("medicines")
      .select("id", { count: "exact", head: true })
      .eq("store_id", storeId),
    supabase
      .from("medicines")
      .select("id", { count: "exact", head: true })
      .eq("store_id", storeId)
      .in("stock_status", ["In Stock", "Low Stock"]),
    supabase
      .from("medicines")
      .select("id", { count: "exact", head: true })
      .eq("store_id", storeId)
      .eq("stock_status", "Out of Stock"),
  ]);

  const updateThresholdDays = getStockOutdatedThresholdDays();

  let stockUpdateDueDate: string | null = null;
  let isStockUpdateOverdue = false;

  if (stockUpdatedAt) {
    const updatedDate = new Date(stockUpdatedAt);
    if (!Number.isNaN(updatedDate.getTime())) {
      const dueDate = new Date(
        updatedDate.getTime() + updateThresholdDays * 24 * 60 * 60 * 1000
      );
      stockUpdateDueDate = dueDate.toISOString();
      isStockUpdateOverdue = Date.now() > dueDate.getTime();
    }
  } else {
    isStockUpdateOverdue = true;
  }

  return {
    totalMedicines: totalResult.count ?? 0,
    inStockMedicines: inStockResult.count ?? 0,
    outOfStockMedicines: outOfStockResult.count ?? 0,
    lastStockUpdated: stockUpdatedAt,
    storeStatus: isActive ? "Active" : "Inactive",
    websiteStatus: isActive ? "Live" : "Offline",
    stockUpdateDueDate,
    isStockUpdateOverdue,
    updateThresholdDays,
  };
}
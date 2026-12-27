const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface WeeklyVerificationStatus {
  isVerified: boolean;
  daysSinceUpload: number | null;
  label: string;
}

export function formatStockTimestampIST(iso: string | null): string {
  if (!iso) return "Not recorded yet";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getWeeklyVerificationStatus(
  stockUpdatedAt: string | null
): WeeklyVerificationStatus {
  if (!stockUpdatedAt) {
    return {
      isVerified: false,
      daysSinceUpload: null,
      label: "Weekly Verification Pending",
    };
  }

  const parsedTime = new Date(stockUpdatedAt).getTime();
  if (Number.isNaN(parsedTime)) {
    return {
      isVerified: false,
      daysSinceUpload: null,
      label: "Weekly Verification Pending",
    };
  }

  const diffMs = Math.max(0, Date.now() - parsedTime);
  const daysSinceUpload = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  const isVerified = diffMs <= SEVEN_DAYS_MS;

  return {
    isVerified,
    daysSinceUpload,
    label: isVerified
      ? "Weekly Verified Stock"
      : `Verification Due (${daysSinceUpload}d ago)`,
  };
}
import { BadgeCheck, UserRound } from "lucide-react";

interface PharmacistCardProps {
  name: string;
  registrationNumber: string;
  councilName?: string;
  photoUrl?: string;
  isVerified?: boolean;
}

export default function PharmacistCard({
  name,
  registrationNumber,
  councilName = "State Pharmacy Council",
  photoUrl,
  isVerified = false,
}: PharmacistCardProps) {
  return (
    <div className="medical-card p-5">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h2 className="text-sm font-bold text-slate-900">
          Registered Pharmacist Details
        </h2>
        {isVerified && (
          <span className="inline-flex items-center gap-1 rounded-full bg-medical-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-medical-green-700 border border-medical-green-100">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center gap-4">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={`Registered Pharmacist ${name}`}
            className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 object-cover sm:h-20 sm:w-20"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-medical-blue-50 text-medical-blue-600 sm:h-20 sm:w-20">
            <UserRound className="h-8 w-8" />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-base font-bold text-slate-900">{name}</p>
          <p className="text-xs text-slate-600 sm:text-sm">
            Reg. No.:{" "}
            <span className="font-mono font-semibold text-slate-900">
              {registrationNumber}
            </span>
          </p>
          <p className="truncate text-xs text-slate-500">{councilName}</p>
        </div>
      </div>
    </div>
  );
}
import { FileCheck2, ShieldCheck } from "lucide-react";

interface DrugLicenceCardProps {
  licenceNumber: string;
  licenceType: string;
  holderName: string;
  validityDetails?: string;
  isVerified?: boolean;
}

export default function DrugLicenceCard({
  licenceNumber,
  licenceType,
  holderName,
  validityDetails,
  isVerified = false,
}: DrugLicenceCardProps) {
  return (
    <div className="medical-card p-5">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-medical-blue-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Drug Licence Details
          </h2>
        </div>

        {isVerified && (
          <span className="inline-flex items-center gap-1 rounded-full bg-medical-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-medical-green-700 border border-medical-green-100">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified
          </span>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium text-slate-500">Licence Number</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-900">
            {licenceNumber}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-slate-500">Form / Type</dt>
          <dd className="mt-0.5 font-semibold text-medical-blue-700">
            {licenceType}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-slate-500">Licence Holder</dt>
          <dd className="mt-0.5 font-medium text-slate-800">{holderName}</dd>
        </div>

        {validityDetails && (
          <div>
            <dt className="text-xs font-medium text-slate-500">Validity</dt>
            <dd className="mt-0.5 font-medium text-slate-800">
              {validityDetails}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
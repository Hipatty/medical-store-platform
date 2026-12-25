import { Clock, MapPin, Phone, ShieldAlert } from "lucide-react";

interface FooterProps {
  storeName?: string;
  address?: string;
  phone?: string;
  timings?: string;
  licenceSummary?: string;
  showPlatformBranding?: boolean;
}

export default function Footer({
  storeName = "MedStore Platform",
  address,
  phone,
  timings,
  licenceSummary,
  showPlatformBranding = true,
}: FooterProps) {
  const currentYear = 2026;

  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Store Details Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">{storeName}</h3>
            {licenceSummary && (
              <p className="mt-1.5 text-xs font-medium text-medical-blue-700">
                {licenceSummary}
              </p>
            )}
            {address && (
              <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-medical-green-600" />
                <span>{address}</span>
              </p>
            )}
          </div>

          {(phone || timings) && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-semibold text-slate-900">
                Contact &amp; Timings
              </h4>
              {phone && (
                <p className="flex items-center gap-2 text-sm text-slate-600">
                  <Phone className="h-4 w-4 shrink-0 text-medical-green-600" />
                  <a href={`tel:${phone}`} className="hover:text-medical-green-700">
                    {phone}
                  </a>
                </p>
              )}
              {timings && (
                <p className="flex items-center gap-2 text-sm text-slate-600">
                  <Clock className="h-4 w-4 shrink-0 text-medical-blue-600" />
                  <span>{timings}</span>
                </p>
              )}
            </div>
          )}

          {/* Public Disclosure Disclaimer */}
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 sm:col-span-2 lg:col-span-1">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div className="text-xs leading-relaxed text-amber-900">
                <p className="font-semibold">Public Information Disclaimer</p>
                <p className="mt-1">
                  Ye website sirf public disclosure aur medicine stock
                  information ke liye hai. Iske zariye online dawaon ki bikri
                  nahi ki jaati. Medicine availability aur price ki confirmation
                  ke liye store se contact karein.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Branding */}
        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-5 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <p>
            © {currentYear} {storeName}. Not for medical diagnosis or
            prescription advice.
          </p>
          {showPlatformBranding && (
            <p className="font-medium text-slate-600">
              Powered by{" "}
              <span className="text-medical-green-700">MedStore Platform</span>
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
import {
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Store,
} from "lucide-react";

interface StoreInfoCardProps {
  storeName: string;
  category: string;
  address: string;
  phone: string;
  whatsapp?: string;
  googleMapsUrl?: string;
  timings: string;
  isOpen?: boolean;
  isDemo?: boolean;
}

export default function StoreInfoCard({
  storeName,
  category,
  address,
  phone,
  whatsapp,
  googleMapsUrl,
  timings,
  isOpen = true,
  isDemo = false,
}: StoreInfoCardProps) {
  const cleanWhatsapp = whatsapp?.replace(/[^\d]/g, "");

  return (
    <section className="medical-card p-5 sm:p-6">
      {/* Top Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-medical-blue-50 px-3 py-1 text-xs font-semibold text-medical-blue-700 border border-medical-blue-100">
            <Store className="h-3.5 w-3.5" />
            {category}
          </span>
          {isDemo && (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
              Demo Store
            </span>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            isOpen
              ? "bg-medical-green-50 text-medical-green-700 border border-medical-green-100"
              : "bg-red-50 text-red-700 border border-red-100"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isOpen ? "bg-medical-green-500" : "bg-red-500"
            }`}
          />
          {isOpen ? "Open Now" : "Closed"}
        </span>
      </div>

      {/* Store Name & Details */}
      <h1 className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl">
        {storeName}
      </h1>

      <div className="mt-3 space-y-2 text-sm text-slate-600">
        <p className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-medical-green-600" />
          <span>{address}</span>
        </p>
        <p className="flex items-center gap-2.5">
          <Clock className="h-4 w-4 shrink-0 text-medical-blue-600" />
          <span>{timings}</span>
        </p>
      </div>

      {/* Quick Action Buttons (Full width on mobile, side-by-side on tablet/desktop) */}
      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <a href={`tel:${phone}`} className="btn-primary w-full">
          <Phone className="h-4 w-4" />
          Call Now
        </a>

        {cleanWhatsapp && (
          <a
            href={`https://wa.me/${cleanWhatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-[0.98]"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        )}

        {googleMapsUrl && (
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary w-full"
          >
            <Navigation className="h-4 w-4" />
            Get Directions
          </a>
        )}
      </div>
    </section>
  );
}
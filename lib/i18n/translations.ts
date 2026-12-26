export type Language = "en" | "hi";

export const translations = {
  en: {
    nav: {
      home: "Home",
      medicines: "Medicines",
      licences: "Licences",
      pharmacists: "Pharmacists",
      timingsLocation: "Timings & Location",
      contact: "Contact",
      callStore: "Call Store",
    },
    categories: {
      Human: "Human Medical Store",
      Veterinary: "Veterinary Medical Store",
      Both: "Human & Veterinary Medical Store",
      hospitalPharmacy: "Hospital Pharmacy",
    },
    quickActions: {
      callNow: "Call Now",
      whatsapp: "WhatsApp",
      getDirections: "Get Directions",
    },
    contactSection: {
      heading: "Contact, Timings & Location",
      subheading:
        "Licensed pharmacy address, direct contact details, and directions",
      getDirections: "Get Directions",
      fullLicensedAddress: "Full Licensed Address",
      storeTimings: "Store Timings",
      timingsFallback: "Contact store for current opening hours",
      phoneNumber: "Phone Number",
      callNow: "Call Now",
      whatsapp: "WhatsApp",
      notAvailable: "Not available",
      chat: "Chat",
      googleMapsLocation: "Google Maps Location",
      googleMapsSubtext:
        "View exact pharmacy location and route on Google Maps",
      openInGoogleMaps: "Open in Google Maps",
    },
  },
  hi: {
    nav: {
      home: "होम",
      medicines: "दवाइयां",
      licences: "लाइसेंस",
      pharmacists: "फार्मासिस्ट",
      timingsLocation: "समय और पता",
      contact: "संपर्क",
      callStore: "स्टोर पर कॉल करें",
    },
    categories: {
      Human: "मानव मेडिकल स्टोर",
      Veterinary: "पशु मेडिकल स्टोर",
      Both: "मानव एवं पशु मेडिकल स्टोर",
      hospitalPharmacy: "हॉस्पिटल फार्मेसी",
    },
    quickActions: {
      callNow: "कॉल करें",
      whatsapp: "व्हाट्सएप",
      getDirections: "रास्ता देखें",
    },
    contactSection: {
      heading: "संपर्क, समय और लोकेशन",
      subheading: "लाइसेंस प्राप्त मेडिकल स्टोर का पता, संपर्क और रास्ता",
      getDirections: "रास्ता देखें",
      fullLicensedAddress: "पूरा लाइसेंस पता",
      storeTimings: "स्टोर का समय",
      timingsFallback: "खुलने के समय के लिए स्टोर पर संपर्क करें",
      phoneNumber: "फ़ोन नंबर",
      callNow: "कॉल करें",
      whatsapp: "व्हाट्सएप",
      notAvailable: "उपलब्ध नहीं",
      chat: "चैट करें",
      googleMapsLocation: "गूगल मैप्स लोकेशन",
      googleMapsSubtext: "गूगल मैप्स पर मेडिकल स्टोर की सटीक लोकेशन देखें",
      openInGoogleMaps: "गूगल मैप्स में खोलें",
    },
  },
} as const;

export type TranslationDictionary = (typeof translations)[Language];
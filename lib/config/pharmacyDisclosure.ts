export interface PharmacyDisclosurePolicy {
  mode: "hospital" | "retail";
  showPtr: boolean;
  showPtc: boolean;
  showMrp: boolean;
  showManufacturerMandatory: boolean;
  /**
   * Mandatory regulatory disclosure fields cannot be hidden
   * by any store owner UI toggle.
   */
  readonly allowOwnerToHideMandatoryFields: false;
  readonly mandatoryFields: readonly string[];
}

export function getPharmacyDisclosurePolicy(
  isHospitalPharmacy: boolean
): PharmacyDisclosurePolicy {
  if (isHospitalPharmacy) {
    return {
      mode: "hospital",
      showPtr: true,
      showPtc: true,
      showMrp: true,
      showManufacturerMandatory: true,
      allowOwnerToHideMandatoryFields: false,
      mandatoryFields: [
        "brand_name",
        "manufacturer",
        "ptr",
        "ptc",
        "mrp",
      ] as const,
    };
  }

  return {
    mode: "retail",
    showPtr: false,
    showPtc: true,
    showMrp: true,
    showManufacturerMandatory: false,
    allowOwnerToHideMandatoryFields: false,
    mandatoryFields: [
      "brand_name",
      "generic_name",
      "stock_status",
      "mrp",
    ] as const,
  };
}
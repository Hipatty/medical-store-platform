"use client";

import { useState } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SearchBar from "@/components/ui/SearchBar";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import ErrorMessage from "@/components/ui/ErrorMessage";
import NotificationToast from "@/components/ui/NotificationToast";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import StoreInfoCard from "@/components/store/StoreInfoCard";
import PharmacistCard from "@/components/store/PharmacistCard";
import DrugLicenceCard from "@/components/store/DrugLicenceCard";
import MedicineStockCard from "@/components/inventory/MedicineStockCard";

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showToast, setShowToast] = useState(false);
  const [showDialog, setShowDialog] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/60">
      {/* Global Header + Desktop & Mobile Nav */}
      <Header
        storeName="Shri Balaji Medical Store"
        categoryLabel="Human Medical Store"
        phone="+919876543210"
      />

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Store Identity Card */}
        <StoreInfoCard
          storeName="Shri Balaji Medical Store"
          category="Human Medical Store"
          address="Shop No. 12, Main Market, Ramghat Road, Aligarh, Uttar Pradesh 202001"
          phone="+919876543210"
          whatsapp="919876543210"
          googleMapsUrl="https://maps.google.com"
          timings="Mon - Sun: 8:00 AM - 10:00 PM"
          isOpen={true}
          isDemo={true}
        />

        {/* Licence & Pharmacist Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <DrugLicenceCard
            licenceNumber="UP-ALG-20B-123456"
            licenceType="Form 20 & Form 21"
            holderName="Demo Store Proprietor"
            validityDetails="Valid as per licence record"
          />
          <PharmacistCard
            name="Ramesh Sharma (Demo)"
            registrationNumber="UPPC-98765"
            councilName="Uttar Pradesh Pharmacy Council"
          />
        </div>

        {/* Medicine Search & Stock Preview */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Medicine Stock Preview
            </h2>
            <div className="w-full sm:max-w-md">
              <SearchBar value={searchQuery} onChange={setSearchQuery} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <MedicineStockCard
              brandName="Dolo 650"
              genericName="Paracetamol 650mg"
              manufacturer="Micro Labs Ltd"
              dosageForm="Tablet"
              packSize="Strip of 15"
              category="Human"
              stockStatus="In Stock"
              mrp={30.5}
            />
            <MedicineStockCard
              brandName="Augmentin 625 Duo"
              genericName="Amoxycillin 500mg + Clavulanic Acid 125mg"
              manufacturer="GlaxoSmithKline"
              dosageForm="Tablet"
              packSize="Strip of 10"
              category="Human"
              stockStatus="Out of Stock"
              mrp={204.0}
              ptr={155.0}
              ptc={195.0}
              showHospitalPricing={true}
            />
          </div>
        </section>

        {/* Interactive UI Components Test Strip */}
        <section className="medical-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            Global UI Components Test (Task 1.4 Verification)
          </h2>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setShowToast(true)}
              className="btn-primary w-full sm:w-auto"
            >
              Test Notification Toast
            </button>
            <button
              type="button"
              onClick={() => setShowDialog(true)}
              className="btn-outline w-full sm:w-auto"
            >
              Test Confirmation Dialog
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/50">
              <LoadingIndicator message="Sample loading state..." size="sm" />
            </div>
            <ErrorMessage
              title="Sample Error Alert"
              message="Network issue detected. Please try again."
              onRetry={() => setShowToast(true)}
            />
          </div>
        </section>
      </main>

      {/* Global Footer */}
      <Footer
        storeName="Shri Balaji Medical Store"
        address="Shop No. 12, Main Market, Ramghat Road, Aligarh, Uttar Pradesh 202001"
        phone="+919876543210"
        timings="Mon - Sun: 8:00 AM - 10:00 PM"
        licenceSummary="DL No: UP-ALG-20B-123456 (Demo)"
      />

      {/* Interactive Toast & Dialog */}
      <NotificationToast
        isOpen={showToast}
        type="success"
        title="Success!"
        message="Global notification toast bilkul sahi kaam kar raha hai."
        onClose={() => setShowToast(false)}
      />

      <ConfirmationDialog
        isOpen={showDialog}
        title="Confirm Action"
        message="Kya aap sure hain ki aap ye action perform karna chahte hain?"
        confirmLabel="Yes, Confirm"
        cancelLabel="Cancel"
        variant="primary"
        onConfirm={() => {
          setShowDialog(false);
          setShowToast(true);
        }}
        onCancel={() => setShowDialog(false)}
      />
    </div>
  );
}
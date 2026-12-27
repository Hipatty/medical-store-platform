"use client";

import { Check } from "lucide-react";

export type WorkflowStage =
  | "select"
  | "map"
  | "validate"
  | "preview"
  | "saving"
  | "done";

interface UploadWorkflowStepperProps {
  currentStage: WorkflowStage;
}

const WORKFLOW_STAGES: Array<{
  id: WorkflowStage;
  stepRange: string;
  label: string;
}> = [
  { id: "select", stepRange: "1–2", label: "Select & Read File" },
  { id: "map", stepRange: "3", label: "Map Columns" },
  { id: "validate", stepRange: "4–5", label: "Validate & Duplicates" },
  { id: "preview", stepRange: "6–8", label: "Preview, Mode & Confirm" },
  { id: "saving", stepRange: "9–11", label: "Save, Timestamp & History" },
  { id: "done", stepRange: "12", label: "Success" },
];

const STAGE_ORDER: Record<WorkflowStage, number> = {
  select: 0,
  map: 1,
  validate: 2,
  preview: 3,
  saving: 4,
  done: 5,
};

export default function UploadWorkflowStepper({
  currentStage,
}: UploadWorkflowStepperProps) {
  const activeIdx = STAGE_ORDER[currentStage];

  return (
    <nav
      aria-label="Bulk upload workflow progress"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:px-6"
    >
      <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {WORKFLOW_STAGES.map((stage, idx) => {
          const isCompleted =
            idx < activeIdx || (currentStage === "done" && idx === activeIdx);
          const isCurrent = idx === activeIdx && currentStage !== "done";

          return (
            <li
              key={stage.id}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                isCompleted
                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                  : isCurrent
                    ? "border-emerald-500 bg-white text-slate-900 ring-2 ring-emerald-500/20"
                    : "border-slate-200/80 bg-slate-50/60 text-slate-500"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                  isCompleted
                    ? "bg-emerald-600 text-white"
                    : isCurrent
                      ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-400"
                      : "bg-slate-200/80 text-slate-600"
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  stage.stepRange
                )}
              </span>
              <span className="truncate font-semibold">{stage.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
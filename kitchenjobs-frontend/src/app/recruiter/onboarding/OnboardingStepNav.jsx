"use client";

import Link from "next/link";

const steps = [
  { number: 1, label: "Hiring mode", href: "/recruiter/onboarding/hiring-mode" },
  { number: 2, label: "Company details", href: "/recruiter/onboarding" },
  { number: 3, label: "Verification details", href: "/recruiter/onboarding/verification" },
  { number: 4, label: "Final submission", href: "/recruiter/onboarding/submitted" },
];

function StepShell({ children, active, disabled, onClick, href }) {
  const className = `inline-flex shrink-0 items-center gap-3 rounded-lg px-2 py-1 text-left transition focus:outline-none focus:ring-4 focus:ring-orange-100 ${
    disabled
      ? "cursor-not-allowed opacity-45"
      : active
        ? "text-slate-950"
        : "text-slate-700 hover:text-orange-600"
  }`;

  if (disabled) return <span className={className}>{children}</span>;
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className} aria-current={active ? "step" : undefined}>
        {children}
      </button>
    );
  }
  return (
    <Link href={href} className={className} aria-current={active ? "step" : undefined}>
      {children}
    </Link>
  );
}

export default function OnboardingStepNav({
  currentStep,
  onCompanyDetails,
  onVerificationDetails,
  disabled = false,
}) {
  const getAction = (stepNumber) => {
    if (disabled) return { disabled: true };
    if (stepNumber === 2 && onCompanyDetails) {
      return { onClick: onCompanyDetails };
    }
    if (stepNumber === 3 && onVerificationDetails) {
      return { onClick: onVerificationDetails };
    }
    if (stepNumber > currentStep + 1) return { disabled: true };
    if (stepNumber === 4 && currentStep !== 4) return { disabled: true };
    return {};
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-1">
      <div className="mx-auto flex items-center justify-center gap-3 sm:gap-4 lg:gap-5">
        {steps.map((step, index) => {
          const active = step.number === currentStep;
          const complete = step.number < currentStep;
          const action = getAction(step.number);
          return (
            <div key={step.number} className="flex shrink-0 items-center gap-3 sm:gap-4 lg:gap-5">
              <StepShell
                active={active}
                href={step.href}
                disabled={action.disabled}
                onClick={action.onClick}
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-black ${
                    active || complete
                      ? "bg-orange-500 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {step.number}
                </span>
                <span className="hidden whitespace-nowrap text-sm font-black md:block">
                  {step.label}
                </span>
              </StepShell>
              {index < steps.length - 1 ? (
                <span className="h-px w-8 shrink-0 bg-slate-200 sm:w-12 lg:w-20" />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

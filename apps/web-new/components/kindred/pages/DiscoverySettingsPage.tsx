"use client";

import { useMemo, useState } from "react";

import { useRouter } from "next/navigation";

import { useKindredAuth } from "../app/kindred-provider";
import {
  ArrowRightIcon,
  CheckIcon,
  MapPinIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from "../icons";
import { Button, Card, cn } from "../primitives";
import { navigateWithTransition } from "../TransitionLink";
import {
  getDefaultRecruiterDiscoverySettings,
  getDefaultTalentDiscoverySettings,
  getStoredRecruiterDiscoverySettings,
  getStoredTalentDiscoverySettings,
  saveRecruiterDiscoverySettings,
  saveTalentDiscoverySettings,
  type RecruiterDiscoverySettings,
  type TalentDiscoverySettings,
} from "../workspace-state";

const talentSectorOptions = [
  "Technology",
  "Health",
  "Finance",
  "Logistics",
  "Retail",
  "Care",
  "Hospitality",
  "Construction",
] as const;
const talentRoleOptions = [
  "Product",
  "Design",
  "Engineering",
  "Operations",
  "Marketing",
  "Sales",
  "Support",
  "Shift Work",
] as const;
const talentLocationModeOptions = ["Nearby", "Same City", "Same Country", "Anywhere"] as const;
const talentWorkModelOptions = ["Remote", "Hybrid", "On-site", "Shift-based"] as const;
const talentEmploymentTypeOptions = [
  "Full-time",
  "Part-time",
  "Contract",
  "Temporary",
  "Internship",
  "Freelance",
] as const;
const talentExperienceLevelOptions = ["Entry", "Junior", "Mid", "Senior", "Lead"] as const;
const talentFreshnessOptions = [
  "Any time",
  "Last 24 hours",
  "Last 7 days",
  "Last 30 days",
] as const;
const talentBenefitOptions = [
  "Health Insurance",
  "Visa Sponsorship",
  "Relocation Support",
  "Flexible Hours",
  "Training",
  "Equity",
  "Paid Leave",
] as const;
const talentCompanySizeOptions = ["Startup", "Small Team", "Mid-size", "Enterprise"] as const;

const recruiterModeOptions = [
  "For You",
  "Ready Now",
  "Nearby",
  "Verified Talent",
  "High Match",
] as const;
const recruiterRoleOptions = [
  "Frontend Engineer",
  "Product Designer",
  "Warehouse Staff",
  "Care Worker",
  "Sales Manager",
  "Customer Support",
  "Operations Lead",
  "Growth Marketer",
] as const;
const recruiterSkillOptions = [
  "React",
  "Figma",
  "Forklift",
  "Customer Support",
  "Project Management",
  "Salesforce",
  "Excel",
  "Content Creation",
] as const;
const recruiterExperienceLevelOptions = ["Entry", "Junior", "Mid", "Senior", "Lead"] as const;
const recruiterAvailabilityOptions = [
  "Immediate",
  "This Week",
  "This Month",
  "Open to Offers",
] as const;
const recruiterLocationModeOptions = ["Nearby", "Same City", "Same Country", "Anywhere"] as const;
const recruiterWorkModelFitOptions = [
  "Remote-ready",
  "Hybrid-ready",
  "On-site ready",
  "Shift-ready",
] as const;
const recruiterRightToWorkOptions = [
  "Verified",
  "Requires Sponsorship",
  "Open to Visa Support",
  "Any",
] as const;
const recruiterCertificationOptions = [
  "AWS",
  "CNA",
  "NVQ",
  "PMP",
  "Google Analytics",
  "ACCA",
  "CompTIA",
  "HubSpot",
] as const;
const recruiterActivityWindowOptions = [
  "Any time",
  "Last 24 hours",
  "Last 7 days",
  "Last 30 days",
] as const;

function SelectionSummary({
  values,
  emptyLabel,
}: {
  values: string[];
  emptyLabel: string;
}) {
  if (!values.length) {
    return <span className="text-sm text-slate-400">{emptyLabel}</span>;
  }

  return (
    <span className="line-clamp-2 text-right text-sm font-semibold text-slate-700">
      {values.join(", ")}
    </span>
  );
}

function SectionHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="px-1">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{title}</p>
      {description ? <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p> : null}
    </div>
  );
}

function SettingsSection({
  title,
  description,
  children,
  collapsible = false,
  defaultOpen = true,
  collapsedNote,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
  collapsedNote?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Card className="border-slate-200/90 bg-white/96 p-4 shadow-[0_18px_40px_rgba(15,23,42,0.06)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeader title={title} description={description} />
        {collapsible ? (
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100"
            aria-expanded={open}
          >
            {open ? "Hide" : "Show"}
            <ArrowRightIcon
              className={cn("h-4 w-4 transition-transform duration-200", open ? "rotate-90" : "")}
              aria-hidden="true"
            />
          </button>
        ) : null}
      </div>
      {collapsible && !open ? (
        <div className="mt-4 rounded-[1.25rem] border border-dashed border-slate-200 bg-slate-50/85 px-4 py-3 text-sm leading-6 text-slate-500">
          {collapsedNote ?? "Hidden until you need more control."}
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">{children}</div>
      )}
    </Card>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm font-semibold transition-all duration-200",
        active
          ? "border-slate-950 bg-slate-950 text-white shadow-[0_10px_24px_rgba(15,23,42,0.16)]"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
      )}
    >
      {children}
    </button>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors duration-200",
        checked ? "bg-slate-950" : "bg-slate-200",
      )}
    >
      <span
        className={cn(
          "inline-block h-6 w-6 rounded-full bg-white shadow-[0_8px_18px_rgba(15,23,42,0.14)] transition-transform duration-200",
          checked ? "translate-x-7" : "translate-x-1",
        )}
      />
    </button>
  );
}

function FieldCard({
  label,
  fieldName: _fieldName,
  helper,
  value,
  children,
  fullWidth,
}: {
  label: string;
  fieldName: string;
  helper?: string;
  value?: React.ReactNode;
  children: React.ReactNode;
  fullWidth?: boolean;
}) {
  const detailCopy =
    helper && !helper.startsWith("Control type:") ? helper : undefined;

  return (
    <Card className="overflow-hidden border-slate-200/90 bg-white/98 shadow-[0_18px_42px_rgba(15,23,42,0.06)]">
      <div className="space-y-4 p-4 sm:p-5">
        <div
          className={cn(
            "gap-3",
            value && !fullWidth ? "flex items-start justify-between" : "space-y-2",
          )}
        >
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-slate-950">{label}</h3>
            {detailCopy ? <p className="mt-2 text-sm leading-6 text-slate-500">{detailCopy}</p> : null}
          </div>
          {value ? <div className="min-w-[7rem] pt-0.5 text-right">{value}</div> : null}
        </div>
        {children}
      </div>
    </Card>
  );
}

function PickerField({
  label,
  fieldName,
  helper,
  options,
  values,
  onToggle,
  placeholder,
}: {
  label: string;
  fieldName: string;
  helper: string;
  options: readonly string[];
  values: string[];
  onToggle: (value: string) => void;
  placeholder: string;
}) {
  return (
    <FieldCard
      label={label}
      fieldName={fieldName}
      helper={helper}
      value={<SelectionSummary values={values} emptyLabel={placeholder} />}
    >
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = values.includes(option);
          return (
            <Chip key={option} active={active} onClick={() => onToggle(option)}>
              {active ? <CheckIcon className="mr-1 h-4 w-4" aria-hidden="true" /> : null}
              {option}
            </Chip>
          );
        })}
      </div>
    </FieldCard>
  );
}

function SingleChipField({
  label,
  fieldName,
  helper,
  options,
  value,
  onChange,
}: {
  label: string;
  fieldName: string;
  helper: string;
  options: readonly string[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <FieldCard
      label={label}
      fieldName={fieldName}
      helper={helper}
      value={<span className="text-sm font-semibold text-slate-700">{value}</span>}
    >
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Chip key={option} active={value === option} onClick={() => onChange(option)}>
            {option}
          </Chip>
        ))}
      </div>
    </FieldCard>
  );
}

function MultiChipField({
  label,
  fieldName,
  helper,
  options,
  values,
  onToggle,
}: {
  label: string;
  fieldName: string;
  helper: string;
  options: readonly string[];
  values: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <FieldCard
      label={label}
      fieldName={fieldName}
      helper={helper}
      value={<SelectionSummary values={values} emptyLabel="No values selected" />}
    >
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = values.includes(option);
          return (
            <Chip key={option} active={active} onClick={() => onToggle(option)}>
              {active ? <CheckIcon className="mr-1 h-4 w-4" aria-hidden="true" /> : null}
              {option}
            </Chip>
          );
        })}
      </div>
    </FieldCard>
  );
}

function ToggleField({
  label,
  fieldName,
  helper,
  checked,
  onChange,
}: {
  label: string;
  fieldName: string;
  helper: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <FieldCard
      label={label}
      fieldName={fieldName}
      helper={helper}
      value={<span className="text-sm font-semibold text-slate-700">{checked ? "On" : "Off"}</span>}
    >
      <div className="flex items-center justify-between rounded-[1.25rem] border border-slate-200 bg-slate-50/90 px-4 py-3">
        <p className="text-sm font-medium text-slate-500">{checked ? "Enabled" : "Disabled"}</p>
        <Toggle checked={checked} onChange={onChange} />
      </div>
    </FieldCard>
  );
}

function TextField({
  label,
  fieldName,
  helper,
  value,
  onChange,
  icon,
  placeholder,
}: {
  label: string;
  fieldName: string;
  helper: string;
  value: string;
  onChange: (next: string) => void;
  icon?: React.ReactNode;
  placeholder: string;
}) {
  return (
    <FieldCard label={label} fieldName={fieldName} helper={helper} fullWidth>
      <label className="flex min-h-12 items-center gap-3 rounded-[1.25rem] border border-slate-200 bg-slate-50/90 px-4">
        {icon}
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
        />
      </label>
    </FieldCard>
  );
}

function SliderField({
  label,
  fieldName,
  helper,
  value,
  min,
  max,
  step,
  suffix = "",
  onChange,
}: {
  label: string;
  fieldName: string;
  helper: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (next: number) => void;
}) {
  return (
    <FieldCard
      label={label}
      fieldName={fieldName}
      helper={helper}
      value={<span className="text-sm font-semibold text-slate-700">{`${value}${suffix}`}</span>}
    >
      <div className="space-y-3 rounded-[1.25rem] border border-slate-200 bg-slate-50/90 px-4 py-4">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-2 w-full accent-slate-950"
        />
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
          <span>{`${min}${suffix}`}</span>
          <span>{`${max}${suffix}`}</span>
        </div>
      </div>
    </FieldCard>
  );
}

function CurrencyMinimumField({
  label,
  fieldName,
  helper,
  value,
  onChange,
}: {
  label: string;
  fieldName: string;
  helper: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <FieldCard
      label={label}
      fieldName={fieldName}
      helper={helper}
      value={<span className="text-sm font-semibold text-slate-700">{`From ₦${value.toLocaleString()}`}</span>}
    >
      <label className="block rounded-[1.25rem] border border-slate-200 bg-slate-50/90 px-4 py-3">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Minimum</span>
        <input
          type="number"
          min={0}
          step={5000}
          value={value}
          onChange={(event) => onChange(Number(event.target.value) || 0)}
          className="mt-2 w-full bg-transparent text-sm font-semibold text-slate-900 outline-none"
        />
      </label>
    </FieldCard>
  );
}

function SettingsScaffold({
  title,
  subtitle,
  statusMessage,
  onClose,
  onDone,
  onReset,
  onApply,
  children,
}: {
  title: string;
  subtitle: string;
  statusMessage: string;
  onClose: () => void;
  onDone: () => void;
  onReset: () => void;
  onApply: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto min-h-[calc(100vh-5rem)] max-w-4xl px-0 pb-28 sm:px-4 sm:py-5">
      <section className="overflow-hidden border-y border-slate-200/80 bg-slate-100/95 shadow-[0_24px_60px_rgba(15,23,42,0.08)] sm:rounded-[2rem] sm:border">
        <div className="sticky top-0 z-20 border-b border-slate-200/80 bg-slate-50/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-bold text-slate-500 transition-colors hover:text-slate-900"
            >
              Close
            </button>
            <div className="text-center">
              <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-[1.9rem]">
                {title}
              </h1>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                Product-ready controls
              </p>
            </div>
            <button
              type="button"
              onClick={onDone}
              className="text-sm font-bold text-indigo-700 transition-colors hover:text-indigo-800"
            >
              Done
            </button>
          </div>
        </div>

        <div className="space-y-6 px-4 py-5 sm:px-6 sm:py-6">
          <Card className="border-slate-200 bg-white/95 p-5">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[1.25rem] bg-slate-950 text-white">
                <SlidersHorizontalIcon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Discovery</p>
                <h2 className="mt-1 text-lg font-bold text-slate-950 sm:text-xl">{subtitle}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Your preferences improve ranking. Turn on{" "}
                  <span className="font-semibold text-slate-700">Strict Filters</span> if you want
                  them to fully limit what appears in your feed.
                </p>
              </div>
            </div>
          </Card>

          <div className="space-y-5">{children}</div>

          <Card className="border-slate-200 bg-white/95 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Actions</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Apply changes without leaving, reset to the recommended defaults, or save and
                  return to the feed.
                </p>
              </div>
              <Button variant="ghost" className="min-h-11 px-0 text-slate-500" onClick={onReset}>
                Reset to Default
              </Button>
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Button className="sm:flex-1" onClick={onApply}>
                Apply Settings
              </Button>
              <Button variant="outline" className="sm:flex-1" onClick={onDone}>
                Save and Close
              </Button>
            </div>
            {statusMessage ? (
              <p className="mt-4 text-sm font-medium text-emerald-700">{statusMessage}</p>
            ) : null}
          </Card>
        </div>
      </section>
    </div>
  );
}

function toggleArrayValue<T extends string>(current: T[], value: T) {
  return current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
}

function TalentDiscoverySettingsForm() {
  const router = useRouter();
  const { user } = useKindredAuth();
  const identity = useMemo(
    () => ({
      userId: user?.id,
      userFullName: user?.fullName,
      userEmail: user?.email,
    }),
    [user?.email, user?.fullName, user?.id],
  );
  const [settings, setSettings] = useState<TalentDiscoverySettings>(() =>
    getStoredTalentDiscoverySettings(identity),
  );
  const [statusMessage, setStatusMessage] = useState("");

  function updateSettings(patch: Partial<TalentDiscoverySettings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function persist(nextSettings: TalentDiscoverySettings) {
    saveTalentDiscoverySettings(nextSettings, user?.id);
    setStatusMessage("Talent discovery settings saved.");
  }

  function handleApply() {
    persist(settings);
  }

  function handleDone() {
    persist(settings);
    navigateWithTransition(router, "/");
  }

  function handleReset() {
    const defaults = getDefaultTalentDiscoverySettings();
    setSettings(defaults);
    saveTalentDiscoverySettings(defaults, user?.id);
    setStatusMessage("Talent discovery settings reset to default.");
  }

  return (
    <SettingsScaffold
      title="Discovery Settings"
      subtitle="Control which company videos and hiring posts appear in your feed"
      statusMessage={statusMessage}
      onClose={() => navigateWithTransition(router, "/")}
      onDone={handleDone}
      onReset={handleReset}
      onApply={handleApply}
    >
      <SettingsSection
        title="Roles"
        description="Choose the role groups you want discovery to prioritize."
      >
        <PickerField
          label="Roles"
          fieldName="preferredRoles"
          helper="The role groups you want ranking to prioritize."
          options={talentRoleOptions}
          values={settings.preferredRoles}
          onToggle={(option) =>
            updateSettings({
              preferredRoles: toggleArrayValue(settings.preferredRoles, option),
            })
          }
          placeholder="Choose roles"
        />
      </SettingsSection>

      <SettingsSection
        title="Location & Pay"
        description="Keep the feed aligned to where you want to work and what range makes sense."
      >
        <TextField
          label="Location"
          fieldName="searchLocation"
          helper="City, state, or country used for discovery."
          value={settings.searchLocation}
          onChange={(next) => updateSettings({ searchLocation: next })}
          placeholder="Enter city, state, or country"
          icon={<MapPinIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />}
        />
        <CurrencyMinimumField
          label="Pay Range"
          fieldName="salaryMin"
          helper="Lowest compensation you want discovery to consider."
          value={settings.salaryMin}
          onChange={(next) =>
            updateSettings({
              salaryMin: next,
              salaryMax: Math.max(next, settings.salaryMax),
            })
          }
        />
      </SettingsSection>
    </SettingsScaffold>
  );
}

function RecruiterDiscoverySettingsForm() {
  const router = useRouter();
  const { user } = useKindredAuth();
  const identity = useMemo(
    () => ({
      userId: user?.id,
      userFullName: user?.fullName,
      userEmail: user?.email,
    }),
    [user?.email, user?.fullName, user?.id],
  );
  const [settings, setSettings] = useState<RecruiterDiscoverySettings>(() =>
    getStoredRecruiterDiscoverySettings(identity),
  );
  const [statusMessage, setStatusMessage] = useState("");

  function updateSettings(patch: Partial<RecruiterDiscoverySettings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function persist(nextSettings: RecruiterDiscoverySettings) {
    saveRecruiterDiscoverySettings(nextSettings, user?.id);
    setStatusMessage("Company discovery settings saved.");
  }

  function handleApply() {
    persist(settings);
  }

  function handleDone() {
    persist(settings);
    navigateWithTransition(router, "/recruiter");
  }

  function handleReset() {
    const defaults = getDefaultRecruiterDiscoverySettings();
    setSettings(defaults);
    saveRecruiterDiscoverySettings(defaults, user?.id);
    setStatusMessage("Company discovery settings reset to default.");
  }

  return (
    <SettingsScaffold
      title="Discovery Settings"
      subtitle="Control which talent videos and candidate reels appear in your feed"
      statusMessage={statusMessage}
      onClose={() => navigateWithTransition(router, "/recruiter")}
      onDone={handleDone}
      onReset={handleReset}
      onApply={handleApply}
    >
      <SettingsSection
        title="Roles"
        description="Choose the talent roles you want recruiter discovery to prioritize."
      >
        <PickerField
          label="Target Roles"
          fieldName="targetRoles"
          helper="Roles that should rank highest."
          options={recruiterRoleOptions}
          values={settings.targetRoles}
          onToggle={(option) =>
            updateSettings({
              targetRoles: toggleArrayValue(settings.targetRoles, option),
            })
          }
          placeholder="Choose roles"
        />
      </SettingsSection>

      <SettingsSection
        title="Location & Pay"
        description="Keep recruiter discovery aligned to location and pay."
      >
        <TextField
          label="Location"
          fieldName="searchLocation"
          helper="City, state, or country used for discovery."
          value={settings.searchLocation}
          onChange={(next) => updateSettings({ searchLocation: next })}
          placeholder="Enter city, state, or country"
          icon={<MapPinIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />}
        />
        <CurrencyMinimumField
          label="Pay Range"
          fieldName="compensationMin"
          helper="Lowest compensation level you want candidate discovery to target."
          value={settings.compensationMin}
          onChange={(next) =>
            updateSettings({
              compensationMin: next,
              compensationMax: Math.max(next, settings.compensationMax),
            })
          }
        />
      </SettingsSection>
    </SettingsScaffold>
  );
}

export function DiscoverySettingsPage({
  role,
}: {
  role: "talent" | "recruiter";
}) {
  const { user } = useKindredAuth();

  return (
    <div className="ui-fade-up">
      <div className="mx-auto max-w-4xl px-4 pt-4 sm:px-0">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-slate-500 shadow-[0_12px_24px_rgba(15,23,42,0.05)]">
          {role === "recruiter" ? (
            <>
              <ShieldCheckIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Company discovery
            </>
          ) : (
            <>
              <SlidersHorizontalIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Talent discovery
            </>
          )}
          {user?.fullName ? <span className="text-slate-300">·</span> : null}
          {user?.fullName ? <span className="normal-case tracking-normal">{user.fullName}</span> : null}
        </div>
      </div>
      {role === "recruiter" ? <RecruiterDiscoverySettingsForm /> : <TalentDiscoverySettingsForm />}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellIcon,
  BriefcaseBusinessIcon,
  ClapperboardIcon,
  FileTextIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";

import { useKindredAuth } from "./app/kindred-provider";
import { Avatar, cn } from "./primitives";

type NavItem = {
  href: string;
  label: string;
  icon: typeof BellIcon;
  badge?: number;
  startsWith?: boolean;
};

function buildProfileHandle(fullName?: string, email?: string) {
  const emailHandle = email?.split("@")[0]?.trim();

  if (emailHandle) {
    return `@${emailHandle.toLowerCase().replace(/[^a-z0-9._-]+/g, "")}`;
  }

  const nameHandle = (fullName ?? "bejeliuser")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

  return `@${nameHandle || "bejeliuser"}`;
}

const talentPrimary: NavItem[] = [
  { href: "/", label: "Feed", icon: ClapperboardIcon },
  { href: "/jobs", label: "Jobs", icon: BriefcaseBusinessIcon },
  { href: "/network", label: "Network", icon: UsersIcon },
  { href: "/notifications", label: "Activity", icon: BellIcon, badge: 3 },
];

const talentSecondary: NavItem[] = [
  { href: "/resume", label: "Resume Studio", icon: FileTextIcon },
  { href: "/profile", label: "Profile", icon: UserIcon },
  { href: "/settings/privacy", label: "Settings", icon: SettingsIcon },
];

function NavItemRow({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const Icon = item.icon;
  const isActive = item.startsWith
    ? pathname === item.href || pathname.startsWith(`${item.href}/`)
    : pathname === item.href;

  return (
    <Link
      href={item.href}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
        isActive ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-white hover:text-ink",
      )}
    >
      <Icon className={cn("h-5 w-5 shrink-0", isActive ? "text-brand-600" : "text-ink-mute")} strokeWidth={2.2} />
      <span className="truncate">{item.label}</span>
      {item.badge ? (
        <span className="ml-auto rounded-full bg-brand-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

export function SideNav() {
  const { user } = useKindredAuth();
  const primary = talentPrimary;
  const secondary = talentSecondary;
  const displayName = user?.fullName?.trim() || "Your profile";
  const profileHandle = buildProfileHandle(displayName, user?.email);

  return (
    <nav aria-label="Primary" className="flex h-full flex-col gap-1 pr-2">
      {primary.map((item) => (
        <NavItemRow key={`${item.href}-${item.label}`} item={item} />
      ))}

      <div className="my-3 h-px bg-line" />

      {secondary.map((item) => (
        <NavItemRow key={`${item.href}-${item.label}`} item={item} />
      ))}

      <div className="mt-6 rounded-2xl border border-line bg-white p-4 shadow-card">
        <div className="flex items-center gap-3">
          <Avatar src="" alt={displayName} size={40} />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-ink">{displayName}</p>
            <p className="truncate text-xs text-ink-mute">{profileHandle}</p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-6 text-ink-mute">
          Complete your profile, resume, and discovery settings to start onboarding with stronger matches.
        </p>
      </div>

      <p className="mt-6 px-3 text-[11px] leading-relaxed text-ink-faint">
        BEJELI · <span className="whitespace-nowrap">© 2026</span>
      </p>
    </nav>
  );
}

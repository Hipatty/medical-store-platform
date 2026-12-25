import Link from "next/link";

export interface NavLinkItem {
  label: string;
  href: string;
}

interface NavigationBarProps {
  links: NavLinkItem[];
  className?: string;
}

export default function NavigationBar({
  links,
  className = "",
}: NavigationBarProps) {
  return (
    <nav aria-label="Main navigation" className={`items-center gap-1 ${className}`}>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-medical-green-50 hover:text-medical-green-700"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
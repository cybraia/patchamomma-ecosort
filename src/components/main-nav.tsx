'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Upload,
  BookOpen,
  MapPin,
  AlertTriangle,
  Users,
} from 'lucide-react';

const navItems = [
  { href: '/upload', label: 'Upload', icon: Upload },
  { href: '/education', label: 'Education', icon: BookOpen },
  { href: '/bin-locator', label: 'Bin Locator', icon: MapPin },
  { href: '/report-waste', label: 'Report Waste', icon: AlertTriangle },
  { href: '/leaderboard', label: 'Leaderboard', icon: Users },
];

export function MainNav({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  const pathname = usePathname();

  return (
    <nav
      className={cn('flex flex-col space-y-2', className)}
      {...props}
    >
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
            (pathname === item.href || (item.href !== '/upload' && pathname.startsWith(item.href))) && 'bg-accent text-accent-foreground'
          )}
        >
          <item.icon className="h-5 w-5" />
          <span className="font-medium">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

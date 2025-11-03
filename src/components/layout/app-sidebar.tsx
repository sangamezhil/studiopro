
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useSettings } from '@/context/settings-context';
import { useAuth } from '@/context/auth-context';
import {
  LayoutDashboard,
  Users,
  User,
  Briefcase,
  CircleDollarSign,
  Landmark,
  Settings,
  LogOut
} from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
import { SheetClose } from '../ui/sheet';

const allMenuItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, adminOnly: true },
  { href: '/customers', label: 'Customers', icon: User, adminOnly: false },
  { href: '/groups', label: 'Groups', icon: Users, adminOnly: true },
  { href: '/loans', label: 'Loans', icon: Briefcase, adminOnly: false },
  { href: '/collections', label: 'Collections', icon: CircleDollarSign, adminOnly: false },
  { href: '/investments-expenses', label: 'Finance', icon: Landmark, adminOnly: true },
  { href: '/settings', label: 'Settings', icon: Settings, adminOnly: true },
];

export default function AppSidebar() {
  const pathname = usePathname();
  const { settings } = useSettings();
  const { user, logout } = useAuth();
  const isMobile = useIsMobile();

  const menuItems = user?.role === 'admin' 
    ? allMenuItems 
    : allMenuItems.filter(item => !item.adminOnly);

  const NavLink = ({ href, children }: { href: string; children: React.ReactNode }) => {
    const isActive = (href === '/dashboard' && pathname === href) || (href !== '/dashboard' && pathname.startsWith(href));
    
    const Wrapper = ({ children }: { children: React.ReactNode }) => 
      isMobile ? <SheetClose asChild>{children}</SheetClose> : <>{children}</>;

    return (
      <Wrapper>
        <Link href={href} passHref>
          <Button
            variant={isActive ? 'secondary' : 'ghost'}
            className="w-full justify-start gap-3 text-md h-11"
          >
            {children}
          </Button>
        </Link>
      </Wrapper>
    );
  };

  return (
    <aside className="no-print w-64 flex-shrink-0 border-r bg-card flex flex-col md:flex">
      <div className="p-4 border-b h-16 flex items-center">
        <Link href={user?.role === 'admin' ? "/dashboard" : "/customers"} className="flex items-center gap-3">
            <Image 
                src={settings.companyLogo}
                alt={`${settings.companyName} Logo`}
                width={32}
                height={32}
                className="rounded-md object-contain"
            />
          <h1 className="text-xl font-bold tracking-tight">{settings.companyName}</h1>
        </Link>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {menuItems.map((item) => (
          <NavLink key={item.href} href={item.href}>
            <item.icon className="h-5 w-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-2 border-t">
         <Button variant="ghost" className="w-full justify-start gap-3 text-md h-11" onClick={logout}>
          <LogOut className="h-5 w-5" />
          <span>Logout</span>
        </Button>
      </div>
    </aside>
  );
}

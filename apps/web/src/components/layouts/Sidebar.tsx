'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Search, Bell, BarChart3, Settings, UserCircle } from 'lucide-react';

const NAV = [
  { label: 'Dashboard',    href: '/dashboard',              icon: LayoutDashboard, badge: null },
  { label: 'Licitaciones', href: '/dashboard/licitaciones', icon: Search,          badge: null },
  { label: 'Análisis',     href: '/dashboard/analisis',     icon: BarChart3,       badge: null },
  { label: 'Alertas',      href: '/dashboard/alertas',      icon: Bell,            badge: null },
  { label: 'Reportes',     href: '/dashboard/reportes',     icon: BarChart3,       badge: null },
  { label: 'Mi perfil',    href: '/dashboard/perfil',       icon: UserCircle,      badge: '!' },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-6 border-b">
        <span className="text-xl font-bold font-heading text-[#185FA5]">Licitapp</span>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {NAV.map(({ label, href, icon: Icon, badge }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={[
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-[#185FA5]/10 text-[#185FA5] font-medium'
                  : 'text-gray-600 hover:bg-gray-100',
              ].join(' ')}
            >
              <Icon size={16} className="shrink-0" />
              <span className="flex-1">{label}</span>
              {/* Badge de acción pendiente — desaparece cuando el usuario está HÁBIL */}
              {badge && (
                <span className="w-4 h-4 rounded-full bg-amber-400 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      {/* Footer del sidebar */}
      <div className="p-4 border-t">
        <p className="text-[10px] text-gray-400 text-center">
          Datos actualizados cada 30 min desde ChileCompra
        </p>
      </div>
    </aside>
  );
}

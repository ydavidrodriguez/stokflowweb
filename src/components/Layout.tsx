import { NavLink, Outlet } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Boxes,
  LayoutDashboard,
  Package,
  Users,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/productos', label: 'Productos', icon: Package },
  { to: '/terceros', label: 'Terceros', icon: Users },
  { to: '/compras', label: 'Compras', icon: ArrowDownToLine },
  { to: '/ventas', label: 'Ventas', icon: ArrowUpFromLine },
  { to: '/kardex', label: 'Kardex', icon: BookOpen },
];

export function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <Boxes size={22} />
          <span>StockFlow</span>
        </div>
        <nav className="nav">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}


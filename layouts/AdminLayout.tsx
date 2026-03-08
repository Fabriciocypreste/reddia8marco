import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, DollarSign, Tv, Film, UserPlus,
  ShieldAlert, Settings, Database, TestTube, Radio, ArrowLeft, Key
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/admin/subscribers', label: 'Assinantes', icon: Users },
  { path: '/admin/finance', label: 'Financeiro', icon: DollarSign },
  { path: '/admin/iptv', label: 'IPTV', icon: Tv },
  { path: '/admin/vod', label: 'VOD', icon: Film },
  { path: '/admin/resellers', label: 'Revendedores', icon: UserPlus },
  { path: '/admin/access-codes', label: 'Códigos de Acesso', icon: Key },
  { path: '/admin/security', label: 'Segurança', icon: ShieldAlert },
  { path: '/admin/ingestion', label: 'Ingestão', icon: Database },
  { path: '/admin/catalog', label: 'Catálogo', icon: Film },
  { path: '/admin/stream-test', label: 'Stream Test', icon: TestTube },
  { path: '/admin/p2p', label: 'P2P', icon: Radio },
  { path: '/admin/settings', label: 'Config', icon: Settings },
];

const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-[#0B0B0F] text-white">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 border-r border-white/5 bg-black/40 flex flex-col">
        <div className="p-5 border-b border-white/5">
          <h1 className="text-lg font-black tracking-tight">
            <span className="text-red-500">RED</span> X Admin
          </h1>
        </div>
        <nav className="flex-1 py-3 overflow-y-auto">
          {NAV_ITEMS.map(item => {
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-white/10 text-white border-r-2 border-red-500'
                    : 'text-white/50 hover:text-white/80 hover:bg-white/5'
                }`}
              >
                <item.icon size={16} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/5">
          <button
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-white/40 hover:text-white/70 transition-colors"
          >
            <ArrowLeft size={14} />
            Voltar ao app
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;

/**
 * @file src/components/layout/MobileQuickActions.tsx
 * @description Thanh điều hướng cố định ở cạnh dưới màn hình điện thoại.
 */

import React, { useState } from 'react';
import { Bell, CircleUserRound, Home, LayoutGrid } from 'lucide-react';

type MobileTab = 'home' | 'categories' | 'notifications' | 'account';

interface MobileQuickActionsProps {
  currentUser?: { name: string; phone: string } | null;
  onGoHome: () => void;
  onNavigateToCategories: () => void;
  onOpenNotifications: () => void;
  onOpenAccount: () => void;
}

export const MobileQuickActions: React.FC<MobileQuickActionsProps> = ({
  currentUser,
  onGoHome,
  onNavigateToCategories,
  onOpenNotifications,
  onOpenAccount,
}) => {
  const [activeTab, setActiveTab] = useState<MobileTab>('home');

  const tabs: {
    id: MobileTab;
    label: string;
    Icon: typeof Home;
    onClick: () => void;
  }[] = [
    { id: 'home', label: 'Trang chủ', Icon: Home, onClick: onGoHome },
    { id: 'categories', label: 'Danh mục', Icon: LayoutGrid, onClick: onNavigateToCategories },
    {
      id: 'notifications',
      label: 'Thông báo',
      Icon: Bell,
      onClick: onOpenNotifications,
    },
    {
      id: 'account',
      label: currentUser ? currentUser.name : 'Tài khoản',
      Icon: CircleUserRound,
      onClick: onOpenAccount,
    },
  ];

  return (
    <nav
      aria-label="Điều hướng trên điện thoại"
      className="fixed inset-x-3 bottom-0 z-40 overflow-hidden rounded-t-2xl border border-b-0 border-[#E4E4E7] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(10,10,10,0.1)] backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-4 items-stretch">
        {tabs.map(({ id, label, Icon, onClick }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={selected ? 'page' : undefined}
              onClick={() => {
                setActiveTab(id);
                onClick();
              }}
              className={`relative flex min-h-[58px] min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 transition-colors ${
                selected
                  ? 'text-[#DC2626]'
                  : 'text-[#71717A] hover:text-[#DC2626] active:bg-[#F4F4F5]'
              }`}
            >
              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-6 rounded-full bg-[#DC2626]"
                />
              )}
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              <span className="max-w-full truncate text-[11px] font-semibold leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

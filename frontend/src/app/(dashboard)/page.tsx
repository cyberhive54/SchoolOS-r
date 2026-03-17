'use client';

import { useAuthStore } from '@/store/auth.store';

export default function DashboardPage() {
  const { user } = useAuthStore();

  return (
    <div>
      <div className="mb-6">
        <h1
          className="text-2xl font-bold text-slate-900"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          Dashboard
        </h1>
        <p className="text-slate-500 mt-1">
          Welcome back, {user?.first_name} {user?.last_name}
        </p>
      </div>

      {/* Placeholder stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Students', value: '—', icon: '👥' },
          { label: 'Active Staff', value: '—', icon: '👨‍🏫' },
          { label: 'Attendance Today', value: '—', icon: '✓' },
          { label: 'Fee Collection', value: '—', icon: '₹' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm"
            style={{ borderRadius: 'var(--radius-md)' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{stat.icon}</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-white rounded-xl border border-slate-100 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          SchoolOS Phase 1 — Foundation Complete
        </h2>
        <p className="text-slate-600 text-sm leading-relaxed">
          The core platform foundation is running. Domain modules (students, academics, fees,
          attendance, examinations, HR, etc.) will be available in Phase 2.
        </p>
      </div>
    </div>
  );
}

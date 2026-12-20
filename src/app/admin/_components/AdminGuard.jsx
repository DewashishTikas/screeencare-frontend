'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../_context/AuthContext';
import { adminHref, isAdminSubdomainHost } from '../_lib/adminPaths';

export default function AdminGuard({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      const redirectTarget = adminHref('/', isAdminSubdomainHost());
      router.replace(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
    }
  }, [loading, user, router]);

  if (!loading && !user) {
    return (
      <div className="p-6 lg:p-8 flex flex-col items-center justify-center min-h-[70vh] text-center">
        <p className="text-sm font-medium text-gray-500">Redirecting to login...</p>
      </div>
    );
  }

  if (!loading && user && user.role !== 'admin') {
    return (
      <div className="p-6 lg:p-8 flex flex-col items-center justify-center min-h-[70vh] text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4 text-2xl">
          🔒
        </div>
        <h2 className="text-xl font-bold text-gray-900">Admin access required</h2>
        <p className="text-sm text-gray-500 mt-1 max-w-md">
          Your account ({user.email}) has role <span className="font-semibold">{user.role || 'user'}</span>. Please sign in with an administrator account to access this dashboard.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center px-5 py-2.5 rounded-xl bg-[#4361EE] text-white text-sm font-semibold hover:bg-[#3a54d4] no-underline"
        >
          Back to home
        </Link>
      </div>
    );
  }

  // Always render children during initial auth check so Next.js 16 instant-navigation
  // segment validation never sees a dropped route segment.
  return <div className="p-6 lg:p-8">{children}</div>;
}

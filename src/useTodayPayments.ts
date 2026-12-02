import { useEffect, useState } from 'react';
import { watchPayments } from './data';
import { useSession } from './session';
import type { Payment } from './types';

export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Pagos de hoy en tiempo real (null mientras carga). */
export function useTodayPayments(): Payment[] | null {
  const { profile } = useSession();
  const [payments, setPayments] = useState<Payment[] | null>(null);
  useEffect(() => {
    if (!profile?.businessId) return;
    return watchPayments(profile.businessId, startOfToday(), setPayments);
  }, [profile?.businessId]);
  return payments;
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fallbackBootstrap, type Booking, type BookingStatus, type BootstrapData } from '@/lib/mockData';
import { makeAdminAuthHeaders } from '@/components/admin/AdminAuthGate';
import { loadInitialBookingData } from '@/lib/bookingPerformance.mjs';
import { showAdminToast } from '@/components/admin/AdminToast';

type BookingInput = {
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  customerId?: string;
  procedureId: string;
  practitionerId: string;
  date: string;
  time: string;
  source: 'client' | 'admin' | 'staff';
  notes?: string;
};


type BookingUpdateInput = BookingInput & {
  id: string;
};

type HookState = {
  bootstrap: BootstrapData;
  bookings: Booking[];
  loading: boolean;
  saving: boolean;
  error: string;
  lastRefreshedAt: string;
};

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload?.error === 'string' ? payload.error : 'Database request failed.';
    throw new Error(message);
  }
  return payload as T;
}

export function useBookingDatabase(selectedDate?: string, mode: 'admin' | 'client' = 'admin', clientSessionToken = '') {
  const [state, setState] = useState<HookState>({
    bootstrap: { ...fallbackBootstrap, practiceSettings: {...fallbackBootstrap.practiceSettings, practiceName: "ZipBook"}, procedures: [], practitioners: [], blockedDates: [], blockedTimes: [], practitionerWorkingHours: [], practitionerProcedures: [], practitionerBlockedTimes: [] },
    bookings: [],
    loading: true,
    saving: false,
    error: '',
    lastRefreshedAt: ''
  });

  const refreshController = useRef<AbortController | null>(null);
  const loadBootstrap = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch(mode === 'admin' ? '/api/bootstrap?view=admin' : '/api/bootstrap', { cache: 'no-store', signal, headers: mode === 'admin' ? makeAdminAuthHeaders() : {} });
    const payload = await parseJsonResponse<BootstrapData>(response);
    if (!signal?.aborted) setState((current) => ({ ...current, bootstrap: payload }));
    return payload;
  }, [mode]);

  const loadBookings = useCallback(async (signal?: AbortSignal) => {
    const query = selectedDate ? `?date=${encodeURIComponent(selectedDate)}` : '';
    const headers = new Headers(mode === 'admin' ? makeAdminAuthHeaders() : {});
    if (mode === 'client' && clientSessionToken) headers.set('Authorization', `Bearer ${clientSessionToken}`);
    const response = await fetch(`${mode === 'admin' ? '/api/bookings' : '/api/availability'}${query}`, { cache: 'no-store', signal, headers });
    const payload = await parseJsonResponse<{ bookings: Booking[] }>(response);
    if (!signal?.aborted) setState((current) => ({ ...current, bookings: payload.bookings, lastRefreshedAt: new Date().toISOString() }));
    return payload.bookings;
  }, [selectedDate, mode, clientSessionToken]);

  const refresh = useCallback(async () => {
    refreshController.current?.abort();
    const controller = new AbortController();
    refreshController.current = controller;
    const signal=controller.signal;
    let timedOut=false;
    const timer=mode==='client' ? setTimeout(()=>{timedOut=true;controller.abort();},20000) : undefined;
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      if(mode==='client') await loadInitialBookingData(()=>loadBootstrap(signal),()=>loadBookings(signal));
      else { await loadBootstrap(signal); await loadBookings(signal); }
    } catch (error) {
      if(refreshController.current===controller && (!signal.aborted || timedOut)) setState((current) => ({
        ...current,
        error: timedOut ? 'The booking service is taking longer than expected. Please retry.' : error instanceof Error ? error.message : 'Could not connect to the booking service.'
      }));
    } finally {
      clearTimeout(timer);
      if(refreshController.current===controller && (!signal.aborted || timedOut)) {
        setState((current) => ({ ...current, loading: false }));
        if(mode==='client') performance.mark('zipbook-booking-data-settled');
      }
    }
  }, [loadBootstrap, loadBookings, mode]);

  useEffect(() => {
    void refresh();
    return ()=>{refreshController.current?.abort();refreshController.current=null;};
  }, [refresh]);

  // Ver-0.032 database compute guardrail:
  // No automatic polling. Admin diary/reception/client booking screens load once
  // and then update only after a user action such as Refresh, Save or Delete.
  // This prevents an idle browser tab from waking Netlify Database every few seconds.

  const createBooking = useCallback(async (input: BookingInput) => {
    setState((current) => ({ ...current, saving: true, error: '' }));
    try {
      const headers = new Headers(input.source === 'client' ? {} : makeAdminAuthHeaders());
      headers.set('Content-Type', 'application/json');
      if (input.source === 'client' && clientSessionToken) headers.set('Authorization', `Bearer ${clientSessionToken}`);
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers,
        body: JSON.stringify(input)
      });
      const payload = await parseJsonResponse<{ booking: Booking }>(response);
      await loadBookings();
      if (input.source !== 'client') showAdminToast('Booking saved to the diary.');
      return payload.booking;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create booking.';
      setState((current) => ({ ...current, error: message }));
      throw error;
    } finally {
      setState((current) => ({ ...current, saving: false }));
    }
  }, [loadBookings, clientSessionToken]);

  const updateBookingDetails = useCallback(async (input: BookingUpdateInput) => {
    setState((current) => ({ ...current, saving: true, error: '' }));
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(input.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...makeAdminAuthHeaders() },
        body: JSON.stringify(input)
      });
      const payload = await parseJsonResponse<{ booking: Booking }>(response);
      await loadBookings();
      showAdminToast('Booking changes saved.');
      return payload.booking;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update booking.';
      setState((current) => ({ ...current, error: message }));
      showAdminToast(message, 'warning');
      throw error;
    } finally {
      setState((current) => ({ ...current, saving: false }));
    }
  }, [loadBookings]);

  const updateBookingStatus = useCallback(async (id: string, status: BookingStatus) => {
    setState((current) => ({ ...current, saving: true, error: '' }));
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...makeAdminAuthHeaders() },
        body: JSON.stringify({ status })
      });
      const payload = await parseJsonResponse<{ booking: Booking }>(response);
      await loadBookings();
      const statusLabel = status.replace('_', ' ');
      showAdminToast(`Booking marked ${statusLabel}.`);
      return payload.booking;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update booking.';
      setState((current) => ({ ...current, error: message }));
      showAdminToast(message, 'warning');
      throw error;
    } finally {
      setState((current) => ({ ...current, saving: false }));
    }
  }, [loadBookings]);

  const deleteBooking = useCallback(async (id: string) => {
    setState((current) => ({ ...current, saving: true, error: '' }));
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(id)}`, { method: 'DELETE', headers: makeAdminAuthHeaders() });
      await parseJsonResponse<{ ok: boolean }>(response);
      await loadBookings();
      showAdminToast('Booking deleted from the diary.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not delete booking.';
      setState((current) => ({ ...current, error: message }));
      showAdminToast(message, 'warning');
      throw error;
    } finally {
      setState((current) => ({ ...current, saving: false }));
    }
  }, [loadBookings]);

  return {
    ...state,
    refresh,
    createBooking,
    updateBookingDetails,
    updateBookingStatus,
    deleteBooking
  };
}

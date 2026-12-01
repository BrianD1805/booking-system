import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BookingLoading } from './BookingLoading';
import { DeferredFont } from '@/components/DeferredFont';
import { BookingThemeColor } from './BookingThemeColor';
import { customerThemeForPage } from '@/lib/customerThemeRequest';
import { themeVariables,themeFontUrl } from '@/lib/customerTheme.mjs';
import './customer-theme.css';
import { ZIPBOOK_DOMAINS } from '@/lib/domains';

export const metadata: Metadata = {
  title: 'Book Appointment',
  description: 'Choose a treatment, select an available time, review the appointment summary, and confirm your booking.',
  manifest: '/api/branding/manifest',
  icons: {
    icon: [{url:'/api/branding/icon?size=192',sizes:'192x192',type:'image/png'}],
    apple: [{url:'/api/branding/icon?size=180',sizes:'180x180',type:'image/png'}]
  },
  alternates: { canonical: ZIPBOOK_DOMAINS.client }
};

export const dynamic = 'force-dynamic';
export default function BookLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <Suspense fallback={<BookingLoading />}><ThemedBooking>{children}</ThemedBooking></Suspense>;
}

async function ThemedBooking({children}: Readonly<{children:React.ReactNode}>) {
  const theme=await customerThemeForPage();
  if(!theme)return children;
  // Values are validated hex colours and fixed font stacks, never arbitrary website CSS.
  const variables=Object.entries(themeVariables(theme)).map(([k,v])=>`${k}:${v}`).join(';');
  const fontUrl=themeFontUrl(theme.font);
  return <><BookingThemeColor color={theme.primary} />{fontUrl&&<DeferredFont href={fontUrl} />}<style>{`body:has(#zb-customer-theme){${variables}}`}</style><div id="zb-customer-theme" hidden aria-hidden="true" />{children}</>;
}

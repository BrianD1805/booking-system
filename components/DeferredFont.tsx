'use client';
import {useEffect} from 'react';
// Optional typography must not block initial HTML or the booking loading shell.
export function DeferredFont({href}:{href:string}) {
  useEffect(()=>{
    const link=document.createElement('link');
    link.rel='stylesheet';link.href=href;link.referrerPolicy='no-referrer';
    document.head.appendChild(link);
    return()=>link.remove();
  },[href]);
  return null;
}

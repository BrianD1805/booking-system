'use client';
import {useEffect} from 'react';
export function BookingThemeColor({color}:{color:string}) {
  useEffect(()=>{
    const meta=document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if(!meta)return;
    const original=meta.content;meta.content=color;
    return()=>{if(meta.content===color)meta.content=original;};
  },[color]);
  return null;
}

import React from 'react'

// Small, open paths on the same square grid as the Hilbert curve in the masthead.
function mark(path){
 return function Mark(){
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
 }
}
export const Kernel=mark('M2 17h3L10 4h3M6 20h3l6-16h3M11 20h3l5-13h3')
export const States=mark('M3 19V5h7v6h4V5h7v14h-7v-4h-4v4H7')
export const Trace=mark('M2 16h3v-6h3v10h3V4h3v10h3V8h3v4h2')
export const Branch=mark('M3 12h5l6-7h7M8 12l6 7h7M13 12h5')
export const Account=mark('M4 8l12-5v4M4 8h16v4h-6v4h6v4H4z')
export const Verify=mark('M8 3H3v18h5M16 3h5v18h-5M7 12l3 3 7-7')

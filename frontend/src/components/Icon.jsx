import React from 'react';

const PATHS = {
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4.500 4.500',
  cart: 'M3 4h2.500l2.300 11h10l2-8H6.500M9 20h.01M17 20h.01',
  compare: 'M12 4v16M8 7H4v10h4M16 7h4v10h-4',
  close: 'm6 6 12 12M18 6 6 18',
  back: 'M19 12H5m6-6-6 6 6 6',
  next: 'm9 6 6 6-6 6',
  prev: 'm15 6-6 6 6 6',
  left: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500',
  right: 'M20 12a8 8 0 1 1-2.500-5.800M20 4v4.500h-4.500',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12.500 4.500 4.500L19 7.500',
  download: 'M12 4v11m-4.500-4.500L12 15l4.500-4.500M5 20h14',
  heart: 'M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20Z',
  menu: 'M4 8h16M4 16h16',
  filter: 'M4 7h16M7 12h10M10 17h4',
};

const Icon = ({ name, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

export default Icon;

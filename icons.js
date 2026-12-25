// Pictures. Each animal is drawn around the point 0,0 and is about 100 units tall.

const eye = (x, y, r = 5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#1d1a26"/><circle cx="${x + r * .3}" cy="${y - r * .35}" r="${r * .32}" fill="#fff"/>`;

const ANIMALS = {
  owl: { name: 'the owl', art: `
    <path fill="#8a5f47" d="M-36 40C-46-6-40-34-34-52L-14-40H14L34-52C40-34 46-6 36 40 24 56-24 56-36 40Z"/>
    <path fill="#6d4837" d="M20 44C38 34 42 8 38-20 46 2 46 26 36 40Z"/>
    <ellipse cx="0" cy="24" rx="22" ry="25" fill="#e8c9a0"/>
    <path fill="none" stroke="#a8795a" stroke-width="3" stroke-linecap="round" d="M-10 14l5 5 5-5 5 5 5-5M-10 28l5 5 5-5 5 5 5-5"/>
    <circle cx="-15" cy="-18" r="16" fill="#fff3d6"/><circle cx="15" cy="-18" r="16" fill="#fff3d6"/>
    ${eye(-13, -18, 8)}${eye(13, -18, 8)}<path fill="#f2a33c" d="M-6-8H6L0 5Z"/>` },
  frog: { name: 'the frog', art: `
    <ellipse cx="-34" cy="38" rx="20" ry="12" fill="#4f9445"/><ellipse cx="34" cy="38" rx="20" ry="12" fill="#4f9445"/>
    <ellipse cx="0" cy="20" rx="40" ry="31" fill="#76bd55"/><ellipse cx="0" cy="32" rx="26" ry="18" fill="#d9eda2"/>
    <circle cx="-19" cy="-13" r="15" fill="#76bd55"/><circle cx="19" cy="-13" r="15" fill="#76bd55"/>
    <circle cx="-19" cy="-14" r="10" fill="#fff8dc"/><circle cx="19" cy="-14" r="10" fill="#fff8dc"/>${eye(-18, -13, 6)}${eye(18, -13, 6)}
    <path fill="none" stroke="#2e6431" stroke-width="4" stroke-linecap="round" d="M-22 10Q0 26 22 10"/>` },
  duck: { name: 'the duck', art: `
    <path fill="#f3d05b" d="M-44 14C-34 22-22 16-12 12L34 14C44 40 20 50-4 50-30 50-42 36-44 14Z"/>
    <path fill="#d9ab37" d="M-22 24C-8 18 12 20 20 28 10 42-12 42-22 24Z"/>
    <circle cx="16" cy="-14" r="26" fill="#f3d05b"/><path fill="#f3d05b" d="M-6 0H38L34 26H-2Z"/>
    <path fill="#f08a3c" d="M36-20C54-18 60-12 60-8 54-2 42-2 34-6Z"/>${eye(24, -20, 5)}` },
  dog: { name: 'the dog', art: `
    <path fill="#c98d56" d="M-28 50C-34 20-20 4 0 4S34 20 28 50Z"/><path fill="#f5e3c4" d="M-13 50C-16 28-8 18 0 18S16 28 13 50Z"/>
    <ellipse cx="0" cy="-18" rx="31" ry="29" fill="#c98d56"/>
    <path fill="#7d4e30" d="M-24-40C-46-40-46-8-36 2-26 0-24-18-18-34ZM24-40C46-40 46-8 36 2 26 0 24-18 18-34Z"/>
    <ellipse cx="0" cy="-6" rx="17" ry="14" fill="#f5e3c4"/>${eye(-12, -23)}${eye(12, -23)}
    <ellipse cx="0" cy="-12" rx="7" ry="5" fill="#1d1a26"/><path fill="#e8626a" d="M-6-1H6V7A6 6 0 0 1-6 7Z"/>` },
  bird: { name: 'the bird', art: `
    <path fill="#3b6fa8" d="M-28 14L-60 2-54 24-30 32Z"/>
    <path fill="#5fa3dc" d="M-36 16C-34-10-14-36 14-36 36-36 42-16 38 4 32 34 10 46-10 44-28 42-36 32-36 16Z"/>
    <path fill="#ffb48a" d="M38 0C34 32 12 46-8 44 2 26 16 8 38 0Z"/>
    <path fill="#3b6fa8" d="M-28 12C-14 2 2 6 8 14 0 32-18 34-28 12Z"/>
    <path fill="#f2a33c" d="M37-20L56-12 37-5Z"/>${eye(20, -17)}
    <path fill="none" stroke="#f2a33c" stroke-width="4" stroke-linecap="round" d="M-6 44v10M6 43v11"/>` },
  bee: { name: 'the bee', art: `
    <ellipse cx="-14" cy="-26" rx="15" ry="25" fill="#d9f0f2" opacity=".9" transform="rotate(-24 -14 -26)"/>
    <ellipse cx="12" cy="-28" rx="15" ry="25" fill="#fff" opacity=".9" transform="rotate(16 12 -28)"/>
    <ellipse cx="0" cy="14" rx="40" ry="27" fill="#f8cb46"/>
    <path fill="#33262b" d="M-20-9.500Q-26 14-20 37L-8 40Q-14 14-8-12ZM4-13Q-2 14 4 41L16 38.500Q10 14 16-10.500Z"/>
    ${eye(28, 8)}<path fill="none" stroke="#33262b" stroke-width="3" stroke-linecap="round" d="M24-8Q28-24 40-24M32-3Q40-14 50-12M24 20Q30 26 35 20"/>` }
};


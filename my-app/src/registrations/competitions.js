/* The eight competitions, in the order klusurabhi.in/competitions lists them. Names, kinds and lines are
   from that page and the posters. "ink" is the text colour on that competition's background; the
   background, the card's transformation and the sound all go by position (1 to 8). */
export const COMPETITIONS = [
  { slug: 'chitrakala', name: 'Chitrakala', kind: 'Fine arts', line: 'Theme painting', ink: '#ffffff' },
  { slug: 'sahitya', name: 'Sahitya', kind: 'Literature', line: 'International Literature Fest', ink: '#ffffff' },
  { slug: 'vastranaut', name: 'Vastranaut', kind: 'Fashion', line: 'Walk the ramp. Own the stage.', ink: '#ffffff' },
  { slug: 'cine-carnival', name: 'Cine Carnival', kind: 'Film and photo', line: 'Short films, documentaries, photography, cover songs', ink: '#ffe9cf' },
  { slug: 'natyaka', name: 'Natyaka', kind: 'Theatre', line: 'The art of the stage', ink: '#fff3e2' },
  { slug: 'raaga', name: 'Raaga', kind: 'Music competition', line: '', ink: '#0b2c48' },
  { slug: 'nrithya', name: 'Nrithya', kind: 'Dance', line: 'Solo and group. Folk, classical, western.', ink: '#46166b' },
  { slug: 'kurukshetra', name: 'Kurukshetra', kind: 'Esports battle arena', line: '', ink: '#f1f1f4' },
];

export const posterOf = (c) => `/competitions/${c.slug}.webp`;

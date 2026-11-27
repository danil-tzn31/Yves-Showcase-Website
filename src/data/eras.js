// Release data for each room. Facts as of 27 Nov 2026.
export const ERAS = [
  {
    id: 'loop',
    slug: 'loop',
    name: 'Loop',
    type: '1st EP',
    date: '2024-05-29',
    axis: 'vertical',
    cover: 'Loop2',
    tracks: ['Diorama', 'Loop (feat. Lil Cherry)', 'Afterglow', 'Goldfish'],
    lead: 'Loop'
  },
  {
    id: 'idid',
    slug: 'i-did',
    name: 'I Did',
    type: '2nd EP',
    date: '2024-11-14',
    axis: 'horizontal',
    cover: 'Idid1',
    tracks: ['Viola', 'Hashtag', 'Gone Girl', 'Tik Tok', 'Dim'],
    deluxe: { name: 'I Did: Bloom', tracks: ['Bird', 'See You in Hell'] },
    lead: 'Viola'
  },
  {
    id: 'soft',
    slug: 'soft-error',
    name: 'Soft Error',
    type: '3rd EP',
    date: '2025-08-07',
    axis: 'canvas',
    cover: 'SoftError3',
    tracks: ['White Cat', 'Soap (feat. PinkPantheress)', 'Aibo (feat. Bratty)', 'Do You Feel It Like I Touch', 'Study', 'Mom'],
    deluxe: { name: 'Soft Error: X', tracks: ['Ex Machina'] },
    lead: 'White Cat'
  },
  {
    id: 'nail',
    slug: 'nail',
    name: 'Nail',
    type: '4th EP',
    date: '2026-04-17',
    axis: 'vertical',
    cover: 'Nail4',
    tracks: ['It', 'Halo', 'Nail (feat. Lolo Zouaï)', 'Break It (feat. Lexie Liu)', 'Birth'],
    lead: 'Nail'
  }
]

// Cute & Anxiety is parked until there are photos that carry its theme; add it back to ERAS to restore the room
export const PARKED = [
  {
    id: 'cna',
    slug: 'cute-anxiety',
    name: 'Cute & Anxiety',
    type: '5th EP',
    date: '2026-11',
    axis: 'zoom',
    cover: 'CandA4',
    tracks: ['Too Much (feat. AKRIILA)', 'Polaroid', 'Hysteric', 'Bat', 'Adam'],
    lead: 'Hysteric'
  }
]

export const byId = Object.fromEntries(ERAS.map(e => [e.id, e]))
export const bySlug = Object.fromEntries(ERAS.map(e => [e.slug, e]))
export const year = e => e.date.slice(0, 4)

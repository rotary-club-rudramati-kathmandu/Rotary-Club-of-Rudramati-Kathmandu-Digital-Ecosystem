export const clubInfo = {
  name: 'Rotary Club of Rudramati Kathmandu',
  shortName: 'Rotary Club of Rudramati',
  location: 'Kathmandu, Nepal',
  chartered: '17 December 2003',
  meetingDay: 'Monday',
  meetingTime: '5:30 PM',
  meetingVenue: 'Ananda Bhumi Events, Baneshwor',
  email: 'rotary.rudramati@gmail.com',
  values: ['Service', 'Fellowship', 'Diversity', 'Integrity', 'Leadership'],
  about: [
    "Rotary's core values — Service, Fellowship, Diversity, Integrity and Leadership — guide everything we do to create lasting change.",
    'Our club brings together dedicated individuals from different backgrounds who share a common goal: making a positive difference in our community and beyond. Through collaboration and partnerships, we work on education, healthcare, economic development and environmental sustainability.',
  ],
  sourceUrl: 'https://rudramati-kathmandu.rotarydistrict3292.org.np/club/rudramati-kathmandu',
} as const;

export const areasOfFocus = [
  'Peacebuilding and Conflict Prevention',
  'Disease Prevention and Treatment',
  'Water, Sanitation, and Hygiene',
  'Maternal and Child Health',
  'Basic Education and Literacy',
  'Community Economic Development',
  'Environment',
] as const;

export const leadership = {
  term: '2026–27',
  people: [
    { name: 'Manoj Kumar Thapa', role: 'President' },
    { name: 'Narendra Ayer', role: 'Immediate Past President' },
    { name: 'Roshan Karki', role: 'President Elect' },
    { name: 'Amba Datta Bhatta', role: 'Vice President' },
    { name: 'Anita Shrestha', role: 'Vice President' },
    { name: 'Pratik Dhakal', role: 'Secretary' },
    { name: 'Binita Shrestha', role: 'Joint Secretary' },
    { name: 'Sarita Bhusal', role: 'Treasurer' },
    { name: 'Shankar Shrestha', role: 'Joint Treasurer' },
  ],
} as const;

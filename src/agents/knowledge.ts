import type { EventType } from '../lib/types';

/** Domain knowledge used by the offline engine and by the Devil's Advocate rule checks. */
export interface Block {
  title: string;
  kind: 'program' | 'break' | 'food';
  weight: number;
  owner: string;
}

export interface TaskTpl {
  task: string;
  daysBefore: number;
  owner: string;
  priority: 'high' | 'medium' | 'low';
  category: string;
}

export interface TypeKB {
  label: string;
  emoji: string;
  defaultStart: string;
  defaultHours: number;
  blocks: Block[];
  split: Record<string, number>; // category -> share of budget (sums to 1)
  tasks: TaskTpl[];
  essentials: { keyword: RegExp; label: string; area: 'checklist' | 'budget' }[];
  minFoodPerGuestINR: number;
}

export const KB: Record<EventType, TypeKB> = {
  fest: {
    label: 'College Fest',
    emoji: '🎪',
    defaultStart: '10:00',
    defaultHours: 9,
    blocks: [
      { title: 'Gates open & registrations', kind: 'program', weight: 0.6, owner: 'Registration desk' },
      { title: 'Inauguration & chief-guest address', kind: 'program', weight: 0.6, owner: 'Host' },
      { title: 'Competitions — round 1 (tech + cultural)', kind: 'program', weight: 1.6, owner: 'Event coordinators' },
      { title: 'Lunch & stall hour', kind: 'food', weight: 1, owner: 'Food lead' },
      { title: 'Competitions — finals', kind: 'program', weight: 1.4, owner: 'Event coordinators' },
      { title: 'Tea break & sponsor showcase', kind: 'break', weight: 0.5, owner: 'Sponsorship team' },
      { title: 'Prize distribution', kind: 'program', weight: 0.6, owner: 'Host' },
      { title: 'Headline performance / DJ night', kind: 'program', weight: 1.4, owner: 'Cultural lead' },
    ],
    split: { 'Venue & permissions': 0.12, 'Stage, sound & lights': 0.24, 'Food & refreshments': 0.22, 'Prizes & certificates': 0.14, 'Marketing & printing': 0.1, 'Decor & branding': 0.1, 'Security & first aid': 0.08 },
    tasks: [
      { task: 'Get written permission from the college administration', daysBefore: 45, owner: 'Fest head', priority: 'high', category: 'Venue' },
      { task: 'Freeze event list, rules and judging panel', daysBefore: 35, owner: 'Event coordinators', priority: 'high', category: 'Program' },
      { task: 'Pitch sponsors and sign at least two', daysBefore: 30, owner: 'Sponsorship team', priority: 'high', category: 'Finance' },
      { task: 'Launch registrations form + social media teaser', daysBefore: 25, owner: 'Marketing lead', priority: 'high', category: 'Marketing' },
      { task: 'Book stage, sound and lighting vendor', daysBefore: 21, owner: 'Tech lead', priority: 'high', category: 'Vendors' },
      { task: 'Confirm food stalls / caterer and per-head quote', daysBefore: 14, owner: 'Food lead', priority: 'high', category: 'Food' },
      { task: 'Order trophies, medals and certificates', daysBefore: 12, owner: 'Prizes lead', priority: 'medium', category: 'Prizes' },
      { task: 'Print banners, passes and directional signage', daysBefore: 7, owner: 'Design team', priority: 'medium', category: 'Marketing' },
      { task: 'Brief volunteers: roles, shifts and walkie channels', daysBefore: 3, owner: 'Volunteer head', priority: 'high', category: 'People' },
      { task: 'Arrange security staff and a first-aid desk', daysBefore: 3, owner: 'Fest head', priority: 'high', category: 'Safety' },
      { task: 'Sound check and stage rehearsal', daysBefore: 1, owner: 'Tech lead', priority: 'high', category: 'Vendors' },
      { task: 'Settle vendor payments and publish winners', daysBefore: -1, owner: 'Treasurer', priority: 'medium', category: 'Finance' },
    ],
    essentials: [
      { keyword: /permission|approval|admin/i, label: 'college permission', area: 'checklist' },
      { keyword: /security|first.?aid|safety/i, label: 'security & first aid', area: 'checklist' },
      { keyword: /sound|stage|light/i, label: 'stage / sound vendor', area: 'checklist' },
    ],
    minFoodPerGuestINR: 120,
  },
  workshop: {
    label: 'Workshop',
    emoji: '🛠️',
    defaultStart: '10:00',
    defaultHours: 5,
    blocks: [
      { title: 'Check-in, Wi-Fi & setup help', kind: 'program', weight: 0.4, owner: 'Registration desk' },
      { title: 'Welcome & learning goals', kind: 'program', weight: 0.3, owner: 'Host' },
      { title: 'Session 1 — concepts + live demo', kind: 'program', weight: 1.2, owner: 'Instructor' },
      { title: 'Coffee break', kind: 'break', weight: 0.3, owner: 'Food lead' },
      { title: 'Session 2 — guided hands-on lab', kind: 'program', weight: 1.4, owner: 'Instructor + mentors' },
      { title: 'Lunch', kind: 'food', weight: 0.7, owner: 'Food lead' },
      { title: 'Mini-project & show-and-tell', kind: 'program', weight: 1, owner: 'Mentors' },
      { title: 'Q&A, feedback form & certificates', kind: 'program', weight: 0.4, owner: 'Host' },
    ],
    split: { 'Venue & AV': 0.25, 'Instructor & mentors': 0.25, 'Food & coffee': 0.25, 'Kits & materials': 0.12, 'Certificates & swag': 0.08, 'Promotion': 0.05 },
    tasks: [
      { task: 'Lock topic, instructor and learning outcomes', daysBefore: 30, owner: 'Organizer', priority: 'high', category: 'Program' },
      { task: 'Book a room with projector, power strips and stable Wi-Fi', daysBefore: 21, owner: 'Venue lead', priority: 'high', category: 'Venue' },
      { task: 'Open registrations with a prerequisites note', daysBefore: 18, owner: 'Marketing lead', priority: 'high', category: 'Marketing' },
      { task: 'Prepare slides, starter repo / lab sheets', daysBefore: 10, owner: 'Instructor', priority: 'high', category: 'Program' },
      { task: 'Confirm caterer for coffee + lunch', daysBefore: 7, owner: 'Food lead', priority: 'medium', category: 'Food' },
      { task: 'Email attendees setup instructions', daysBefore: 4, owner: 'Organizer', priority: 'high', category: 'People' },
      { task: 'AV + internet dry run in the actual room', daysBefore: 1, owner: 'Tech lead', priority: 'high', category: 'Venue' },
      { task: 'Print attendance sheet and certificates', daysBefore: 1, owner: 'Organizer', priority: 'medium', category: 'Admin' },
      { task: 'Send recording, slides and feedback summary', daysBefore: -2, owner: 'Organizer', priority: 'low', category: 'People' },
    ],
    essentials: [
      { keyword: /projector|av|wi-?fi|internet/i, label: 'AV & Wi-Fi check', area: 'checklist' },
      { keyword: /instructor|speaker|trainer/i, label: 'confirmed instructor', area: 'checklist' },
    ],
    minFoodPerGuestINR: 150,
  },
  birthday: {
    label: 'Birthday Party',
    emoji: '🎂',
    defaultStart: '17:00',
    defaultHours: 4,
    blocks: [
      { title: 'Guests arrive — welcome drinks & music', kind: 'program', weight: 0.6, owner: 'Host' },
      { title: 'Games & activities', kind: 'program', weight: 0.9, owner: 'Games buddy' },
      { title: 'Cake cutting & toast', kind: 'program', weight: 0.4, owner: 'Host' },
      { title: 'Dinner', kind: 'food', weight: 1, owner: 'Food lead' },
      { title: 'Dance floor / open hangout', kind: 'program', weight: 1, owner: 'DJ / playlist owner' },
      { title: 'Return gifts & goodbyes', kind: 'program', weight: 0.3, owner: 'Host' },
    ],
    split: { 'Venue': 0.2, 'Food & drinks': 0.35, 'Cake': 0.1, 'Decor & balloons': 0.12, 'Entertainment': 0.1, 'Return gifts': 0.08, 'Invites & misc': 0.05 },
    tasks: [
      { task: 'Fix guest list and theme', daysBefore: 21, owner: 'Host', priority: 'high', category: 'Planning' },
      { task: 'Book venue (or prep home space)', daysBefore: 18, owner: 'Host', priority: 'high', category: 'Venue' },
      { task: 'Send invites and track RSVPs', daysBefore: 14, owner: 'Host', priority: 'high', category: 'People' },
      { task: 'Order the cake (flavour, size, message)', daysBefore: 7, owner: 'Food lead', priority: 'high', category: 'Food' },
      { task: 'Book caterer or plan the menu + groceries', daysBefore: 7, owner: 'Food lead', priority: 'high', category: 'Food' },
      { task: 'Buy decor, balloons and candles', daysBefore: 4, owner: 'Decor buddy', priority: 'medium', category: 'Decor' },
      { task: 'Make a playlist and test the speaker', daysBefore: 2, owner: 'DJ / playlist owner', priority: 'low', category: 'Entertainment' },
      { task: 'Pack return gifts', daysBefore: 1, owner: 'Host', priority: 'low', category: 'Gifts' },
      { task: 'Thank-you messages and photo dump', daysBefore: -1, owner: 'Host', priority: 'low', category: 'People' },
    ],
    essentials: [
      { keyword: /cake/i, label: 'the cake', area: 'checklist' },
      { keyword: /invite|rsvp/i, label: 'invites & RSVPs', area: 'checklist' },
    ],
    minFoodPerGuestINR: 250,
  },
  wedding: {
    label: 'Wedding',
    emoji: '💍',
    defaultStart: '16:00',
    defaultHours: 7,
    blocks: [
      { title: 'Guest arrival & welcome drinks', kind: 'program', weight: 0.7, owner: 'Hospitality team' },
      { title: 'Ceremony', kind: 'program', weight: 1, owner: 'Officiant' },
      { title: 'Family photos', kind: 'program', weight: 0.6, owner: 'Photographer' },
      { title: 'Cocktail hour & snacks', kind: 'food', weight: 0.8, owner: 'Caterer' },
      { title: 'Reception dinner & speeches', kind: 'food', weight: 1.3, owner: 'Caterer + MC' },
      { title: 'First dance & party', kind: 'program', weight: 1.4, owner: 'DJ / band' },
      { title: 'Send-off', kind: 'program', weight: 0.3, owner: 'Hospitality team' },
    ],
    split: { 'Venue': 0.28, 'Catering': 0.3, 'Photo & video': 0.1, 'Decor & flowers': 0.1, 'Music & entertainment': 0.07, 'Attire & makeup': 0.08, 'Invites & favours': 0.04, 'Transport & stay': 0.03 },
    tasks: [
      { task: 'Book venue and sign contract', daysBefore: 120, owner: 'Couple', priority: 'high', category: 'Venue' },
      { task: 'Book caterer and schedule tasting', daysBefore: 90, owner: 'Couple', priority: 'high', category: 'Food' },
      { task: 'Book photographer / videographer', daysBefore: 90, owner: 'Couple', priority: 'high', category: 'Vendors' },
      { task: 'Send save-the-dates and invitations', daysBefore: 60, owner: 'Family coordinator', priority: 'high', category: 'People' },
      { task: 'Finalize decor, flowers and stage design', daysBefore: 30, owner: 'Decor lead', priority: 'medium', category: 'Decor' },
      { task: 'Arrange guest transport and stays', daysBefore: 21, owner: 'Family coordinator', priority: 'medium', category: 'Logistics' },
      { task: 'Confirm final headcount with caterer', daysBefore: 7, owner: 'Couple', priority: 'high', category: 'Food' },
      { task: 'Rehearsal and vendor run-sheet handout', daysBefore: 1, owner: 'Planner', priority: 'high', category: 'Program' },
      { task: 'Settle vendor balances and return rentals', daysBefore: -2, owner: 'Treasurer', priority: 'medium', category: 'Finance' },
    ],
    essentials: [
      { keyword: /headcount|rsvp|invitation/i, label: 'RSVP / headcount', area: 'checklist' },
      { keyword: /rehearsal|run.?sheet/i, label: 'rehearsal & run-sheet', area: 'checklist' },
    ],
    minFoodPerGuestINR: 600,
  },
  conference: {
    label: 'Conference',
    emoji: '🎤',
    defaultStart: '09:00',
    defaultHours: 8,
    blocks: [
      { title: 'Registration & badge pickup', kind: 'program', weight: 0.6, owner: 'Registration desk' },
      { title: 'Opening keynote', kind: 'program', weight: 0.8, owner: 'MC + keynote speaker' },
      { title: 'Talks — morning track', kind: 'program', weight: 1.4, owner: 'Program chair' },
      { title: 'Networking lunch', kind: 'food', weight: 1, owner: 'Food lead' },
      { title: 'Panel discussion', kind: 'program', weight: 0.9, owner: 'Moderator' },
      { title: 'Tea break & sponsor booths', kind: 'break', weight: 0.4, owner: 'Sponsorship team' },
      { title: 'Talks — afternoon track', kind: 'program', weight: 1.2, owner: 'Program chair' },
      { title: 'Closing note & group photo', kind: 'program', weight: 0.4, owner: 'MC' },
    ],
    split: { 'Venue & AV': 0.3, 'Catering': 0.25, 'Speakers (travel & honoraria)': 0.15, 'Badges, print & swag': 0.1, 'Marketing': 0.08, 'Staff & volunteers': 0.07, 'Recording & streaming': 0.05 },
    tasks: [
      { task: 'Book venue and AV package', daysBefore: 60, owner: 'Ops lead', priority: 'high', category: 'Venue' },
      { task: 'Confirm keynote and call for speakers', daysBefore: 50, owner: 'Program chair', priority: 'high', category: 'Program' },
      { task: 'Open ticketing and early-bird campaign', daysBefore: 40, owner: 'Marketing lead', priority: 'high', category: 'Marketing' },
      { task: 'Publish agenda and speaker bios', daysBefore: 21, owner: 'Program chair', priority: 'medium', category: 'Program' },
      { task: 'Book caterer with dietary options', daysBefore: 14, owner: 'Food lead', priority: 'high', category: 'Food' },
      { task: 'Collect speaker slides and run tech checks', daysBefore: 3, owner: 'AV lead', priority: 'high', category: 'Venue' },
      { task: 'Print badges and signage', daysBefore: 2, owner: 'Ops lead', priority: 'medium', category: 'Admin' },
      { task: 'Volunteer briefing + run-of-show walk-through', daysBefore: 1, owner: 'Ops lead', priority: 'high', category: 'People' },
      { task: 'Send slides, recordings and feedback survey', daysBefore: -3, owner: 'Marketing lead', priority: 'low', category: 'People' },
    ],
    essentials: [
      { keyword: /av|tech check|slides/i, label: 'AV / tech check', area: 'checklist' },
      { keyword: /badge|registration|ticket/i, label: 'registration & badges', area: 'checklist' },
    ],
    minFoodPerGuestINR: 400,
  },
  meetup: {
    label: 'Meetup',
    emoji: '☕',
    defaultStart: '18:00',
    defaultHours: 3,
    blocks: [
      { title: 'Doors open & networking', kind: 'program', weight: 0.5, owner: 'Host' },
      { title: 'Welcome + community updates', kind: 'program', weight: 0.25, owner: 'Host' },
      { title: 'Talk 1', kind: 'program', weight: 0.5, owner: 'Speaker 1' },
      { title: 'Snacks & chai break', kind: 'food', weight: 0.4, owner: 'Food lead' },
      { title: 'Talk 2 + lightning talks', kind: 'program', weight: 0.7, owner: 'Speakers' },
      { title: 'Open networking & group photo', kind: 'program', weight: 0.5, owner: 'Host' },
    ],
    split: { 'Venue': 0.2, 'Snacks & drinks': 0.4, 'Speaker gifts': 0.1, 'Swag & stickers': 0.15, 'Promotion': 0.05, 'AV & misc': 0.1 },
    tasks: [
      { task: 'Confirm two speakers and topics', daysBefore: 21, owner: 'Organizer', priority: 'high', category: 'Program' },
      { task: 'Secure a venue partner (office / café)', daysBefore: 18, owner: 'Organizer', priority: 'high', category: 'Venue' },
      { task: 'Publish event page and RSVP link', daysBefore: 14, owner: 'Community lead', priority: 'high', category: 'Marketing' },
      { task: 'Order snacks for RSVP × 0.6 turnout', daysBefore: 3, owner: 'Food lead', priority: 'medium', category: 'Food' },
      { task: 'Test projector, mic and HDMI adapters', daysBefore: 1, owner: 'Tech lead', priority: 'medium', category: 'Venue' },
      { task: 'Post photos, slides and next meetup date', daysBefore: -1, owner: 'Community lead', priority: 'low', category: 'People' },
    ],
    essentials: [
      { keyword: /rsvp/i, label: 'RSVP link', area: 'checklist' },
      { keyword: /speaker/i, label: 'confirmed speakers', area: 'checklist' },
    ],
    minFoodPerGuestINR: 80,
  },
};

/** Rough INR conversion so per-guest sanity checks work in any currency. */
export const INR_PER: Record<string, number> = { INR: 1, USD: 84, EUR: 90, GBP: 106 };

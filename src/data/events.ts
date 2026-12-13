import type { EventDefinition } from '../game/eventTypes.ts'

export const EVENT_DECK: readonly EventDefinition[] = [
  {
    id: 'laptop-breakdown', title: 'Laptop Breakdown', category: 'Emergencies', landmark: 'player',
    artwork: 'laptop', description: 'Your laptop went dark before a deadline. The campus repair desk has three ways to get you back to classwork.',
    urgency: 'emergency', eligibility: { student: true }, cooldownMonths: 12,
    choices: [
      { id: 'borrow', title: 'Use a campus loaner', description: 'Pay nothing. The library loaner is shared and has limited hours.', convenience: 0 },
      { id: 'refurbished', title: 'Buy refurbished', description: 'Get a laptop with an older battery. A battery repair could come up in three months.', cost: 650, financing: { premium: 8, terms: [3, 6, 12] }, followUp: { eventId: 'laptop-battery', afterMonths: 3, chance: 0.35 }, convenience: 2 },
      { id: 'new', title: 'Buy new', description: 'Replace your laptop with a new one and avoid the older battery risk.', cost: 1100, financing: { premium: 8, terms: [3, 6, 12] }, convenience: 3 },
    ],
  },
  {
    id: 'engine-trouble', title: 'Engine Trouble', category: 'Emergencies', landmark: 'car',
    artwork: 'engine', description: 'The mechanic finds an engine fault that makes driving unreliable.',
    urgency: 'emergency', eligibility: { car: true }, cooldownMonths: 10, weight: 1.25,
    choices: [
      { id: 'park', title: 'Park and take the bus', description: 'Pay nothing today. Add $45 a month for transit for three months. Your existing car costs continue.', budget: { expenses: 45, months: 3, scope: 'general' }, convenience: 0 },
      { id: 'repair', title: 'Repair the engine', description: 'Restore reliable transportation. The shop offers a fixed installment plan.', cost: 1400, financing: { premium: 9, terms: [3, 6, 12] }, convenience: 3 },
    ],
  },
  {
    id: 'dental-visit', title: 'Dental Visit', category: 'Emergencies', landmark: 'player',
    artwork: 'tooth', description: 'A toothache needs professional attention, and quick appointments cost more.',
    urgency: 'emergency', eligibility: {}, cooldownMonths: 12,
    choices: [
      { id: 'clinic', title: 'Use the community clinic', description: 'A fictional clinic grant covers care. Expect a longer appointment and a trip across town.', convenience: 0 },
      { id: 'office', title: 'Book the nearby dentist', description: 'Pay for a near-term visit with a local dentist.', cost: 620, financing: { premium: 7, terms: [3, 6] }, convenience: 3 },
    ],
  },
  {
    id: 'stolen-bicycle', title: 'Stolen Bicycle', category: 'Emergencies', landmark: 'player',
    artwork: 'bicycle', description: 'Your bike is missing from the campus rack. You still need a way to class.',
    urgency: 'emergency', eligibility: { student: true, housing: ['dorm', 'shared_apt'] }, cooldownMonths: 12,
    choices: [
      { id: 'walk', title: 'Walk and use the campus shuttle', description: 'Pay nothing. Allow extra time for each trip.', convenience: 0 },
      { id: 'used', title: 'Find a used bicycle', description: 'Replace the bike with a basic used model and a new lock.', cost: 210, convenience: 2 },
    ],
  },
  {
    id: 'emergency-trip-home', title: 'Emergency Trip Home', category: 'Emergencies', landmark: 'player',
    artwork: 'train', description: 'A family situation comes up and you need to decide how to be there.',
    urgency: 'emergency', eligibility: { student: true, housing: ['dorm', 'shared_apt'] }, cooldownMonths: 12,
    choices: [
      { id: 'remote', title: 'Join family remotely', description: 'Pay nothing and arrange a call. You will miss being there in person.', convenience: 0 },
      { id: 'travel', title: 'Book a last-minute ticket', description: 'Take the next available trip home.', cost: 480, convenience: 3 },
    ],
  },
  {
    id: 'rent-increase', title: 'Rent Increase', category: 'Housing and living', landmark: 'house',
    artwork: 'lease', description: 'Your landlord sent a renewal with higher rent. You have a month to choose.',
    urgency: 'deadline', eligibility: { student: true, housing: ['shared_apt'] }, cooldownMonths: 12,
    deadlineMonths: 1, defaultChoiceId: 'renew', weight: 1.2,
    choices: [
      { id: 'renew', title: 'Renew the lease', description: 'Stay put. Add $90 a month until you move.', budget: { expenses: 90, scope: 'lease' }, convenience: 3 },
      { id: 'move', title: 'Move home and commute', description: 'End this lease and move home. Your current deposit is refunded and the commuter budget takes over.', housing: 'commuter', convenience: 0 },
    ],
  },
  {
    id: 'roommate-departure', title: 'Roommate Departure', category: 'Housing and living', landmark: 'house',
    artwork: 'door', description: 'Your roommate is moving out. The landlord offers a temporary payment arrangement while you look for a replacement.',
    urgency: 'deadline', eligibility: { student: true, housing: ['shared_apt'] }, cooldownMonths: 10, deadlineMonths: 1, defaultChoiceId: 'cover',
    choices: [
      { id: 'cover', title: 'Cover the vacant room', description: 'Add $160 a month while you stay in this lease. A replacement tenant may turn up after two months.', budget: { expenses: 160, scope: 'lease' }, followUp: { eventId: 'replacement-tenant', afterMonths: 2, chance: 0.7 }, convenience: 2 },
      { id: 'move', title: 'Move home and commute', description: 'End this lease and move home. Your current deposit is refunded and the commuter budget takes over.', housing: 'commuter', convenience: 0 },
    ],
  },
  {
    id: 'utility-spike', title: 'Utility Spike', category: 'Housing and living', landmark: 'house',
    artwork: 'lightbulb', description: 'Energy prices rose and next month’s utility bill is expected to be higher.',
    urgency: 'deadline', eligibility: { student: true, housing: ['shared_apt', 'commuter'] }, cooldownMonths: 6, deadlineMonths: 1, defaultChoiceId: 'pace',
    choices: [
      { id: 'pace', title: 'Cut usage and cover the difference next month', description: 'Reduce heating and electricity usage. The higher bill adds $65 to the next month of your budget.', budget: { expenses: 65, months: 1, scope: 'lease' }, convenience: 0 },
      { id: 'prepay', title: 'Settle the full estimate now', description: 'Pay the $110 increase from available funds and keep your usual usage.', cost: 110, convenience: 3 },
    ],
  },
  {
    id: 'cheaper-apartment', title: 'Cheaper Apartment', category: 'Housing and living', landmark: 'house',
    artwork: 'apartment', description: 'A smaller room opened in another shared apartment with cheaper rent.',
    urgency: 'optional', eligibility: { student: true, housing: ['shared_apt'] }, cooldownMonths: 10, deadlineMonths: 1,
    choices: [
      { id: 'stay', title: 'Keep this apartment', description: 'Keep your current room and rent.', convenience: 2 },
      { id: 'move', title: 'Sign the cheaper lease', description: 'Exchange deposits and reset the lease. The new room is $130 a month below the standard shared rent.', housing: 'shared_apt', budget: { expenses: -130, scope: 'lease' }, convenience: 3 },
    ],
  },
  {
    id: 'grocery-price-rise', title: 'Grocery Price Rise', category: 'Housing and living', landmark: 'house',
    artwork: 'groceries', description: 'Your usual grocery basket now costs more.',
    urgency: 'deadline', eligibility: {}, cooldownMonths: 8, deadlineMonths: 1, defaultChoiceId: 'keep',
    choices: [
      { id: 'switch', title: 'Switch shops and meal plan', description: 'Keep your spending steady by shopping farther away and planning meals.', convenience: 0 },
      { id: 'keep', title: 'Keep buying your regular basket', description: 'Budget $35 more per month for groceries.', budget: { expenses: 35, scope: 'general' }, convenience: 3 },
    ],
  },
  {
    id: 'tuition-increase', title: 'Tuition Increase', category: 'Education', landmark: 'player',
    artwork: 'tuition', description: 'The college raised the price of a lab you planned to take this term.',
    urgency: 'deadline', eligibility: { student: true, minStudentMonthsRemaining: 2 }, cooldownMonths: 12, deadlineMonths: 1, defaultChoiceId: 'switch',
    choices: [
      { id: 'switch', title: 'Choose a different approved course', description: 'Keep your schedule on track, but skip the lab you wanted.', convenience: 0 },
      { id: 'enroll', title: 'Keep the lab', description: 'Cover the extra tuition for the lab. Installments are available.', cost: 780, financing: { premium: 6, terms: [3, 6, 12] }, convenience: 3 },
    ],
  },
  {
    id: 'required-textbooks', title: 'Required Textbooks', category: 'Education', landmark: 'player',
    artwork: 'books', description: 'Your new course requires two books before the first assignment.',
    urgency: 'deadline', eligibility: { student: true }, cooldownMonths: 6, deadlineMonths: 1, defaultChoiceId: 'library',
    choices: [
      { id: 'library', title: 'Use library reserve copies', description: 'Pay nothing, but plan around in-library reading and availability.', convenience: 0 },
      { id: 'rent', title: 'Rent the books', description: 'Keep the books for the term and return them after finals.', cost: 72, convenience: 2 },
      { id: 'buy', title: 'Buy the books', description: 'Keep your own copies to mark up and revisit.', cost: 168, convenience: 3 },
    ],
  },
  {
    id: 'aid-reduction', title: 'Aid Reduction', category: 'Education', landmark: 'bank',
    artwork: 'aid', description: 'A small course grant fell through and the term has a funding gap.',
    urgency: 'deadline', eligibility: { student: true, minStudentMonthsRemaining: 2 }, cooldownMonths: 12, deadlineMonths: 1, defaultChoiceId: 'appeal',
    choices: [
      { id: 'appeal', title: 'Take an alternate tuition award', description: 'Close the gap with a fictional campus award that requires additional volunteer shifts.', convenience: 0 },
      { id: 'pay', title: 'Cover the aid gap', description: 'Keep your schedule and use cash or installments for the gap.', cost: 900, financing: { premium: 6, terms: [3, 6, 12] }, convenience: 3 },
    ],
  },
  {
    id: 'scholarship', title: 'Scholarship', category: 'Education', landmark: 'bank',
    artwork: 'medal', description: 'The college awarded you a small unrestricted scholarship.',
    urgency: 'informational', eligibility: { student: true }, cooldownMonths: 12, defaultChoiceId: 'award',
    choices: [
      { id: 'award', title: 'Scholarship deposited', description: 'The bursar deposited $750 into checking.', income: 750 },
    ],
  },
  {
    id: 'study-abroad', title: 'Study Abroad', category: 'Education', landmark: 'player',
    artwork: 'passport', description: 'A professor invited you to join a short international study program.',
    urgency: 'optional', eligibility: { student: true, minStudentMonthsRemaining: 4 }, cooldownMonths: 12, deadlineMonths: 2,
    choices: [
      { id: 'skip', title: 'Stay on campus', description: 'Continue your regular coursework and keep the program fee.', convenience: 0 },
      { id: 'attend', title: 'Pay the program fee', description: 'Join the trip. The fictional program fee covers travel and lodging.', cost: 1650, financing: { premium: 9, terms: [6, 12] }, convenience: 3 },
    ],
  },
  {
    id: 'summer-internship', title: 'Summer Internship', category: 'Income', landmark: 'player',
    artwork: 'briefcase', description: 'A summer internship offers extra pay for a fixed placement.',
    urgency: 'optional', eligibility: { student: true, monthsOfYear: [7, 8, 9], minStudentMonthsRemaining: 3 }, cooldownMonths: 12, deadlineMonths: 1,
    choices: [
      { id: 'skip', title: 'Keep your current schedule', description: 'Leave your work hours and earnings unchanged.', convenience: 1 },
      { id: 'accept', title: 'Accept the three-month placement', description: 'Earn $420 more each month for the next three months. The boost ends automatically.', budget: { income: 420, months: 3, scope: 'student' }, convenience: 3 },
    ],
  },
  {
    id: 'campus-raise', title: 'Campus Raise', category: 'Income', landmark: 'player',
    artwork: 'clock', description: 'Your campus employer approved a raise in the student pay scale.',
    urgency: 'informational', eligibility: { student: true, income: true }, cooldownMonths: 12, defaultChoiceId: 'raise',
    choices: [
      { id: 'raise', title: 'Pay increase applied', description: 'Your student pay rises by $90 per month until graduation.', budget: { income: 90, scope: 'student' } },
    ],
  },
  {
    id: 'reduced-hours', title: 'Reduced Hours', category: 'Income', landmark: 'player',
    artwork: 'shift', description: 'Campus shifts were cut for the next two months.',
    urgency: 'deadline', eligibility: { student: true, income: true }, cooldownMonths: 7, deadlineMonths: 1, defaultChoiceId: 'accept', weight: 1.4,
    choices: [
      { id: 'accept', title: 'Take the shorter schedule', description: 'Earn up to $220 less per month for two months, then return to your regular schedule.', budget: { income: -220, months: 2, scope: 'student' }, convenience: 0 },
      { id: 'cover', title: 'Pick up a shift off campus', description: 'Limit the pay cut to $80 per month for two months. Expect a longer commute and bus fares.', cost: 35, budget: { income: -80, months: 2, scope: 'student' }, convenience: 2 },
    ],
  },
  {
    id: 'tax-refund', title: 'Tax Refund', category: 'Income', landmark: 'bank',
    artwork: 'refund', description: 'An illustrative tax refund landed in your account.',
    urgency: 'informational', eligibility: { monthsOfYear: [6, 7, 8] }, cooldownMonths: 12, defaultChoiceId: 'refund',
    choices: [
      { id: 'refund', title: 'Refund deposited', description: 'A one-time $420 refund went into checking.', income: 420 },
    ],
  },
  {
    id: 'family-gift', title: 'Family Gift', category: 'Income', landmark: 'bank',
    artwork: 'gift', description: 'A relative sent a small gift to help with everyday costs.',
    urgency: 'informational', eligibility: {}, cooldownMonths: 10, defaultChoiceId: 'gift',
    choices: [
      { id: 'gift', title: 'Gift deposited', description: 'A one-time $180 gift went into checking.', income: 180 },
    ],
  },
  {
    id: 'spring-break', title: 'Spring Break', category: 'Lifestyle', landmark: 'player',
    artwork: 'beach', description: 'Friends are planning a spring break trip and asked you to join.',
    urgency: 'optional', eligibility: { student: true, monthsOfYear: [4, 5, 6] }, cooldownMonths: 12, deadlineMonths: 1,
    choices: [
      { id: 'skip', title: 'Spend the break on the island', description: 'Keep the trip money and make local plans.', convenience: 0 },
      { id: 'join', title: 'Share a short trip', description: 'Pay your share of travel and lodging with friends.', cost: 440, convenience: 3 },
    ],
  },
  {
    id: 'phone-upgrade', title: 'Phone Upgrade', category: 'Lifestyle', landmark: 'bank',
    artwork: 'phone', description: 'Your carrier has a limited upgrade offer. Your current phone still works.',
    urgency: 'optional', eligibility: {}, cooldownMonths: 12, deadlineMonths: 1,
    choices: [
      { id: 'keep', title: 'Keep your phone', description: 'Keep the money and replace the device when you need to.', convenience: 0 },
      { id: 'upgrade', title: 'Upgrade now', description: 'Get the new phone using available cash or fixed installments.', cost: 720, financing: { premium: 11, terms: [3, 6, 12] }, convenience: 3 },
    ],
  },
  {
    id: 'concert', title: 'Concert', category: 'Lifestyle', landmark: 'player',
    artwork: 'concert', description: 'A show you want to see has tickets available this month.',
    urgency: 'optional', eligibility: {}, cooldownMonths: 6, deadlineMonths: 1,
    choices: [
      { id: 'skip', title: 'Skip this show', description: 'Keep the ticket money for another month.', convenience: 0 },
      { id: 'buy', title: 'Buy a ticket', description: 'Spend $86 on the concert and booking fee.', cost: 86, convenience: 3 },
    ],
  },
  {
    id: 'subscription-increase', title: 'Subscription Increase', category: 'Lifestyle', landmark: 'bank',
    artwork: 'subscription', description: 'A streaming service is raising the price of your current plan.',
    urgency: 'deadline', eligibility: {}, cooldownMonths: 12, deadlineMonths: 1, defaultChoiceId: 'keep',
    choices: [
      { id: 'cancel', title: 'Switch to the free tier', description: 'Avoid the extra charge and use the ad-supported service.', convenience: 0 },
      { id: 'keep', title: 'Keep the paid tier', description: 'Add $12 per month to your current spending.', budget: { expenses: 12, scope: 'general' }, convenience: 3 },
    ],
  },
  {
    id: 'graduation-trip', title: 'Graduation Trip', category: 'Lifestyle', landmark: 'player',
    artwork: 'suitcase', description: 'Your graduating class is planning a trip before everyone heads home.',
    urgency: 'optional', eligibility: { student: true, maxStudentMonthsRemaining: 4 }, cooldownMonths: 12, deadlineMonths: 1,
    choices: [
      { id: 'skip', title: 'Celebrate locally', description: 'Plan a low-cost celebration on the island with friends.', convenience: 0 },
      { id: 'join', title: 'Book the trip', description: 'Pay your $610 share for lodging and transport.', cost: 610, convenience: 3 },
    ],
  },
]

export const EVENT_FOLLOW_UPS: readonly EventDefinition[] = [
  {
    id: 'laptop-battery', title: 'Laptop Battery Repair', category: 'Emergencies', landmark: 'player',
    artwork: 'battery', description: 'The battery in your refurbished laptop is no longer holding a charge.',
    urgency: 'emergency', eligibility: { student: true }, cooldownMonths: 0, followUpOnly: true,
    choices: [
      { id: 'outlets', title: 'Use a charger and sit by an outlet', description: 'Pay nothing today. Keep the laptop plugged in whenever you need to work.', convenience: 0 },
      { id: 'replace', title: 'Replace the battery', description: 'Spend $125 to make the laptop portable again.', cost: 125, convenience: 3 },
    ],
  },
  {
    id: 'replacement-tenant', title: 'Replacement Tenant', category: 'Housing and living', landmark: 'house',
    artwork: 'keys', description: 'Someone wants to take your former roommate’s room.',
    urgency: 'optional', eligibility: { student: true, housing: ['shared_apt'] }, cooldownMonths: 0, deadlineMonths: 2, followUpOnly: true,
    choices: [
      { id: 'decline', title: 'Keep the space to yourself', description: 'Continue covering the vacant room.', convenience: 1 },
      { id: 'accept', title: 'Take the new roommate', description: 'End the $160 monthly expense from the vacant room under this lease.', budget: { endsEffectsFromParent: true, scope: 'lease' }, convenience: 3 },
    ],
  },
]

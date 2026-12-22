export interface ClientProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  updated_at?: string;
}

export interface ClientShortlistRecord {
  id: string;
  user_id: string;
  item_type: 'venue' | 'vendor';
  item_id: string;
  item_name: string;
  item_image: string | null;
  item_location: string | null;
  created_at: string;
}

export interface ClientMessage {
  id: string;
  client_user_id: string;
  sender_role: 'client' | 'admin';
  sender_name: string | null;
  message_text: string | null;
  media_url: string | null;
  media_type: 'image' | 'video' | null;
  created_at: string;
}

export interface WeddingFunctionItem {
  id: string;
  name: string;
  date: string;
  time: string;
  venue_name: string;
  maps_url: string;
  dress_code: string;
}

export type GuestSide = 'Bride Side' | 'Groom Side' | 'Common';
export type GuestCategory =
  | 'VIP'
  | 'Close Family'
  | 'Friends'
  | 'Office'
  | 'Family';
export type GuestInviteStatus =
  | 'Not Invited'
  | 'Invite Sent'
  | 'Opened'
  | 'RSVP Confirmed'
  | 'Declined';
export type AttendingStatus = 'Yes' | 'No' | 'Maybe';
export type DietaryPreference = 'Veg' | 'Non-Veg' | 'Jain' | 'Mixed';

export interface GuestRsvpRecord {
  id: string;
  guest_id: string;
  event_id: string;
  attending_status: AttendingStatus;
  confirmed_adults: number;
  confirmed_kids: number;
  dietary_preference: DietaryPreference;
  arrival_datetime: string | null;
  travel_details: string | null;
  pickup_needed: boolean;
  message_for_couple: string | null;
  submitted_at: string;
}

export interface EventGuestRecord {
  id: string;
  event_id: string;
  guest_name: string;
  phone: string | null;
  side: GuestSide | string;
  category: GuestCategory | string;
  expected_headcount: number;
  is_outstation: boolean;
  invited_functions: string[];
  invite_token: string;
  invite_status: GuestInviteStatus | string;
  opened_at: string | null;
  room_number: string | null;
  hospitality_notes: string | null;
  created_at: string;
  rsvp?: GuestRsvpRecord | null;
}

export interface GuestSummaryStats {
  totalGuests: number;
  totalExpectedHeadcount: number;
  confirmedHeadcount: number;
  confirmedAdults: number;
  confirmedKids: number;
  confirmedFamilies: number;
  maybeFamilies: number;
  declinedFamilies: number;
  pendingFamilies: number;
  outstationPickupsNeeded: number;
  dietaryCounts: Record<DietaryPreference, number>;
  functionCounts: Record<string, number>;
}

export type BudgetCategory =
  | 'General'
  | 'Venue'
  | 'Decor'
  | 'Catering'
  | 'Photography'
  | 'Hospitality'
  | 'Agency Fee'
  | 'Other';

export type PaymentStatus = 'Pending' | 'Paid' | 'Overdue';

export interface EventBudgetItem {
  id: string;
  event_id: string;
  title: string;
  category: BudgetCategory | string;
  amount: number;
  due_date: string | null;
  payment_status: PaymentStatus | string;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface BudgetSummary {
  total_budget: number;
  total_allocated: number;
  total_paid: number;
  total_pending: number;
  total_overdue: number;
}

export type EventDocumentType =
  | 'Contract'
  | 'Invoice'
  | 'Receipt'
  | 'Vendor Agreement'
  | 'Other';

export interface EventDocumentRecord {
  id: string;
  event_id: string;
  title: string;
  doc_type: EventDocumentType | string;
  file_url: string;
  uploaded_by_name: string | null;
  created_at: string;
}

export type RunSheetLiveStatus =
  | 'Upcoming'
  | 'On Track'
  | 'Started'
  | 'Delayed'
  | 'Completed';

export interface EventRunSheetItem {
  id: string;
  event_id: string;
  event_day: string;
  start_time: string;
  title: string;
  location: string | null;
  point_of_contact: string | null;
  notes: string | null;
  live_status: RunSheetLiveStatus | string;
  sort_order: number;
  created_at: string;
}

export interface ClientEvent {
  id: string;
  client_user_id: string | null;
  lead_id: string | null;
  couple_name: string;
  client_email: string;
  client_phone: string | null;
  wedding_date: string;
  wedding_city: string | null;
  assigned_planner_name: string;
  assigned_planner_phone: string | null;
  status: string;
  family_share_token?: string | null;
  family_share_enabled?: boolean;
  invite_slug?: string | null;
  wedding_functions?: WeddingFunctionItem[];
  total_budget?: number;
  created_at: string;
}

export type DecorReaction = 'Love It' | 'Needs Tweaks' | null;

export interface EventDecorUpdate {
  id: string;
  event_id: string;
  function_name: string;
  title: string;
  caption: string | null;
  media_url: string;
  media_type: 'image' | 'video';
  uploaded_by_name: string | null;
  client_reaction: DecorReaction;
  client_comment: string | null;
  created_at: string;
}

export interface EventChecklistItem {
  id: string;
  event_id: string;
  function_name: string;
  title: string;
  description: string | null;
  due_date: string | null;
  owner_side: 'Agency' | 'Client' | string;
  status: 'Pending' | 'In Progress' | 'Completed' | string;
  created_at: string;
}

export type ProposalClientStatus =
  | 'Pending Review'
  | 'Approved'
  | 'Changes Requested'
  | 'Rejected';

export interface EventProposal {
  id: string;
  event_id: string;
  category: string;
  title: string;
  subtitle: string | null;
  price_estimate: string | null;
  image_url: string | null;
  planner_notes: string | null;
  client_status: ProposalClientStatus | string;
  client_feedback: string | null;
  updated_at: string;
}

export interface AdminClientWorkspaceItem {
  userId: string | null;
  email: string;
  fullName: string;
  phone: string;
  shortlists: ClientShortlistRecord[];
  messageCount: number;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  event: ClientEvent | null;
}

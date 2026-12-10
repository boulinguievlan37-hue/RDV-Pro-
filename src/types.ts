export type AppointmentStatus =
  | 'pending'
  | 'proposed'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export type AppointmentUrgency = 'low' | 'normal' | 'high' | 'emergency';

export type CalendarSyncStatus = 'not_connected' | 'connected' | 'error';

export interface Company {
  id: string;
  ownerId: string;
  name: string;
  sector: string;
  city: string;
  locality?: string | null;
  country?: string | null;
  address: string;
  publicPhone: string;
  contactEmail: string;
  latitude: number;
  longitude: number;
  openingDays: string[];
  openingTime: string;
  closingTime: string;
  averageDuration: number;
  rating: number;
  reviewCount: number;
  logoUrl?: string | null;
  distanceKm?: number | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  companyId: string;
  ownerId: string;
  title: string;
  category: string;
  durationMinutes: number;
  priceAmount: number;
  currency: string;
  active: boolean;
  createdAt?: unknown;
}

export interface StaffMember {
  id: string;
  companyId: string;
  ownerId: string;
  displayName: string;
  roleTitle: string;
  specialty: string;
  active: boolean;
  createdAt?: unknown;
}

export interface TimeSlot {
  id: string;
  companyId: string;
  ownerId: string;
  date: string;
  startTime: string;
  endTime: string;
  label: string;
  active: boolean;
  createdAt?: unknown;
}

export interface CompanySettings {
  companyId: string;
  ownerId: string;
  reminder24h: boolean;
  reminder2h: boolean;
  reminder30m?: boolean;
  followUpMessage: boolean;
  calendarSyncStatus: CalendarSyncStatus;
  aiEnabled: boolean;
  aiInstructions: string | null;
  bufferMinutes: number;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  profession: string;
  city: string;
  country?: string;
  email: string;
  personalEmail?: string;
  companyEmail?: string;
  phone: string;
  photoUrl?: string | null;
  accountType?: 'client' | 'company' | null;
  onboardingCompleted?: boolean;
  activeCompanyId?: string | null;
}

export interface Appointment {
  id: string;
  companyId: string;
  companyOwnerId: string;
  companyName: string;
  clientUid: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  clientProfession: string;
  clientPhotoUrl?: string | null;
  serviceId?: string | null;
  serviceName?: string | null;
  staffId?: string | null;
  staffName?: string | null;
  estimatedDurationMinutes?: number | null;
  priceAmount?: number | null;
  requestedDate: string;
  requestedTime?: string | null;
  proposedDate?: string | null;
  proposedTime?: string | null;
  reason: string;
  status: AppointmentStatus;
  urgency: AppointmentUrgency;
  aiSummary?: string | null;
  aiConfidence?: number | null;
  aiReason?: string | null;
  suggestedReply?: string | null;
  reminder30mEmailSentAt?: string | null;
  clientReminder30mEnabled?: boolean;
  clientReminder30mSentAt?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppointmentEvent {
  id: string;
  appointmentId: string;
  actorUid: string;
  actorRole: 'client' | 'company' | 'ai' | 'system';
  action: string;
  detail: string;
  createdAt?: unknown;
}

export interface AppointmentMessage {
  id: string;
  appointmentId: string;
  senderUid: string;
  senderName: string;
  senderRole: 'client' | 'company' | 'ai';
  senderPhotoUrl?: string | null;
  body: string;
  readByClient: boolean;
  readByCompany: boolean;
  createdAt?: unknown;
}

export interface AppointmentAnalysisRecommendation {
  date: string;
  time: string;
  endTime: string;
  isRequestedSlot: boolean;
  reason: string;
}

export interface AppointmentAnalysis {
  service: string;
  matchedServiceId?: string | null;
  recommendedStaffName?: string | null;
  urgency: AppointmentUrgency;
  durationMinutes: number;
  requestedDate: string;
  requestedTime: string | null;
  confidence: number;
  summary: string;
  suggestedReply: string;
  preparationChecklist: string[];
  analysisMode: 'model';
  recommendation: AppointmentAnalysisRecommendation;
}

export interface CompanyMatchRecommendation {
  recommendedCompanyId: string;
  recommendedCompanyName: string;
  detectedSector: string;
  urgency: AppointmentUrgency;
  explanation: string;
  suggestedReason: string;
}

export interface AvailabilitySlotSuggestion {
  date: string;
  startTime: string;
  endTime: string;
  score: number;
  recommendedStaffName: string | null;
  label: string;
  rationale: string;
}

export interface AvailabilityAnalysis {
  targetDate: string;
  occupancyRatePercent: number;
  capacitySummary: string;
  historicalInsight: string;
  recommendedSlots: AvailabilitySlotSuggestion[];
  analysisMode: 'model';
}

export type EmailTemplateEventType = 'confirmation' | 'reminder' | 'cancellation';

export interface EmailTemplate {
  id: string;
  companyId: string;
  ownerId: string;
  name: string;
  eventType: EmailTemplateEventType;
  subject: string;
  body: string;
  active: boolean;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClientAssistantCompanyRecommendation {
  companyId: string;
  companyName: string;
  sector: string;
  city: string;
  rating: number;
  matchedServiceId: string | null;
  matchedServiceTitle: string | null;
  matchedStaffId?: string | null;
  matchedStaffName?: string | null;
  reason: string;
}

export interface ClientAssistantSlotSuggestion {
  companyId: string;
  companyName: string;
  date: string;
  time: string;
  label: string;
  serviceId: string | null;
  serviceTitle: string | null;
  staffId?: string | null;
  staffName?: string | null;
}

export interface ClientAssistantBookingDraft {
  companyId: string;
  serviceId: string | null;
  staffId?: string | null;
  date: string;
  time: string;
  reason: string;
  urgency: AppointmentUrgency;
}

export interface ClientAssistantReminderAction {
  appointmentId: string;
  companyName: string;
  date: string;
  time: string;
  enabled: boolean;
  note: string;
}

export interface ClientAssistantResponse {
  reply: string;
  intent:
    | 'recommend_company'
    | 'explain_problem'
    | 'suggest_slots'
    | 'app_help'
    | 'appointment_status'
    | 'general';
  formulatedReason: string | null;
  detectedUrgency: AppointmentUrgency | null;
  appUsageTip: string | null;
  recommendedCompanies: ClientAssistantCompanyRecommendation[];
  suggestedSlots: ClientAssistantSlotSuggestion[];
  quickReplies: string[];
  bookingDraft: ClientAssistantBookingDraft | null;
  reminderAction?: ClientAssistantReminderAction | null;
}

export interface ReminderEmailDispatchResponse {
  deliveryStatus: 'sent_smtp' | 'prepared_no_smtp';
  recipientEmail: string;
  subject: string;
  body: string;
  sentAtIso: string;
  infoMessage?: string;
}

export type CompanyReplyTone =
  | 'concise'
  | 'reassuring'
  | 'slot_proposal'
  | 'clarification';

export interface CompanyReplySuggestion {
  id: string;
  typeLabel: string;
  tone: CompanyReplyTone;
  message: string;
}

export interface CompanyReplySuggestionsResponse {
  detectedClientIntent: string;
  suggestions: CompanyReplySuggestion[];
}

export type TtsVoiceName = 'Kore' | 'Aoede' | 'Charon' | 'Fenrir' | 'Puck';

export interface AudioTranscriptionResponse {
  text: string;
}

export interface TextToSpeechResponse {
  audioBase64: string;
  mimeType: string;
  voiceName: TtsVoiceName;
}

export interface MapsGeocodeResult {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  locality: string;
  city: string;
  country: string;
  placeId?: string | null;
}

export interface MapsGroundingSource {
  title: string;
  uri: string;
  placeId?: string | null;
  reviewSnippets?: string[];
}

export interface MapsGroundingResponse {
  text: string;
  sources: MapsGroundingSource[];
  model: string;
}


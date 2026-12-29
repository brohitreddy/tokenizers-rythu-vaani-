export type AppScreen = 'splash' | 'workspace' | 'pass';

export type LanguageMode = 'te' | 'tenglish' | 'en';

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type MobileTab = 'voice' | 'pass';

export type SnapshotStatus = 'ok' | 'action' | 'pending';

export interface SnapshotItem {
  label: string;
  value: string;
  status: SnapshotStatus;
}

export interface VisitStep {
  step: string;
  title: string;
  titleTe: string;
  description: string;
  descriptionTe: string;
  status: 'action' | 'ready';
}

export interface DocumentCheck {
  labelTe: string;
  labelEn: string;
  status: 'ok' | 'action';
}

export interface MessageContent {
  te: string;
  tenglish: string;
  en: string;
}

export interface SchemeRule {
  id: string;
  name: string;
  nameTe: string;
  summary: string;
  summaryTe: string;
  requirement: string;
  portal: string;
  helpline: string;
  eligibleFor: ('tenant' | 'owner' | 'large')[];
}

export interface FarmerProfile {
  id: string;
  chipLabel: string;
  name: string;
  village: string;
  landTypeKey: 'tenant_koulu' | 'owner_pattadar' | 'owner_large';
  landLabel: string;
  crop: string;
  cropKey: string;
  passCode: string;
  actionsNeededCount: number;
  summaryLine: string;
  userUtterance: MessageContent;
  aiResponse: MessageContent;
  snapshot: SnapshotItem[];
  visitSteps: VisitStep[];
  documents: DocumentCheck[];
  matchedSchemes: string[];
  riskFlags: string[];
  blockersSummary: string;
  portal: string;
  helpline: string;
}

export interface AgentTraceState {
  village: string;
  landType: string;
  crop: string;
  riskFlags: string[];
  piiStored: false;
  redactedCount?: number;
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  textTe: string;
  textEn: string;
}

export interface BackendTurnResponse {
  userTranscript?: string;
  userTranscriptEnglish?: string;
  replyTelugu?: string;
  replyEnglish?: string;
  audioBase64?: string;
  audioMimeType?: string;
  farmerProfile?: {
    name?: string;
    village?: string;
    landTypeKey?: 'tenant_koulu' | 'owner_pattadar' | 'owner_large';
    landLabel?: string;
    crop?: string;
    passCode?: string;
    portal?: string;
    helpline?: string;
    snapshot?: SnapshotItem[];
    documents?: DocumentCheck[];
  };
  blockers?: string[] | string;
  visitStops?: VisitStep[];
  matchedSchemes?: string[];
}


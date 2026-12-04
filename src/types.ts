export interface Rule {
  type: "must" | "mustNot";
  targetParticipantId: string;
}

export interface Participant {
  id: string;
  name: string;
  phone?: string;
  hint?: string;
  rules: Rule[];
}

export interface FixedRules {
  budget: string;
  date: string;
  location: string;
  notes: string;
}

export type Participants = Record<string, Participant>;

// New type for encrypted data
export interface ReceiverData {
  name: string;
  hint?: string;
}

// Gift suggestion data from Google Sheets / Apps Script
export interface GiftSuggestion {
  id: string;
  timestamp: string;
  person: string;
  gift: string;
  details: string;
  link?: string;
}

export interface GiftSuggestionInput {
  person: string;
  gift: string;
  details?: string;
  link?: string;
}

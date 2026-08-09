export interface SourceCitation {
  title: string;
  source_type: string;
  score?: number;
  collection?: string;
  metadata?: Record<string, any>;
}

export interface AgentResponse {
  agent: string;
  intent: string;
  confidence: number;
  sources: SourceCitation[];
  answer: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "ai";
  content: string;
  timestamp: string;
  agentResponse?: AgentResponse;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export type AIFeatureKey =
  | "EMPLOYEE_SUMMARY"
  | "RECOMMEND_COURSE"
  | "EXPLAIN_COURSE"
  | "LEARNING_PLAN"
  | "CAREER_ROADMAP"
  | "ANALYZE_SURVEY"
  | "GENERATE_RECOGNITION"
  | "GENERATE_ANNOUNCEMENT"
  | "SUMMARIZE_PDF"
  | "ASK_HR_POLICY"
  | "GENERAL_AI";

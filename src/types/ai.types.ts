export interface ChatMessage {
  role: 'user' | 'model';
  parts: string;
}

export interface ChatHistory {
  id: string;
  user_id: string;
  message: string;
  response: string;
  role: 'user' | 'model';
  created_at: string;
}

export interface GenerateItineraryRequest {
  prompt: string;
  isBusiness?: boolean;
}

export interface ChatWithSherpaRequest {
  message: string;
  history?: ChatMessage[];
}


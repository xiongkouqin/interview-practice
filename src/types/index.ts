export interface Topic {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  question_count: number;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: number;
  topic_id: number;
  question_number: number;
  question_text: string;
  standard_answer: string;
  source_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuestionState {
  id: number;
  question_id: number;
  is_answered: number; // 0 or 1 (SQLite boolean)
  last_answer_text: string | null;
  score: number | null; // 0-10
  reason_not_full: string | null;
  attempts: number;
  last_practiced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuestionWithState extends Question {
  state?: QuestionState;
}

export interface TopicWithProgress extends Topic {
  answered_count: number;
}

export interface Upload {
  id: number;
  filename: string;
  topic_name: string | null;
  questions_imported: number;
  status: "pending" | "processing" | "done" | "error";
  error_message: string | null;
  created_at: string;
}

export interface EvaluationResult {
  score: number;
  reasonNotFull: string;
  feedback: string;
}

export type TaskStatus = "pending" | "in-progress" | "completed" | "failed" | "skipped";
export type TaskFormat = "markdown" | "yaml" | "json";

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  order: number;
  startedAt?: string;
  completedAt?: string;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface ParseResult {
  tasks: Task[];
  metadata: Record<string, unknown>;
  warnings: string[];
}

export interface TaskState {
  version: 1;
  source: {
    file: string;
    format: TaskFormat;
    hash: string;
    parsedAt: string;
  };
  tasks: Task[];
  execution: {
    startedAt?: string;
    completedAt?: string;
    currentTaskIndex?: number;
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface TaskFromGoogleSheet {
  id: string;
  taskCategory: string;
  dateOfCompletion: string;
  executorName: string;
  executorId: string;
  insteadOf: string;
  onTime: string;
  deadline: string;
  comment: string;
}

export interface TaskCategory {
  id: string;
  name: string;
  frequency: string;
  emoji: string;
}


export interface Topic {
  topicId: number
  topicName: string
}

export interface Chat {
  chatId: number
  chatName: string
  type?: number
  topics?: Topic[]
}

export interface LogEntry {
  message: string
  type: number
  date: string
}

/** An empty string is the default color. */
export type ButtonStyle = "" | "primary" | "success" | "danger";

export interface QuestionModel {
  question: string
  UUID: string
  buttons: string[]
  buttonStyles?: ButtonStyle[]
  keepButtons: boolean
  checkmark: boolean
  disable_notification: boolean
  columns: number
}

export interface PollModel {
  UUID: string
  question: string
  options: string[]
  multiple: boolean
  disable_notification: boolean
}

export interface ChecklistModel {
  UUID: string
  title: string
  tasks: string[]
  disable_notification: boolean
}

export interface BusinessConnection {
  id: string
  userId: number
  name: string
}

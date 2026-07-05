export type NotificationCategory = "system" | "recognition" | "training" | "survey" | "announcement";

export type NotificationPayload = {
  userId: string;
  organizationId: string;
  category: NotificationCategory;
  title: string;
  body?: string;
  link?: string;
};

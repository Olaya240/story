export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export interface EmailClient {
  send(message: EmailMessage): Promise<void>;
}

export class NoopEmailClient implements EmailClient {
  async send(_message: EmailMessage) {
    // Nodemailer provider will be registered in the email module.
  }
}

export const emailClient = new NoopEmailClient();

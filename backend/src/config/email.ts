import nodemailer from 'nodemailer';
import { config } from './index';

const transporter = nodemailer.createTransport({
  host: config.smtp.host,
  port: config.smtp.port,
  secure: false,
  auth: {
    user: config.smtp.user,
    pass: config.smtp.pass,
  },
});

export const sendEmail = async (to: string, subject: string, html: string): Promise<void> => {
  if (!config.smtp.host || !config.smtp.user) {
    console.log(`[Mock Email] To: ${to}, Subject: ${subject}`);
    return;
  }

  await transporter.sendMail({
    from: '"EasyRent" <noreply@easyrent.com>',
    to,
    subject,
    html,
  });
};

export default transporter;
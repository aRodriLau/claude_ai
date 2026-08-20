import nodemailer from "nodemailer";

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  return transporter;
}

export async function sendMail(opts: {
  to: string;
  subject: string;
  text: string;
}) {
  const t = getTransporter();
  if (!t) {
    console.log(`[mailer] SMTP non configurato, email saltata: ${opts.subject} -> ${opts.to}`);
    return;
  }

  try {
    await t.sendMail({
      from: process.env.SMTP_FROM ?? "Gestione Ore <no-reply@example.com>",
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
    });
  } catch (err) {
    console.error("[mailer] Invio email fallito:", err);
  }
}

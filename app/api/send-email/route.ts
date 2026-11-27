import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

type BookingPayload = {
  name?: string;
  email?: string;
  phone?: string;
  date?: string;
  time?: string;
  people?: string;
  occasion?: string;
  subject?: string;
  message?: string;
};

function clean(value: unknown, maxLength = 2000) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : undefined;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function POST(req: NextRequest) {
  let payload: BookingPayload;

  try {
    payload = (await req.json()) as BookingPayload;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const name = clean(payload.name, 120);
  const email = clean(payload.email, 200);

  // `message` is optional for table reservations, so only identity is required.
  if (!name || !email) {
    return NextResponse.json(
      { error: "Name and email are required" },
      { status: 400 },
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please provide a valid email address" },
      { status: 400 },
    );
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_PASS;
  const receiver = process.env.RECEIVER_EMAIL;

  if (!gmailUser || !gmailPass || !receiver) {
    console.error("Email service is not configured.");
    return NextResponse.json(
      {
        error:
          "The reservation service is not configured yet. Please call us on +91 9080 226 632.",
      },
      { status: 503 },
    );
  }

  const details = [
    ["Name", name],
    ["Email", email],
    ["Phone", clean(payload.phone, 60)],
    ["Date", clean(payload.date, 40)],
    ["Time", clean(payload.time, 20)],
    ["Guests", clean(payload.people, 20)],
    ["Occasion", clean(payload.occasion, 120)],
    ["Message", clean(payload.message, 4000)],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  const subject = (clean(payload.subject, 200) ?? `New enquiry from ${name}`)
    .replace(/[\r\n]+/g, " ")
    .slice(0, 200);

  const text = details.map(([label, value]) => `${label}: ${value}`).join("\n");
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#1a1713;max-width:560px;margin:0 auto">
      <p style="font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#C59135;margin:0 0 8px">The SkyView Rooftop</p>
      <h1 style="font-size:22px;margin:0 0 20px">New website enquiry</h1>
      <table style="width:100%;border-collapse:collapse">
        ${details
          .map(
            ([label, value]) =>
              `<tr><td style="padding:8px 12px 8px 0;color:#6c6356;vertical-align:top;white-space:nowrap">${escapeHtml(
                label,
              )}</td><td style="padding:8px 0;border-bottom:1px solid #e7e0d4">${escapeHtml(
                value,
              ).replaceAll("\n", "<br />")}</td></tr>`,
          )
          .join("")}
      </table>
      <p style="margin-top:24px;font-size:12px;color:#6c6356">Sent from skyviewrestaurant.com</p>
    </div>
  `;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
  });

  try {
    await transporter.sendMail({
      from: `"SkyView Website" <${gmailUser}>`,
      to: receiver,
      replyTo: email,
      subject,
      text,
      html,
    });
    return NextResponse.json(
      { message: "Email sent successfully" },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error sending email:", error);
    return NextResponse.json(
      { error: "Failed to send email. Please try again later." },
      { status: 500 },
    );
  }
}

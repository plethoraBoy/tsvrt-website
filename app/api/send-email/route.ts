import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

type BookingPayload = {
  name?: string;
  email?: string;
  phone?: string;
  date?: string;
  time?: string;
  people?: string;
  subject?: string;
  message?: string;
};

export async function POST(req: NextRequest) {
  let data: BookingPayload;

  try {
    data = (await req.json()) as BookingPayload;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // `message` is optional for table reservations, so only identity is required.
  if (!data.name || !data.email) {
    return NextResponse.json(
      { error: "Name and email are required" },
      { status: 400 },
    );
  }

  const details = [
    ["Name", data.name],
    ["Email", data.email],
    ["Phone", data.phone],
    ["Date", data.date],
    ["Time", data.time],
    ["Guests", data.people],
    ["Message", data.message],
  ].filter(([, value]) => Boolean(value));

  const transporter = nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASS,
    },
  });

  const mailOptions = {
    from: process.env.GMAIL_USER,
    to: process.env.RECEIVER_EMAIL,
    subject: data.subject || `New enquiry from ${data.name}`,
    text: details.map(([label, value]) => `${label}: ${value}`).join("\n"),
  };

  try {
    await transporter.verify();
    await transporter.sendMail(mailOptions);
    return NextResponse.json({ message: "Email sent successfully" }, { status: 200 });
  } catch (error) {
    console.error("Error sending email:", error);
    return NextResponse.json(
      { error: "Failed to send email. Please try again later." },
      { status: 500 },
    );
  }
}

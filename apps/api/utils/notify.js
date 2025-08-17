// apps/api/utils/notify.js
import nodemailer from "nodemailer";
import twilio from "twilio";
import dotenv from "dotenv";
dotenv.config();

console.log("EMAIL_USER:", process.env.EMAIL_USER);
console.log("EMAIL_PASS exists:", !!process.env.EMAIL_PASS);

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER, 
    pass: process.env.EMAIL_PASS, 
  },
});

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

export async function sendEmail(to, subject, html) {
  try {
    const info = await transporter.sendMail({
      from: `"Uptime Monitor" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log("✅ Email sent:", info.messageId);
  } catch (err) {
    console.error("❌ Email failed:", err);
  }
}

export async function sendSms(to, message) {
  try {
    const response = await client.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to,
    });
    console.log("✅ SMS sent:", response.sid);
  } catch (err) {
    console.error("❌ SMS failed:", err);
  }
}

export async function makeCall(to, message) {
  try {
    const response = await client.calls.create({
      twiml: `<Response><Say>${message}</Say></Response>`,
      to,
      from: twilioPhoneNumber,
    });
    console.log("✅ Call initiated:", response.sid);
  } catch (err) {
    console.error("❌ Call failed:", err);
  }
}

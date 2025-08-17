import express from "express";
import { sendEmail, sendSms, makeCall } from "../utils/notify.js";
import { clerkClient } from "@clerk/clerk-sdk-node";
import { authMiddleware } from "../middleware.js";

const router = express.Router();
const lastNotified = new Map(); 

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { url } = req.body;
    console.log(`Received notification request for URL: ${url}`);
    if (!url) {
      return res.status(400).json({ message: "URL is required" });
    }

  const now = Date.now();

  if (lastNotified.has(url) && now - lastNotified.get(url) < 5 * 60 * 1000) {
    return res.json({ message: "Notification already sent recently" });
  }

  lastNotified.set(url, now);

    const usersResponse = await clerkClient.users.getUserList();
    console.log("response",usersResponse)
    const users = usersResponse.data || [];
    console.log("users",users)

    const adminUser = users.find((u) => u.privateMetadata?.role === "admin");
    console.log("admin",adminUser)

    if (!adminUser) {
      return res.status(404).json({ message: "Admin user not found in Clerk" });
    }

    const email = adminUser.emailAddresses?.[0]?.emailAddress;
    console.log("email",email);
    const phone =
      adminUser.phoneNumbers?.[0]?.phoneNumber ||
      adminUser.privateMetadata?.phone ||
      null;
    console.log("phone", phone)

    if (email) {
      await sendEmail(
        email,
        `⚠️ Website Down Alert`,
        `<h2>Website Down</h2><p>The website <b>${url}</b> has been down for more than 2 minutes. Please check immediately.</p>`
      );
    }

    if (phone) {
      await sendSms(phone, `🚨 Website Down: ${url} is unreachable for 2+ minutes!`);
      await makeCall(phone, `Alert! Website ${url} is down. Please check immediately.`);
    }

    res.json({ message: "Notification sent successfully!" });
  } catch (err) {
    console.error("❌ Notification error:", err);
    res.status(500).json({ error: "Failed to send notifications" });
  }
});

export default router;

import express from "express";
import PopupEmail from "../models/popupEmailModel.js";
import transporter from "../config/nodemailer.js";

const emailRouter = express.Router();

emailRouter.post("/", async (req, res) => {
  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const senderEmail = process.env.SENDER_EMAIL || process.env.SMTP_USER;
    if (!senderEmail) {
      throw new Error("SENDER_EMAIL is not configured");
    }

    // Check if the email already exists in DB
    await PopupEmail.updateOne(
      { email },
      { $setOnInsert: { email, subscribe: true, createdAt: new Date() } },
      { upsert: true },
    );

    // Define mail options
    const mailOptions = {
      from: `"Jewel Himalayan Products" <${senderEmail}>`,
      to: email,
      subject: "A little thank-you: your JHP discount code",
      html: `
        <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
          A thank-you from Jewel Himalayan Products. Your coupon code is JHPFAMILY.
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f2f7f7;margin:0;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #dce8e8;border-radius:12px;overflow:hidden;">
                <tr>
                  <td style="height:6px;background-color:#f4b740;font-size:0;line-height:0;">&nbsp;</td>
                </tr>
                <tr>
                  <td style="padding:32px 36px 12px;text-align:center;">
                    <p style="margin:0;color:#0e7490;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">Jewel Himalayan Products</p>
                    <h1 style="margin:18px 0 10px;color:#18343b;font-size:28px;line-height:1.3;">A little something for you</h1>
                    <p style="margin:0;color:#52666b;font-size:16px;line-height:1.7;">Thanks for being part of our community. Use this coupon on your next order as our way of saying thank you.</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 36px 8px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fff8e8;border:1px dashed #e2a722;border-radius:10px;">
                      <tr>
                        <td align="center" style="padding:22px 16px;">
                          <p style="margin:0 0 8px;color:#52666b;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;">Your discount code</p>
                          <p style="margin:0;color:#18343b;font-size:30px;font-weight:bold;letter-spacing:4px;line-height:1.3;">JHPFAMILY</p>
                          <p style="margin:10px 0 0;color:#52666b;font-size:13px;line-height:1.5;">Enter this code at checkout on your next order.</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:20px 36px 32px;">
                    <a href="https://jewelhimalayanproducts.com" style="display:inline-block;background-color:#0e7490;border:1px solid #0e7490;border-radius:6px;color:#ffffff;font-size:15px;font-weight:bold;line-height:1;text-decoration:none;padding:15px 26px;">Shop and use your code</a>
                    <p style="margin:22px 0 0;color:#718287;font-size:13px;line-height:1.6;">We look forward to welcoming you back.</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;background-color:#f7fafa;border-top:1px solid #e5eeee;text-align:center;">
                    <p style="margin:0;color:#718287;font-size:12px;line-height:1.6;">Jewel Himalayan Products</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `,
      text: `Thanks for being part of the Jewel Himalayan Products community.\n\nUse your discount code JHPFAMILY at checkout on your next order.\n\nShop: https://jewelhimalayanproducts.com`,
    };

    // Send the email
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent: ", info.messageId);

    res.status(200).json({ message: "Email saved and coupon sent." });
  } catch (err) {
    console.error("Error submitting email:", err);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
});

export default emailRouter;

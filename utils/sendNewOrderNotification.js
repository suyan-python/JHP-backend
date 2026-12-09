import { firebaseMessaging } from "../config/firebaseAdmin.js";
import AdminDeviceToken from "../models/AdminDeviceToken.js";

export const sendNewOrderNotification = async (order) => {
  try {
    const devices = await AdminDeviceToken.find({
      isActive: true,
    });

    if (!devices.length) {
      console.log("No active admin devices registered.");
      return;
    }

    const tokens = devices.map((device) => device.token);

    const message = {
      tokens,
      notification: {
        title: "New Order Received! 🛍️",
        body: `A new order has been placed. Order #${String(order._id).slice(-6)}.`,
      },
      data: {
        type: "NEW_ORDER",
        orderId: String(order._id),
      },
      android: {
        priority: "high",
        notification: {
          channelId: "default",
          sound: "default",
        },
      },
    };

    const response = await firebaseMessaging.sendEachForMulticast(message);

    console.log(
      `Push notifications sent: ${response.successCount}, failed: ${response.failureCount}`,
    );

    // Remove tokens that Firebase confirms are no longer valid.
    const invalidTokens = response.responses
      .map((result, index) => {
        const code = result.error?.code;

        if (
          code === "messaging/invalid-registration-token" ||
          code === "messaging/registration-token-not-registered"
        ) {
          return tokens[index];
        }

        return null;
      })
      .filter(Boolean);

    if (invalidTokens.length) {
      await AdminDeviceToken.deleteMany({
        token: { $in: invalidTokens },
      });
    }
  } catch (error) {
    console.error("New order notification failed:", error);
  }
};

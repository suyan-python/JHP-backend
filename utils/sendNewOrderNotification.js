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

    const customerName = [order.firstName, order.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();

    const items = (order.items || []).map((item) => ({
      name: item.name || "Unnamed product",
      quantity: Number(item.quantity) || 1,
      grind:
        item.grindOption || item.selectedGrind || item.grind || "Not specified",
      price: Number(item.price) || 0,
    }));

    const total = Number(order.discountedTotal ?? order.total ?? 0);

    const message = {
      tokens,

      // Data-only message: Android will not automatically
      // display the old system notification.
      data: {
        type: "NEW_ORDER",
        orderId: String(order._id),
        customerName: customerName || "New customer",
        items: JSON.stringify(items),
        total: String(total),
      },

      android: {
        priority: "high",
      },
    };

    const response = await firebaseMessaging.sendEachForMulticast(message);

    console.log(
      `New order push sent: ${response.successCount}, failed: ${response.failureCount}`,
    );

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

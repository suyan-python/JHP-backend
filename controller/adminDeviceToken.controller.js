import AdminDeviceToken from "../models/AdminDeviceToken.js";
import { firebaseMessaging } from "../config/firebaseAdmin.js";

// Register or update an admin device's FCM token
export const registerAdminDeviceToken = async (req, res) => {
  try {
    const { token, platform, deviceName } = req.body;

    if (!token || !platform) {
      return res.status(400).json({
        message: "FCM token and platform are required.",
      });
    }

    if (!["android", "ios"].includes(platform)) {
      return res.status(400).json({
        message: "Platform must be android or ios.",
      });
    }

    await AdminDeviceToken.findOneAndUpdate(
      { token },
      {
        token,
        platform,
        deviceName: deviceName || "JHP Admin",
        isActive: true,
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      },
    );

    return res.status(200).json({
      message: "Device registered for push notifications.",
    });
  } catch (error) {
    console.error("Device token registration error:", error);

    return res.status(500).json({
      message: "Failed to register device.",
    });
  }
};

// Send a test push notification to registered admin devices
export const sendTestNotification = async (req, res) => {
  try {
    const devices = await AdminDeviceToken.find({
      isActive: true,
    });

    if (!devices.length) {
      return res.status(404).json({
        message: "No registered admin devices found.",
      });
    }

    const tokens = devices.map((device) => device.token);

    const result = await firebaseMessaging.sendEachForMulticast({
      tokens,
      notification: {
        title: "JHP Admin Test",
        body: "Your push notifications are working successfully!",
      },
      data: {
        type: "TEST_NOTIFICATION",
      },
      android: {
        priority: "high",
        notification: {
          channelId: "default",
          sound: "default",
        },
      },
    });

    return res.status(200).json({
      message: "Test notification sent.",
      successCount: result.successCount,
      failureCount: result.failureCount,
    });
  } catch (error) {
    console.error("Test notification error:", error);

    return res.status(500).json({
      message: "Failed to send test notification.",
    });
  }
};

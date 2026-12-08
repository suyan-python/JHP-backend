import AdminDeviceToken from "../models/AdminDeviceToken.js";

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

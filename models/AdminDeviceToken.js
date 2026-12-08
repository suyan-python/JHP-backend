import mongoose from "mongoose";

const adminDeviceTokenSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    platform: {
      type: String,
      enum: ["android", "ios"],
      required: true,
    },
    deviceName: {
      type: String,
      default: "JHP Admin",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const AdminDeviceToken = mongoose.model(
  "AdminDeviceToken",
  adminDeviceTokenSchema,
);

export default AdminDeviceToken;

import Order from "../models/Order.js";
import { sendNewOrderNotification } from "../utils/sendNewOrderNotification.js";
import { sendOrderConfirmationEmail } from "../utils/sendOrderConfirmationEmail.js";

const parseNumber = (value) => {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
};

const normalizeSelectedSize = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (typeof value === "string") {
    const match = value.match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : 0;
  }

  return 0;
};

export const placeOrder = async (req, res) => {
  try {
    const orderData = req.body || {};
    const sanitizedItems = Array.isArray(orderData.items)
      ? orderData.items.map((item) => {
          const selectedGrind =
            item?.selectedGrind ||
            item?.grindOption ||
            item?.grind ||
            (Array.isArray(item?.grindOptions) && item.grindOptions.length
              ? item.grindOptions[0]
              : "");

          return {
            ...item,
            itemId: parseNumber(item?.itemId),
            quantity: parseNumber(item?.quantity),
            price: parseNumber(item?.price),
            selectedSize: item?.selectedSize ?? item?.size ?? null,
            selectedGrind,
            grindOption: selectedGrind || item?.grindOption || "",
            grind: selectedGrind || item?.grind || "",
            grindOptions: Array.isArray(item?.grindOptions)
              ? item.grindOptions.filter(Boolean)
              : selectedGrind
                ? [selectedGrind]
                : [],
          };
        })
      : [];

    const sanitizedOrderData = {
      ...orderData,
      items: sanitizedItems,
      total: parseNumber(orderData.total),
      discountedTotal:
        orderData.discountedTotal === undefined ||
        orderData.discountedTotal === null
          ? undefined
          : parseNumber(orderData.discountedTotal),
      shipping: parseNumber(orderData.shipping),
    };

    const newOrder = new Order(sanitizedOrderData);
    await newOrder.save();

    // Send push notification to registered admin devices
    sendNewOrderNotification(newOrder).catch((error) => {
      console.error("Failed to trigger new order notification:", error);
    });

    let confirmationEmailSent = false;
    if (newOrder.email) {
      try {
        await sendOrderConfirmationEmail(newOrder);
        confirmationEmailSent = true;
      } catch (emailError) {
        console.error("Failed to send order confirmation email:", emailError);
      }
    } else {
      console.warn(`Order ${newOrder._id} has no customer email address`);
    }

    res.status(201).json({
      message: "Order placed successfully.",
      confirmationEmailSent,
    });
  } catch (error) {
    console.error("Order placement failed:", error);
    res.status(500).json({
      error: "Failed to place order.",
      details: error?.message || "Unknown error",
    });
  }
};

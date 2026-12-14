import transporter from "../config/nodemailer.js";

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const formatMoney = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? `NRs. ${amount.toFixed(2)}` : "NRs. 0.00";
};

const formatItemDetails = (item) => {
  const details = [];
  const size = item.selectedSize ?? item.size;
  const grind = item.selectedGrind || item.grindOption || item.grind;

  if (size !== undefined && size !== null && size !== "") {
    details.push(`${size}${typeof size === "number" ? "g" : ""}`);
  }
  if (grind) details.push(`Grind: ${grind}`);

  return details.join(" | ");
};

export const sendOrderConfirmationEmail = async (
  order,
  { paymentConfirmed = false } = {},
) => {
  const recipient =
    typeof order.email === "string" ? order.email.trim().toLowerCase() : "";

  if (!recipient) {
    throw new Error("Order has no customer email address");
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const itemSubtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0,
  );
  const providedSubtotal = Number(order.total);
  const subtotal =
    Number.isFinite(providedSubtotal) && providedSubtotal > 0
      ? providedSubtotal
      : itemSubtotal;
  const discountedSubtotal =
    order.discountedTotal !== undefined && order.discountedTotal !== null
      ? Number(order.discountedTotal)
      : subtotal;
  const discount = Math.max(0, subtotal - discountedSubtotal);
  const shipping = Number(order.shipping || 0);
  const total = discountedSubtotal + shipping;
  const orderNumber =
    order.orderId ||
    (order._id ? String(order._id).slice(-10).toUpperCase() : "N/A");
  const customerName = [order.firstName, order.lastName]
    .filter(Boolean)
    .join(" ");

  const itemRows = items
    .map((item) => {
      const quantity = Number(item.quantity || 0);
      const lineTotal = Number(item.price || 0) * quantity;
      const details = formatItemDetails(item);
      const detailHtml = details
        ? `<div style="margin-top:4px;color:#64777c;font-size:12px;">${escapeHtml(details)}</div>`
        : "";

      return `
        <tr>
          <td style="padding:12px 8px;border-bottom:1px solid #e6eeee;color:#18343b;font-size:14px;">
            ${escapeHtml(item.name)}${detailHtml}
          </td>
          <td align="center" style="padding:12px 8px;border-bottom:1px solid #e6eeee;color:#52666b;font-size:14px;">${escapeHtml(quantity)}</td>
          <td align="right" style="padding:12px 8px;border-bottom:1px solid #e6eeee;color:#18343b;font-size:14px;white-space:nowrap;">${formatMoney(lineTotal)}</td>
        </tr>`;
    })
    .join("");

  const summaryRows = `
    <tr>
      <td style="padding:6px 0;color:#52666b;font-size:14px;">Subtotal</td>
      <td align="right" style="padding:6px 0;color:#18343b;font-size:14px;">${formatMoney(subtotal)}</td>
    </tr>
    ${
      discount > 0
        ? `<tr><td style="padding:6px 0;color:#0e7490;font-size:14px;">Discount</td><td align="right" style="padding:6px 0;color:#0e7490;font-size:14px;">-${formatMoney(discount)}</td></tr>`
        : ""
    }
    <tr>
      <td style="padding:6px 0;color:#52666b;font-size:14px;">Shipping</td>
      <td align="right" style="padding:6px 0;color:#18343b;font-size:14px;">${formatMoney(shipping)}</td>
    </tr>
    <tr>
      <td style="padding:12px 0 0;border-top:1px solid #dce8e8;color:#18343b;font-size:16px;font-weight:bold;">Total</td>
      <td align="right" style="padding:12px 0 0;border-top:1px solid #dce8e8;color:#18343b;font-size:16px;font-weight:bold;">${formatMoney(total)}</td>
    </tr>`;

  const location = order.location?.address || "";
  const deliveryTime = order.deliveryTime || "";
  const paymentMethod = order.paymentMethod || "Not specified";
  const statusText = paymentConfirmed ? "Payment confirmed" : "Order received";
  const customerDetails = [
    customerName &&
      `<div><strong>Name:</strong> ${escapeHtml(customerName)}</div>`,
    order.phone &&
      `<div><strong>Phone:</strong> ${escapeHtml(order.phone)}</div>`,
    location &&
      `<div><strong>Delivery address:</strong> ${escapeHtml(location)}</div>`,
    deliveryTime &&
      `<div><strong>Preferred delivery:</strong> ${escapeHtml(deliveryTime)}</div>`,
  ]
    .filter(Boolean)
    .join("");

  const textItems = items
    .map((item) => {
      const details = formatItemDetails(item);
      return `- ${item.name} x ${item.quantity}${details ? ` (${details})` : ""}: ${formatMoney(Number(item.price || 0) * Number(item.quantity || 0))}`;
    })
    .join("\n");
  const text = [
    `Hi${customerName ? ` ${customerName}` : ""},`,
    "",
    paymentConfirmed
      ? "Your payment is confirmed. Thank you for your order!"
      : "We received your order. Thank you for shopping with us!",
    `Order: ${orderNumber}`,
    `Status: ${statusText}`,
    `Payment method: ${paymentMethod}`,
    "",
    "Order details:",
    textItems || "No item details available.",
    "",
    `Subtotal: ${formatMoney(subtotal)}`,
    ...(discount > 0 ? [`Discount: -${formatMoney(discount)}`] : []),
    `Shipping: ${formatMoney(shipping)}`,
    `Total: ${formatMoney(total)}`,
    ...(location ? [`Delivery address: ${location}`] : []),
    ...(deliveryTime ? [`Preferred delivery: ${deliveryTime}`] : []),
    "",
    "Jewel Himalayan Products",
    "https://jewelhimalayanproducts.com",
  ].join("\n");

  const senderEmail = process.env.SENDER_EMAIL || process.env.SMTP_USER;
  if (!senderEmail) {
    throw new Error("SENDER_EMAIL is not configured");
  }

  return transporter.sendMail({
    from: `"Jewel Himalayan Products" <${senderEmail}>`,
    to: recipient,
    subject: `${paymentConfirmed ? "Payment confirmed" : "Order received"} - Order ${orderNumber}`,
    text,
    html: `
      <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
        ${paymentConfirmed ? "Your payment is confirmed." : "We received your order."} Order ${escapeHtml(orderNumber)} details inside.
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f2f7f7;margin:0;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px;background-color:#ffffff;border:1px solid #dce8e8;border-radius:12px;overflow:hidden;">
              <tr><td style="height:6px;background-color:#f4b740;font-size:0;line-height:0;">&nbsp;</td></tr>
              <tr>
                <td style="padding:30px 32px 18px;">
                  <p style="margin:0;color:#0e7490;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">Jewel Himalayan Products</p>
                  <h1 style="margin:16px 0 8px;color:#18343b;font-size:26px;line-height:1.3;">${paymentConfirmed ? "Payment confirmed" : "Thank you for your order"}</h1>
                  <p style="margin:0;color:#52666b;font-size:15px;line-height:1.6;">${paymentConfirmed ? "Your payment is confirmed and your order is being prepared." : "We have received your order. Here is a summary for your records."}</p>
                  <p style="margin:14px 0 0;color:#18343b;font-size:14px;"><strong>Order number:</strong> ${escapeHtml(orderNumber)}</p>
                </td>
              </tr>
              <tr>
                <td style="padding:0 32px 18px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eaf7f8;border-radius:8px;">
                    <tr><td style="padding:12px 14px;color:#155e75;font-size:14px;"><strong>${escapeHtml(statusText)}</strong> &nbsp;|&nbsp; ${escapeHtml(paymentMethod)}</td></tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td style="padding:0 32px;">
                  <h2 style="margin:4px 0 8px;color:#18343b;font-size:17px;">Order details</h2>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    <thead><tr>
                      <th align="left" style="padding:8px;color:#64777c;font-size:11px;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #dce8e8;">Item</th>
                      <th align="center" style="padding:8px;color:#64777c;font-size:11px;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #dce8e8;">Qty</th>
                      <th align="right" style="padding:8px;color:#64777c;font-size:11px;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #dce8e8;">Amount</th>
                    </tr></thead>
                    <tbody>${itemRows || '<tr><td colspan="3" style="padding:12px 8px;color:#64777c;font-size:14px;">No item details available.</td></tr>'}</tbody>
                  </table>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;">
                    ${summaryRows}
                  </table>
                </td>
              </tr>
              ${
                customerDetails
                  ? `<tr><td style="padding:24px 32px 30px;"><h2 style="margin:0 0 10px;color:#18343b;font-size:17px;">Delivery details</h2><div style="color:#52666b;font-size:14px;line-height:1.8;">${customerDetails}</div></td></tr>`
                  : '<tr><td style="height:24px;font-size:0;line-height:0;">&nbsp;</td></tr>'
              }
              <tr>
                <td align="center" style="padding:18px 24px;background-color:#f7fafa;border-top:1px solid #e5eeee;">
                  <a href="https://jewelhimalayanproducts.com" style="display:inline-block;background-color:#0e7490;border:1px solid #0e7490;border-radius:6px;color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;padding:13px 22px;">Visit our store</a>
                  <p style="margin:14px 0 0;color:#718287;font-size:12px;">Jewel Himalayan Products</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>`,
  });
};

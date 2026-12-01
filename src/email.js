
import emailjs from "@emailjs/browser";

export const sendOrderEmail = async (orderDetails) => {
  const templateParams = {
    to_email: orderDetails.email,
    customer_name: orderDetails.customerName,
    order_number: orderDetails.orderNumber,

    order_items: orderDetails.items
      .map(
        (item) =>
          `${item.name || item.title} x ${item.quantity} - Rs. ${
            (item.price * item.quantity).toLocaleString()
          }`
      )
      .join("\n"),

    order_total: orderDetails.total.toLocaleString(),
    payment_method: orderDetails.paymentMethod,
    shipping_address: [
      orderDetails.shippingAddress.street,
      orderDetails.shippingAddress.city,
      orderDetails.shippingAddress.postalCode,
      orderDetails.shippingAddress.country
    ].join(", ")
  };

  return emailjs.send(
    "service_gndfkud",
    "template_3ts50xh",
    templateParams,
    {
      publicKey: "Ga5UYja8kxCqfSGxy"
    }
  );
};

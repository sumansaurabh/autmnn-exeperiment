import paypal from "@paypal/checkout-server-sdk";
import { encryptData } from "@/utils/encryptUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import RecaseError from "@/utils/errorUtils.js";
import { AppEnv } from "@autumn/shared";

export const checkPaypalKeyValid = async (clientId: string, clientSecret: string, isTest: boolean) => {
  try {
    const environment = isTest
      ? new paypal.core.SandboxEnvironment(clientId, clientSecret)
      : new paypal.core.LiveEnvironment(clientId, clientSecret);

    const client = new paypal.core.PayPalHttpClient(environment);

    // Verify the API key by making a simple request to get orders
    const request = new paypal.orders.OrdersGetRequest("test-order-id");
    await client.execute(request);
    return true;
  } catch (error: any) {
    // Even if it fails with order not found, it means credentials are valid
    if (error.statusCode === 404 || error.statusCode === 422) {
      return true;
    }
    console.error("PayPal key validation error:", error);
    throw new RecaseError({
      message: "Invalid PayPal API credentials",
      code: ErrCode.InvalidRequest,
      statusCode: 400,
      data: error,
    });
  }
};

export const createPaypalWebhook = async (
  clientId: string,
  clientSecret: string,
  isTest: boolean,
  orgId: string,
  env: AppEnv
) => {
  try {
    const environment = isTest
      ? new paypal.core.SandboxEnvironment(clientId, clientSecret)
      : new paypal.core.LiveEnvironment(clientId, clientSecret);

    const client = new paypal.core.PayPalHttpClient(environment);

    // PayPal webhook endpoint URL
    const webhookUrl = `${process.env.WEBHOOK_URL}/paypal/${orgId}/${env}`;

    // Create webhook
    const request = new paypal.notifications.WebhooksCreateRequest();
    request.requestBody({
      url: webhookUrl,
      event_types: [
        { name: "PAYMENT.CAPTURE.COMPLETED" },
        { name: "PAYMENT.CAPTURE.DENIED" },
        { name: "PAYMENT.CAPTURE.PENDING" },
        { name: "PAYMENT.CAPTURE.REFUNDED" },
        { name: "PAYMENT.CAPTURE.REVERSED" },
        { name: "CHECKOUT.ORDER.APPROVED" },
        { name: "CHECKOUT.ORDER.COMPLETED" },
        { name: "BILLING.SUBSCRIPTION.ACTIVATED" },
        { name: "BILLING.SUBSCRIPTION.CANCELLED" },
        { name: "BILLING.SUBSCRIPTION.SUSPENDED" },
        { name: "BILLING.SUBSCRIPTION.RE-ACTIVATED" },
        { name: "BILLING.SUBSCRIPTION.EXPIRED" },
        { name: "BILLING.SUBSCRIPTION.PAYMENT.FAILED" },
      ],
    });

    const response = await client.execute(request);
    return response.result;
  } catch (error: any) {
    console.error("Error creating PayPal webhook:", error);
    throw new RecaseError({
      message: "Failed to create PayPal webhook",
      code: ErrCode.InvalidRequest,
      statusCode: 500,
      data: error,
    });
  }
};
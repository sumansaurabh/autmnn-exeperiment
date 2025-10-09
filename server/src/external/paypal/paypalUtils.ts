import paypal from "@paypal/checkout-server-sdk";
import { decryptData } from "@/utils/encryptUtils.js";
import { AppEnv } from "@autumn/shared";

export class PaypalService {
  static getPaypalClient(org: any, env: AppEnv) {
    const isTest = env === AppEnv.Sandbox;

    const clientId = isTest
      ? decryptData(org.paypal_config?.test_client_id)
      : decryptData(org.paypal_config?.live_client_id);

    const clientSecret = isTest
      ? decryptData(org.paypal_config?.test_client_secret)
      : decryptData(org.paypal_config?.live_client_secret);

    const environment = isTest
      ? new paypal.core.SandboxEnvironment(clientId, clientSecret)
      : new paypal.core.LiveEnvironment(clientId, clientSecret);

    return new paypal.core.PayPalHttpClient(environment);
  }

  static async createOrder(org: any, env: AppEnv, orderData: any) {
    const client = this.getPaypalClient(org, env);
    const request = new paypal.orders.OrdersCreateRequest();
    request.requestBody(orderData);
    return await client.execute(request);
  }

  static async captureOrder(org: any, env: AppEnv, orderId: string) {
    const client = this.getPaypalClient(org, env);
    const request = new paypal.orders.OrdersCaptureRequest(orderId);
    request.requestBody({});
    return await client.execute(request);
  }

  static async getOrder(org: any, env: AppEnv, orderId: string) {
    const client = this.getPaypalClient(org, env);
    const request = new paypal.orders.OrdersGetRequest(orderId);
    return await client.execute(request);
  }

  static async createSubscription(org: any, env: AppEnv, subscriptionData: any) {
    const client = this.getPaypalClient(org, env);
    const request = new paypal.billing.SubscriptionsCreateRequest();
    request.requestBody(subscriptionData);
    return await client.execute(request);
  }

  static async getSubscription(org: any, env: AppEnv, subscriptionId: string) {
    const client = this.getPaypalClient(org, env);
    const request = new paypal.billing.SubscriptionsGetRequest(subscriptionId);
    return await client.execute(request);
  }

  static async cancelSubscription(org: any, env: AppEnv, subscriptionId: string, reason: string) {
    const client = this.getPaypalClient(org, env);
    const request = new paypal.billing.SubscriptionsCancelRequest(subscriptionId);
    request.requestBody({ reason });
    return await client.execute(request);
  }

  static async suspendSubscription(org: any, env: AppEnv, subscriptionId: string, reason: string) {
    const client = this.getPaypalClient(org, env);
    const request = new paypal.billing.SubscriptionsSuspendRequest(subscriptionId);
    request.requestBody({ reason });
    return await client.execute(request);
  }

  static async activateSubscription(org: any, env: AppEnv, subscriptionId: string, reason: string) {
    const client = this.getPaypalClient(org, env);
    const request = new paypal.billing.SubscriptionsActivateRequest(subscriptionId);
    request.requestBody({ reason });
    return await client.execute(request);
  }
}
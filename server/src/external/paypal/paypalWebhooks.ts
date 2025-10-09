import express, { Router } from "express";
import crypto from "crypto";
import { routeHandler } from "@/utils/routerUtils.js";
import RecaseError from "@/utils/errorUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import { decryptData } from "@/utils/encryptUtils.js";

export const paypalWebhookRouter: Router = express.Router();

// Webhook endpoint for PayPal
paypalWebhookRouter.post("/:orgId/:env", async (req: any, res: any) => {
  routeHandler({
    req,
    res,
    action: "paypal webhook",
    handler: async (req: any, res: any) => {
      const { orgId, env } = req.params;
      const signature = req.headers["paypal-transmission-signature"];
      const certUrl = req.headers["paypal-cert-url"];
      const transmissionId = req.headers["paypal-transmission-id"];
      const transmissionTime = req.headers["paypal-transmission-time"];
      const body = req.body;

      if (!signature || !certUrl || !transmissionId || !transmissionTime) {
        throw new RecaseError({
          message: "Missing PayPal webhook headers",
          code: ErrCode.InvalidRequest,
          statusCode: 400,
        });
      }

      // Get organization
      const org = await req.db.organization.findFirst({
        where: { id: orgId },
      });

      if (!org) {
        throw new RecaseError({
          message: "Organization not found",
          code: ErrCode.InvalidRequest,
          statusCode: 404,
        });
      }

      // Get webhook secret based on environment
      let webhookId: string;
      try {
        if (env === "sandbox") {
          webhookId = decryptData(org.paypal_config?.test_webhook_id);
        } else {
          webhookId = decryptData(org.paypal_config?.live_webhook_id);
        }
      } catch (error) {
        throw new RecaseError({
          message: "Webhook ID not configured",
          code: ErrCode.InvalidRequest,
          statusCode: 400,
        });
      }

      // Verify signature
      const expectedSignature = crypto
        .createHmac("sha256", webhookId)
        .update(transmissionId + "|" + transmissionTime + "|" + JSON.stringify(body))
        .digest("hex");

      if (signature !== expectedSignature) {
        throw new RecaseError({
          message: "Invalid webhook signature",
          code: ErrCode.InvalidRequest,
          statusCode: 401,
        });
      }

      // Process webhook event
      const eventType = body.event_type;
      const resource = body.resource;

      req.logger.info(`Received PayPal webhook: ${eventType} for org ${orgId}`);

      switch (eventType) {
        case "PAYMENT.CAPTURE.COMPLETED":
          await handlePaymentCaptureCompleted(resource, org, req);
          break;
        case "PAYMENT.CAPTURE.DENIED":
          await handlePaymentCaptureDenied(resource, org, req);
          break;
        case "CHECKOUT.ORDER.APPROVED":
          await handleOrderApproved(resource, org, req);
          break;
        case "CHECKOUT.ORDER.COMPLETED":
          await handleOrderCompleted(resource, org, req);
          break;
        case "BILLING.SUBSCRIPTION.ACTIVATED":
          await handleSubscriptionActivated(resource, org, req);
          break;
        case "BILLING.SUBSCRIPTION.CANCELLED":
          await handleSubscriptionCancelled(resource, org, req);
          break;
        case "BILLING.SUBSCRIPTION.SUSPENDED":
          await handleSubscriptionSuspended(resource, org, req);
          break;
        case "BILLING.SUBSCRIPTION.RE-ACTIVATED":
          await handleSubscriptionReactivated(resource, org, req);
          break;
        default:
          req.logger.info(`Unhandled PayPal webhook event: ${eventType}`);
      }

      res.status(200).json({ success: true });
    },
  });
});

// Webhook handlers
const handlePaymentCaptureCompleted = async (resource: any, org: any, req: any) => {
  // Handle payment capture completed logic
  req.logger.info(`Payment capture completed: ${resource.id}`);
};

const handlePaymentCaptureDenied = async (resource: any, org: any, req: any) => {
  // Handle payment capture denied logic
  req.logger.info(`Payment capture denied: ${resource.id}`);
};

const handleOrderApproved = async (resource: any, org: any, req: any) => {
  // Handle order approved logic
  req.logger.info(`Order approved: ${resource.id}`);
};

const handleOrderCompleted = async (resource: any, org: any, req: any) => {
  // Handle order completed logic
  req.logger.info(`Order completed: ${resource.id}`);
};

const handleSubscriptionActivated = async (resource: any, org: any, req: any) => {
  // Handle subscription activated logic
  req.logger.info(`Subscription activated: ${resource.id}`);
};

const handleSubscriptionCancelled = async (resource: any, org: any, req: any) => {
  // Handle subscription cancelled logic
  req.logger.info(`Subscription cancelled: ${resource.id}`);
};

const handleSubscriptionSuspended = async (resource: any, org: any, req: any) => {
  // Handle subscription suspended logic
  req.logger.info(`Subscription suspended: ${resource.id}`);
};

const handleSubscriptionReactivated = async (resource: any, org: any, req: any) => {
  // Handle subscription reactivated logic
  req.logger.info(`Subscription reactivated: ${resource.id}`);
};
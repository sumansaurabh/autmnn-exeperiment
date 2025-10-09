import express, { Router } from "express";
import crypto from "crypto";
import { routeHandler } from "@/utils/routerUtils.js";
import RecaseError from "@/utils/errorUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import { decryptData } from "@/utils/encryptUtils.js";

export const cashfreeWebhookRouter: Router = express.Router();

// Webhook endpoint for Cashfree
cashfreeWebhookRouter.post("/:orgId/:env", async (req: any, res: any) => {
	routeHandler({
		req,
		res,
		action: "cashfree webhook",
		handler: async (req: any, res: any) => {
			const { orgId, env } = req.params;
			const signature = req.headers["x-webhook-signature"];
			const body = req.body;

			if (!signature) {
				throw new RecaseError({
					message: "Missing Cashfree signature",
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
			let webhookSecret: string;
			try {
				if (env === "sandbox") {
					webhookSecret = decryptData(org.cashfree_config?.test_webhook_secret);
				} else {
					webhookSecret = decryptData(org.cashfree_config?.live_webhook_secret);
				}
				if (!webhookSecret) {
					throw new Error("Webhook secret not configured");
				}
			} catch (error) {
				throw new RecaseError({
					message: "Webhook secret not configured. Please configure webhooks in your Cashfree dashboard and set the CASHFREE_WEBHOOK_SECRET environment variable.",
					code: ErrCode.InvalidRequest,
					statusCode: 400,
				});
			}

			// Verify signature
			const expectedSignature = crypto
				.createHmac("sha256", webhookSecret)
				.update(JSON.stringify(body))
				.digest("hex");

			if (signature !== expectedSignature) {
				throw new RecaseError({
					message: "Invalid webhook signature",
					code: ErrCode.InvalidRequest,
					statusCode: 401,
				});
			}

			// Process webhook event
			const eventType = body.type;
			const payload = body.data;

			req.logger.info(`Received Cashfree webhook: ${eventType} for org ${orgId}`);

			switch (eventType) {
				case "PAYMENT_SUCCESS_WEBHOOK":
					await handlePaymentSuccess(payload, org, req);
					break;
				case "PAYMENT_FAILED_WEBHOOK":
					await handlePaymentFailed(payload, org, req);
					break;
				case "ORDER_STATUS_WEBHOOK":
					await handleOrderStatus(payload, org, req);
					break;
				case "SUBSCRIPTION_STATUS_WEBHOOK":
					await handleSubscriptionStatus(payload, org, req);
					break;
				default:
					req.logger.info(`Unhandled Cashfree webhook event: ${eventType}`);
			}

			res.status(200).json({ success: true });
		},
	});
});

// Webhook handlers
const handlePaymentSuccess = async (payload: any, org: any, req: any) => {
	// Handle payment success logic
	req.logger.info(`Payment success: ${payload.payment?.payment_id}`);
};

const handlePaymentFailed = async (payload: any, org: any, req: any) => {
	// Handle payment failed logic
	req.logger.info(`Payment failed: ${payload.payment?.payment_id}`);
};

const handleOrderStatus = async (payload: any, org: any, req: any) => {
	// Handle order status update logic
	req.logger.info(`Order status update: ${payload.order?.order_id}`);
};

const handleSubscriptionStatus = async (payload: any, org: any, req: any) => {
	// Handle subscription status update logic
	req.logger.info(`Subscription status update: ${payload.subscription?.subscription_id}`);
};
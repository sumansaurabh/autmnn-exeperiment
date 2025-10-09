import express, { Router } from "express";
import crypto from "crypto";
import { routeHandler } from "@/utils/routerUtils.js";
import RecaseError from "@/utils/errorUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import { decryptData } from "@/utils/encryptUtils.js";

export const razorpayWebhookRouter: Router = express.Router();

// Webhook endpoint for Razorpay
razorpayWebhookRouter.post("/:orgId/:env", async (req: any, res: any) => {
	routeHandler({
		req,
		res,
		action: "razorpay webhook",
		handler: async (req: any, res: any) => {
			const { orgId, env } = req.params;
			const signature = req.headers["x-razorpay-signature"];
			const body = req.body;

			if (!signature) {
				throw new RecaseError({
					message: "Missing Razorpay signature",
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
					webhookSecret = decryptData(org.razorpay_config?.test_webhook_secret);
				} else {
					webhookSecret = decryptData(org.razorpay_config?.live_webhook_secret);
				}
			} catch (error) {
				throw new RecaseError({
					message: "Webhook secret not configured",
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
			const eventType = body.event;
			const payload = body.payload;

			req.logger.info(`Received Razorpay webhook: ${eventType} for org ${orgId}`);

			switch (eventType) {
				case "payment.captured":
					await handlePaymentCaptured(payload, org, req);
					break;
				case "payment.failed":
					await handlePaymentFailed(payload, org, req);
					break;
				case "subscription.activated":
					await handleSubscriptionActivated(payload, org, req);
					break;
				case "subscription.charged":
					await handleSubscriptionCharged(payload, org, req);
					break;
				case "subscription.cancelled":
					await handleSubscriptionCancelled(payload, org, req);
					break;
				default:
					req.logger.info(`Unhandled Razorpay webhook event: ${eventType}`);
			}

			res.status(200).json({ success: true });
		},
	});
});

// Webhook handlers
const handlePaymentCaptured = async (payload: any, org: any, req: any) => {
	// Handle payment captured logic
	req.logger.info(`Payment captured: ${payload.payment?.entity?.id}`);
};

const handlePaymentFailed = async (payload: any, org: any, req: any) => {
	// Handle payment failed logic
	req.logger.info(`Payment failed: ${payload.payment?.entity?.id}`);
};

const handleSubscriptionActivated = async (payload: any, org: any, req: any) => {
	// Handle subscription activated logic
	req.logger.info(`Subscription activated: ${payload.subscription?.entity?.id}`);
};

const handleSubscriptionCharged = async (payload: any, org: any, req: any) => {
	// Handle subscription charged logic
	req.logger.info(`Subscription charged: ${payload.subscription?.entity?.id}`);
};

const handleSubscriptionCancelled = async (payload: any, org: any, req: any) => {
	// Handle subscription cancelled logic
	req.logger.info(`Subscription cancelled: ${payload.subscription?.entity?.id}`);
};

import express, { Router } from "express";
import crypto from "crypto";
import chalk from "chalk";
import { OrgService } from "@/internal/orgs/OrgService.js";
import { AppEnv, AuthType, Organization } from "@autumn/shared";
import { handleRequestError } from "@/utils/errorUtils.js";
import { ExtendedRequest } from "@/utils/models/Request.js";
import { decryptData } from "@/utils/encryptUtils.js";

export const razorpayWebhookRouter: Router = express.Router();

const getRazorpayWebhookSecret = (org: Organization, env: AppEnv): string => {
	const secret =
		env === AppEnv.Sandbox
			? org.razorpay_config?.test_webhook_secret
			: org.razorpay_config?.live_webhook_secret;

	if (!secret) {
		throw new Error("Razorpay webhook secret not found");
	}

	return decryptData(secret);
};

const isRazorpayConnected = ({
	org,
	env,
}: {
	org: Organization;
	env: AppEnv;
}): boolean => {
	if (env === AppEnv.Sandbox) {
		return !!(
			org.razorpay_config?.test_api_key && org.razorpay_config?.test_api_secret
		);
	} else {
		return !!(
			org.razorpay_config?.live_api_key && org.razorpay_config?.live_api_secret
		);
	}
};

const verifyRazorpayWebhook = (
	payload: string,
	signature: string,
	secret: string,
): boolean => {
	const expectedSignature = crypto
		.createHmac("sha256", secret)
		.update(payload)
		.digest("hex");

	return expectedSignature === signature;
};

const logRazorpayWebhook = ({
	req,
	event,
}: {
	req: ExtendedRequest;
	event: any;
}) => {
	req.logtail.info(
		`${chalk.blue("RAZORPAY").padEnd(18)} ${event.event.padEnd(30)} ${req.org.slug} | ${event.payload?.payment?.entity?.id || event.payload?.subscription?.entity?.id || ""}`,
	);
};

razorpayWebhookRouter.post(
	"/:orgId/:env",
	express.raw({ type: "application/json" }),
	async (request: any, response: any) => {
		const signature = request.headers["x-razorpay-signature"];
		const { orgId, env } = request.params;
		const { db } = request;

		let org: Organization;

		const data = await OrgService.getWithFeatures({
			db: request.db,
			orgId,
			env,
			allowNotFound: true,
		});

		if (!data) {
			response.status(200).send(`Org ${orgId} not found`);
			return;
		}

		request.org = data.org;
		request.features = data.features;
		request.env = env;
		org = data.org;

		if (!isRazorpayConnected({ org, env })) {
			console.log(`Org ${orgId} and env ${env} is not connected to Razorpay`);
			response
				.status(200)
				.send(`Org ${orgId} and env ${env} is not connected to Razorpay`);
			return;
		}

		try {
			const webhookSecret = getRazorpayWebhookSecret(org, env);
			const payload = request.body.toString();

			const isValid = verifyRazorpayWebhook(payload, signature, webhookSecret);

			if (!isValid) {
				response.status(400).send("Webhook signature verification failed");
				return;
			}

			const event = JSON.parse(payload);

			request.body = event;
			request.authType = AuthType.Stripe; // Reusing auth type for now

			logRazorpayWebhook({ req: request, event });

			// Handle different Razorpay webhook events
			switch (event.event) {
				case "payment.authorized":
					// await handlePaymentAuthorized({ req: request, event });
					break;
				case "payment.captured":
					// await handlePaymentCaptured({ req: request, event });
					break;
				case "payment.failed":
					// await handlePaymentFailed({ req: request, event });
					break;
				case "subscription.activated":
					// await handleSubscriptionActivated({ req: request, event });
					break;
				case "subscription.charged":
					// await handleSubscriptionCharged({ req: request, event });
					break;
				case "subscription.completed":
					// await handleSubscriptionCompleted({ req: request, event });
					break;
				case "subscription.cancelled":
					// await handleSubscriptionCancelled({ req: request, event });
					break;
				case "subscription.paused":
					// await handleSubscriptionPaused({ req: request, event });
					break;
				case "subscription.resumed":
					// await handleSubscriptionResumed({ req: request, event });
					break;
				case "order.paid":
					// await handleOrderPaid({ req: request, event });
					break;
				default:
					console.log(`Unhandled Razorpay event: ${event.event}`);
			}

			response.status(200).json({ received: true });
		} catch (error: any) {
			console.error("Error processing Razorpay webhook:", error);
			await handleRequestError({
				req: request,
				res: response,
				error,
			});
		}
	},
);

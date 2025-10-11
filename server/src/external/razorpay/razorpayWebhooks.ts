import express, { Router } from "express";
import crypto from "crypto";
import chalk from "chalk";

import { OrgService } from "@/internal/orgs/OrgService.js";
import { AppEnv, Organization } from "@autumn/shared";

import { ExtendedRequest } from "@/utils/models/Request.js";
import { createRazorpayCli } from "./utils.js";

export const razorpayWebhookRouter: Router = express.Router();

const logRazorpayWebhook = ({
	req,
	event,
}: {
	req: ExtendedRequest;
	event: any;
}) => {
	req.logtail.info(
		`${chalk.yellow("RAZORPAY").padEnd(18)} ${event.event.padEnd(30)} ${req.org.slug} | ${event.id}`,
	);
};

razorpayWebhookRouter.post(
	"/:orgId/:env",
	express.raw({ type: "application/json" }),
	async (request: any, response: any) => {
		const sig = request.headers["x-razorpay-signature"];
		let event;

		try {
			const org = await OrgService.getById(request.params.orgId);
			if (!org) {
				return response.status(400).json({ error: "Invalid org" });
			}

			const env = request.params.env as AppEnv;
			const razorpayCli = createRazorpayCli({ org, env });

			// Verify signature
			const secret = env === AppEnv.Sandbox
				? org.razorpay_config?.test_webhook_secret
				: org.razorpay_config?.live_webhook_secret;

			if (!secret) {
				return response.status(400).json({ error: "Webhook secret not configured" });
			}

			const expectedSignature = crypto
				.createHmac("sha256", secret)
				.update(JSON.stringify(request.body))
				.digest("hex");

			if (sig !== expectedSignature) {
				return response.status(400).json({ error: "Invalid signature" });
			}

			event = request.body;
			logRazorpayWebhook({ req: request, event });

			// Handle events
			switch (event.event) {
				case "subscription.activated":
					// Handle subscription activated
					break;
				case "subscription.charged":
					// Handle subscription charged
					break;
				case "subscription.cancelled":
					// Handle subscription cancelled
					break;
				case "payment.failed":
					// Handle payment failed
					break;
				default:
					console.log(`Unhandled event type ${event.event}`);
			}

			response.json({ received: true });
		} catch (err: any) {
			console.error(`Webhook signature verification failed.`, err.message);
			return response.status(400).send(`Webhook Error: ${err.message}`);
		}
	}
);
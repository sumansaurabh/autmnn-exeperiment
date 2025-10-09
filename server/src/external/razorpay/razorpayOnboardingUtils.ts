import Razorpay from "razorpay";
import { encryptData } from "@/utils/encryptUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import RecaseError from "@/utils/errorUtils.js";
import { AppEnv } from "@autumn/shared";

export const checkRazorpayKeyValid = async (keyId: string, keySecret: string) => {
	try {
		const razorpay = new Razorpay({
			key_id: keyId,
			key_secret: keySecret,
		});

		// Verify the API key by making a simple request
		await razorpay.orders.fetchAll({ count: 1 });
		return true;
	} catch (error: any) {
		console.error("Razorpay key validation error:", error);
		throw new RecaseError({
			message: "Invalid Razorpay API credentials",
			code: ErrCode.InvalidRequest,
			statusCode: 400,
			data: error,
		});
	}
};

export const createRazorpayWebhook = async (
	keyId: string,
	keySecret: string,
	env: AppEnv,
	orgId: string,
) => {
	try {
		const razorpay = new Razorpay({
			key_id: keyId,
			key_secret: keySecret,
		});

		// Razorpay webhook endpoint URL
		const webhookUrl = `${process.env.WEBHOOK_URL}/razorpay/${orgId}/${env}`;

		// Create webhook
		const webhook = await razorpay.webhooks.create({
			url: webhookUrl,
			events: [
				"payment.captured",
				"payment.failed",
				"order.paid",
				"invoice.paid",
				"subscription.activated",
				"subscription.charged",
				"subscription.cancelled",
				"subscription.paused",
				"subscription.resumed",
				"subscription.completed",
			],
			active: true,
		});

		return webhook;
	} catch (error: any) {
		console.error("Error creating Razorpay webhook:", error);
		throw new RecaseError({
			message: "Failed to create Razorpay webhook",
			code: ErrCode.InvalidRequest,
			statusCode: 500,
			data: error,
		});
	}
};

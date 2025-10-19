import { AppEnv, Customer, Organization } from "@autumn/shared";
import { createRazorpayCli } from "./utils.js";
import RecaseError from "@/utils/errorUtils.js";
import { ErrCode } from "@/errors/errCodes.js";

export const createRazorpayOrder = async ({
	org,
	env,
	customer,
	amount,
	currency,
	receiptId,
}: {
	org: Organization;
	env: AppEnv;
	customer: Customer;
	amount: number; // Amount in smallest currency unit (e.g., paise for INR)
	currency: string;
	receiptId: string;
}) => {
	const razorpayCli = createRazorpayCli({ org, env });

	try {
		const order = await razorpayCli.orders.create({
			amount,
			currency: currency.toUpperCase(),
			receipt: receiptId,
			notes: {
				customer_id: customer.id || "",
				customer_internal_id: customer.internal_id,
			},
		});

		return order;
	} catch (error: any) {
		throw new RecaseError({
			message: `Error creating Razorpay order: ${error.message}`,
			code: ErrCode.StripeCreateCustomerFailed, // Reusing error code
			statusCode: 500,
		});
	}
};

export const createRazorpaySubscription = async ({
	org,
	env,
	customer,
	planId,
	totalCount,
	quantity,
}: {
	org: Organization;
	env: AppEnv;
	customer: Customer;
	planId: string;
	totalCount?: number;
	quantity?: number;
}) => {
	const razorpayCli = createRazorpayCli({ org, env });

	try {
		const subscription = await razorpayCli.subscriptions.create({
			plan_id: planId,
			customer_notify: 1,
			total_count: totalCount,
			quantity: quantity || 1,
			notes: {
				customer_id: customer.id || "",
				customer_internal_id: customer.internal_id,
			},
		});

		return subscription;
	} catch (error: any) {
		throw new RecaseError({
			message: `Error creating Razorpay subscription: ${error.message}`,
			code: ErrCode.StripeCreateCustomerFailed, // Reusing error code
			statusCode: 500,
		});
	}
};

export const getRazorpaySuccessUrl = ({
	org,
	env,
}: {
	org: Organization;
	env: AppEnv;
}) => {
	const successUrl =
		env === AppEnv.Sandbox
			? org.razorpay_config?.sandbox_success_url
			: org.razorpay_config?.success_url;

	return successUrl || null;
};

export const verifyRazorpayPayment = async ({
	org,
	env,
	orderId,
	paymentId,
	signature,
}: {
	org: Organization;
	env: AppEnv;
	orderId: string;
	paymentId: string;
	signature: string;
}) => {
	const razorpayCli = createRazorpayCli({ org, env });
	const crypto = require("crypto");

	const text = orderId + "|" + paymentId;
	const expectedSignature = crypto
		.createHmac("sha256", razorpayCli.key_secret)
		.update(text)
		.digest("hex");

	return expectedSignature === signature;
};

import { encryptData } from "@/utils/encryptUtils.js";
import { ErrCode } from "@/errors/errCodes.js";
import RecaseError from "@/utils/errorUtils.js";
import { AppEnv } from "@autumn/shared";

export const checkCashfreeKeyValid = async (appId: string, secretKey: string) => {
	try {
		const baseUrl = "https://sandbox.cashfree.com/pg"; // Use sandbox for validation

		const response = await fetch(`${baseUrl}/orders`, {
			method: "GET",
			headers: {
				"x-api-version": "2022-09-01",
				"x-client-id": appId,
				"x-client-secret": secretKey,
			},
		});

		if (!response.ok) {
			throw new Error(`Cashfree API validation failed: ${response.statusText}`);
		}

		return true;
	} catch (error: any) {
		console.error("Cashfree key validation error:", error);
		throw new RecaseError({
			message: "Invalid Cashfree API credentials",
			code: ErrCode.InvalidRequest,
			statusCode: 400,
			data: error,
		});
	}
};

// Cashfree webhooks need to be configured manually in the dashboard
// This function returns a mock webhook object for consistency
export const createCashfreeWebhook = async (
	appId: string,
	secretKey: string,
	env: AppEnv,
	orgId: string,
) => {
	// Return a mock webhook object since Cashfree doesn't support programmatic webhook creation
	return {
		id: `cashfree_webhook_${orgId}_${env}`,
		url: `${process.env.WEBHOOK_URL}/cashfree/${orgId}/${env}`,
		secret: "webhook_secret_not_available", // Will be configured manually
	};
};
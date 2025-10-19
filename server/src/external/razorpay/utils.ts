import { ErrCode } from "@/errors/errCodes.js";
import { decryptData } from "@/utils/encryptUtils.js";
import RecaseError from "@/utils/errorUtils.js";
import { AppEnv, Organization } from "@autumn/shared";
import Razorpay from "razorpay";

export const createRazorpayCli = ({
	org,
	env,
}: {
	org: Organization;
	env: AppEnv;
}) => {
	const encryptedKey =
		env === AppEnv.Sandbox
			? org.razorpay_config?.test_api_key
			: org.razorpay_config?.live_api_key;

	const encryptedSecret =
		env === AppEnv.Sandbox
			? org.razorpay_config?.test_api_secret
			: org.razorpay_config?.live_api_secret;

	if (!encryptedKey || !encryptedSecret) {
		throw new RecaseError({
			message: `Please connect your Razorpay ${env === AppEnv.Sandbox ? "test" : "live"} API credentials. You can find them here: https://dashboard.razorpay.com${env === AppEnv.Sandbox ? "/app/website-app-settings/api-keys" : "/settings/api-keys"}`,
			code: ErrCode.StripeConfigNotFound, // Reusing error code, can be customized
			statusCode: 400,
		});
	}

	const decryptedKey = decryptData(encryptedKey);
	const decryptedSecret = decryptData(encryptedSecret);

	return new Razorpay({
		key_id: decryptedKey,
		key_secret: decryptedSecret,
	});
};

export const classifyRazorpayPaymentMethod = (method: string) => {
	// Razorpay payment method types
	const methodMap: Record<string, string> = {
		card: "card",
		netbanking: "netbanking",
		wallet: "wallet",
		upi: "upi",
		emi: "emi",
		paylater: "paylater",
		cardless_emi: "cardless_emi",
	};

	return methodMap[method] || "unknown";
};

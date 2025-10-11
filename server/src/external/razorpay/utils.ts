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
	let encryptedKeyId =
		env == AppEnv.Sandbox
			? org.razorpay_config?.test_key_id
			: org.razorpay_config?.live_key_id;
	let encryptedKeySecret =
		env == AppEnv.Sandbox
			? org.razorpay_config?.test_key_secret
			: org.razorpay_config?.live_key_secret;

	if (!encryptedKeyId || !encryptedKeySecret) {
		throw new RecaseError({
			message: `Please connect your Razorpay ${env == AppEnv.Sandbox ? "test" : "live"} keys. You can find them here: https://dashboard.razorpay.com/app/keys`,
			code: ErrCode.StripeConfigNotFound, // Reuse or create new
			statusCode: 400,
		});
	}

	let keyId = decryptData(encryptedKeyId);
	let keySecret = decryptData(encryptedKeySecret);

	return new Razorpay({
		key_id: keyId,
		key_secret: keySecret,
	});
};
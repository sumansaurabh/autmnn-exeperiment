import { ErrCode } from "@/errors/errCodes.js";
import { decryptData } from "@/utils/encryptUtils.js";
import RecaseError from "@/utils/errorUtils.js";
import {
	BillingInterval,
	Feature,
	FullProduct,
	Infinite,
	Organization,
	UsagePriceConfig,
} from "@autumn/shared";

import { AppEnv } from "@autumn/shared";
import Razorpay from "razorpay";

export const createRazorpayCli = ({
	org,
	env,
}: {
	org: Organization;
	env: AppEnv;
}) => {
	let encrypted =
		env == AppEnv.Sandbox
			? org.razorpay_config?.test_api_key
			: org.razorpay_config?.live_api_key;

	if (!encrypted) {
		throw new RecaseError({
			message: `Please connect your Razorpay ${env == AppEnv.Sandbox ? "test" : "live"} secret key. You can find it here: https://dashboard.razorpay.com/app/keys`,
			code: ErrCode.StripeConfigNotFound, // Using same error code for consistency
			statusCode: 400,
		});
	}

	let decrypted = decryptData(encrypted);
	return new Razorpay({
		key_id: decrypted.key_id,
		key_secret: decrypted.key_secret,
	});
};

export const calculateMetered1Price = ({
	product,
	numEvents,
	metered1Feature,
}: {
	product: any;
	numEvents: number;
	metered1Feature: Feature;
}) => {
	const allowance = product.entitlements.metered1.allowance;
	const usagePrice = product.prices.find(
		(p: any) => p.config.feature_id === metered1Feature.id,
	);

	const usageConfig = usagePrice.config as UsagePriceConfig;
	let usage = numEvents - allowance;

	let totalPrice = 0;

	for (let i = 0; i < usageConfig.usage_tiers.length; i++) {
		const tier = usageConfig.usage_tiers[i];

		let amtUsed;
		if (tier.to == -1 || tier.to == Infinite) {
			amtUsed = usage;
		} else {
			amtUsed = Math.min(usage, tier.to);
		}
		const price = tier.amount * (amtUsed / (usageConfig.billing_units ?? 1));
		totalPrice += price;
		usage -= amtUsed;
	}

	return totalPrice;
};

export const subToAutumnInterval = (sub: any) => {
	// Razorpay subscription structure
	let recurringItem = sub.items?.data?.find((i: any) => i.plan?.interval != null);
	if (!recurringItem) {
		return {
			interval: BillingInterval.OneOff,
			intervalCount: 1,
		};
	}

	return {
		interval: recurringItem.plan.interval as BillingInterval,
		intervalCount: recurringItem.plan.interval_count || 1,
	};
};

export const subItemToAutumnInterval = (item: any) => {
	return {
		interval: item.plan?.interval as BillingInterval,
		intervalCount: item.plan?.interval_count || 1,
	};
};
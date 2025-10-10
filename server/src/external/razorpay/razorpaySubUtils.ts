import {
	type BillingInterval,
	CusProductStatus,
	type Feature,
	type FullCusProduct,
	type Organization,
	ProrationBehavior,
} from "@autumn/shared";
import type Razorpay from "razorpay";
import type { DrizzleCli } from "@/db/initDrizzle.js";
import { SubService } from "@/internal/subscriptions/SubService.js";
import { notNullish } from "@/utils/genUtils.js";

export const getFullRazorpaySub = async ({
	razorpayCli,
	razorpayId,
}: {
	razorpayCli: Razorpay;
	razorpayId: string;
}) => {
	return await razorpayCli.subscriptions.fetch(razorpayId);
};

export const getRazorpaySubs = async ({
	razorpayCli,
	subIds,
}: {
	razorpayCli: Razorpay;
	subIds?: string[] | null;
}) => {
	if (!subIds) {
		return [];
	}

	const batchGet = [];
	const getRazorpaySub = async (subId: string) => {
		try {
			return await razorpayCli.subscriptions.fetch(subId);
		} catch (error: any) {
			console.log(
				`(warning) getRazorpaySubs: Failed to get sub ${subId}`,
				error.message,
			);
			return null;
		}
	};

	const uniqueSubIds = Array.from(new Set(subIds));
	for (const subId of uniqueSubIds) {
		batchGet.push(getRazorpaySub(subId));
	}

	let subs = await Promise.all(batchGet);
	subs = subs.filter((sub) => sub !== null);

	// Sort by current_end (latest first) - Razorpay uses different field names
	subs.sort((a: any, b: any) => {
		if (!a || !b) {
			return 0;
		}
		return (b.current_end || 0) - (a.current_end || 0);
	});

	return subs;
};

export const razorpayToAutumnSubStatus = (razorpaySubStatus: string) => {
	switch (razorpaySubStatus) {
		case "active":
			return CusProductStatus.Active;
		case "pending":
		case "halted":
			return CusProductStatus.PastDue;
		case "cancelled":
		case "completed":
			return CusProductStatus.Cancelled;
		default:
			return razorpaySubStatus;
	}
};

export const cancelRazorpaySubscription = async ({
	razorpayCli,
	subscriptionId,
	cancelAtPeriodEnd = false,
}: {
	razorpayCli: Razorpay;
	subscriptionId: string;
	cancelAtPeriodEnd?: boolean;
}) => {
	if (cancelAtPeriodEnd) {
		// Cancel at period end
		return await razorpayCli.subscriptions.update(subscriptionId, {
			cancel_at_cycle_end: 1,
		});
	} else {
		// Cancel immediately
		return await razorpayCli.subscriptions.cancel(subscriptionId);
	}
};

export const reactivateRazorpaySubscription = async ({
	razorpayCli,
	subscriptionId,
}: {
	razorpayCli: Razorpay;
	subscriptionId: string;
}) => {
	// Reactivate by updating cancel_at_cycle_end to 0
	return await razorpayCli.subscriptions.update(subscriptionId, {
		cancel_at_cycle_end: 0,
	});
};

export const getUsageBasedSub = async ({
	db,
	razorpayCli,
	subIds,
	feature,
	razorpaySubs,
}: {
	db: DrizzleCli;
	razorpayCli: Razorpay;
	subIds: string[];
	feature: Feature;
	razorpaySubs?: any[];
}) => {
	let subs;
	if (razorpaySubs) {
		subs = razorpaySubs;
	} else {
		subs = await getRazorpaySubs({
			razorpayCli,
			subIds,
		});
	}

	const finalSubIds = subs.map((sub: any) => sub.id);

	const autumnSubs = await SubService.getInStripeIds({
		db,
		ids: finalSubIds,
	});

	for (const razorpaySub of subs) {
		let usageFeatures: string[] | null = null;

		const autumnSub = autumnSubs?.find((sub) => sub.stripe_id == razorpaySub.id);
		if (autumnSub) {
			const containsFeature = autumnSub.usage_features.includes(
				feature.internal_id!,
			);
			if (containsFeature) {
				return razorpaySub;
			}
		}
	}

	return null;
};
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
	for (const subId of subIds) {
		try {
			const sub = await razorpayCli.subscriptions.fetch(subId);
			batchGet.push(sub);
		} catch (error: any) {
			console.log(`(warning) getRazorpaySubs: Failed to get sub ${subId}`, error.message);
		}
	}
	return batchGet;
};

// Placeholder for creating subscription
export const createRazorpaySubscription = async ({
	razorpayCli,
	customerId,
	planId,
	quantity = 1,
	startAt,
}: {
	razorpayCli: Razorpay;
	customerId: string;
	planId: string;
	quantity?: number;
	startAt?: number;
}) => {
	const subscription = await razorpayCli.subscriptions.create({
		plan_id: planId,
		customer_id: customerId,
		quantity,
		start_at: startAt,
	});
	return subscription;
};

// Placeholder for canceling subscription
export const cancelRazorpaySubscription = async ({
	razorpayCli,
	subscriptionId,
	cancelAtPeriodEnd = false,
}: {
	razorpayCli: Razorpay;
	subscriptionId: string;
	cancelAtPeriodEnd?: boolean;
}) => {
	const subscription = await razorpayCli.subscriptions.cancel(subscriptionId, {
		cancel_at_cycle_end: cancelAtPeriodEnd,
	});
	return subscription;
};

// Placeholder for updating subscription
export const updateRazorpaySubscription = async ({
	razorpayCli,
	subscriptionId,
	updates,
}: {
	razorpayCli: Razorpay;
	subscriptionId: string;
	updates: any;
}) => {
	const subscription = await razorpayCli.subscriptions.update(subscriptionId, updates);
	return subscription;
};
import {
	BillingInterval,
	type Customer,
	type Feature,
	type FullCusProduct,
	type FullProduct,
	type Organization,
	type Price,
	type UsagePriceConfig,
} from "@autumn/shared";

import type Razorpay from "razorpay";
import { getCusPriceUsage } from "@/internal/customers/cusProducts/cusPrices/cusPriceUtils.js";

export const createSubMeta = ({ features }: { features: Feature[] }) => {
	const usageFeatures = features.map((f) => ({
		internal_id: f.internal_id,
		id: f.id,
	}));
	return { usage_features: JSON.stringify(usageFeatures) };
};

export const billingIntervalToRazorpay = ({
	interval,
	intervalCount,
}: {
	interval: BillingInterval;
	intervalCount?: number | null;
}) => {
	const finalCount = intervalCount ?? 1;
	switch (interval) {
		case BillingInterval.Week:
			return {
				interval: "weekly",
				interval_count: finalCount,
			};
		case BillingInterval.Month:
			return {
				interval: "monthly",
				interval_count: finalCount,
			};
		case BillingInterval.Quarter:
			return {
				interval: "quarterly",
				interval_count: finalCount,
			};
		case BillingInterval.SemiAnnual:
			return {
				interval: "half_yearly" as any,
				interval_count: finalCount,
			};
		case BillingInterval.Year:
			return {
				interval: "yearly",
				interval_count: finalCount,
			};
		default:
			return {
				interval: "monthly",
				interval_count: 1,
			};
	}
};

export const createRazorpayPlan = async ({
	razorpayCli,
	price,
	product,
	org,
}: {
	razorpayCli: Razorpay;
	price: Price;
	product: FullProduct;
	org: Organization;
}) => {
	const billingConfig = billingIntervalToRazorpay({
		interval: price.config.interval,
		intervalCount: price.config.interval_count,
	});

	const planData = {
		period: billingConfig.interval,
		interval: billingConfig.interval_count,
		item: {
			name: `${product.name} - ${price.name}`,
			description: price.config.description || product.description,
			amount: Math.round(price.config.amount * 100), // Razorpay expects amount in paisa (smallest currency unit)
			currency: org.default_currency || "INR",
		},
		notes: {
			autumn_price_id: price.id,
			autumn_product_id: product.id,
		},
	};

	return await razorpayCli.plans.create(planData);
};

export const getRazorpayPlan = async ({
	razorpayCli,
	planId,
}: {
	razorpayCli: Razorpay;
	planId: string;
}) => {
	try {
		return await razorpayCli.plans.fetch(planId);
	} catch (error) {
		return null;
	}
};

export const createRazorpaySubscription = async ({
	razorpayCli,
	customerId,
	planId,
	startAt,
	totalCount,
	notes,
}: {
	razorpayCli: Razorpay;
	customerId: string;
	planId: string;
	startAt?: number;
	totalCount?: number;
	notes?: Record<string, any>;
}) => {
	const subscriptionData: any = {
		plan_id: planId,
		customer_id: customerId,
		total_count: totalCount || 12, // Default to 12 billing cycles
		notes: notes || {},
	};

	if (startAt) {
		subscriptionData.start_at = startAt;
	}

	return await razorpayCli.subscriptions.create(subscriptionData);
};

export const updateRazorpaySubscription = async ({
	razorpayCli,
	subscriptionId,
	updates,
}: {
	razorpayCli: Razorpay;
	subscriptionId: string;
	updates: Record<string, any>;
}) => {
	return await razorpayCli.subscriptions.update(subscriptionId, updates);
};
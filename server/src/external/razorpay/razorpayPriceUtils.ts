import {
	BillingInterval,
	type Feature,
	type FullProduct,
	type Organization,
	type Price,
} from "@autumn/shared";
import type Razorpay from "razorpay";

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
				period: "weekly",
				interval: finalCount,
			};
		case BillingInterval.Month:
			return {
				period: "monthly",
				interval: finalCount,
			};
		case BillingInterval.Quarter:
			return {
				period: "monthly",
				interval: finalCount * 3,
			};
		case BillingInterval.SemiAnnual:
			return {
				period: "monthly",
				interval: finalCount * 6,
			};
		case BillingInterval.Year:
			return {
				period: "yearly",
				interval: finalCount,
			};
		case BillingInterval.Day:
			return {
				period: "daily",
				interval: finalCount,
			};
		default:
			return {
				period: "monthly",
				interval: 1,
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
	const interval = billingIntervalToRazorpay({
		interval: price.config.interval,
		intervalCount: price.config.interval_count,
	});

	const plan = await razorpayCli.plans.create({
		period: interval.period,
		interval: interval.interval,
		item: {
			name: price.name || product.name,
			amount: price.config.amount * 100, // Razorpay amount in paisa
			currency: org.default_currency || "INR",
			description: price.config.description || "",
		},
		notes: {
			autumn_price_id: price.id,
			autumn_product_id: product.id,
		},
	});

	return plan;
};

export const getRazorpayPlan = async ({
	razorpayCli,
	planId,
}: {
	razorpayCli: Razorpay;
	planId: string;
}) => {
	return await razorpayCli.plans.fetch(planId);
};
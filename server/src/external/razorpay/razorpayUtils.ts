import Razorpay from "razorpay";
import { decryptData } from "@/utils/encryptUtils.js";
import { AppEnv } from "@autumn/shared";

export class RazorpayService {
	static getRazorpayInstance(org: any, env: AppEnv) {
		const isTest = env === AppEnv.Sandbox;
		
		const keyId = isTest 
			? decryptData(org.razorpay_config?.test_key_id)
			: decryptData(org.razorpay_config?.live_key_id);
		
		const keySecret = isTest
			? decryptData(org.razorpay_config?.test_key_secret)
			: decryptData(org.razorpay_config?.live_key_secret);

		return new Razorpay({
			key_id: keyId,
			key_secret: keySecret,
		});
	}

	static async createOrder(org: any, env: AppEnv, orderData: any) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.orders.create(orderData);
	}

	static async createSubscription(org: any, env: AppEnv, subscriptionData: any) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.subscriptions.create(subscriptionData);
	}

	static async createPlan(org: any, env: AppEnv, planData: any) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.plans.create(planData);
	}

	static async fetchPayment(org: any, env: AppEnv, paymentId: string) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.payments.fetch(paymentId);
	}

	static async fetchOrder(org: any, env: AppEnv, orderId: string) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.orders.fetch(orderId);
	}

	static async fetchSubscription(org: any, env: AppEnv, subscriptionId: string) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.subscriptions.fetch(subscriptionId);
	}

	static async cancelSubscription(org: any, env: AppEnv, subscriptionId: string) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.subscriptions.cancel(subscriptionId);
	}

	static async pauseSubscription(org: any, env: AppEnv, subscriptionId: string) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.subscriptions.pause(subscriptionId);
	}

	static async resumeSubscription(org: any, env: AppEnv, subscriptionId: string) {
		const razorpay = this.getRazorpayInstance(org, env);
		return await razorpay.subscriptions.resume(subscriptionId);
	}
}

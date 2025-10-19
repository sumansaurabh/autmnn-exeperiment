import Stripe from "stripe";
import { createStripeCli } from "@/external/stripe/utils.js";
import { Organization, AppEnv } from "@autumn/shared";
import RecaseError from "@/utils/errorUtils.js";
import { ErrCode } from "@/errors/errCodes.js";

export interface PaymentIntentRequest {
  amount: number;
  currency: string;
  customerId?: string;
  description?: string;
  metadata?: Record<string, string>;
  paymentMethodTypes?: string[];
}

export interface PaymentConfirmRequest {
  paymentIntentId: string;
  paymentMethodId: string;
}

export interface RefundRequest {
  paymentIntentId?: string;
  chargeId?: string;
  amount?: number;
  reason?: Stripe.RefundCreateParams.Reason;
}

export class PaymentService {
  private stripe: Stripe;
  
  constructor(org: Organization, env: AppEnv) {
    this.stripe = createStripeCli({ org, env });
  }

  /**
   * Create a payment intent
   */
  async createPaymentIntent(params: PaymentIntentRequest): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
        amount: params.amount,
        currency: params.currency.toLowerCase(),
        payment_method_types: params.paymentMethodTypes || ['card'],
        description: params.description,
        metadata: params.metadata || {},
      };

      if (params.customerId) {
        paymentIntentParams.customer = params.customerId;
      }

      const paymentIntent = await this.stripe.paymentIntents.create(paymentIntentParams);
      return paymentIntent;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to create payment intent: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }

  /**
   * Confirm a payment intent
   */
  async confirmPaymentIntent(params: PaymentConfirmRequest): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.confirm(
        params.paymentIntentId,
        {
          payment_method: params.paymentMethodId,
        }
      );
      return paymentIntent;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to confirm payment: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }

  /**
   * Retrieve a payment intent
   */
  async getPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to retrieve payment intent: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 404,
      });
    }
  }

  /**
   * Cancel a payment intent
   */
  async cancelPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.cancel(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to cancel payment intent: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }

  /**
   * Create a refund
   */
  async createRefund(params: RefundRequest): Promise<Stripe.Refund> {
    try {
      const refundParams: Stripe.RefundCreateParams = {
        reason: params.reason,
      };

      if (params.paymentIntentId) {
        refundParams.payment_intent = params.paymentIntentId;
      } else if (params.chargeId) {
        refundParams.charge = params.chargeId;
      } else {
        throw new RecaseError({
          message: 'Either paymentIntentId or chargeId must be provided',
          code: ErrCode.ValidationError,
          statusCode: 400,
        });
      }

      if (params.amount) {
        refundParams.amount = params.amount;
      }

      const refund = await this.stripe.refunds.create(refundParams);
      return refund;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to create refund: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }

  /**
   * List payment methods for a customer
   */
  async getCustomerPaymentMethods(customerId: string, type: string = 'card'): Promise<Stripe.PaymentMethod[]> {
    try {
      const paymentMethods = await this.stripe.paymentMethods.list({
        customer: customerId,
        type: type as Stripe.PaymentMethodListParams.Type,
      });
      return paymentMethods.data;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to retrieve payment methods: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }

  /**
   * Attach a payment method to a customer
   */
  async attachPaymentMethodToCustomer(paymentMethodId: string, customerId: string): Promise<Stripe.PaymentMethod> {
    try {
      const paymentMethod = await this.stripe.paymentMethods.attach(paymentMethodId, {
        customer: customerId,
      });
      return paymentMethod;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to attach payment method: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }

  /**
   * Detach a payment method from a customer
   */
  async detachPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    try {
      const paymentMethod = await this.stripe.paymentMethods.detach(paymentMethodId);
      return paymentMethod;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to detach payment method: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }

  /**
   * Create a setup intent for saving payment methods
   */
  async createSetupIntent(customerId: string, paymentMethodTypes: string[] = ['card']): Promise<Stripe.SetupIntent> {
    try {
      const setupIntent = await this.stripe.setupIntents.create({
        customer: customerId,
        payment_method_types: paymentMethodTypes,
        usage: 'off_session',
      });
      return setupIntent;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to create setup intent: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }

  /**
   * Get payment history for a customer
   */
  async getCustomerPayments(customerId: string, limit: number = 10): Promise<Stripe.PaymentIntent[]> {
    try {
      const paymentIntents = await this.stripe.paymentIntents.list({
        customer: customerId,
        limit,
      });
      return paymentIntents.data;
    } catch (error) {
      throw new RecaseError({
        message: `Failed to retrieve payment history: ${error instanceof Error ? error.message : 'Unknown error'}`,
        code: ErrCode.StripeError,
        statusCode: 400,
      });
    }
  }
}

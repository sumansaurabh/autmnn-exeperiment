import { drizzle } from 'drizzle-orm/postgres-js';
import { pgTable, text, timestamp, integer, decimal, jsonb, boolean } from 'drizzle-orm/pg-core';
import { generateId } from '@autumn/shared';

export const payments = pgTable('payments', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => generateId('payment')),
  
  // Stripe Payment Intent ID
  stripe_payment_intent_id: text('stripe_payment_intent_id').notNull().unique(),
  
  // Organization and customer info
  org_id: text('org_id').notNull(),
  customer_id: text('customer_id'), // Optional - for guest payments
  
  // Payment details
  amount: integer('amount').notNull(), // Amount in cents
  currency: text('currency').notNull().default('usd'),
  status: text('status').notNull(), // requires_payment_method, requires_confirmation, requires_action, processing, requires_capture, canceled, succeeded
  
  // Payment method info
  payment_method_id: text('payment_method_id'),
  payment_method_type: text('payment_method_type'), // card, bank_account, etc.
  
  // Additional details
  description: text('description'),
  metadata: jsonb('metadata').$type<Record<string, string>>().default({}),
  
  // Timestamps
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
  
  // Stripe timestamps
  stripe_created: timestamp('stripe_created'),
  stripe_updated: timestamp('stripe_updated'),
});

export const refunds = pgTable('refunds', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => generateId('refund')),
  
  // Stripe Refund ID
  stripe_refund_id: text('stripe_refund_id').notNull().unique(),
  
  // Related payment
  payment_id: text('payment_id').notNull().references(() => payments.id),
  stripe_payment_intent_id: text('stripe_payment_intent_id'),
  stripe_charge_id: text('stripe_charge_id'),
  
  // Organization info
  org_id: text('org_id').notNull(),
  
  // Refund details
  amount: integer('amount').notNull(), // Amount refunded in cents
  currency: text('currency').notNull().default('usd'),
  reason: text('reason'), // duplicate, fraudulent, requested_by_customer
  status: text('status').notNull(), // pending, succeeded, failed, canceled
  
  // Additional details
  metadata: jsonb('metadata').$type<Record<string, string>>().default({}),
  
  // Timestamps
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
  
  // Stripe timestamps
  stripe_created: timestamp('stripe_created'),
});

export const paymentMethods = pgTable('payment_methods', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => generateId('pm')),
  
  // Stripe Payment Method ID
  stripe_payment_method_id: text('stripe_payment_method_id').notNull().unique(),
  
  // Customer info
  stripe_customer_id: text('stripe_customer_id').notNull(),
  customer_id: text('customer_id'), // Our internal customer ID
  org_id: text('org_id').notNull(),
  
  // Payment method details
  type: text('type').notNull(), // card, bank_account, etc.
  card_brand: text('card_brand'), // visa, mastercard, amex, etc.
  card_last4: text('card_last4'),
  card_exp_month: integer('card_exp_month'),
  card_exp_year: integer('card_exp_year'),
  
  // Status
  is_default: boolean('is_default').default(false),
  
  // Additional details
  metadata: jsonb('metadata').$type<Record<string, string>>().default({}),
  
  // Timestamps
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
  
  // Stripe timestamps
  stripe_created: timestamp('stripe_created'),
});

export const webhookEvents = pgTable('webhook_events', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => generateId('webhook')),
  
  // Stripe Event ID
  stripe_event_id: text('stripe_event_id').notNull().unique(),
  
  // Event details
  event_type: text('event_type').notNull(),
  processed: boolean('processed').default(false),
  processing_attempts: integer('processing_attempts').default(0),
  
  // Event data
  event_data: jsonb('event_data').notNull(),
  
  // Organization
  org_id: text('org_id'),
  
  // Error tracking
  last_error: text('last_error'),
  
  // Timestamps
  created_at: timestamp('created_at').defaultNow().notNull(),
  processed_at: timestamp('processed_at'),
  
  // Stripe timestamp
  stripe_created: timestamp('stripe_created'),
});

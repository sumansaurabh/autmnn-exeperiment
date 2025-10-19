import { relations } from 'drizzle-orm';
import { payments, refunds, paymentMethods, webhookEvents } from './paymentTables.js';
import { customers } from '../cusModels/cusTable.js';
import { organizations } from '../orgModels/orgTable.js';

export const paymentsRelations = relations(payments, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [payments.org_id],
    references: [organizations.id],
  }),
  customer: one(customers, {
    fields: [payments.customer_id],
    references: [customers.id],
  }),
  refunds: many(refunds),
}));

export const refundsRelations = relations(refunds, ({ one }) => ({
  payment: one(payments, {
    fields: [refunds.payment_id],
    references: [payments.id],
  }),
  organization: one(organizations, {
    fields: [refunds.org_id],
    references: [organizations.id],
  }),
}));

export const paymentMethodsRelations = relations(paymentMethods, ({ one }) => ({
  organization: one(organizations, {
    fields: [paymentMethods.org_id],
    references: [organizations.id],
  }),
  customer: one(customers, {
    fields: [paymentMethods.customer_id],
    references: [customers.id],
  }),
}));

export const webhookEventsRelations = relations(webhookEvents, ({ one }) => ({
  organization: one(organizations, {
    fields: [webhookEvents.org_id],
    references: [organizations.id],
  }),
}));

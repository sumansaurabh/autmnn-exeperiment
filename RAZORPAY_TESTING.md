# Razorpay Integration Test Plan

## Manual Testing Steps

### 1. Configuration Test
- [ ] Navigate to Developer → Razorpay tab
- [ ] Enter valid Razorpay test credentials (Key ID and Key Secret)
- [ ] Click Save and verify connection success message
- [ ] Verify that the form shows "Razorpay connected" after successful connection

### 2. API Endpoint Test
- [ ] Test the `/organization/razorpay` POST endpoint with valid credentials
- [ ] Verify that the endpoint validates credentials with Razorpay API
- [ ] Verify that webhook is created successfully
- [ ] Test with invalid credentials to ensure proper error handling

### 3. Database Integration Test
- [ ] Verify that Razorpay config is properly stored in organization table
- [ ] Confirm that credentials are encrypted before storage
- [ ] Test that organization data includes razorpay_config fields

### 4. Webhook Test
- [ ] Set up ngrok or similar tunnel for local testing
- [ ] Configure webhook URL in Razorpay dashboard: `https://your-tunnel.ngrok.io/webhooks/razorpay/{orgId}/sandbox`
- [ ] Create test payment in Razorpay dashboard
- [ ] Verify webhook is received and processed correctly
- [ ] Check logs for proper event handling

### 5. Payment Flow Test (Future Implementation)
- [ ] Create test order using Razorpay API
- [ ] Verify order creation in Razorpay dashboard
- [ ] Test payment completion flow
- [ ] Verify webhook events are handled properly

## Automated Testing (Future)

### Unit Tests
- [ ] Test `checkRazorpayKeyValid` function
- [ ] Test `createRazorpayWebhook` function
- [ ] Test `handleConnectRazorpay` handler
- [ ] Test webhook signature verification

### Integration Tests
- [ ] Test complete connection flow
- [ ] Test webhook processing
- [ ] Test error handling scenarios

## Error Scenarios to Test

### Invalid Credentials
- [ ] Test with invalid Key ID
- [ ] Test with invalid Key Secret
- [ ] Verify proper error messages

### Network Issues
- [ ] Test connection timeout
- [ ] Test API rate limiting
- [ ] Test webhook delivery failures

### Security Tests
- [ ] Verify webhook signature validation
- [ ] Test with tampered webhook payload
- [ ] Verify credential encryption/decryption

## Performance Testing
- [ ] Test webhook processing time
- [ ] Test concurrent webhook handling
- [ ] Monitor memory usage during integration

## Environment Testing
- [ ] Test in development environment
- [ ] Test in staging environment
- [ ] Verify environment-specific configurations
- [ ] Test both sandbox and live mode switching

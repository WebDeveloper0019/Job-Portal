# Resend setup for KitchenJobs

The application is wired to Resend, but sending starts only after the production
domain and environment variables are configured.

## 1. Verify the sending domain

1. Add the dedicated transactional subdomain
   `notifications.kitchenjobs.in` in the Resend Domains dashboard.
2. Add the SPF and DKIM DNS records shown by Resend.
3. Wait until the domain status is **Verified**.

Using this dedicated transactional subdomain keeps automated product-email
reputation separate from normal staff mail on `kitchenjobs.in`.

## 2. Create an API key

Create a sending-only API key in Resend. Store it only in the backend deployment
environment. Never add the real value to Git or to `NEXT_PUBLIC_*` variables.

## 3. Configure backend environment variables

```env
RESEND_API_KEY=re_xxxxxxxxx
EMAIL_FROM=KitchenJobs <no-reply@notifications.kitchenjobs.in>
EMAIL_SUPPORT_TO=support@kitchenjobs.in
EMAIL_SALES_TO=sales@kitchenjobs.in
```

`EMAIL_SUPPORT_TO` and `EMAIL_SALES_TO` may contain comma-separated recipients.

## 4. Current email events

- Contact form → support inbox, plus confirmation to the sender.
- Contact Sales form → sales inbox, plus confirmation to the sender.
- Completed registration → welcome email.
- Job application → confirmation to candidate and alert to recruiter.
- Recruiter application-status change → status email to candidate.

Form emails use the submitter's address as `Reply-To`, so support or sales can
reply from their normal inbox.

## 5. Receiving normal inbound email

The form workflow above delivers messages to the configured support and sales
mailboxes. If KitchenJobs also wants Resend to receive arbitrary inbound mail,
configure a Resend receiving domain and an `email.received` webhook separately.
That requires choosing where inbound messages and attachments will be stored
and which staff interface will display them.

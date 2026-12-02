# TenantTrust

TenantTrust is an MBA prototype for rental verification, illustrative Trust Scores, security deposit recommendations, and DepositSafe. No money is held or transferred.

## Try the connected demo

Select **Try the demo** on the landing page, or use either fictional account with password `TenantTrust123`:

- Tenant: `aarav@tenanttrust.demo`
- Landlord: `meera@tenanttrust.demo`

**Switch to landlord demo** and **Switch to tenant demo** authenticate as the corresponding accounts. Their records are shared. **Reset demo data** restores the fictional scenario for all demo users and does not reset personal accounts. Do not upload personal or sensitive data to the demo.

## Supabase setup and behavior

The connected project owns all business records. The browser uses only the project’s publishable key and the signed-in user’s session. Workspaces refresh immediately after a successful write and check for shared changes every four seconds while visible. Attachments are stored privately and accessed using short-lived signed links.

For registration confirmation and password-reset emails, allow the preview and deployed origin’s `/auth/callback` URL in **Supabase Authentication → URL Configuration**. If Supabase’s built-in mailer restricts recipients, configure custom SMTP for email delivery to external testers. The preconfirmed demo accounts do not require email delivery.

## Demo verification checklist

1. Open the app in two separate browser profiles or devices. Sign in as Aarav in one and Meera in the other. Normal tabs within the same browser profile share a Supabase session.
2. In the landlord workspace, verify the pending Maple Heights rental. The seeded tenant’s score should rise from 76 to 91, and the recommended deposit at ₹24,000 monthly rent should fall from ₹48,000 to ₹24,000. The tenant workspace should update automatically within approximately four seconds.
3. In DepositSafe, start review of the ₹4,500 repainting dispute, then resolve it with a ₹1,500 final deduction. The tenant should see a ₹46,500 refundable amount. Refresh and confirm it persists.
4. Register an unrelated account and verify that it has no access to the fictional cases or attachments. New personal tenant and landlord accounts can share records by entering the registered landlord’s email.

Database smoke tests checked role-scoped reads and writes, signup profile creation, linked versus unrelated evidence access, verification approval and rejection, score changes, and dispute/refund updates without leaving test records behind.

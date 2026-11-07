---
name: Edu Connect Clerk signup
description: Tenant-specific constraints for email-code signup in Edu Connect.
---

In this app's Replit-managed Clerk development tenant, account creation requires a password, but the tenant rejected both `last_name` and `first_name` when sent during signup creation. Use the password-based signup flow without name attributes.

**Why:** The provider explicitly reported a missing password and invalid-parameter errors for both name attributes, even though the installed SDK types expose them.

**How to apply:** Collect email and password at signup, omit name attributes, and keep the name in the app's directory profile. Password-plus-email-code login must use Clerk's second-factor flow; it only works when email-code MFA is enabled for the account.

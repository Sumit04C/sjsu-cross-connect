---
name: Edu Connect Clerk signup
description: Tenant-specific constraints for email-code signup in Edu Connect.
---

For email-code signup in this app's Replit-managed Clerk development tenant, create the signup with the email address only. The tenant rejected both `last_name` and `first_name` when sent during signup creation.

**Why:** The provider returned explicit invalid-parameter errors for those attributes, even though the installed SDK types expose them.

**How to apply:** Keep the initial signup payload email-only. After verifying the code, use `signUp.missingFields` to identify any remaining requirements; do not infer that SDK type support means this tenant accepts an attribute.

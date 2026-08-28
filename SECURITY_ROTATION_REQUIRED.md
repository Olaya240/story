# Security Advisory: Credential Rotation Required

**Date:** 2026-08-27  
**Severity:** CRITICAL  
**Status:** ACTION REQUIRED PRIOR TO PRODUCTION DEPLOYMENT  

---

## 1. Incident Summary

During initial deployment planning and local testing workflows, environment credentials were temporarily referenced in conversation memory and configuration drafts. Although all repository-tracked files have been sanitized and verified, **any credential that was ever exposed during configuration MUST be considered compromised and rotated immediately**.

---

## 2. Mandatory Rotation Actions (Execute Before Live Deployment)

### Action 1: Rotate Supabase PostgreSQL Password
1. Navigate to **Supabase Dashboard** $\rightarrow$ Project **Settings** $\rightarrow$ **Database**.
2. Scroll to **Database Password** and click **Reset database password**.
3. Set a new strong, random password.
4. Update your production deployment environment variable with the new connection string.

### Action 2: Regenerate JWT Secrets
Generate two distinct, cryptographically secure 64-byte random hexadecimal secrets:
```bash
# Generate secret for JWT_SECRET:
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Generate a separate secret for REFRESH_TOKEN_SECRET:
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
> **Rule:** `JWT_SECRET` and `REFRESH_TOKEN_SECRET` must never share the same value.

### Action 3: Rotate Cloudinary API Secret (If Active)
1. Navigate to **Cloudinary Console** $\rightarrow$ **Settings** $\rightarrow$ **API Keys**.
2. Generate a new API Key/Secret pair and revoke the previous key pair.
3. Configure the new credentials in your hosting platform dashboard.

### Action 4: Define Strong Initial Administrator Password
1. Choose a strong, unique initial administrator password for `INITIAL_ADMIN_PASSWORD`.
2. Do not use default or reusable passwords.
3. Promptly change the password inside the Story Connect UI upon first login.

---

## 3. Policy & Governance Rules

- **Zero Real Secrets in Code:** Never commit `.env` files or hardcode credentials in source code or markdown documentation.
- **Environment Isolation:** Use platform-native secret stores (e.g., Koyeb Environment Variables, Vercel Environment Variables).
- **Strict CORS:** Set `CLIENT_ORIGIN` to the exact Vercel frontend production URL (`https://<your-app>.vercel.app`).

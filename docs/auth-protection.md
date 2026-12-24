# Account sign-in protection

Registration and login require a short-lived, signed verification challenge. The
browser solves it asynchronously and submits it with the credentials. The API
validates it before password hashing, binds it to the username, action and client
IP, and atomically rejects replays using the existing shared rate-limit RPC.

This is proof of work, not human identity verification. It adds friction to
automated attempts; sustained distributed attacks may require edge rate limiting,
a managed bot challenge, and additional monitoring.

No new environment variable or schema migration is required. Production uses
the existing RUN_SIGNING_SECRET and the existing Supabase sg_rate_limit RPC.
Limits (per 15-minute fixed window): 40 challenge requests per IP, 20 login
attempts per IP, 12 per username, 6 registration attempts per IP and 5 per
username. These count successful as well as unsuccessful attempts; if a limit
is reached, retry after the window expires.

Production maintenance: the existing sg_auth_limits table now also records
one-time challenge use. As traffic increases, schedule periodic removal of
expired buckets, e.g. daily via a privileged database maintenance job:

```sql
delete from public.sg_auth_limits
where window_start < now() - interval '1 day';
```

The cleanup is optional for initial deployment but recommended for long-term
storage hygiene. Do not remove buckets still within the 15-minute window.

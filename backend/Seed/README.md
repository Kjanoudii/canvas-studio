# Seed Data

## Apply

```bash
# From repo root, with the backend running against your local DB:
psql "$CONNECTION_STRING" -f backend/Seed/seed.sql
```

Or via Docker:

```bash
docker exec -i canvas-studio-db psql -U canvas canvas_studio \
  < backend/Seed/seed.sql
```

## What's included

| Table | Records |
|-------|---------|
| Users | 8 (1 Admin, 1 Manager, 1 Employee, 5 Customers) |
| Instructors | 4 |
| Categories | 5 |
| Workshops | 6 |
| WorkshopSessions | 14 (mix of upcoming + past) |
| Bookings | 11 |
| Products | 12 (inc. 2 gift card products) |
| Orders + OrderItems | 6 orders, 10 line items |
| GiftCards | 3 |
| DiscountCodes | 3 |
| ContentBlocks | 5 |
| NewsletterSubscribers | 4 |
| WalkInRevenues | 3 |

## Demo credentials

All demo accounts share the password **`Password123!`**

| Email | Role |
|-------|------|
| admin@canvasstudio.kw | Admin |
| manager@canvasstudio.kw | Manager |
| staff@canvasstudio.kw | Employee |
| sarah@example.com | Customer |
| reem@example.com | Customer |

## Images

Product and workshop images are served via `/api/media/{key}`.
Run the placeholder image script to populate MinIO/local storage:

```bash
node backend/Seed/seed-images.mjs
```

Requires `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, and
`MINIO_BUCKET` to be set in your `.env`.

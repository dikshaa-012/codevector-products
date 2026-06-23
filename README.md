# CodeVector Product Browser Backend

A backend service that supports browsing a large product catalog (~200,000 products) with fast pagination, category filtering, and consistent results while data is changing.

## Tech Stack

* Node.js
* Express
* PostgreSQL (Supabase)
* pg

## Features

* Browse products sorted by newest first
* Filter products by category
* Fast cursor-based pagination
* Snapshot consistency to prevent duplicates and missing products while browsing
* Seed script to generate 200,000 products

## API Endpoints

### Get Products

```http
GET /products
```

Returns the first page of products.

### Filter by Category

```http
GET /products?category=Books
```

Returns products from a specific category.

### Next Page

```http
GET /products?cursor=<cursor>&snapshot=<snapshot>
```

Returns the next page of products using cursor pagination.

### Filter + Pagination

```http
GET /products?category=Books&cursor=<cursor>&snapshot=<snapshot>
```

Returns the next page within a filtered category.

## Example Response

```json
{
  "products": [...],
  "nextCursor": "eyJ1cGRhdGVkQXQiOi...",
  "snapshot": "2026-06-23T21:51:58.967Z"
}
```

## Database Schema

```sql
CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price NUMERIC(10,2) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);
```

## Indexes

### Pagination Index

```sql
CREATE INDEX idx_products_browse
ON products(updated_at DESC, id DESC);
```

### Category + Pagination Index

```sql
CREATE INDEX idx_products_category_browse
ON products(category, updated_at DESC, id DESC);
```

These indexes allow PostgreSQL to efficiently serve sorted and filtered queries without scanning and sorting large portions of the table.

## Pagination Strategy

I chose cursor-based (keyset) pagination instead of offset pagination.

### Why not offset pagination?

Offset pagination can:

* Become slower as offsets grow
* Return duplicate records when new products are inserted
* Skip records when products are updated during browsing

### Why cursor pagination?

The API uses:

```sql
ORDER BY updated_at DESC, id DESC
```

and stores the last seen:

```text
(updated_at, id)
```

inside a cursor.

Subsequent pages use:

```sql
WHERE (updated_at, id) < (...)
```

This allows efficient and consistent pagination.

## Handling Data Changes

The assignment required that users should not see duplicate products or miss products if new products are added or updated while browsing.

To solve this, the API uses a snapshot timestamp.

When the first page is requested:

* A snapshot timestamp is generated
* The timestamp is returned to the client

Subsequent requests reuse the same snapshot:

```sql
updated_at <= snapshot
```

This provides a stable view of the dataset for the duration of the browsing session.

## Seeding Data

The repository includes a seed script that generates 200,000 products.

Instead of inserting rows one-by-one, PostgreSQL's `generate_series()` function is used to create all records inside the database in a single query, making seeding significantly faster.

Run:

```bash
npm run seed
```

## Running Locally

Install dependencies:

```bash
npm install
```

Create a `.env` file:

```env
DATABASE_URL=<your_postgres_connection_string>
PORT=3000
```

Seed data:

```bash
npm run seed
```

Start development server:

```bash
npm run dev
```

## What I Would Improve With More Time

* Automated tests for pagination consistency
* Cursor signing/validation
* Load testing and benchmarking
* API documentation with Swagger/OpenAPI
* Optional caching for frequently accessed categories

## AI Usage

AI was used to help explore pagination approaches, discuss tradeoffs between offset and cursor pagination, and review implementation details. The final design decisions, implementation, testing, and validation were performed manually.

# CatPedia

A cat gallery and moderation web app built with **Astro**, **Supabase**, and **Roboflow**, featuring a two-stage detection pipeline (*Cat Gate* + breed classification), per-device daily submission limits, and an admin dashboard protected by database-backed authentication (`users` table).

## Preview
![Preview Page](./preview.png)
**Live Demo:** [catpedia-detect.vercel.app](https://catpedia-detect.vercel.app)

## Key Features

* **Two-Stage Detection Pipeline (`/api/detect`)**
  * **Stage 1 — Cat Gate:** Filters out non-cat photos (such as humans or random objects) before running breed classification.
  * **Stage 2 — Breed Classifier:** Detects the cat breed and confidence score via the Roboflow Serverless API.
* **Moderated Publishing (`/api/publish`)**
  * Uploads images to Supabase Storage using a unique slugified naming pattern (`<cat-name>-<breed>_<uid>.<ext>`).
  * Saves metadata to `catpedia_cats` with `is_publish: false` by default so submissions enter the *Pending* queue.
  * Enforces per-device daily submission limits using a signed cookie (`DEVICE_ID_SECRET`) and the `cat_submission_daily_limits` table.
* **Admin Dashboard & Auth (`/admin`, `/api/auth/login`, `/api/auth/logout`)**
  * Verifies email and bcrypt `password_hash` against the Supabase `users` table (`role = 'admin'`).
  * Stores the session in a signed `HttpOnly` cookie (`ADMIN_SESSION_SECRET`).
  * Supports filtering by **All**, **Pending**, and **Published**, plus **Publish / Unpublish** actions.

## Tech Stack

* **Framework:** Astro (SSR API routes, `prerender = false`)
* **Styling:** Tailwind CSS
* **Database & Storage:** Supabase (PostgreSQL, Storage, RLS policies)
* **Computer Vision:** Roboflow Serverless Hosted Model API
* **Auth Utility:** `bcryptjs` + HMAC-SHA256 (`node:crypto`)

## Installation

1. **Clone the repository and enter the project directory**
   ```bash
   git clone https://github.com/dndyprd/catpedia
   cd catpedia
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```
   If your environment is missing the packages required by the API and auth routes, install them explicitly:
   ```bash
   npm install @supabase/supabase-js bcryptjs
   npm install -D @types/bcryptjs @types/node
   ```

3. **Create your `.env` file**
   Copy the template below into `.env` at the project root and fill in your Supabase, Roboflow, and secret key values.

4. **Run the development server**
```bash
npm run dev
```

## Environment Variables (`.env`)

```env
# Supabase (Dashboard -> Project Settings -> API)
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_or_service_role_key

# Roboflow (Dashboard -> Settings -> API Keys & Universe model slug)
ROBOFLOW_API_KEY=your_roboflow_api_key
ROBOFLOW_MODEL_CAT_BREED=cat-breeds-detection-vjndm-c2qis/3
ROBOFLOW_MODEL_CAT_GATE=cat-m61zn/34

# Secret Keys (Generate locally)
DEVICE_ID_SECRET=GENERATE_A_LONG_RANDOM_SECRET
ADMIN_SESSION_SECRET=GENERATE_A_LONG_RANDOM_SECRET
```

### Where to Get Each Value

* **`SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`**: Found in your Supabase dashboard under `Project Settings` → `API`. Used strictly server-side in API routes for Storage uploads and database queries.
* **`ROBOFLOW_API_KEY`**: Found in your Roboflow account under `Settings` → `API Keys`.
* **`ROBOFLOW_MODEL_CAT_BREED` & `ROBOFLOW_MODEL_CAT_GATE`**: Model/version slugs from Roboflow. If you don't have your own dataset yet, you can use the defaults above (`cat-breeds-detection-vjndm-c2qis/3` and `cat-m61zn/34`). Note that access to public/forked models depends on your workspace and API key permissions.
* **`DEVICE_ID_SECRET` & `ADMIN_SESSION_SECRET`**: Generate random 32-byte hex secrets locally:
  ```bash
  node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
  ```
  Run the command twice—one for `DEVICE_ID_SECRET` and one for `ADMIN_SESSION_SECRET`.
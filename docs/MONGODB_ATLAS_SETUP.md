# MongoDB Atlas Setup Guide

LearnHub connects to MongoDB Atlas via Mongoose (`backend/config/db.js`) using the `MONGO_URI` environment variable.

## Step-by-Step Setup

1. **Create a MongoDB Atlas Account & Cluster**
   - Sign in at [cloud.mongodb.com](https://cloud.mongodb.com).
   - Create a free **M0 Shared Cluster** in a region close to your backend host (e.g., AWS `us-east-1` or `ap-south-1`).

2. **Create a Database User**
   - Go to **Security → Database Access → Add New Database User**.
   - Choose **Password** authentication, enter a username and strong password (avoid unencoded special characters like `@` or `#`, or URL-encode them).
   - Grant **Read and write to any database** (or scope specifically to your `learnhub` database).

3. **Configure Network Access**
   - Go to **Security → Network Access → Add IP Address**.
   - For local development, click **Add Current IP Address**.
   - For cloud deployment (e.g., Render), either whitelist the Render outbound IPs or configure `0.0.0.0/0` with strong database user credentials and TLS enabled.

4. **Copy the Connection String**
   - Click **Connect → Drivers → Node.js**.
   - Copy the SRV connection string and append the database name (`learnhub`) before query parameters:
     ```text
     mongodb+srv://<username>:<password>@<cluster-url>/learnhub?retryWrites=true&w=majority&appName=LearnHub
     ```

5. **Set Environment Variables**
   - Copy `backend/.env.example` to `backend/.env`:
     ```env
     PORT=5000
     MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/learnhub?retryWrites=true&w=majority
     JWT_SECRET=replace_with_long_random_secret
     NODE_ENV=development
     CLIENT_URL=http://localhost:5173
     ```
   - Never commit `backend/.env` to Git.

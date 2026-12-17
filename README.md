# ⏳ TimeKeeper

**Take control of your time. Stay focused. Make every moment count.**

TimeKeeper is a full-stack productivity and time management application designed to help users organize their schedules, manage deadlines, receive timely reminders, and stay focused on their goals.

Built with React, TypeScript, Node.js, Express, and MongoDB, TimeKeeper combines schedule management, deadline tracking, real-time notifications, and a dedicated focus mode in one application.

## ✨ Features

### 📅 Schedule Management
- Create, view, update, and delete schedules.
- Organize activities with categories.
- Add descriptions and locations.
- Support for all-day events.
- Configure reminders for scheduled activities.

### 🎯 Deadline Management
- Create and manage personal deadlines.
- Track upcoming deadlines with countdowns.
- Monitor deadline status and due dates.

### 🔔 Notifications
- Receive in-app notifications for schedules and deadlines.
- Real-time notification updates using Socket.IO.
- View unread notification counts.
- Mark individual or all notifications as read.
- Delete individual notifications or clear all notifications.

### 🗓️ Calendar
- Monthly, weekly, and daily calendar views.
- Visualize schedules and deadlines.
- Navigate between dates and manage your time more effectively.

### ⏱️ Focus Mode
- Dedicated focus timer.
- Work and break sessions.
- Audio controls for focus sessions.
- Track focus session history.

### 👤 User Profile and Account Management
- User registration and login.
- Secure session-based authentication.
- Update profile information.
- Upload profile pictures using Cloudinary.
- Manage notification preferences.
- Change passwords.
- Delete accounts.

### 🌙 Light and Dark Mode
- Switch between light and dark themes.
- Persistent theme preferences.
- Responsive and theme-aware interface.

## 🛠️ Tech Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Framer Motion
- Lucide React
- Socket.IO Client

### Backend
- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- Zod
- Express Session
- Connect-Mongo
- Socket.IO
- BullMQ
- Redis

### External Services
- MongoDB Atlas — Database hosting
- Upstash Redis — Redis infrastructure
- Cloudinary — Profile image storage

## 🏗️ Project Structure

```text
TimeKeeper/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── jobs/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── server.ts
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── main.tsx
│   └── package.json
│
├── .gitignore
└── README.md
```

*The structure above provides a high-level overview; individual folders may contain additional files.*

## 🚀 Getting Started

Follow these steps to run TimeKeeper locally.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB database (local MongoDB or MongoDB Atlas)
- Redis instance

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/TimeKeeper.git
cd TimeKeeper
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend/` directory and configure the required environment variables:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGODB_URI=your_mongodb_connection_string
SESSION_SECRET=your_secure_session_secret
REDIS_URL=your_redis_connection_url
```

Start the backend development server:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file inside `frontend/`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

### 4. Background Reminder Worker

The reminder worker processes scheduled reminder jobs using BullMQ and Redis.

From the backend directory, open another terminal and run:

```bash
npm run worker
```

Keep the worker running while testing reminder automation.

## 🔐 Security

TimeKeeper includes several security-focused implementations:

- Password hashing with bcrypt.
- Session-based authentication.
- HTTP-only session cookies.
- Protected application routes.
- Server-side request validation using Zod.
- Rate limiting for authentication endpoints.
- Security headers with Helmet.
- CORS configuration.
- User-specific data access controls.

## 🧪 Testing

The backend includes scripts for testing Redis connectivity and reminder-related infrastructure.

Run the available tests from the backend directory:

```bash
npm run test:redis
npm run test:queue
npm run test:reminder
```

## 🖼️ Screenshots

Screenshots and a visual walkthrough of the application will be added here.

## 🌐 Live Demo

**Coming soon.**

## 🔮 Future Improvements

- Email notifications.
- Web Push notifications.
- Additional productivity insights.
- Further improvements to scheduling and reminder automation.

## 👨‍💻 Author

**Abdulkerim Neja**

Software Developer | Cybersecurity & Technology Enthusiast

- GitHub: [@abdulkerimN](https://github.com/abdulkerimN)

## 📄 License

This project is currently available for portfolio and demonstration purposes. A formal license may be added later.
 
---

**TimeKeeper — Plan smarter. Focus better. Achieve more.**

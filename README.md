# 🎬 BookMyShow Capstone

### Your Ultimate Movie Ticket Booking Experience

A full-stack movie ticket booking application inspired by BookMyShow. Users can explore movies, browse theatres and shows, select seats, and book movie tickets through an interactive interface.

**Live Website:** https://book-my-show-capstone.vercel.app

**Backend API:** https://bookmyshow-capstone-hjm8.onrender.com

---

## 📌 Project Overview

BookMyShow Capstone is a full-stack web application developed to provide an online movie ticket booking experience.

The platform includes a React-based frontend and a Node.js/Express backend connected to MongoDB. It supports user authentication, movie listings, theatre and show management, seat selection, bookings, and payment integration.

## ✨ Features

- 🎥 Browse movies and movie posters
- 🔍 Explore available movies
- 🎭 Theatre and show management
- 🪑 Interactive seat selection
- 🎟️ Movie ticket booking
- 🔐 User authentication and authorization
- 👤 User and Admin roles
- 💳 Razorpay payment integration
- ⚡ Real-time communication using Socket.IO
- 📊 Admin dashboard
- 📱 Responsive user interface
- 🔑 GitHub OAuth authentication
- 📧 Email integration

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Axios
- Lucide React
- Socket.IO Client

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcrypt
- Socket.IO
- EventEmitter
- Razorpay
- Passport.js

### Deployment
- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **Version Control:** Git & GitHub

## 📂 Project Structure

```text
BookMyShow-Capstone/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── .env
│
├── .gitignore
└── README.md
```

## ⚙️ Installation & Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/suman0001yadav-ind/BookMyShow-Capstone.git
```

### 2. Navigate to Project Directory

```bash
cd BookMyShow-Capstone
```

### 3. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

Add your own configuration:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

CLIENT_ORIGIN=http://localhost:5173
CLIENT_ORIGINS=http://localhost:5173
```

Add other credentials only if you use the corresponding integrations:

```env
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret

GMAIL_USER=your_email
GMAIL_APP_PASSWORD=your_email_app_password

GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_CALLBACK_URL=your_github_callback_url
```

Start the backend:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 🌐 Live Deployment

The project is deployed using Vercel and Render.

| Component | Platform | Status |
|---|---|---|
| Frontend | Vercel | Live |
| Backend | Render | Live |
| Database | MongoDB Atlas | Connected |

**Live Application:**  
https://book-my-show-capstone.vercel.app

**Backend Health Check:**  
https://bookmyshow-capstone-hjm8.onrender.com/api/health

## 🔐 Security

- Password hashing using bcrypt.
- JWT-based authentication.
- Protected backend routes.
- Role-based authorization.
- Environment variables for sensitive credentials.
- `.env` files should never be committed to GitHub.

## 🎯 Project Goals

- Build a complete full-stack application.
- Understand REST API development.
- Implement authentication and authorization.
- Work with MongoDB and database relationships.
- Implement real-time communication.
- Integrate online payment functionality.
- Learn deployment using Vercel and Render.

## 🚀 Future Improvements

- Movie reviews and ratings.
- Advanced movie search and filters.
- Booking history and downloadable tickets.
- Improved admin analytics.
- Enhanced mobile experience.
- Additional payment and notification features.

## 👨‍💻 Author

**Suman Kumar Yadav**

BCA – Artificial Intelligence & Data Science

- GitHub: https://github.com/suman0001yadav-ind
- LinkedIn: https://www.linkedin.com/in/suman-kumar-yadav-856469366/

---

⭐ If you like this project, consider giving it a star on GitHub!

**Built with ❤️ as a Full-Stack Development Capstone Project.**
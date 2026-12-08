# Sahulat — Home Services Marketplace

**One platform. Every home service. Hassle-free.**

Sahulat is a home services marketplace designed to connect customers with trusted service providers. From plumbing and electrical work to cleaning, appliance repair, painting, and more, Sahulat makes it easier to discover services, book professionals, and manage service requests in one place.

## ✨ Key Features

### 👤 Customer Experience
- Browse and discover available home services.
- Explore service providers and their profiles.
- Book services and manage bookings.
- Track booking status and service progress.
- Manage wallet and transaction history.
- Submit reviews and ratings.
- Receive notifications and updates.

### 🛠️ Service Provider Dashboard
- Manage provider profiles.
- Manage offered services.
- View and respond to booking requests.
- Track active and completed bookings.
- Manage availability.
- Monitor earnings and reviews.
- Receive booking notifications.

### 🛡️ Admin Dashboard
- Manage customers and service providers.
- Manage services and categories.
- Monitor bookings and transactions.
- Review provider verification requests.
- View platform analytics.
- Manage platform settings and notifications.

### ⚙️ Platform Capabilities
- Role-based access control.
- JWT-based authentication.
- REST API architecture.
- MongoDB database integration.
- Real-time communication with Socket.IO.
- Booking and payment workflows.
- Wallet and transaction management.
- Input validation and error handling.

## 🧰 Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT |
| Real-time | Socket.IO |
| API Communication | Axios |
| Version Control | Git & GitHub |

## 📁 Project Structure

```text
Sahulat/
│
├── Backend/
│   ├── docs/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   └── utils/
│   ├── tests/
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── sockets/
│   │   └── types/
│   └── package.json
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js
- npm
- MongoDB database (MongoDB Atlas or local MongoDB)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/harmainfaisall/Sahulat-Hackathon.git
cd Sahulat-Hackathon
```

### 2. Set Up the Backend

```bash
cd Backend
npm install
```

Create a `.env` file in the `Backend` directory and configure the environment variables required by the backend configuration.

Start the backend using the development script configured in `Backend/package.json`.

### 3. Set Up the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend environment variables using `frontend/.env.example`, then start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## 🧪 Testing

Backend test files are available in:

```text
Backend/tests/
```

Run the test command configured in `Backend/package.json`.

## 🔐 Security

- Environment files and sensitive credentials are excluded from version control.
- Authentication and authorization are handled through protected backend routes.
- Never commit database credentials, API keys, or JWT secrets.

## 🎯 Project Vision

Sahulat aims to simplify the way people find and book home services by bringing customers and service professionals together through a convenient digital platform.

Our goal is to make home services more accessible, organized, and reliable.

## 👩‍💻 Developer

**Harmain Faisal**

- GitHub: [@harmainfaisall](https://github.com/harmainfaisall)
- Project: [Sahulat Hackathon](https://github.com/harmainfaisall/Sahulat-Hackathon)

---

<p align="center">
  <strong>Built with ❤️ for a smarter and more convenient way to access home services.</strong>
</p>

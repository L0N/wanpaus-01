# WanPaus Payday Loans

A comprehensive loan management platform built with the MERN stack (MongoDB, Express, React, Node.js) using TypeScript.

## Features

- **Admin Dashboard**: Manage loans, customers, and system settings
- **Customer Portal**: Apply for loans, view loan details, and make payments
- **Secure Authentication**: Session-based admin login and one-time link customer login
- **Loan Management**: Create, approve, and track loans with amortization schedules
- **Payment Processing**: Record regular payments and early lump sum payoffs
- **Reporting**: Generate Excel and PDF reports for loan schedules
- **Security**: Data encryption, input validation, and protection against common web vulnerabilities

## Tech Stack

### Backend
- Node.js + Express
- TypeScript
- MongoDB with Mongoose
- JWT for authentication
- bcrypt for password hashing
- Nodemailer for email notifications

### Frontend
- React
- TypeScript
- Tailwind CSS
- React Router
- Formik + Yup for form validation
- Axios for API requests
- Chart.js for data visualization

## Project Structure

```
wanpaus-01/
├── backend/                # Backend API server
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Custom middleware
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utility functions
│   │   ├── app.ts          # Express app setup
│   │   └── server.ts       # Server entry point
│   ├── tests/              # Backend tests
│   └── package.json        # Backend dependencies
├── frontend/               # React frontend
│   ├── public/             # Static files
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API service functions
│   │   ├── context/        # React context providers
│   │   ├── hooks/          # Custom React hooks
│   │   ├── utils/          # Utility functions
│   │   ├── types/          # TypeScript type definitions
│   │   ├── App.tsx         # Main app component
│   │   └── index.tsx       # Entry point
│   └── package.json        # Frontend dependencies
├── .github/                # GitHub Actions workflows
├── package.json            # Root package.json for scripts
└── README.md               # Project documentation
```

## Getting Started

### Prerequisites
- Node.js (v14+)
- MongoDB
- npm or yarn

### Installation

1. Clone the repository
   ```
   git clone https://github.com/L0N/wanpaus-01.git
   cd wanpaus-01
   ```

2. Install dependencies
   ```
   # Install root dependencies
   npm install
   
   # Install backend dependencies
   cd backend
   npm install
   
   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

3. Set up environment variables
   ```
   # In backend directory, create a .env file
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. Start development servers
   ```
   # Start backend (from backend directory)
   npm run dev
   
   # Start frontend (from frontend directory)
   npm start
   ```

5. Access the application
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000/api

## Deployment

The application is configured for deployment on Render with CI/CD via GitHub Actions.

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgements

- Built for WanPaus Payday Loans
- Created by Frank Manue Jr.


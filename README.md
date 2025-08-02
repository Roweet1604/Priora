# Priora - Multi-User SaaS Workflow Platform

A comprehensive workflow management platform built with React and Firebase, designed for client-employee task management.

## Features

### Authentication & Roles
- **Admin**: Creates client credentials directly in Firebase console
- **Client**: Manages employees and assigns tasks
- **Employee**: Receives and completes assigned tasks

### Client Dashboard
- Add and manage employees
- Assign tasks with priorities and attachments
- Track task progress and completion status
- Download submitted work from employees

### Employee Dashboard
- View assigned tasks with priorities
- Upload completed work (files and text)
- Track completion history

## Tech Stack
- **Frontend**: React 18, Tailwind CSS, Lucide React
- **Backend**: Firebase (Auth, Firestore, Storage)
- **Routing**: React Router DOM
- **Build Tool**: Vite

## Setup Instructions

### 1. Firebase Setup
1. Create a new Firebase project at https://console.firebase.google.com
2. Enable Authentication with Email/Password
3. Create Firestore database in production mode
4. Enable Storage for file uploads
5. Update Firebase config in `src/config/firebase.js`

### 2. Firestore Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null &&
                     exists(/databases/$(database)/documents/users/$(request.auth.uid)) &&
                     resource.data.companyId == get(/databases/$(database)/documents/users/$(request.auth.uid)).data.companyId;
    }
    
    // Tasks collection
    match /tasks/{taskId} {
      allow read, write: if request.auth != null && 
        (resource.data.employeeId == request.auth.uid || 
         resource.data.companyId == get(/databases/$(database)/documents/users/$(request.auth.uid)).data.companyId);
    }
  }
}
```

### 3. Creating Client Accounts (Admin Only)
1. Go to Firebase Console > Authentication
2. Add user manually with email/password
3. Go to Firestore > users collection
4. Add document with user UID as document ID:
```json
{
  "name": "Company Name",
  "email": "client@company.com",
  "role": "client",
  "companyId": "unique-company-id",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### 4. Running the Application
```bash
npm install
npm run dev
```

## File Structure
```
src/
├── components/
│   ├── Login.jsx
│   ├── ClientDashboard.jsx
│   ├── EmployeeDashboard.jsx
│   ├── TaskCard.jsx
│   ├── UploadComponent.jsx
│   └── ProtectedRoute.jsx
├── context/
│   └── AuthContext.jsx
├── services/
│   └── authService.js
├── config/
│   └── firebase.js
└── App.jsx
```

## Usage

### For Clients:
1. Login with credentials provided by admin
2. Add employees in the "Manage Employees" tab
3. Assign tasks in the "Assign Tasks" tab
4. Monitor progress in the "View Tasks" tab
5. Download completed work from employees

### For Employees:
1. Login with credentials provided by client
2. View assigned tasks in the main dashboard
3. Click on tasks to submit completed work
4. Upload files or add text submissions
5. Track completion history in the sidebar

## Security Features
- Role-based authentication
- Protected routes
- Firestore security rules
- File upload validation
- Secure file storage in Firebase Storage

## Support
For technical support or setup assistance, contact the development team.
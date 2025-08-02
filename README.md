# Real-Time Chat Application

A full-featured real-time chat application built with React, Socket.io, MongoDB, and shadcn/ui. This application supports bidirectional messaging, read receipts, typing indicators, and user authentication.

## Features

- **Real-time Messaging**: Instant message delivery using Socket.io
- **User Authentication**: Secure JWT-based authentication system
- **Read Receipts**: See when messages are delivered and read
- **Typing Indicators**: Know when other users are typing
- **Online Status**: See who's currently online
- **Message History**: Persistent message storage with MongoDB
- **Responsive UI**: Built with shadcn/ui components
- **Cross-platform**: Works on Windows, macOS (including M1), and Linux

## Tech Stack

### Backend
- Node.js & Express.js
- Socket.io for real-time communication
- MongoDB with Mongoose ODM
- JWT for authentication
- bcrypt for password hashing

### Frontend
- React 18 with Vite
- Socket.io Client
- Zustand for state management
- shadcn/ui components
- Tailwind CSS
- React Router v6

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn package manager

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd realtime-chat-app
```

### 2. Backend Setup

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env file with your configuration
# Make sure to update:
# - MONGODB_URI (your MongoDB connection string)
# - JWT_SECRET (a secure random string)
# - CLIENT_URL (your frontend URL, default: http://localhost:5173)
```

### 3. Frontend Setup

```bash
# Navigate to client directory
cd ../client

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env file if needed (usually default values work)
# - VITE_API_URL (default: http://localhost:5000/api)
# - VITE_SOCKET_URL (default: http://localhost:5000)
```

## Running the Application

### Development Mode

#### Start MongoDB (if running locally)
```bash
# On macOS
brew services start mongodb-community

# On Windows
# MongoDB should start automatically if installed as a service
# Otherwise, run mongod.exe from the installation directory

# On Linux
sudo systemctl start mongod
```

#### Start the Backend Server
```bash
cd server
npm run dev
```
The server will start on http://localhost:5000

#### Start the Frontend Development Server
```bash
cd client
npm run dev
```
The client will start on http://localhost:5173

### Production Mode

#### Backend
```bash
cd server
npm start
```

#### Frontend
```bash
cd client
npm run build
npm run preview
```

## Platform-Specific Notes

### macOS M1/M2 Silicon

If you encounter issues with node packages on Apple Silicon:

1. Ensure you're using Node.js compiled for ARM64:
   ```bash
   node -p process.arch  # Should output 'arm64'
   ```

2. If you face MongoDB connection issues, ensure MongoDB is installed for ARM64:
   ```bash
   brew install mongodb-community
   ```

3. Clear npm cache if you encounter installation issues:
   ```bash
   npm cache clean --force
   ```

### Windows

1. If MongoDB service doesn't start automatically:
   - Open Services (services.msc)
   - Find "MongoDB Server"
   - Right-click and select "Start"

2. For Socket.io connection issues on Windows, ensure Windows Firewall allows Node.js

3. Use PowerShell or Git Bash for better command-line compatibility

## Usage

1. **Register**: Create a new account with username, email, and password
2. **Login**: Use your email and password to log in
3. **Start Chatting**: 
   - Select a user from the sidebar to start a conversation
   - Type messages and press Enter or click Send
   - See typing indicators when others are typing
   - Check marks show message delivery and read status

## Features in Detail

### Authentication
- JWT tokens stored in localStorage
- Automatic token refresh
- Secure password hashing with bcrypt

### Real-time Features
- **Typing Indicators**: Displayed when a user is actively typing
- **Read Receipts**: 
  - Single check: Message sent
  - Double check: Message delivered
  - Blue double check: Message read
- **Online Status**: Green dot indicates user is online
- **Unread Count**: Shows number of unread messages per conversation

### Message Management
- Messages are stored persistently in MongoDB
- Conversations are automatically created on first message
- Message history is loaded on demand
- Automatic scrolling to latest messages

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `GET /api/auth/users` - Get all users

### Messages
- `GET /api/messages/conversations` - Get user conversations
- `GET /api/messages/conversations/:userId` - Get messages with specific user
- `POST /api/messages/send` - Send a message

### Socket Events
- `send_message` - Send a message
- `typing_start` - Start typing indicator
- `typing_stop` - Stop typing indicator
- `mark_as_read` - Mark messages as read
- `get_conversations` - Request conversations list
- `get_messages` - Request messages for a conversation

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Ensure MongoDB is running
   - Check MongoDB URI in .env file
   - Verify network connectivity

2. **Socket.io Connection Issues**
   - Check if backend server is running
   - Verify CORS settings match your frontend URL
   - Ensure no firewall is blocking connections

3. **Authentication Errors**
   - Clear localStorage and try logging in again
   - Check JWT_SECRET is set in backend .env
   - Verify token expiration settings

4. **Build Errors**
   - Delete node_modules and package-lock.json
   - Run `npm install` again
   - Ensure Node.js version compatibility

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Acknowledgments

- [shadcn/ui](https://ui.shadcn.com/) for the beautiful UI components
- [Socket.io](https://socket.io/) for real-time communication
- [Vite](https://vitejs.dev/) for the blazing fast build tool
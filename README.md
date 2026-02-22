# Tars Chat - Real-time Messaging Application

A production-grade, real-time chat application built for the Tars Fullstack Engineer Internship Coding Challenge 2026. This application features seamless authentication, instant messaging, and a highly interactive UI/UX.

## 🚀 Features

### Core Functionality
- **Authentication**: Secure sign-up/login via Clerk (Email & Social Login).
- **1:1 Direct Messaging**: Private real-time conversations with instant updates.
- **Group Chats**: Create groups with multiple members and a custom group name.
- **User Discovery**: Searchable user list to start new conversations.
- **Real-time Sync**: Powered by Convex for sub-second message delivery.

### Enhanced UI/UX
- **Presence Indicators**: Real-time green indicators for online users.
- **Typing Indicators**: Visual feedback when someone is typing ("Alex is typing...").
- **Unread Badges**: Real-time notification badges in the sidebar.
- **Smart Auto-scroll**: Automatically scrolls to the newest message, with a manual override button ("↓ New messages") when reading history.
- **Soft Delete**: Users can delete their own messages while maintaining conversation flow ("This message was deleted").
- **Message Reactions**: React to messages with emojis (👍 ❤️ 😂 😮 😢) with real-time toggle logic.
- **Responsive Design**: Fully optimized for both Desktop (split-view) and Mobile (navigation-based) layouts.
- **Timestamps**: Smart formatting (Time only for today, Date + Time for older messages).

### Performance & Reliability
- **Skeleton Loaders**: Polished loading states using skeleton screens.
- **Optimistic Updates**: Snappy UI interactions that sync with the backend.

## 🛠️ Tech Stack

- **Frontend**: [Next.js 14](https://nextjs.org/) (App Router), [Tailwind CSS](https://tailwindcss.com/)
- **Backend/DB**: [Convex](https://www.convex.dev/) (Real-time Database & Serverless Functions)
- **Auth**: [Clerk](https://clerk.com/) (Identity Management)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Components**: [shadcn/ui](https://ui.shadcn.com/) (Radix UI)

## 📂 Project Structure

```text
├── convex/               # Backend Schema and Serverless Functions
│   ├── schema.ts         # Database Table Definitions
│   ├── users.ts          # User Logic (Upsert, Presence, Search)
│   ├── conversations.ts  # Chat Logic (Creation, Retrieval, Read status)
│   └── messages.ts       # Messaging Logic (Send, Delete, Reactions, Typing)
├── src/
│   ├── app/              # Next.js Pages & Layouts
│   ├── components/       # UI & Chat-specific Components
│   │   ├── chat/         # Sidebar, ChatArea, MessageBubble, etc.
│   │   └── ui/           # Reusable Radix-based UI Components
│   ├── hooks/            # Custom Hooks (useUserSync, etc.)
│   ├── lib/              # Utility classes and formatters
│   └── middleware.ts     # Clerk Auth Middleware
```

## 🗄️ Database Schema

Theapplication uses a relational-style schema in Convex:
- **`users`**: Stores synchronized Clerk profiles and online status.
- **`conversations`**: Metadata for 1:1 and Group chats.
- **`conversationMembers`**: Pivot table connecting users to conversations.
- **`messages`**: Message content, reactions, and soft-delete flags.
- **`typingIndicators`**: Ephemeral records for real-time typing feedback.

## 🚦 Getting Started

### Prerequisites
- Node.js installed
- Convex account/project
- Clerk account/project

### Installation
1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables in `.env.local`:
   ```bash
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
   CLERK_SECRET_KEY=...
   NEXT_PUBLIC_CONVEX_URL=...
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```
5. In a separate terminal, start the Convex development environment:
   ```bash
   npx convex dev
   ```

## 📄 Documentation Summary
This project demonstrates a complete real-time architecture where every action—from sending a message to a reaction toggle—is synchronized across clients instantly. The UI emphasizes high aesthetics and micro-animations to provide a premium user experience.

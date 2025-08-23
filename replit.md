# Airport AI Monitor

## Overview

Airport AI Monitor is a comprehensive real-time monitoring dashboard for airport equipment management. The application provides centralized monitoring of critical airport infrastructure including ATB (Automated Ticket Booth), BTB (Bag Tag Booth), MSR (Magnetic Stripe Reader), BGR (Boarding Gate Reader), DCP (Document Check Point), and PC (Personal Computer) systems across Check-in, Boarding, and Backoffice areas.

The system features real-time status monitoring, intelligent alerting with AI-powered incident analysis, WhatsApp notifications for critical alerts, and predictive maintenance capabilities. Built as a full-stack TypeScript application, it uses React for the frontend, Express.js for the backend, and PostgreSQL with Drizzle ORM for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client is built with React 18 and TypeScript, utilizing Vite as the build tool for fast development and optimized production builds. The UI framework is based on shadcn/ui components with Radix UI primitives for accessibility and customization. Styling is handled through Tailwind CSS with a custom design system featuring dark theme support and CSS variables for consistent theming.

State management follows a modern approach using TanStack Query (React Query) for server state management and caching, while local state is managed with React hooks. Real-time updates are handled through WebSocket connections that provide live equipment status updates, alert notifications, and system statistics.

The routing system uses Wouter for lightweight client-side navigation, and the component architecture follows a modular approach with reusable UI components, feature-specific components, and clear separation of concerns.

### Backend Architecture
The server is built with Express.js and TypeScript, using ES modules for modern JavaScript support. The application follows a layered architecture with clear separation between routes, services, and data access layers.

The route layer handles HTTP endpoints and WebSocket connections for real-time communication. Service layers include an AI analysis service that integrates with Hugging Face API for incident analysis and maintenance predictions, and a WhatsApp notification service using Twilio for critical alert delivery.

Data persistence is managed through a flexible storage interface that currently supports in-memory storage for development but is designed to easily switch to PostgreSQL with Drizzle ORM for production deployments.

### Database Design
The database schema supports equipment tracking, alert management, system statistics, and user management. Equipment entities include comprehensive metadata for different device types across airport areas. The alert system supports multiple severity levels with AI analysis integration and notification tracking.

Database migrations are handled through Drizzle Kit, and the schema uses PostgreSQL-specific features like JSONB for flexible metadata storage and UUID generation for primary keys.

### Real-time Communication
WebSocket implementation provides bidirectional communication between client and server. The server maintains active connection pools and broadcasts equipment updates, new alerts, and system statistics to connected clients. The client automatically reconnects on disconnection and handles connection state management.

### AI Integration
The AI service integrates with Hugging Face's API for incident analysis and predictive maintenance. It provides fallback analysis when external APIs are unavailable, ensuring system reliability. AI analysis includes severity assessment, maintenance recommendations, and pattern detection for proactive equipment management.

### Authentication and Security
The application includes user management with role-based access control. Session management is implemented with secure cookie handling, and the system supports technician and administrator roles with appropriate permission levels.

## External Dependencies

### Core Dependencies
- **Neon Database**: Serverless PostgreSQL database provider with `@neondatabase/serverless` for connection pooling and edge compatibility
- **Drizzle ORM**: Type-safe database toolkit with PostgreSQL dialect for schema management and migrations
- **Twilio**: Communication platform for WhatsApp business messaging through their API
- **Hugging Face**: AI model hosting platform for natural language processing and incident analysis

### UI and Styling
- **Radix UI**: Comprehensive component library providing accessible, unstyled UI primitives
- **Tailwind CSS**: Utility-first CSS framework for responsive design and dark theme support
- **Lucide React**: Icon library providing consistent iconography throughout the application

### Development and Build Tools
- **Vite**: Fast build tool with hot module replacement for development and optimized production builds
- **TanStack Query**: Powerful data synchronization library for server state management and caching
- **Wouter**: Lightweight client-side routing library
- **TypeScript**: Type-safe JavaScript with strict configuration for enhanced development experience

### Real-time and Communication
- **WebSocket (ws)**: Native WebSocket implementation for real-time bidirectional communication
- **Session Management**: Connect-pg-simple for PostgreSQL session storage

The application is designed for deployment on platforms like Replit with built-in support for development tools and runtime error handling. Environment variables manage API keys, database connections, and service configurations for different deployment environments.
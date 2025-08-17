# Burp Suite Clone

This project is a web-based clone of the Burp Suite application, built with Next.js, TypeScript, and a Node.js backend. It provides a user-friendly interface for web security testing, including features like a proxy, scanner, repeater, and more.

## Project Overview

The application is divided into two main parts: a Next.js frontend and a Node.js backend. The frontend provides the user interface, while the backend handles the core functionality, such as proxying traffic, running scans, and managing data.

### Key Technologies

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express, Socket.IO, SQLite
- **Real-time Communication:** WebSockets are used for real-time updates between the frontend and backend.

## Getting Started

To get the project up and running, you'll need to start both the frontend and backend servers.

### Prerequisites

- Node.js and npm installed on your system.

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   ```

2. **Install frontend dependencies:**
   ```bash
   npm install
   ```

3. **Install backend dependencies:**
   ```bash
   cd server
   npm install
   ```

### Running the Application

1. **Start the backend server:**
   ```bash
   cd server
   npm start
   ```
   The backend will be running at `http://localhost:8080`.

2. **Start the frontend development server:**
   ```bash
   npm run dev
   ```
   The frontend will be running at `http://localhost:3000`.

## Project Structure

The project is organized into the following directories:

- **`app/`**: Contains the main Next.js application files.
- **`components/`**: Reusable React components used throughout the application.
- **`hooks/`**: Custom React hooks for handling API calls and WebSocket connections.
- **`lib/`**: Utility functions and libraries.
- **`server/`**: The Node.js backend server, which handles API requests and WebSocket communication.
- **`styles/`**: Global CSS styles.

## Architecture

```mermaid
graph TD
    subgraph Frontend (Next.js)
        A[Browser] --> B{Next.js App};
        B --> C[Pages & Components];
        C --> D[Hooks];
        D --> E{API Calls};
        D --> F{WebSocket};
    end

    subgraph Backend (Node.js)
        G[Express Server] --> H[API Endpoints];
        G --> I[WebSocket Server];
        H --> J[SQLite Database];
        I --> J;
        G --> K[Proxy];
    end

    E --> H;
    F --> I;
    A --> K;
```

---

## File-by-File Documentation

### `app/` Directory

| File                       | Description                                                                                                                                                           |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `burp-suite-interface.tsx` | The main component of the application, responsible for rendering the overall layout and managing the state of the various tabs and components.                          |
| `globals.css`              | Contains global CSS styles for the application.                                                                                                                       |
| `layout.tsx`               | The main layout component for the application, which wraps around all other pages.                                                                                    |
| `page.tsx`                 | The main page of the application, which renders the `BurpSuiteInterface` component.                                                                                   |

### `components/` Directory

| File                        | Description                                                                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `advisory-card.tsx`         | Displays detailed information about a selected security advisory.                                                                                                     |
| `bapp-store-tab.tsx`        | Renders the BApp Store tab, which allows users to browse and install extensions.                                                                                      |
| `collaborator-tab.tsx`      | Renders the Collaborator tab, which allows users to generate and monitor Collaborator payloads.                                                                       |
| `dashboard-tab.tsx`         | The dashboard tab provides an overview of the application's activity, including active tasks, scan results, and event logs.                                           |
| `event-log-card.tsx`        | Displays a log of events, such as proxy requests and scan status updates.                                                                                             |
| `extensions-tab.tsx`        | Renders the Extensions tab, which allows users to manage installed extensions.                                                                                        |
| `intruder-tab.tsx`          | Renders the Intruder tab, which allows users to perform automated attacks on web applications.                                                                        |
| `issue-activity-card.tsx`   | Displays a list of security issues found during scans.                                                                                                                |
| `navigation-menu.tsx`       | Renders the main navigation menu for the application.                                                                                                                 |
| `organizer-tab.tsx`         | Renders the Organizer tab, which allows users to organize and manage their work.                                                                                      |
| `proxy-tab.tsx`             | Renders the Proxy tab, which allows users to intercept and modify HTTP traffic.                                                                                       |
| `scan-wizard.tsx`           | The scan wizard guides the user through the process of creating a new scan.                                                                                           |
| `sequencer-tab.tsx`         | Renders the Sequencer tab, which allows users to analyze the randomness of session tokens.                                                                            |
| `target-tab.tsx`            | Renders the Target tab, which displays a site map of the target application.                                                                                          |
| `tasks-card.tsx`            | This component displays a list of active and completed tasks, including scans and live tasks.                                                                         |
| `theme-provider.tsx`        | Provides a theme for the application, allowing users to switch between light and dark modes.                                                                          |

### `hooks/` Directory

| File              | Description                                                                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useApi.ts`       | A custom hook for making API calls to the backend.                                                                                                                    |
| `useWebSocket.ts` | A custom hook for establishing and managing a WebSocket connection with the backend.                                                                                  |

### `server/` Directory

| File          | Description                                                                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server.js`   | The main file for the backend server, which sets up the Express server, Socket.IO, and all the API endpoints.                                                           |
| `cert.js`     | Contains functions for generating SSL certificates for the proxy.                                                                                                     |

---

## Troubleshooting

### Progress Bar Not Showing

If the progress bar is not showing up after starting a scan, it may be due to one of the following reasons:

1. **Type Mismatch:** The `Task` interface in `components/dashboard-tab.tsx` may be missing the `status` and `progress` properties. Ensure that the interface is defined as follows:
   ```typescript
   interface Task {
     id: string;
     name: string;
     status: string;
     itemsAdded: number;
     responsesProcessed: number;
     responsesQueued: number;
     progress?: number;
   }
   ```

2. **Incorrect Payload:** The `startScan` function in `app/burp-suite-interface.tsx` may be sending an incorrect payload to the backend. Ensure that the function is sending only the URL, as expected by the `/api/scan` endpoint:
   ```typescript
   const startScan = async (config: any) => {
     try {
       const result = await apiCall("/scan", {
         method: "POST",
         body: JSON.stringify({ url: config.details.urls }),
       });
       // ...
     } catch (err) {
       console.error("Failed to start scan:", err);
     }
   };
   ```

By following these steps and ensuring that the code is up-to-date, you should be able to resolve the issue with the progress bar.

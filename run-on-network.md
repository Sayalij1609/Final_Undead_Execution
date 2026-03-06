# How to run the project on a local network

To run this project and make it accessible to other devices on your local network, follow these steps:

### 1. Identify Your Local IP Address
Open a terminal and run:
```powershell
ipconfig
```
Look for the **IPv4 Address** under your active network adapter (e.g., `192.168.16.4`).

### 2. Start the Project
From the root directory (`f:\updated_undead`), run:
```powershell
npm run dev
```

### 3. Verify Network URLs
The terminal output will show:
- **Server**: `🚀 Server running on http://0.0.0.0:3001`
- **Client (Vite)**: 
  - `➜  Local:   http://localhost:5173/`
  - `➜  Network: http://192.168.16.4:5173/` (Use this URL on other devices)

### Troubleshooting: Port Already in Use
If you see an `EADDRINUSE` error for port `3001` or `5173`, run these commands to clear them:

#### Find and Kill Process on Port 3001
```powershell
netstat -ano | findstr :3001
# Note the PID (last number), then run:
taskkill /f /pid <PID>
```

#### Find and Kill Process on Port 5173
```powershell
netstat -ano | findstr :5173
# Note the PID, then run:
taskkill /f /pid <PID>
```

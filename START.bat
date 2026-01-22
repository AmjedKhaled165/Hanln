@echo off
title Halan - حالاً - Complete System
color 0A
chcp 65001 >nul

echo.
echo  ╔═══════════════════════════════════════════════════╗
echo  ║                                                   ║
echo  ║   🚀 Halan Delivery System - حالاً                ║
echo  ║   Complete System Starter                         ║
echo  ║                                                   ║
echo  ╚═══════════════════════════════════════════════════╝
echo.

:: Update PATH for cloudflared
set PATH=%PATH%;C:\Program Files (x86)\cloudflared;%USERPROFILE%\scoop\shims

:: ==========================================
:: STEP 0: Start PostgreSQL Service
:: ==========================================
echo [0/6] 🗄️  Starting PostgreSQL Database...
net start postgresql-x64-18 >nul 2>&1
if %errorlevel%==0 (
    echo      ✓ PostgreSQL started
) else (
    echo      ✓ PostgreSQL already running
)
timeout /t 2 /nobreak >nul

:: ==========================================
:: STEP 1: Kill all old processes
:: ==========================================
echo [1/6] 🛑 Stopping all old services...
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM cloudflared.exe >nul 2>&1
timeout /t 3 /nobreak >nul
echo      ✓ Old services stopped

:: ==========================================
:: STEP 2: Clear cache for fresh start
:: ==========================================
echo [2/6] 🧹 Clearing cache...
cd /d "c:\Users\Eng.Amjed\Desktop\halan\mobile\tracking-app"
if exist ".expo" rmdir /s /q ".expo" >nul 2>&1
if exist "node_modules\.cache" rmdir /s /q "node_modules\.cache" >nul 2>&1
echo      ✓ Cache cleared

:: ==========================================
:: STEP 3: Start Backend Server
:: ==========================================
echo [3/6] 🖥️  Starting Backend Server (Port 3000)...
cd /d "c:\Users\Eng.Amjed\Desktop\halan\backend"
start "🖥️ Halan Backend" cmd /k "color 0B && echo === BACKEND SERVER === && node src/server.js"
echo      ⏳ Waiting for backend to initialize...
timeout /t 5 /nobreak >nul
echo      ✓ Backend started

:: ==========================================
:: STEP 4: Start Cloudflare Tunnel for API
:: ==========================================
echo [4/6] 🌐 Starting API Tunnel...
start "🌐 API Tunnel" cmd /k "color 0E && echo === API TUNNEL === && echo Copy the URL below for api.ts && echo. && cloudflared tunnel --url http://localhost:3000"
echo      ⏳ Waiting for tunnel to establish...
timeout /t 8 /nobreak >nul
echo      ✓ API Tunnel started

:: ==========================================
:: STEP 5: Start Web App (Expo)
:: ==========================================
echo [5/6] 📱 Starting Web App (Port 8081)...
cd /d "c:\Users\Eng.Amjed\Desktop\halan\mobile\tracking-app"
start "📱 Halan Web App" cmd /k "color 0A && echo === WEB APP === && npx expo start --web --port 8081 --clear --offline"
echo      ⏳ Waiting for web app to compile...
timeout /t 20 /nobreak >nul
echo      ✓ Web App started

:: ==========================================
:: STEP 6: Start Cloudflare Tunnel for Web
:: ==========================================
echo [6/6] 🌍 Starting Web Tunnel...
start "🌍 Web Tunnel" cmd /k "color 0D && echo === WEB TUNNEL === && echo Copy this URL to access from anywhere && echo. && cloudflared tunnel --url http://localhost:8081"
timeout /t 5 /nobreak >nul
echo      ✓ Web Tunnel started

:: ==========================================
:: SUCCESS MESSAGE
:: ==========================================
echo.
echo  ╔═══════════════════════════════════════════════════════════════════╗
echo  ║                                                                   ║
echo  ║   ✅ ALL SERVICES STARTED SUCCESSFULLY!                           ║
echo  ║                                                                   ║
echo  ╠═══════════════════════════════════════════════════════════════════╣
echo  ║                                                                   ║
echo  ║   📍 LOCAL ACCESS:                                                ║
echo  ║      • Web App:  http://localhost:8081                            ║
echo  ║      • API:      http://localhost:3000                            ║
echo  ║                                                                   ║
echo  ╠═══════════════════════════════════════════════════════════════════╣
echo  ║                                                                   ║
echo  ║   🌐 REMOTE ACCESS (check the tunnel windows for URLs):           ║
echo  ║      • "API Tunnel" window → Copy URL for backend                 ║
echo  ║      • "Web Tunnel" window → Copy URL for web access              ║
echo  ║                                                                   ║
echo  ║   ⚠️  IMPORTANT: If tunnel URLs changed, update these files:       ║
echo  ║      mobile/tracking-app/utils/api.ts                             ║
echo  ║      mobile/tracking-app/utils/locationService.ts                 ║
echo  ║      mobile/tracking-app/app/(manager)/driver/[id].tsx            ║
echo  ║      mobile/tracking-app/app/(owner)/driver/[id].tsx              ║
echo  ║      mobile/tracking-app/app/(manager)/orders/index.tsx           ║
echo  ║      mobile/tracking-app/app/(owner)/orders/index.tsx             ║
echo  ║      mobile/tracking-app/app/(driver)/orders/index.tsx            ║
echo  ║                                                                   ║
echo  ╠═══════════════════════════════════════════════════════════════════╣
echo  ║                                                                   ║
echo  ║   📋 TEST ACCOUNTS:                                               ║
echo  ║      ┌──────────────┬─────────────────┬──────────────────────┐    ║
echo  ║      │ Role         │ Username        │ Password             │    ║
echo  ║      ├──────────────┼─────────────────┼──────────────────────┤    ║
echo  ║      │ Owner        │ owner_boss      │ Owner#Hala2026       │    ║
echo  ║      │ Manager      │ hatem_admin     │ Hatem!Admin789       │    ║
echo  ║      │ Courier      │ omar_01         │ Omar@Ride2026        │    ║
echo  ║      │ Courier      │ hamza_03        │ Hamza@Ride2026       │    ║
echo  ║      └──────────────┴─────────────────┴──────────────────────┘    ║
echo  ║                                                                   ║
echo  ╠═══════════════════════════════════════════════════════════════════╣
echo  ║                                                                   ║
echo  ║   🧾 ORDER WORKFLOW:                                                 ║
echo  ║                                                                   ║
echo  ║      1️⃣ Manager creates order                                     ║
echo  ║         └─→ Status: pending                                       ║
echo  ║                                                                   ║
echo  ║      2️⃣ Manager assigns to courier                                ║
echo  ║         └─→ Status: assigned → Courier notified                   ║
echo  ║                                                                   ║
echo  ║      3️⃣ Courier picks up order                                    ║
echo  ║         └─→ Status: picked_up                                     ║
echo  ║                                                                   ║
echo  ║      4️⃣ Courier enters prices and completes                       ║
echo  ║         └─→ Status: delivered → Manager/Owner notified            ║
echo  ║                                                                   ║
echo  ║      ❌ Cancel: Manager/Owner can cancel at any time               ║
echo  ║         └─→ Status: cancelled → Removed from courier list         ║
echo  ║                                                                   ║
echo  ║   💰 INVOICE: Subtotal + Delivery = Grand Total                   ║
echo  ║                                                                   ║
echo  ╠═══════════════════════════════════════════════════════════════════╣
echo  ║                                                                   ║
echo  ║   ✨ RECENT UPDATES (Jan 21, 2026):                                  ║
echo  ║                                                                  ║
echo  ║   🔔 Real-Time Notifications:                                     ║
echo  ║      • Socket.io live updates between all users                   ║
echo  ║      • Order completion notifies Manager/Owner instantly          ║
echo  ║      • Price updates sync in real-time                            ║
echo  ║      • New orders appear without page refresh                     ║
echo  ║                                                                   ║
echo  ║   📦 Order System Improvements:                                   ║
echo  ║      • Courier can edit prices (pending/assigned/picked_up)       ║
echo  ║      • Complete Order button shows for active orders              ║
echo  ║      • Order status: pending→assigned→picked_up→delivered         ║
echo  ║      • Cancelled orders hidden from courier list                  ║
echo  ║      • Fixed "Complete Order" notification to Manager/Owner       ║
echo  ║                                                                   ║
echo  ║   🗺️ Navigation Updates:                                          ║
echo  ║      • Removed unused Explore page                                ║
echo  ║      • Map page restored in courier navigation                    ║
echo  ║      • Driver tabs: Home, Orders, Map                             ║
echo  ║                                                                   ║
echo  ║   🔧 Bug Fixes (Latest):                                          ║
echo  ║      • Fixed "inconsistent types" - parseInt for all IDs          ║
echo  ║      • Fixed parseFloat for prices and totals                     ║
echo  ║      • Fixed SQL multiplication error in updateOrderItemPrices    ║
echo  ║      • Calculate total_price in JavaScript not SQL                ║
echo  ║      • Fixed courier ID type in updateOrderItemPrices             ║
echo  ║      • Fixed courier ID type in completeOrder                     ║
echo  ║      • Fixed Socket.io connection issues                          ║
echo  ║      • Fixed order cancellation from Manager/Owner                ║
echo  ║      • Remember Me login feature                                  ║
echo  ║      • Added detailed console logging for debugging               ║
echo  ║      • Enhanced Alert notifications with order details            ║
echo  ║                                                                   ║
echo  ╠═══════════════════════════════════════════════════════════════════╣
echo  ║                                                                   ║
echo  ║   📡 SOCKET.IO EVENTS:                                            ║
echo  ║      • order-completed     → When courier delivers order          ║
echo  ║      • order-prices-updated → When courier sets prices            ║
echo  ║      • new-order           → When new order created               ║
echo  ║      • order_cancelled     → When order is cancelled              ║
echo  ║      • courier-{userId}    → Courier-specific events              ║
echo  ║                                                                   ║
echo  ╠═══════════════════════════════════════════════════════════════════╣
echo  ║                                                                   ║
echo  ║   �🛑 TO STOP: Close this window (will stop all services)          ║
echo  ║                                                                   ║
echo  ╚═══════════════════════════════════════════════════════════════════╝
echo.

:: Open browser automatically
echo Opening browser...
start http://localhost:8081

:MENU
echo.
echo ═══════════════════════════════════════════════════════════════════════
echo   Press [R] to RESTART Backend + Web App    Press [Q] to QUIT
echo ═══════════════════════════════════════════════════════════════════════
choice /c RQ /n /m "Choose option: "
if errorlevel 2 goto QUIT
if errorlevel 1 goto RESTART

:RESTART
echo.
echo  Restarting Backend + Web App...
echo.

:: Kill only the Backend and Web App windows
taskkill /FI "WINDOWTITLE eq Halan Backend*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Halan Web App*" /F >nul 2>&1
timeout /t 2 /nobreak >nul

:: Restart Backend
echo      Restarting Backend Server...
cd /d "c:\Users\Eng.Amjed\Desktop\halan\backend"
start "Halan Backend" cmd /k "color 0B && echo === BACKEND SERVER === && node src/server.js"
timeout /t 3 /nobreak >nul
echo      Backend restarted

:: Restart Web App
echo      Restarting Web App...
cd /d "c:\Users\Eng.Amjed\Desktop\halan\mobile\tracking-app"
start "Halan Web App" cmd /k "color 0A && echo === WEB APP === && npx expo start --web --port 8081 --clear --offline"
timeout /t 5 /nobreak >nul
echo      Web App restarted

echo.
echo  Restart complete! Tunnels are still running.
echo.
goto MENU

:QUIT
echo.
echo Stopping all services...
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM cloudflared.exe >nul 2>&1
echo All services stopped. Goodbye!
timeout /t 2 /nobreak >nul

@echo off
echo Installing Collaborative Editor...
echo.

echo Step 1: Installing Node.js dependencies...
call npm install

echo.
echo Step 2: Starting MongoDB (if using Docker)...
docker run -d -p 27017:27017 --name mongodb-collab mongo:7.0 2>nul
if %errorlevel% neq 0 (
    echo MongoDB container might already be running or Docker is not available.
    echo Make sure MongoDB is running on localhost:27017
)

echo.
echo Step 3: Setting up environment...
if not exist .env (
    echo Creating .env file...
    copy .env.example .env 2>nul || (
        echo PORT=5000 > .env
        echo CLIENT_URL=http://localhost:3000 >> .env
        echo MONGODB_URI=mongodb://localhost:27017/collaborative-editor >> .env
        echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production >> .env
        echo NODE_ENV=development >> .env
    )
)

echo.
echo Step 4: Installation complete!
echo.
echo To start the application:
echo   npm run dev    (starts both client and server)
echo   npm run dev:server  (starts only the backend server)
echo   npm run dev:client  (starts only the static file server)
echo.
echo Access the application at: http://localhost:3000
echo.
pause

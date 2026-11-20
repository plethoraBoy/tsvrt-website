@echo off
start "POS Backend" cmd /k "cd backend && npm run dev"
start "POS Frontend" cmd /k "cd frontend && npm run dev"
echo Started backend (4000) and frontend (5173).
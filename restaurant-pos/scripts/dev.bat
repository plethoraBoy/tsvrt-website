@echo off
start "POS Backend" cmd /k "yarn workspace @restaurant-pos/backend dev"
start "POS Frontend" cmd /k "yarn workspace frontend dev"
echo Started backend (4000) and frontend (5173).

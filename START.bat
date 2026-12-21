@echo off
chcp 65001 >nul
echo საიტი ირთვება... გთხოვთ მოიცადოთ.

:: 1. ბექენდის გაშვება ცალკე ფანჯარაში
start "Backend (FastAPI)" cmd /k "cd /d "%~dp0backend" && python -m uvicorn main:app --reload --port 8000"

:: 2. ფრონტენდის გაშვება ცალკე ფანჯარაში
start "Frontend (React)" cmd /k "cd /d "%~dp0frontend" && npm run dev"

:: 3. 3 წამის მოცდა და ბრაუზერის ავტომატური გახსნა
timeout /t 3 /nobreak >nul
start http://localhost:5173
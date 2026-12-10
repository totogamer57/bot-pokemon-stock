@echo off
REM Double-clic : lance la surveillance King Jouet / Fnac / Cultura / Carrefour / Smyths (laisse cette fenetre ouverte)
cd /d "%~dp0"
if not exist node_modules call npm install
npm run navigateur
pause

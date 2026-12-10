@echo off
REM Double-clic : lance la surveillance King Jouet / Fnac / Cultura / Carrefour / Smyths (laisse cette fenetre ouverte)
cd /d "%~dp0"
if not exist node_modules call npm install
:debut
npm run navigateur
echo Redemarrage dans 10 s (ferme cette fenetre pour arreter)
timeout /t 10 >nul
goto debut

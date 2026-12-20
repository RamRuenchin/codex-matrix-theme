@echo off
setlocal
node "%~dp0node_modules\electron\cli.js" "%~dp0main.js"
exit /b %errorlevel%

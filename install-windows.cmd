@echo off
setlocal
pushd "%~dp0desktop" || exit /b 1
call npm.cmd ci --ignore-scripts --omit=optional --no-audit --no-fund
if errorlevel 1 (popd & exit /b 1)
set "NODE_USE_ENV_PROXY=1"
node setup.js
if errorlevel 1 (popd & exit /b 1)
node test.js
set "rc=%errorlevel%"
popd
exit /b %rc%

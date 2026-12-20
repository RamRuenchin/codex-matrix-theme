@echo off
setlocal
pushd "%~dp0" || exit /b 1
where codex >nul 2>&1 || (echo Install Codex CLI first. & popd & exit /b 1)
call npm.cmd ci --ignore-scripts --no-audit --no-fund
if errorlevel 1 (popd & exit /b 1)
set "NODE_USE_ENV_PROXY=1"
node setup.js
set "rc=%errorlevel%"
popd
exit /b %rc%

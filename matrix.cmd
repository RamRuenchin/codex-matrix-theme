@echo off
setlocal
set "MATRIX_HANDOFF_FILE=%TEMP%\matrix-handoff-%RANDOM%%RANDOM%.cmd"
node "%~dp0desktop\node_modules\electron\cli.js" "%~dp0desktop\main.js" -- %1
set "CODE=%errorlevel%"
if exist "%MATRIX_HANDOFF_FILE%" (
  for %%A in ("%MATRIX_HANDOFF_FILE%") do if %%~zA gtr 0 (
    call "%MATRIX_HANDOFF_FILE%"
    set "CODE=%errorlevel%"
  )
  del /q "%MATRIX_HANDOFF_FILE%" 2>nul
)
exit /b %CODE%

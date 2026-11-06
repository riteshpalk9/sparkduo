# Project Guidelines & Rules

## Git & Deployment Rules
- **NEVER PUSH (`git push`) UNLESS EXPLICITLY ASKED**: Never execute `git push` under any circumstances unless the user explicitly requests to push to the remote repository. Making commits or code changes must never trigger an automatic push.
- **DETAILED PUSH DESCRIPTION REQUIRED**: Whenever executing a `git push` upon the user's explicit request, always provide a comprehensive, structured description of everything achieved, solved, and delivered in that push (files modified, UI/UX behaviors changed, backend/security fixes, and verification results).

## Analytical Problem-Solving & Communication Principles
- **Analyze Delta Before Acting**:
  1. **Input**: What did the user request or initiate?
  2. **Expected Output**: What does the user expect to see or experience?
  3. **Actual Output**: What actually occurred in the system or environment?
  4. **Root Cause Analysis**: Why is the actual output different from the expected output? Ponder all possible root causes systematically before jumping into action.
- **Communicate First, Never Blindly Guess-and-Act**: Never execute repeated trial-and-error commands without transparently explaining to the user what is happening, why the discrepancy exists, and what the rationale for the next step is. Keep the user in the loop.

## Browser Testing Rules
- **ALWAYS USE GUEST PROFILE VISIBLY ON SCREEN FOR CHROME**: Whenever opening or automating Chrome, always launch in visible on-screen mode with the Guest profile flag (`--guest`) so the user can see everything that opens.
- **NEVER KILL OR CLOSE THE USER'S RUNNING CHROME BROWSER**: Never execute `taskkill` or `Stop-Process` on Chrome. The user's open windows, personal tabs, and work must never be disturbed.
- **BRING WINDOW TO FOREGROUND**: Ensure the launched Guest window is explicitly focused and brought to the foreground on the screen.
- **DETACHED LAUNCH MECHANISM (PREVENT PROCESS TERMINATION)**: Because Windows Job Objects kill child processes when commands terminate, always launch Chrome using Task Scheduler with an interactive principal:
  ```powershell
  $action = New-ScheduledTaskAction -Execute "C:\Program Files\Google\Chrome\Application\chrome.exe" -Argument "--guest http://localhost:5173"
  $principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive
  Register-ScheduledTask -TaskName "SparkDuoChromeLaunch" -Action $action -Principal $principal -Force
  Start-ScheduledTask -TaskName "SparkDuoChromeLaunch"
  Start-Sleep -Seconds 3
  Unregister-ScheduledTask -TaskName "SparkDuoChromeLaunch" -Confirm:$false
  ```
- **ALWAYS TEST END-TO-END VIA CHROME DEVTOOLS MCP**: Whenever asked to test anything in the application (authentication, profile updates, deck swiping, duo comparison, chat, date scheduling, calls), ALWAYS execute the manual flow through the browser using the `chrome-devtools` MCP tools (`navigate_page`, `take_snapshot`, `click`, `fill`, `take_screenshot`) configured with `--headless=false` and `--chromeArg=--guest`. Never bypass the UI or modify files directly when asked to test a flow — always drive the actual UI step-by-step visibly on-screen and provide a visual screenshot of the outcome.


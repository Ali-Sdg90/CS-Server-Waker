# CS-Server-Waker

![Node.js](https://img.shields.io/badge/Node.js-18.x-green) ![Windows](https://img.shields.io/badge/Platform-Windows-blue) ![IMAP](https://img.shields.io/badge/Email-IMAP-yellow)

> **Automate server recovery for cron failures.**


## Overview

**CS-Server-Waker** is a lightweight Node.js utility designed for the [CS_Internship](https://github.com/cs-internship) program. It monitors your email inbox for cron failure alerts and automatically opens up to three predefined server URLs in Google Chrome (minimized), helping you quickly restore access or trigger recovery actions.


## Features

-   **IMAP Email Monitoring:** Listens for new emails with subjects like `Cronjob failed:`.
-   **Automated Chrome Launch:** Opens up to 3 URLs in a single, minimized Chrome window.
-   **Customizable:** Configure Chrome path, user data directory, and URLs via `.env`.
-   **Windows-Ready:** Includes PowerShell and batch scripts for easy startup.
-   **Logging:** All actions and errors are logged to `service/logs/app.log`.
-   **Notifications:** Desktop notifications for key events and errors.
-   **Packaged EXE:** Easily build a standalone Windows executable.


## How It Works

1. **IMAP Connection:** Connects to your email inbox using credentials from `.env`.
2. **Inbox Watch:** Waits for new mail; if a subject matches `Cronjob failed:`, triggers recovery.
3. **Chrome Launch:** Opens the specified URLs in Chrome, minimized, using PowerShell for best UX.
4. **Logging & Notification:** Logs all events and sends desktop notifications for visibility.


## Installation

1. **Clone the repository:**
    ```sh
    git clone https://github.com/Ali-Sdg90/CS-Server-Waker.git
    cd CS-Server-Waker/service
    ```
2. **Install dependencies:**
    ```sh
    npm install
    ```
3. **Create your `.env` file:**
   Copy `.env.example` (if available) or create `.env` in the `service` folder:
    ```env
    EMAIL=your_email@example.com
    APP_PASSWORD=your_app_password
    IMAP_HOST=imap.gmail.com
    IMAP_PORT=993
    URL_1=https://your-server-url-1.com
    URL_2=https://your-server-url-2.com
    URL_3=https://your-server-url-3.com
    CHROME_EXE=C:\Program Files\Google\Chrome\Application\chrome.exe
    CHROME_USER_DATA_DIR=chrome-profile
    ```


## Usage

-   **Start with PowerShell (hidden window):**
    ```sh
    start-cs-server-hidden.ps1
    ```
-   **Start with Batch (visible window):**
    ```sh
    start-server.bat
    ```
-   **Directly with Node.js:**
    ```sh
    node app.js
    ```


## Packaging as EXE (Optional)

-   Build a standalone Windows executable using [pkg](https://github.com/vercel/pkg):
    ```sh
    npm run build:exe
    ```
    Output: `dist/CS-Server-Waker.exe`


## Logging

-   All logs are written to `service/logs/app.log`.
-   Console output is also available for real-time monitoring.


## Troubleshooting

-   **IMAP errors:** Check your `.env` credentials and IMAP settings.
-   **Chrome not opening:** Verify `CHROME_EXE` path in `.env`.
-   **No notifications:** Ensure desktop notifications are enabled.
-   **Logs not written:** Confirm `service/logs` directory exists and is writable.


## License

This project is licensed under the ISC License. See [LICENSE](LICENSE) for details.

## Author

[**Ali Sadeghi**](https://github.com/Ali-Sdg90)


## Contributing

Pull requests and suggestions are welcome! For major changes, please open an issue first to discuss what you would like to change.


## Acknowledgements

-   [node-notifier](https://github.com/mikaelbr/node-notifier)
-   [winston](https://github.com/winstonjs/winston)
-   [imap](https://github.com/mscdex/node-imap)
-   [pkg](https://github.com/vercel/pkg)

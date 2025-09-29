// app.js — pkg-ready version
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const Imap = require("imap");
const notifier = require("node-notifier");
const winston = require("winston");

// ------------- appDir & dotenv -------------
const appDir =
    typeof process.pkg !== "undefined"
        ? path.dirname(process.execPath)
        : __dirname;

// load .env from appDir so .env next to the exe is used when packaged
require("dotenv").config({ path: path.join(appDir, ".env") });

// ------------- Logging (winston) -------------
const logsDir = path.join(appDir, "logs");
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const logger = winston.createLogger({
    level: "info",
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(
            ({ timestamp, level, message }) =>
                `${timestamp} ${level}: ${message}`
        )
    ),
    transports: [
        new winston.transports.File({
            filename: path.join(logsDir, "app.log"),
        }),
        new winston.transports.Console(),
    ],
});

// ------------- Notifications -------------
function sendNotification(title, message) {
    logger.info(`${title} - ${message}`);
    notifier.notify(
        {
            title,
            message,
            // icon: path.join(appDir, 'icon.png'), // optional (icon next to exe)
            sound: false,
            wait: false,
        },
        (err) => {
            if (err) logger.warn("Notification error: " + (err.message || err));
        }
    );
}

// ------------- Chrome helper -------------
// Allow override of chrome path from .env (CHROME_EXE)
function getChromeExecutablePath() {
    const envPath = process.env.CHROME_EXE && process.env.CHROME_EXE.trim();
    const candidates = [];
    if (envPath) candidates.push(envPath);
    candidates.push(
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    );
    candidates.push(
        "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
    );
    // fallback to PATH name
    candidates.push("chrome");

    for (const p of candidates) {
        try {
            if (fs.existsSync(p) || p === "chrome") return p;
        } catch (e) {
            // ignore
        }
    }
    return "chrome";
}

/**
 * Open up to 3 URLs in a single Chrome window and try to start minimized.
 * If CHROME_USER_DATA_DIR is relative it will be created under appDir.
 */
function openUrlsSingleWindowMinimized(urls = []) {
    const toOpen = (urls || []).filter(Boolean).slice(0, 3);
    if (!toOpen.length) {
        logger.info("openUrlsSingleWindowMinimized: no URLs provided");
        return;
    }

    const chromeExe = getChromeExecutablePath();

    // resolve user-data-dir relative to appDir if provided and relative
    let userDataDir = process.env.CHROME_USER_DATA_DIR;
    if (userDataDir && !path.isAbsolute(userDataDir)) {
        userDataDir = path.join(appDir, userDataDir);
    }
    if (userDataDir) {
        try {
            fs.mkdirSync(userDataDir, { recursive: true });
        } catch (e) {
            logger.warn("Could not create CHROME_USER_DATA_DIR: " + e.message);
            userDataDir = null;
        }
    }

    const args = ["--new-window"];
    if (userDataDir) args.push(`--user-data-dir=${userDataDir}`);
    for (const u of toOpen) args.push(u);

    // Try PowerShell Start-Process with -WindowStyle Minimized (Windows)
    const argListForPs = args
        .map((a) => `'${a.replace(/'/g, "''")}'`)
        .join(",");
    const psCmd = `Start-Process -FilePath '${chromeExe.replace(
        /'/g,
        "''"
    )}' -ArgumentList ${argListForPs} -WindowStyle Minimized`;
    const fullCmd = `powershell -NoProfile -Command "${psCmd}"`;

    exec(fullCmd, (err) => {
        if (!err) {
            logger.info("Opened URLs in a single Chrome window (PowerShell).");
            // sendNotification("CS-Server-Waker", "Opened URLs (minimized).");
            return;
        }

        logger.warn("PowerShell approach failed: " + (err?.message || err));
        // Fallback: direct chrome command with --start-minimized
        const fallbackArgs = ["--new-window", "--start-minimized"];
        if (userDataDir) fallbackArgs.push(`--user-data-dir=${userDataDir}`);
        const fallbackCmd = `${chromeExe} ${fallbackArgs.join(" ")} ${toOpen
            .map((u) => `"${u}"`)
            .join(" ")}`;

        exec(fallbackCmd, (err2) => {
            if (err2) {
                logger.error(
                    "Fallback chrome command failed: " + (err2?.message || err2)
                );
                sendNotification(
                    "CS-Server-Waker",
                    "Failed to open URLs: " + (err2?.message || err2)
                );
            } else {
                logger.info(
                    "Opened URLs in a single Chrome window (fallback)."
                );
                sendNotification(
                    "CS-Server-Waker",
                    "Opened URLs (minimized) (fallback)."
                );
            }
        });
    });
}

// ------------- IMAP Setup -------------
const imap = new Imap({
    user: process.env.EMAIL,
    password: process.env.APP_PASSWORD,
    host: process.env.IMAP_HOST || "imap.gmail.com",
    port: Number(process.env.IMAP_PORT || 993),
    tls: true,
    tlsOptions: { rejectUnauthorized: false },
});

function openInbox(cb) {
    imap.openBox("INBOX", false, cb);
}

imap.once("ready", function () {
    sendNotification(
        "CS-Server-Waker",
        "Hello Ali :)\nService started — IMAP connected"
    );
    openInbox(function (err, box) {
        if (err) {
            logger.error("openInbox error: " + (err?.message || err));
            sendNotification(
                "CS-Server-Waker",
                "IMAP openBox error: " + (err?.message || err)
            );
            return;
        }
        logger.info("IMAP ready — watching inbox for new mail...");
        imap.on("mail", function (numNewMsgs) {
            const seq = `${box.messages.total - numNewMsgs + 1}:${
                box.messages.total
            }`;
            const fetch = imap.seq.fetch(seq, {
                bodies: "HEADER.FIELDS (FROM SUBJECT DATE)",
                struct: false,
            });

            fetch.on("message", function (msg) {
                let headers = "";
                msg.on("body", function (stream) {
                    stream.on("data", (chunk) => {
                        headers += chunk.toString("utf8");
                    });
                });

                msg.once("end", function () {
                    const subjectMatch = headers.match(/Subject:\s*(.*)/i);
                    const subject = subjectMatch ? subjectMatch[1].trim() : "";
                    logger.info("New mail subject: " + subject);
                    if (subject.startsWith("Cronjob failed:")) {
                        sendNotification(
                            "CS-Server-Waker",
                            "Cronjob failed detected — opening URLs"
                        );
                        openUrlsSingleWindowMinimized([
                            process.env.URL_1,
                            process.env.URL_2,
                            process.env.URL_3,
                        ]);
                    }
                });
            });

            fetch.once("error", function (err) {
                logger.error("Fetch error: " + ((err && err.message) || err));
                sendNotification(
                    "CS-Server-Waker",
                    "IMAP fetch error: " + ((err && err.message) || err)
                );
            });
        });
    });
});

imap.once("error", function (err) {
    logger.error("IMAP error: " + ((err && err.message) || err));
    sendNotification(
        "CS-Server-Waker",
        "IMAP error: " + ((err && err.message) || err)
    );
});

imap.once("end", function () {
    logger.info("Connection ended");
    sendNotification("CS-Server-Waker", "IMAP connection ended");
});

imap.connect();

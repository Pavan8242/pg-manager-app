/**
 * googleDrive.js — Google Drive OAuth2 + file upload
 *
 * Two auth paths depending on platform:
 *
 *  • Web (browser)  — Google Identity Services (GIS) implicit grant flow.
 *                     The GIS script is loaded in index.html.
 *
 *  • Native Android — Opens Google's OAuth URL in a Chrome Custom Tab via
 *                     @capacitor/browser. The user signs in in a real browser
 *                     window (which Google allows), then Google redirects back
 *                     to the app via the deep link:
 *                       com.schoolmanager.app://oauth2redirect
 *                     The app listens for that App URL Open event, extracts the
 *                     access_token from the fragment, and resolves the promise.
 *
 * Client ID is in src/constants.js → GOOGLE_CLIENT_ID
 * Deep link intent filter is registered in AndroidManifest.xml
 */

import { GOOGLE_CLIENT_ID } from "../constants.js";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";

const DRIVE_SCOPE     = "https://www.googleapis.com/auth/drive.file";
const TOKEN_STORE_KEY = "sm_gdrive_token";
const FOLDER_NAME     = "School Manager Backups";

// Redirect URI registered in Google Cloud Console for the Android app
// Must exactly match what you add in Google Console → OAuth 2.0 → Authorized redirect URIs
const NATIVE_REDIRECT_URI = "com.schoolmanager.app://oauth2redirect";

// ─── Platform detection ──────────────────────────────────────────────────

/** Returns true when running inside Capacitor (native Android/iOS). */
function isNativeApp() {
  return !!(
    window.Capacitor &&
    window.Capacitor.isNativePlatform &&
    window.Capacitor.isNativePlatform()
  );
}

// ─── Secure store wrapper ────────────────────────────────────────────────

const secureStore = {
  get:    (key) => localStorage.getItem(key),
  set:    (key, val) => localStorage.setItem(key, val),
  remove: (key) => localStorage.removeItem(key),
};

// ─── Token store ─────────────────────────────────────────────────────────

function saveGToken(tokenObj) {
  secureStore.set(TOKEN_STORE_KEY, JSON.stringify(tokenObj));
}

function getGToken() {
  try {
    return JSON.parse(secureStore.get(TOKEN_STORE_KEY));
  } catch {
    return null;
  }
}

function clearGToken() {
  secureStore.remove(TOKEN_STORE_KEY);
}

/** Returns true if we have a stored (possibly not yet expired) token. */
export function isGDriveConnected() {
  const t = getGToken();
  return !!(t && t.access_token);
}

// ─── Network check ────────────────────────────────────────────────────────

async function checkNetworkConnectivity() {
  return navigator.onLine !== false;
}

// ─── Web: wait for GIS ────────────────────────────────────────────────────

function waitForGIS(timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) { resolve(); return; }
    const start = Date.now();
    const iv = setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        clearInterval(iv);
        resolve();
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(iv);
        reject(new Error(
          "Google Sign-In could not load. Please check your internet connection and try again."
        ));
      }
    }, 100);
  });
}

// ─── Web: sign in via GIS ────────────────────────────────────────────────

function signInWithGIS() {
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope:     DRIVE_SCOPE,
      callback:  (response) => {
        if (response.error) {
          reject(new Error(response.error_description || response.error));
          return;
        }
        const tokenObj = {
          access_token: response.access_token,
          expires_at:   Date.now() + (Number(response.expires_in) - 60) * 1000,
        };
        saveGToken(tokenObj);
        resolve(tokenObj.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || "Google sign-in was cancelled"));
      },
    });
    client.requestAccessToken({ prompt: "consent" });
  });
}

// ─── PKCE helpers ─────────────────────────────────────────────────────────

/** Generate a cryptographically random base64url string of given byte length. */
function generateRandom(byteLength = 32) {
  const arr = new Uint8Array(byteLength);
  crypto.getRandomValues(arr);
  return btoa(String.fromCharCode(...arr))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** SHA-256 of a string, returned as base64url. */
async function sha256Base64url(plain) {
  const encoder = new TextEncoder();
  const data    = encoder.encode(plain);
  const digest  = await crypto.subtle.digest("SHA-256", data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ─── Native: sign in via Chrome Custom Tab (PKCE) ─────────────────────────

/**
 * Opens Google's OAuth2 URL in a Chrome Custom Tab using PKCE authorization
 * code flow — the only flow Google allows for custom URI scheme redirects
 * on native apps.
 *
 * Race-safe approach:
 *  1. Pre-allocate the redirect Promise (resolve fn stored before anything async)
 *  2. Register appUrlOpen listener (awaited so it's definitely active)
 *  3. Open Chrome Custom Tab
 *  4. Await the redirect URL from the deep link
 *  5. Exchange code for token
 */
async function signInWithCustomTab() {
  const codeVerifier  = generateRandom(32);
  const codeChallenge = await sha256Base64url(codeVerifier);

  const params = new URLSearchParams({
    client_id:             GOOGLE_CLIENT_ID,
    redirect_uri:          NATIVE_REDIRECT_URI,
    response_type:         "code",
    scope:                 DRIVE_SCOPE,
    prompt:                "select_account",
    access_type:           "online",
    code_challenge:        codeChallenge,
    code_challenge_method: "S256",
  });
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

  // Pre-allocate the promise so resolve is captured before any async work
  let resolveRedirect;
  const redirectPromise = new Promise((res) => { resolveRedirect = res; });

  // Register listener — awaited so it is definitely active before browser opens
  const handle = await App.addListener("appUrlOpen", (event) => {
    const url = event.url || "";
    if (!url.startsWith("com.schoolmanager.app://oauth2redirect")) return;
    handle.remove();
    Browser.close().catch(() => {});
    resolveRedirect(url);
  });

  // Open the Chrome Custom Tab — do NOT await (it resolves when tab opens,
  // not when it closes; we need to keep running to await the redirect promise)
  Browser.open({ url: authUrl, windowName: "_self" }).catch(() => {});

  // Wait for deep link to come back
  const redirectUrl = await redirectPromise;

  // Parse code from the redirect
  const query = redirectUrl.includes("?") ? redirectUrl.split("?")[1].split("#")[0] : "";
  const qs    = new URLSearchParams(query);
  const code  = qs.get("code");
  const error = qs.get("error");

  if (error) {
    throw new Error(
      error === "access_denied"
        ? "Google sign-in was cancelled."
        : `Google sign-in failed: ${error}`
    );
  }
  if (!code) {
    throw new Error("No authorization code received from Google.");
  }

  // Exchange code for access token
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method:  "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body:    new URLSearchParams({
      code,
      client_id:     GOOGLE_CLIENT_ID,
      redirect_uri:  NATIVE_REDIRECT_URI,
      grant_type:    "authorization_code",
      code_verifier: codeVerifier,
    }).toString(),
  });

  const data = await tokenRes.json();

  if (!tokenRes.ok || data.error) {
    throw new Error(data.error_description || data.error || "Token exchange failed");
  }

  const tokenObj = {
    access_token: data.access_token,
    expires_at:   Date.now() + (Number(data.expires_in || 3599) - 60) * 1000,
  };
  saveGToken(tokenObj);
  return data.access_token;
}

// ─── Public: sign in (platform-aware) ────────────────────────────────────

/**
 * Opens the Google OAuth consent screen and stores an access token.
 * On native Android: opens a Chrome Custom Tab.
 * On web: uses the GIS implicit grant popup.
 */
export async function signInWithGoogle() {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_ID.trim() || GOOGLE_CLIENT_ID.includes("YOUR_")) {
    throw new Error("Google Drive is not configured. Set VITE_GOOGLE_CLIENT_ID in your .env file.");
  }

  const isConnected = await checkNetworkConnectivity();
  if (!isConnected) {
    throw new Error("No internet connection. Please connect to the internet and try again.");
  }

  if (isNativeApp()) {
    return signInWithCustomTab();
  }

  await waitForGIS();
  return signInWithGIS();
}

/** Remove stored token — user will need to reconnect. */
export function disconnectGDrive() {
  clearGToken();
}

// ─── Get a valid access token (auto-refresh if expired) ──────────────────

async function getAccessToken() {
  const stored = getGToken();

  // Token still valid
  if (stored?.access_token && stored.expires_at > Date.now()) {
    return stored.access_token;
  }

  // Token expired — re-auth required
  // On native we can't silently refresh (implicit flow has no refresh tokens),
  // so we clear the stored token and require the user to reconnect.
  if (isNativeApp()) {
    clearGToken();
    throw new Error("Google Drive session expired. Please reconnect in Settings → Google Drive Backup.");
  }

  // Web: silent re-auth via GIS (no account picker shown)
  await waitForGIS();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope:     DRIVE_SCOPE,
      callback:  (response) => {
        if (response.error) {
          clearGToken();
          reject(new Error("Google Drive session expired. Please reconnect in Settings."));
          return;
        }
        const tokenObj = {
          access_token: response.access_token,
          expires_at:   Date.now() + (Number(response.expires_in) - 60) * 1000,
        };
        saveGToken(tokenObj);
        resolve(tokenObj.access_token);
      },
      error_callback: () => {
        clearGToken();
        reject(new Error("Google Drive session expired. Please reconnect in Settings."));
      },
    });
    client.requestAccessToken({ prompt: "" });
  });
}

// ─── Folder helper ────────────────────────────────────────────────────────

/** Finds or creates the "School Manager Backups" folder in Drive. Returns folder ID. */
async function getOrCreateFolder(accessToken) {
  const q = `name="${FOLDER_NAME}" and mimeType="application/vnd.google-apps.folder" and trashed=false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!searchRes.ok) throw new Error("Drive API error: could not search for folder");

  const searchData = await searchRes.json();
  if (searchData.files?.length > 0) return searchData.files[0].id;

  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method:  "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body:    JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });

  if (!createRes.ok) throw new Error("Drive API error: could not create folder");

  const folder = await createRes.json();
  return folder.id;
}

// ─── Upload ───────────────────────────────────────────────────────────────

/**
 * Lists all backup JSON files in the "School Manager Backups" Drive folder.
 * Returns { success: true, files: [{ id, name, modifiedTime }] } sorted newest first,
 * or { success: false, error: string }
 */
export async function listDriveBackups() {
  try {
    const accessToken = await getAccessToken();
    const folderId    = await getOrCreateFolder(accessToken);

    const q = `"${folderId}" in parents and mimeType="application/json" and trashed=false`;
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime+desc`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.error?.message || "Could not list Drive backups" };
    }

    const data = await res.json();
    return { success: true, files: data.files || [] };
  } catch (err) {
    return { success: false, error: err.message || "Could not list Drive backups" };
  }
}

/**
 * Downloads a file from Google Drive by file ID and returns its text content.
 * Returns { success: true, content: string } or { success: false, error: string }
 */
export async function downloadDriveFile(fileId) {
  try {
    const accessToken = await getAccessToken();
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { success: false, error: err.error?.message || "Could not download file" };
    }

    const content = await res.text();
    return { success: true, content };
  } catch (err) {
    return { success: false, error: err.message || "Could not download file" };
  }
}

/**
 * Uploads backup JSON to the "School Manager Backups" Drive folder.
 * Overwrites if a file with the same name already exists.
 * Returns { success: true, fileId } or { success: false, error: string }
 */
export async function uploadToDrive(filename, jsonString) {
  try {
    const accessToken = await getAccessToken();
    const folderId    = await getOrCreateFolder(accessToken);

    const q = `name="${filename}" and "${folderId}" in parents and trashed=false`;
    const searchRes  = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const searchData = await searchRes.json();
    const existingId = searchData.files?.[0]?.id;

    const meta = JSON.stringify(
      existingId
        ? { name: filename }
        : { name: filename, parents: [folderId] }
    );
    const form = new FormData();
    form.append("metadata", new Blob([meta], { type: "application/json" }));
    form.append("file",     new Blob([jsonString], { type: "application/json" }));

    const url    = existingId
      ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart`
      : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
    const method = existingId ? "PATCH" : "POST";

    const uploadRes = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${accessToken}` },
      body:    form,
    });

    if (!uploadRes.ok) {
      const errData = await uploadRes.json().catch(() => ({}));
      return { success: false, error: errData.error?.message || "Drive upload failed" };
    }

    const file = await uploadRes.json();
    return { success: true, fileId: file.id };

  } catch (err) {
    return { success: false, error: err.message || "Drive upload failed" };
  }
}

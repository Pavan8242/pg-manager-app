/**
 * googleDrive.js — Google Drive OAuth2 + file upload
 *
 * Uses Google Identity Services (GIS) implicit grant flow.
 * Works in browser and Capacitor Android WebView.
 *
 * The GIS script is loaded in index.html so it's ready before this runs.
 *
 * Client ID is in src/constants.js → GOOGLE_CLIENT_ID
 */

import { GOOGLE_CLIENT_ID } from "../constants.js";

const DRIVE_SCOPE     = "https://www.googleapis.com/auth/drive.file";
const TOKEN_STORE_KEY = "sm_gdrive_token";
const FOLDER_NAME     = "School Manager Backups";

// ─── Secure store wrapper ────────────────────────────────────────────────
// Centralises all sensitive key access. To upgrade to @capacitor/preferences,
// only this object needs changing.
const secureStore = {
  get:    (key) => localStorage.getItem(key),
  set:    (key, val) => localStorage.setItem(key, val),
  remove: (key) => localStorage.removeItem(key),
};

// ─── Token store ──────────────────────────────────────────────────────────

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

/** Returns true if we have a stored (possibly expired) token */
export function isGDriveConnected() {
  const t = getGToken();
  return !!(t && t.access_token);
}

// ─── Network connectivity check ──────────────────────────────────────────

/**
 * Returns true if the device has a network connection.
 * Uses navigator.onLine as a lightweight check — Capacitor Network plugin
 * can report connected:false on Android even with working internet (timing/
 * permission issue), so we avoid it here and let the GIS load timeout
 * surface real connectivity failures instead.
 */
async function checkNetworkConnectivity() {
  // navigator.onLine is only false when the device is definitively offline
  // (airplane mode, no network interface at all). It won't give false negatives.
  return navigator.onLine !== false;
}

// ─── Wait for GIS to be ready ─────────────────────────────────────────────

function waitForGIS(timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const start    = Date.now();
    const interval = setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        clearInterval(interval);
        resolve();
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(interval);
        reject(new Error(
          "Google Sign-In could not load. Please check your internet connection and try again."
        ));
      }
    }, 100);
  });
}

// ─── Sign in / get token ──────────────────────────────────────────────────

/**
 * Opens the Google OAuth consent screen and returns an access token.
 * Prompts the user to choose their Google account.
 * Stores the token for reuse until it expires.
 */
export async function signInWithGoogle() {
  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.includes("YOUR_")) {
    throw new Error("Google Client ID not configured in constants.js");
  }

  // Check connectivity before attempting — gives instant feedback instead of
  // waiting 12 seconds for the GIS timeout
  const isConnected = await checkNetworkConnectivity();
  if (!isConnected) {
    throw new Error("No internet connection. Please connect to the internet and try again.");
  }

  await waitForGIS();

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
          // Subtract 60s buffer so we refresh before actual expiry
          expires_at: Date.now() + (Number(response.expires_in) - 60) * 1000,
        };
        saveGToken(tokenObj);
        resolve(tokenObj.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || "Google sign-in was cancelled"));
      },
    });

    // "consent" always shows the account picker — good for first connect
    client.requestAccessToken({ prompt: "consent" });
  });
}

/** Remove stored token — user will need to reconnect */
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

  // Token expired — silent re-auth (no account picker shown)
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
    // Empty string = silent refresh, no UI shown
    client.requestAccessToken({ prompt: "" });
  });
}

// ─── Folder helper ────────────────────────────────────────────────────────

/** Finds or creates the "School Manager Backups" folder. Returns folder ID. */
async function getOrCreateFolder(accessToken) {
  const q = `name="${FOLDER_NAME}" and mimeType="application/vnd.google-apps.folder" and trashed=false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!searchRes.ok) throw new Error("Drive API error: could not search for folder");

  const searchData = await searchRes.json();
  if (searchData.files?.length > 0) return searchData.files[0].id;

  // Create folder
  const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
    method:  "POST",
    headers: {
      Authorization:  `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name:     FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });

  if (!createRes.ok) throw new Error("Drive API error: could not create folder");

  const folder = await createRes.json();
  return folder.id;
}

// ─── Upload ───────────────────────────────────────────────────────────────

/**
 * Uploads backup JSON to the "School Manager Backups" Drive folder.
 * Overwrites if a file with the same name already exists.
 * Returns { success: true, fileId } or { success: false, error: string }
 */
export async function uploadToDrive(filename, jsonString) {
  try {
    const accessToken = await getAccessToken();
    const folderId    = await getOrCreateFolder(accessToken);

    // Check if file already exists (for update vs create)
    const q = `name="${filename}" and "${folderId}" in parents and trashed=false`;
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const searchData  = await searchRes.json();
    const existingId  = searchData.files?.[0]?.id;

    const fileBlob = new Blob([jsonString], { type: "application/json" });
    const meta     = JSON.stringify(
      existingId
        ? { name: filename }                       // update — no parents needed
        : { name: filename, parents: [folderId] }  // create — set parent folder
    );

    const form = new FormData();
    form.append("metadata", new Blob([meta], { type: "application/json" }));
    form.append("file", fileBlob);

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

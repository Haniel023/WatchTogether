import { STORAGE_ROOM_ID, STORAGE_DISPLAY_NAME, STORAGE_VIEWER_ID, SERVER_URL } from "../shared/constants";

const $ = (id: string) => document.getElementById(id)!;

const viewActive = $("view-active");
const viewForm = $("view-form");
const activeRoomCode = $("active-room-code");
const inputName = $("input-name") as HTMLInputElement;
const inputCode = $("input-code") as HTMLInputElement;
const errorMsg = $("error-msg");

function showActive(roomId: string) {
  viewActive.classList.add("visible");
  viewForm.classList.remove("visible");
  activeRoomCode.textContent = roomId;
}

function showForm() {
  viewActive.classList.remove("visible");
  viewForm.classList.add("visible");
}

function setError(msg: string) {
  errorMsg.textContent = msg;
}

// Load initial state
chrome.storage.local.get([STORAGE_ROOM_ID, STORAGE_DISPLAY_NAME], (result) => {
  if (result[STORAGE_ROOM_ID]) {
    showActive(result[STORAGE_ROOM_ID]);
    inputName.value = result[STORAGE_DISPLAY_NAME] ?? "";
  } else {
    showForm();
    inputName.value = result[STORAGE_DISPLAY_NAME] ?? "";
  }
});

// Create room
$("btn-create").addEventListener("click", async () => {
  const name = inputName.value.trim();
  if (!name) { setError("Enter your display name"); return; }
  setError("");

  try {
    const res = await fetch(`${SERVER_URL}/api/room/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: name, mode: "extension" }),
    });
    if (!res.ok) throw new Error("Server error");
    const { roomId } = await res.json();

    await chrome.storage.local.set({
      [STORAGE_ROOM_ID]: roomId,
      [STORAGE_DISPLAY_NAME]: name,
      [STORAGE_VIEWER_ID]: crypto.randomUUID(),
    });

    showActive(roomId);

    // Open the web app room in a new tab
    chrome.tabs.create({ url: `${SERVER_URL}/room/${roomId}?name=${encodeURIComponent(name)}` });
  } catch {
    setError("Could not connect to server. Is the app running?");
  }
});

// Join room via socket
$("btn-join").addEventListener("click", async () => {
  const name = inputName.value.trim();
  const code = inputCode.value.trim().toUpperCase();
  if (!name) { setError("Enter your display name"); return; }
  if (code.length < 6) { setError("Enter a 6-character room code"); return; }
  setError("");

  await chrome.storage.local.set({
    [STORAGE_ROOM_ID]: code,
    [STORAGE_DISPLAY_NAME]: name,
    [STORAGE_VIEWER_ID]: crypto.randomUUID(),
  });

  showActive(code);

  // Navigate the current streaming tab to trigger the content script re-init
  // Also open the web app room page
  chrome.tabs.create({ url: `${SERVER_URL}/room/${code}?name=${encodeURIComponent(name)}&joined=1` });
});

// Leave room
$("btn-leave").addEventListener("click", () => {
  chrome.storage.local.remove([STORAGE_ROOM_ID, STORAGE_VIEWER_ID], () => {
    showForm();
  });
});

// Input code formatting
inputCode.addEventListener("input", () => {
  inputCode.value = inputCode.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
});

requireAuth();
const token = getToken();

const canvas = document.getElementById("drawingCanvas");
const ctx = canvas.getContext("2d");

const colorPicker = document.getElementById("colorPicker");
const brushSize = document.getElementById("brushSize");
const toolSelect = document.getElementById("toolSelect");
const imageUpload = document.getElementById("imageUpload");
const clearBtn = document.getElementById("clearBtn");
const saveBtn = document.getElementById("saveBtn");
const titleInput = document.getElementById("titleInput");

let drawing = false;
let startX = 0;
let startY = 0;
let snapshot = null;
let currentDrawingId = null;

const params = new URLSearchParams(window.location.search);
if (params.has("id")) {
  currentDrawingId = params.get("id");
  loadExistingDrawing(currentDrawingId);
}

function takeSnapshot() {
  snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function restoreSnapshot() {
  if (snapshot) ctx.putImageData(snapshot, 0, 0);
}

canvas.addEventListener("mousedown", (e) => {
  drawing = true;
  const rect = canvas.getBoundingClientRect();
  startX = e.clientX - rect.left;
  startY = e.clientY - rect.top;
  ctx.strokeStyle = colorPicker.value;
  ctx.fillStyle = colorPicker.value;
  ctx.lineWidth = brushSize.value;

  const tool = toolSelect.value;
  if (tool === "brush") {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
  } else {
    takeSnapshot();
  }
});

canvas.addEventListener("mousemove", (e) => {
  if (!drawing) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const tool = toolSelect.value;

  if (tool === "brush") {
    ctx.lineTo(x, y);
    ctx.stroke();
  } else {
    restoreSnapshot();
    drawShape(tool, startX, startY, x, y);
  }
});

canvas.addEventListener("mouseup", () => drawing = false);
canvas.addEventListener("mouseleave", () => drawing = false);

function drawShape(tool, x1, y1, x2, y2) {
  const w = x2 - x1;
  const h = y2 - y1;

  ctx.beginPath();

  if (tool === "rect") {
    ctx.rect(x1, y1, w, h);
    ctx.stroke();
  } else if (tool === "circle") {
    const radius = Math.sqrt(w * w + h * h);
    ctx.arc(x1, y1, radius, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool === "triangle") {
    ctx.moveTo(x1, y2);
    ctx.lineTo((x1 + x2) / 2, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.stroke();
  } else if (tool === "star") {
    drawStar((x1 + x2) / 2, (y1 + y2) / 2, 5, Math.abs(w) / 2, Math.abs(w) / 4);
  }
}

function drawStar(cx, cy, spikes, outerR, innerR) {
  let rot = Math.PI / 2 * 3;
  let x = cx;
  let y = cy;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerR;
    y = cy + Math.sin(rot) * outerR;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * innerR;
    y = cy + Math.sin(rot) * innerR;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerR);
  ctx.closePath();
  ctx.stroke();
}

imageUpload.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(ev) {
    const img = new Image();
    img.onload = function() {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

clearBtn.addEventListener("click", () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
});

saveBtn.addEventListener("click", async () => {
  const title = titleInput.value || "Untitled";
  const imageData = canvas.toDataURL("image/png");

  const method = currentDrawingId ? "PUT" : "POST";
  const url = currentDrawingId
    ? `${API_BASE}/drawings/${currentDrawingId}`
    : `${API_BASE}/drawings`;

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ title, imageData })
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.message || "Error saving");
    return;
  }

  if (!currentDrawingId) currentDrawingId = data._id;
  alert("Saved");
});

async function loadExistingDrawing(id) {
  const res = await fetch(`${API_BASE}/drawings/${id}`, {
    headers: {
      "Authorization": `Bearer ${token}`
    }
  });
  const data = await res.json();
  if (!res.ok) {
    alert(data.message || "Error loading drawing");
    return;
  }

  titleInput.value = data.title || "";
  const img = new Image();
  img.onload = function() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
  img.src = data.imageData;
}

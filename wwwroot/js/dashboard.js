requireAuth();

const token = getToken();
const email = localStorage.getItem("paint_email");

document.getElementById("userEmail").textContent = email || "";
document.getElementById("logoutBtn").addEventListener("click", logout);

async function loadDrawings() {
  try {
    const res = await fetch(`${API_BASE}/drawings`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const list = await res.json();
    const container = document.getElementById("drawingsList");
    container.innerHTML = "";

    list.forEach(d => {
      const card = document.createElement("div");
      card.className = "drawing-card";

      const img = document.createElement("img");
      img.src = d.imageData;
      img.alt = d.title;
      card.appendChild(img);

      const title = document.createElement("div");
      title.textContent = d.title || "Untitled";
      card.appendChild(title);

      const btn = document.createElement("button");
      btn.textContent = "Open";
      btn.addEventListener("click", () => {
        window.location.href = `/Canvas?id=${d._id}`;
      });
      card.appendChild(btn);

      container.appendChild(card);
    });
  } catch (err) {
    alert("Error loading drawings");
  }
}

loadDrawings();

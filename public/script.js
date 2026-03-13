const origin = window.location.origin;
document.getElementById("baseDisplay").textContent = window.location.host + "/";

async function shorten() {
  const url = document.getElementById("urlInput").value.trim();
  const alias = document.getElementById("aliasInput").value.trim();
  const btn = document.getElementById("shortenBtn");
  btn.disabled = true;
  btn.textContent = "[ COMPRESSING... ]";

  try {
    const res = await fetch("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, alias }),
    });
    const data = await res.json();
    if (!res.ok) {
      flashMsg("error", "// ERROR: " + data.error);
      return;
    }

    const shortLink = `${origin}/${data.code}`;
    const el = document.getElementById("shortUrl");
    el.href = shortLink;
    el.textContent = shortLink;
    document.getElementById("outputBox").classList.add("visible");
    document.getElementById("copyBtn").classList.remove("copied");
    document.getElementById("copyBtn").textContent = "COPY";
    flashMsg(
      "success",
      `// Compressed ${url.length} chars → ${shortLink.length} chars`,
    );
    document.getElementById("urlInput").value = "";
    document.getElementById("aliasInput").value = "";
    loadLinks();
  } finally {
    btn.disabled = false;
    btn.textContent = "[ COMPRESS URL ]";
  }
}

async function loadLinks() {
  const res = await fetch("/api/links");
  const links = await res.json();
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById("statTotal").textContent = links.length;
  document.getElementById("statClicks").textContent = links.reduce(
    (s, l) => s + l.clicks,
    0,
  );
  document.getElementById("statToday").textContent = links.filter((l) =>
    l.createdAt.startsWith(today),
  ).length;

  const list = document.getElementById("linksList");
  if (links.length === 0) {
    list.innerHTML =
      '<div class="empty-state">// No links compressed yet. Feed me some URLs.</div>';
    return;
  }
  list.innerHTML = links
    .map(
      (l) => `
      <li class="link-item">
        <div class="link-info">
          <a class="link-short" href="${origin}/${l.code}" target="_blank">${origin}/${l.code}</a>
          <div class="link-original" title="${l.original}">${l.original}</div>
        </div>
        <div class="link-meta">
          <span class="click-count">${l.clicks} clicks</span>
          <span>${l.createdAt.slice(0, 10)}</span>
        </div>
        <button class="delete-btn" onclick="deleteLink('${l.code}')" title="Delete">×</button>
      </li>
    `,
    )
    .join("");
}

async function deleteLink(code) {
  await fetch("/api/links/" + code, { method: "DELETE" });
  loadLinks();
}

async function clearAll() {
  if (!confirm("Purge ALL compressed links? This cannot be undone.")) return;
  const res = await fetch("/api/links");
  const links = await res.json();
  await Promise.all(
    links.map((l) => fetch("/api/links/" + l.code, { method: "DELETE" })),
  );
  document.getElementById("outputBox").classList.remove("visible");
  loadLinks();
}

function copyUrl() {
  const url = document.getElementById("shortUrl").href;
  navigator.clipboard.writeText(url).catch(() => {});
  const btn = document.getElementById("copyBtn");
  btn.textContent = "COPIED!";
  btn.classList.add("copied");
  setTimeout(() => {
    btn.textContent = "COPY";
    btn.classList.remove("copied");
  }, 2000);
}

function flashMsg(type, text) {
  const msg = document.getElementById("msg");
  msg.className = "msg " + type;
  msg.textContent = text;
}

document.getElementById("urlInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") shorten();
});

loadLinks();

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
  } finally {
    btn.disabled = false;
    btn.textContent = "[ COMPRESS URL ]";
  }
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

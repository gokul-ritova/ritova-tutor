// AI-assisted: Codex. Shared by the static invitation page and preview builder.
export async function derive(username,password,salt) {
  const pair = new TextEncoder().encode(JSON.stringify([username,password]));
  const input = await crypto.subtle.importKey("raw",pair,"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},
    input,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}

export async function unlock(bytes,username,password) {
  const key = await derive(username,password,bytes.subarray(0,16));
  const data = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.subarray(16,28)},key,bytes.subarray(28));
  return JSON.parse(new TextDecoder().decode(data));
}

async function start(data) {
  const moduleURL = source => URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
  const style = document.createElement("style");
  style.textContent = data.css;
  document.querySelector("style").replaceWith(style);
  document.body.innerHTML = data.body;
  const exit = document.createElement("button");
  exit.textContent = "Sign out";
  exit.id = "exit";
  exit.onclick = () => location.reload();
  document.querySelector("header").append(exit);
  const urls = {};
  for (const [path,asset] of Object.entries(data.assets)) {
    const bytes = Uint8Array.from(atob(asset.base64),c => c.charCodeAt(0));
    urls[path] = URL.createObjectURL(new Blob([bytes],{type:asset.type}));
  }
  let main = data.main;
  for (const [path,source] of Object.entries(data.modules)) {
    const values = path === "ui/cards.mjs" ? "const resources="+JSON.stringify(urls)+";\n" : "";
    main = main.replace('"../'+path+'"',JSON.stringify(moduleURL(values+source)));
  }
  const code = new Set(["main","modules","assets","body","css"]);
  const content = JSON.stringify(Object.fromEntries(Object.entries(data).filter(([name]) => !code.has(name))));
  await import(moduleURL("const content="+content+";\n"+main));
}

function init() {
  const form = document.querySelector("form");
  const status = document.getElementById("status");
  const submit = form.querySelector("button");
  if (!globalThis.crypto?.subtle) {
    status.textContent = "Open the secure HTTPS address in a current browser.";
    return;
  }
  window.addEventListener("pagehide",() => {
    form.reset();
    document.body.replaceChildren();
  });
  window.addEventListener("pageshow",event => { if (event.persisted) location.reload(); });
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = "Opening your course…";
    let data;
    try {
      const response = await fetch("course.bin",{credentials:"omit",cache:"no-store"});
      if (!response.ok) throw Error();
      const bytes = new Uint8Array(await response.arrayBuffer());
      data = await unlock(bytes,form.elements.username.value,form.elements.password.value);
    } catch (error) {
      status.textContent = error.name === "OperationError"
        ? "Check your username and password and try again."
        : "Could not load the course. Check your connection and try again.";
      form.elements.password.value = "";
      submit.disabled = false;
      form.elements.password.focus();
      return;
    }
    form.reset();
    form.onsubmit = null;
    try {
      await start(data);
    } catch {
      document.body.textContent = "Could not start the course. Reload and try again.";
    }
  };
  submit.disabled = false;
}

if (typeof document !== "undefined") init();

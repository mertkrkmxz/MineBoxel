(function () {
  "use strict";

  function create(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeSection(parent, title, note) {
    const section = create("section", "mineboxel-mod-section");
    section.appendChild(create("h3", "", title));
    if (note) section.appendChild(create("p", "mineboxel-mod-note", note));
    const list = create("div", "mineboxel-mod-list");
    section.appendChild(list);
    parent.appendChild(section);
    return list;
  }

  function renderLocalMods(parent) {
    const mods = Array.isArray(window.MineBoxelLocalMods) ? window.MineBoxelLocalMods : [];
    const list = makeSection(parent, "MINEBOXEL MODS", "MineBoxel deposundaki yerel modlar. Modu etkinleştirdikten sonra sayfayı yenile.");
    if (!mods.length) {
      list.appendChild(create("p", "mineboxel-mod-note", "Henüz yerel mod eklenmemiş."));
      return;
    }
    mods.forEach(function (mod) {
      const row = create("div", "mineboxel-mod-row");
      const info = create("span", "", mod.name + " — " + (mod.description || mod.file));
      const enabled = Array.isArray(window.enabledMods) && window.enabledMods.includes(mod.file);
      const button = create("button", "", enabled ? "Kaldır" : "Etkinleştir");
      button.type = "button";
      button.addEventListener("click", function () {
        if (enabled) window.removeMod(mod.file);
        else window.addMod(mod.file);
      });
      row.append(info, button);
      list.appendChild(row);
    });
  }

  async function renderCommunityMods(parent) {
    const list = makeSection(parent, "TOPLULUK MODLARI", "Topluluk modları GitHub üzerinden listelenir. Tanımadığın modları yükleme; mod kodları oyun sayfasında çalışır.");
    const search = create("input", "menuInput mineboxel-mod-search");
    search.type = "search";
    search.placeholder = "Mod ara...";
    list.before(search);
    const status = create("p", "mineboxel-mod-status", "Topluluk modları yükleniyor...");
    list.appendChild(status);

    try {
      const response = await fetch("https://api.github.com/repos/R74nCom/Sandboxels-Mods/git/trees/main?recursive=1");
      if (!response.ok) throw new Error("GitHub yanıt vermedi (" + response.status + ")");
      const data = await response.json();
      const mods = (data.tree || [])
        .filter(function (entry) { return entry.type === "blob" && /^mods\/.+\.js$/i.test(entry.path); })
        .map(function (entry) {
          return {
            name: entry.path.split("/").pop().replace(/\.js$/i, ""),
            path: entry.path,
            url: "https://raw.githubusercontent.com/R74nCom/Sandboxels-Mods/main/" + entry.path
          };
        })
        .sort(function (a, b) { return a.name.localeCompare(b.name); });

      function draw(filter) {
        list.replaceChildren();
        const matches = mods.filter(function (mod) { return mod.name.toLowerCase().includes(filter.toLowerCase()); }).slice(0, 80);
        if (!matches.length) {
          list.appendChild(create("p", "mineboxel-mod-note", "Eşleşen mod bulunamadı."));
          return;
        }
        matches.forEach(function (mod) {
          const row = create("div", "mineboxel-mod-row");
          const info = create("span", "", mod.name);
          const enabled = Array.isArray(window.enabledMods) && window.enabledMods.includes(mod.url);
          const button = create("button", "", enabled ? "Yüklü" : "Ekle");
          button.type = "button";
          button.disabled = enabled;
          button.addEventListener("click", function () { window.addMod(mod.url); });
          row.append(info, button);
          list.appendChild(row);
        });
      }

      search.addEventListener("input", function () { draw(search.value); });
      status.textContent = "GitHub'dan " + mods.length + " mod bulundu. En fazla 80 sonuç gösteriliyor.";
      draw("");
    } catch (error) {
      status.textContent = "Topluluk mod listesi alınamadı. Modu URL alanından elle ekleyebilirsin.";
      const link = create("a", "", "Topluluk mod deposunu aç");
      link.href = "https://github.com/R74nCom/Sandboxels-Mods/tree/main/mods";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      list.appendChild(link);
    }
  }

  window.addEventListener("DOMContentLoaded", function () {
    const host = document.querySelector("#modManager .menuText");
    if (!host || host.dataset.mineboxelModsReady) return;
    host.dataset.mineboxelModsReady = "true";
    renderLocalMods(host);
    renderCommunityMods(host);
  });
})();

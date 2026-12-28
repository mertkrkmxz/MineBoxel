(function () {
  "use strict";

  if (window.DataTechLoaded) return;
  window.DataTechLoaded = true;

  const prefix = "datatech_";
  const colors = {
    converter: ["#a7a7a7", "#b8a06a", "#8d9eae"],
    cpu: ["#687b8d", "#8a9cac", "#b4c5d2", "#d6a64a", "#e8c96b"],
    ram: ["#4d8c67", "#4c9c83", "#58a7bd", "#a06bd0", "#d5a3f2"],
    gpu: ["#536b82", "#547b9e", "#6c87ba", "#8e73c4", "#c1a2ed"],
    ssd: ["#566b58", "#65886a", "#7e9d78", "#a5a56a", "#d2c47a"]
  };

  function adjacent(pixel, names) {
    const found = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        const x = pixel.x + dx, y = pixel.y + dy;
        if (typeof pixelMap === "undefined" || !pixelMap[x] || !pixelMap[x][y]) continue;
        const other = pixelMap[x][y];
        if (names.includes(other.element)) found.push(other);
      }
    }
    return found;
  }

  function powered(pixel) {
    return adjacent(pixel, [" electricity", "electricity", "battery", "datatech_power_cell"]).length > 0;
  }

  function hasData(pixel) {
    return adjacent(pixel, ["datatech_data_cable", "datatech_data_cable_insulated", "datatech_data_cable_rgb"]).some(p => p.dataSignal);
  }

  function define(name, data) {
    if (typeof elements === "undefined" || elements[name]) return;
    elements[name] = data;
  }

  const common = {
    state: "solid",
    category: "machines",
    hardness: 0.7,
    breakInto: "metal_scrap",
    density: 2200,
    conduct: 0.2
  };

  define("datatech_data_cable", {
    ...common, color: ["#2879a8", "#3b9bc8"], behavior: behaviors.WALL,
    name: "Data Cable", desc: "Carries digital signals between DataTech components.",
    tick(pixel) {
      const neighbors = adjacent(pixel, ["datatech_data_cable", "datatech_data_cable_insulated", "datatech_data_cable_rgb", "datatech_cpu", "datatech_ram", "datatech_gpu", "datatech_ssd", "datatech_monitor"]);
      pixel.dataSignal = neighbors.some(p => p.dataSignal) || adjacent(pixel, ["datatech_converter_3x3", "datatech_converter_6x6", "datatech_converter_9x9"]).some(p => p.dataSignal);
    }
  });
  define("datatech_data_cable_insulated", {
    ...common, color: ["#303943", "#3e4c5b"], behavior: behaviors.WALL,
    name: "Insulated Data Cable", desc: "Insulated version of the shared data bus.",
    tick(pixel) {
      pixel.dataSignal = adjacent(pixel, ["datatech_data_cable", "datatech_data_cable_insulated", "datatech_data_cable_rgb"]).some(p => p.dataSignal);
    }
  });
  define("datatech_data_cable_rgb", {
    ...common, color: ["#ed4b9b", "#4b9cff", "#58e0a0"], behavior: behaviors.WALL,
    name: "RGB Data Cable", desc: "A glowing RGB data cable.",
    tick(pixel) {
      pixel.color = ["#ff4d9d", "#4da6ff", "#61f0b0"][Math.floor((pixelTicks || 0) / 8) % 3];
      pixel.dataSignal = adjacent(pixel, ["datatech_data_cable", "datatech_data_cable_insulated", "datatech_data_cable_rgb"]).some(p => p.dataSignal);
    }
  });

  ["3x3", "6x6", "9x9"].forEach((size, index) => {
    const name = "datatech_converter_" + size;
    define(name, {
      ...common, color: colors.converter[index], behavior: behaviors.WALL,
      name: "Power-to-Data Converter " + size,
      desc: "Converts a nearby electrical signal into a digital data signal. Connect its output to a data cable.",
      tick(pixel) {
        pixel.dataSignal = powered(pixel);
        pixel.color = pixel.dataSignal ? "#65eaff" : colors.converter[index];
      }
    });
  });

  define("datatech_power_cell", {
    ...common, color: ["#e6bd4b", "#fff0a1"], behavior: behaviors.WALL,
    name: "DataTech Power Cell", desc: "A compact power source for DataTech hardware.",
    tick(pixel) {
      if (typeof doElectricity === "function") {
        for (const other of adjacent(pixel, ["datatech_cpu", "datatech_ram", "datatech_gpu", "datatech_ssd", "datatech_monitor", "datatech_converter_3x3", "datatech_converter_6x6", "datatech_converter_9x9"])) {
          other.poweredByCell = true;
        }
      }
    }
  });

  ["cpu", "ram", "gpu", "ssd"].forEach(type => {
    for (let level = 1; level <= 5; level++) {
      [false, true].forEach(rgb => {
        const name = prefix + type + (rgb ? "_rgb_" : "_") + "lv" + level;
        define(name, {
          ...common,
          color: rgb ? ["#ff4caa", "#54a7ff", "#62e6a4"] : colors[type][level - 1],
          behavior: behaviors.WALL,
          name: (rgb ? "RGB " : "") + type.toUpperCase() + " Level " + level,
          desc: type.toUpperCase() + " module level " + level + ". Requires independent power and a shared data cable.",
          tick(pixel) {
            const data = hasData(pixel);
            const power = powered(pixel) || pixel.poweredByCell === true;
            pixel.dataSignal = data && power;
            if (rgb) pixel.color = ["#ff4caa", "#54a7ff", "#62e6a4"][Math.floor((pixelTicks || 0) / 8) % 3];
            else pixel.color = colors[type][level - 1];
            pixel.poweredByCell = false;
          }
        });
      });
    }
  });

  define("datatech_monitor", {
    ...common, color: ["#252b33", "#46515f"], behavior: behaviors.WALL,
    name: "DataTech Monitor", desc: "Connect power and data. Left-click the monitor to open its mini-game.",
    tick(pixel) {
      pixel.online = (powered(pixel) || pixel.poweredByCell === true) && hasData(pixel);
      pixel.color = pixel.online ? "#4b758b" : "#252b33";
      pixel.poweredByCell = false;
    }
  });

  function openMonitor() {
    if (document.getElementById("datatech-screen")) return;
    const panel = document.createElement("div");
    panel.id = "datatech-screen";
    panel.style.cssText = "position:fixed;z-index:999999;inset:8% 12%;background:#0b1018;color:#d8f5ff;border:2px solid #55c9ee;border-radius:12px;box-shadow:0 0 40px #168ab966;padding:18px;font:14px system-ui;display:flex;flex-direction:column;gap:12px";
    const top = document.createElement("div");
    top.style.cssText = "display:flex;justify-content:space-between;align-items:center";
    const heading = document.createElement("strong");
    heading.textContent = "DATATECH // MONITOR";
    const close = document.createElement("button");
    close.textContent = "Close";
    close.style.cssText = "padding:7px 14px;cursor:pointer";
    close.onclick = () => panel.remove();
    top.append(heading, close);
    const status = document.createElement("div");
    status.textContent = "SYSTEM READY  •  MINI ARCADE";
    const game = document.createElement("canvas");
    game.width = 640; game.height = 360;
    game.style.cssText = "width:100%;max-height:65vh;object-fit:contain;background:#07101b;border:1px solid #2b5366;border-radius:8px;image-rendering:pixelated";
    const ctx = game.getContext("2d");
    let x = 320, y = 180, vx = 3, vy = 2, score = 0, running = true;
    function frame() {
      if (!running || !panel.isConnected) return;
      ctx.fillStyle = "#07101b"; ctx.fillRect(0, 0, 640, 360);
      ctx.strokeStyle = "#16475b"; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(320, 360); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#62e6ff"; ctx.fillRect(18, 145, 10, 70);
      ctx.fillStyle = "#e5b7ff"; ctx.fillRect(612, y - 35, 10, 70);
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#bdefff"; ctx.font = "20px monospace"; ctx.fillText("SCORE " + score, 24, 30);
      x += vx; y += vy;
      if (y < 8 || y > 352) vy *= -1;
      if (x > 600) { vx = -Math.abs(vx); score++; }
      if (x < 38) { vx = Math.abs(vx); score++; }
      requestAnimationFrame(frame);
    }
    panel.addEventListener("mousemove", e => {
      const rect = game.getBoundingClientRect();
      const scaled = (e.clientY - rect.top) / rect.height * game.height;
      y = Math.max(35, Math.min(325, scaled));
    });
    panel.append(top, status, game);
    document.body.appendChild(panel);
    frame();
  }

  document.addEventListener("mousedown", function () {
    if (typeof mousePos === "undefined" || typeof pixelMap === "undefined") return;
    const x = mousePos.x, y = mousePos.y;
    const pixel = pixelMap[x] && pixelMap[x][y];
    if (pixel && pixel.element === "datatech_monitor") {
      if (pixel.online) openMonitor();
      else if (typeof logMessage === "function") logMessage("DataTech Monitor: connect power and data first.");
    }
  });

  if (typeof elements !== "undefined") {
    if (elements.datatech_data_cable) elements.datatech_data_cable.category = "DataTech";
    Object.keys(elements).filter(k => k.startsWith(prefix)).forEach(k => { elements[k].category = "DataTech"; });
  }
})();
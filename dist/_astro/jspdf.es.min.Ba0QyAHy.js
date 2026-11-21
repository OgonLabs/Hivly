let pdfLibPromise = null;
function ensurePdfLib() {
  if (typeof window !== "undefined" && window.PDFLib) return Promise.resolve(window.PDFLib);
  if (pdfLibPromise) return pdfLibPromise;
  pdfLibPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "/js/pdf-lib.min.js";
    s.onload = () => resolve(window.PDFLib);
    s.onerror = () => reject(new Error("Failed to load /js/pdf-lib.min.js"));
    document.head.appendChild(s);
  });
  return pdfLibPromise;
}
export class jsPDF {
  constructor(opts = {}) {
    const fmt = opts.format || "letter";
    let w = 612, h = 792;
    if (Array.isArray(fmt) && fmt.length >= 2) { w = Number(fmt[0]) || 612; h = Number(fmt[1]) || 792; }
    else if (String(fmt).toLowerCase() === "a4") { w = 595.28; h = 841.89; }
    if ((opts.orientation === "l" || opts.orientation === "landscape") && w < h) { const tmp = w; w = h; h = tmp; }
    this._w = w; this._h = h; this._fontStyle = "normal"; this._fontSize = 11;
    this._lineWidth = 0.75; this._textColor = [0.1, 0.1, 0.1]; this._drawColor = [0.7, 0.7, 0.7];
    this._pages = [[]];
    this.internal = { pageSize: { getWidth: () => this._w, getHeight: () => this._h } };
  }
  setFont(_fam, style = "normal") { this._fontStyle = String(style || "normal").toLowerCase(); return this; }
  setFontSize(sz) { this._fontSize = Number(sz) || 11; return this; }
  setLineWidth(w) { this._lineWidth = Number(w) || 0.75; return this; }
  setTextColor(r = 25, g = r, b = r) { this._textColor = [r / 255, g / 255, b / 255]; return this; }
  setDrawColor(r = 180, g = r, b = r) { this._drawColor = [r / 255, g / 255, b / 255]; return this; }
  setFillColor(r = 240, g = r, b = r) { this._fillColor = [r / 255, g / 255, b / 255]; return this; }
  rect(x, y, w, h, style = "S") {
    this._pages[this._pages.length - 1].push({ op: "rect", x, y, w, h, style, width: this._lineWidth, draw: [...this._drawColor], fill: [...(this._fillColor || [0.95, 0.95, 0.95])] });
    return this;
  }
  addPage() { this._pages.push([]); return this; }
  splitTextToSize(str, maxWidth) {
    const text = String(str ?? "");
    const charW = this._fontSize * 0.52;
    const maxChars = Math.max(8, Math.floor((maxWidth || (this._w - 108)) / charW));
    const out = [];
    for (const rawLine of text.split(/\r?\n/)) {
      if (!rawLine) { out.push(""); continue; }
      const words = rawLine.split(/\s+/); let cur = "";
      for (const word of words) {
        if (!cur) cur = word;
        else if ((cur + " " + word).length <= maxChars) cur += " " + word;
        else { out.push(cur); cur = word; }
      }
      if (cur) out.push(cur);
    }
    return out;
  }
  text(str, x, y, opts = {}) {
    const lines = Array.isArray(str) ? str : [String(str ?? "")];
    let cy = Number(y) || 54;
    for (const ln of lines) {
      this._pages[this._pages.length - 1].push({ op: "text", text: String(ln), x: Number(x) || 54, y: cy, align: opts && opts.align, size: this._fontSize, style: this._fontStyle, color: [...this._textColor] });
      cy += this._fontSize * 1.25;
    }
    return this;
  }
  line(x1, y1, x2, y2) {
    this._pages[this._pages.length - 1].push({ op: "line", x1, y1, x2, y2, width: this._lineWidth, color: [...this._drawColor] });
    return this;
  }
  addImage(dataUrl, fmt, x, y, w, h) {
    this._pages[this._pages.length - 1].push({ op: "image", dataUrl, fmt, x, y, w, h });
    return this;
  }
  async _buildBytes() {
    const PDFLib = await ensurePdfLib();
    const doc = await PDFLib.PDFDocument.create();
    const fReg = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    const fBold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const fItal = await doc.embedFont(PDFLib.StandardFonts.HelveticaOblique);
    for (const ops of this._pages) {
      const page = doc.addPage([this._w, this._h]);
      for (const item of ops) {
        if (item.op === "text") {
          const safeTxt = item.text.replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
          const font = item.style.includes("bold") ? fBold : (item.style.includes("italic") ? fItal : fReg);
          let tx = item.x;
          if (item.align === "center" || item.align === "right") {
            const tw = font.widthOfTextAtSize(safeTxt, item.size);
            tx = item.align === "center" ? item.x - tw / 2 : item.x - tw;
          }
          page.drawText(safeTxt, { x: tx, y: this._h - item.y, size: item.size, font, color: PDFLib.rgb(item.color[0], item.color[1], item.color[2]) });
        } else if (item.op === "rect") {
          const st = String(item.style || "S").toUpperCase();
          page.drawRectangle({
            x: item.x, y: this._h - item.y - item.h, width: item.w, height: item.h,
            borderWidth: st.includes("S") || st === "FD" || st === "DF" ? item.width : 0,
            borderColor: PDFLib.rgb(item.draw[0], item.draw[1], item.draw[2]),
            color: st.includes("F") ? PDFLib.rgb(item.fill[0], item.fill[1], item.fill[2]) : undefined
          });
        } else if (item.op === "line") {
          page.drawLine({ start: { x: item.x1, y: this._h - item.y1 }, end: { x: item.x2, y: this._h - item.y2 }, thickness: item.width, color: PDFLib.rgb(item.color[0], item.color[1], item.color[2]) });
        } else if (item.op === "image" && typeof item.dataUrl === "string") {
          try {
            const b64 = item.dataUrl.split(",")[1] || "";
            const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
            const img = /jpe?g/i.test(item.fmt || item.dataUrl) ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
            page.drawImage(img, { x: item.x, y: this._h - item.y - item.h, width: item.w, height: item.h });
          } catch (e) {}
        }
      }
    }
    return await doc.save();
  }
  save(filename = "document.pdf") {
    return this._buildBytes().then((bytes) => {
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    });
  }
}
export default jsPDF;
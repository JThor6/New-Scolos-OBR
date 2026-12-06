// Adds the "Portrait" button over the portrait circle on page 1 (Acrobat: click it to pick a picture).
// Run after make_sheet.py:  node add_portrait.js New_Scolos_Character_Sheet.pdf portrait_rect.json
const { PDFDocument, PDFName, PDFString, PDFDict } = require('pdf-lib');
const fs = require('fs');
(async () => {
  const [file, rectFile] = process.argv.slice(2);
  const r = JSON.parse(fs.readFileSync(rectFile, 'utf8'));
  const pdf = await PDFDocument.load(fs.readFileSync(file));
  const form = pdf.getForm(), page = pdf.getPage(r.page);
  const b = form.createButton('Portrait');
  const s = (r.r - 3) * Math.SQRT2; // the square that fits inside the circle
  b.addToPage('', page, { x: r.cx - s / 2, y: r.cy - s / 2, width: s, height: s, borderWidth: 0 });
  const w = b.acroField.getWidgets()[0];
  const mk = w.getOrCreateAppearanceCharacteristics();
  mk.dict.delete(PDFName.of('BG')); mk.dict.set(PDFName.of('TP'), pdf.context.obj(1)); // no grey box, icon only
  // an empty appearance (nothing drawn until a picture is chosen). Not "no appearance": pdf-lib's removeField
  // (the bridge removes this button once it has drawn the portrait) breaks on a widget without one.
  const empty = pdf.context.register(pdf.context.formXObject([], { BBox: [0, 0, s, s] }));
  w.dict.set(PDFName.of('AP'), pdf.context.obj({ N: empty }));
  w.dict.set(PDFName.of('A'), pdf.context.obj({ S: 'JavaScript', JS: PDFString.of('event.target.buttonImportIcon();') }));
  b.acroField.dict.set(PDFName.of('TU'), PDFString.of('Click to add a portrait'));
  fs.writeFileSync(file, await pdf.save({ updateFieldAppearances: false }));
})();

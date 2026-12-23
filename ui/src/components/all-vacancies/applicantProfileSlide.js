// Creates the Accomplished Applicant Profile as a PowerPoint slide from the official NSC template.
import JSZip from 'jszip';
import templateUrl from '../../assets/nsc-applicant-profile-template.pptx?url';

const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
export const SLIDE_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const EMU_PER_PT = 12700;

const children = (el, name) => Array.from(el.childNodes).filter(n => n.namespaceURI === A && n.localName === name);

// Replaces a paragraph's text and keeps the formatting of its first run. `size` is in points.
const setParagraph = (p, value, size) => {
    const pPr = children(p, 'pPr')[0];
    const format = children(p, 'r').map(r => children(r, 'rPr')[0]).find(Boolean) || children(p, 'endParaRPr')[0];
    Array.from(p.childNodes).forEach(n => { if (n !== pPr) p.removeChild(n); });
    if (!value) return;
    const doc = p.ownerDocument;
    const run = doc.createElementNS(A, 'a:r');
    const rPr = doc.createElementNS(A, 'a:rPr');
    if (format) {
        Array.from(format.attributes).forEach(a => rPr.setAttribute(a.name, a.value));
        Array.from(format.childNodes).forEach(n => rPr.appendChild(n.cloneNode(true)));
    }
    if (size) rPr.setAttribute('sz', String(Math.round(size * 100)));
    const t = doc.createElementNS(A, 'a:t');
    // eslint-disable-next-line no-control-regex
    t.textContent = value.replace(/[\u0000-\u001f]/g, ' ');
    run.appendChild(rPr);
    run.appendChild(t);
    p.appendChild(run);
};

const setCell = (tc, value, size) => {
    const body = children(tc, 'txBody')[0];
    const [first, ...rest] = children(body, 'p');
    rest.forEach(p => body.removeChild(p));
    setParagraph(first, value, size);
};

// Estimated wrapped lines; `charWidth` is the average letter width relative to the font size.
const lineCount = (value, size, widthPt, charWidth) => {
    const perLine = Math.max(1, Math.floor(widthPt / (size * charWidth)));
    let lines = 1;
    let used = 0;
    value.split(/\s+/).forEach(word => {
        if (used && used + 1 + word.length > perLine) { lines += 1; used = 0; }
        used += (used ? 1 : 0) + word.length;
        if (used > perLine) { lines += Math.ceil(used / perLine) - 1; used %= perLine; }
    });
    return lines;
};

// Largest font size, going down from `base`, whose estimated height fits. Long answers shrink instead of overlapping.
const fitSize = (base, heightAt, available) => {
    let size = base;
    while (size > 7 && heightAt(size) > available) size -= 0.5;
    return size;
};

// Replaces the sample rows with one copy of the first sample row per record. `bottom` is where the table must end (EMU).
const fillTable = (frame, records, base, bottom) => {
    const table = frame.getElementsByTagNameNS(A, 'tbl')[0];
    const [heading, sample, ...others] = children(table, 'tr');
    const widths = children(children(table, 'tblGrid')[0], 'gridCol').map(c => Number(c.getAttribute('w')) / EMU_PER_PT - 15);
    const top = Number(frame.getElementsByTagNameNS(A, 'off')[0].getAttribute('y'));
    const headingHeight = Math.max(Number(heading.getAttribute('h')) / EMU_PER_PT, 30);
    const tcPr = children(children(sample, 'tc')[0], 'tcPr')[0];
    const margin = ['marT', 'marB'].reduce((sum, side) => sum + Number(tcPr?.getAttribute(side) ?? 45720) / EMU_PER_PT, 0);
    const rowHeight = Number(sample.getAttribute('h')) / EMU_PER_PT;
    // Letter width and line height are those of Poppins, the template's font, which is wider than its usual substitutes.
    const heightAt = (size) => headingHeight + records.reduce((sum, cells) => sum + Math.max(
        size < base ? 0 : rowHeight,
        Math.max(...cells.map((cell, i) => lineCount(cell, size, widths[i], 0.6))) * size * 1.5 + margin
    ), 0);
    const size = fitSize(base, heightAt, (bottom - top) / EMU_PER_PT);
    records.forEach(cells => {
        const row = sample.cloneNode(true);
        if (size < base) row.setAttribute('h', '0');
        children(row, 'tc').forEach((tc, i) => setCell(tc, cells[i] || '', size));
        table.insertBefore(row, sample);
    });
    [sample, ...others].forEach(row => table.removeChild(row));
};

// The stored ID picture as a PNG cropped to the photo box. PowerPoint cannot open the WebP files the server keeps.
export const loadPhoto = async (url, ratio) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not load the ID picture.');
    const image = await createImageBitmap(await response.blob());
    const width = Math.min(image.width, image.height * ratio);
    const height = width / ratio;
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = Math.round(600 / ratio);
    canvas.getContext('2d').drawImage(image, (image.width - width) / 2, (image.height - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => { canvas.toBlob(resolve, 'image/png'); });
    if (!blob) throw new Error('Could not convert the ID picture.');
    return blob.arrayBuffer();
};

// `slide` comes from toProfileSlide(); `photoUrl` is empty when no ID picture is attached.
export const createSlide = async (slide, photoUrl) => {
    const response = await fetch(templateUrl);
    if (!response.ok) throw new Error('Could not load the Applicant Profile slide template.');
    const zip = await JSZip.loadAsync(await response.arrayBuffer());
    const path = 'ppt/slides/slide1.xml';
    const xml = new DOMParser().parseFromString(await zip.file(path).async('string'), 'application/xml');
    // Shapes are found by the names they have in the template.
    const shape = (name) => Array.from(xml.getElementsByTagNameNS(P, 'cNvPr')).find(n => n.getAttribute('name') === name).parentNode.parentNode;

    // Name and assignment stop before the "Position Applied For" box.
    const title = shape('Subtitle 2');
    const titleWidth = 5000000;
    const size = Array.from(title.getElementsByTagNameNS(A, 'ext')).find(n => n.hasAttribute('cx'));
    size.setAttribute('cx', String(titleWidth));
    const [namePara, assignmentPara] = Array.from(title.getElementsByTagNameNS(A, 'p'));
    const widthPt = titleWidth / EMU_PER_PT;
    const nameSize = fitSize(28, s => lineCount(slide.name, s, widthPt, 0.78) * s * 1.41, slide.name.length > 30 ? 62 : 40);
    const assignmentSize = fitSize(Math.min(24, nameSize), s => lineCount(slide.assignment, s, widthPt, 0.68) * s * 1.41, 98 - lineCount(slide.name, nameSize, widthPt, 0.78) * nameSize * 1.41);
    setParagraph(namePara, slide.name, nameSize);
    setParagraph(assignmentPara, slide.assignment, assignmentSize);

    fillTable(shape('Table 6'), [[slide.position]], 16, 1740000);
    fillTable(shape('Table 7'), slide.experience, 18, 4500000);
    fillTable(shape('Table 8'), slide.education, 16, 6620000);
    fillTable(shape('Table 9'), [[slide.age]], 18, 2780000);
    fillTable(shape('Table 10'), slide.ratings, 16, 4440000);
    fillTable(shape('Table 11'), slide.eligibility, 16, 6620000);

    const picture = shape('Picture 2');
    if (photoUrl) {
        const box = Array.from(picture.getElementsByTagNameNS(A, 'ext')).find(n => n.hasAttribute('cx'));
        zip.file('ppt/media/image3.png', await loadPhoto(photoUrl, Number(box.getAttribute('cx')) / Number(box.getAttribute('cy'))));
    } else {
        picture.parentNode.removeChild(picture);
    }

    zip.file(path, new XMLSerializer().serializeToString(xml));
    return zip.generateAsync({ type: 'blob', mimeType: SLIDE_MIME, compression: 'DEFLATE' });
};

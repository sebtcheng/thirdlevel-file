// Creates the Accomplished Applicant Profile as Word, PDF and PowerPoint. Loaded on demand: the libraries are large.
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import templateUrl from '../../assets/nsc-applicant-profile-template.docx?url';
import { toProfileDocument, toProfilePdfSlide, toProfileSlide } from './applicantProfile.js';
import { drawSlidePage, loadSlideImages, SLIDE_PAGE } from './applicantProfilePdfSlide.js';
import { createSlide, SLIDE_MIME } from './applicantProfileSlide.js';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const WORD_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const children = (el, name) => Array.from(el.childNodes).filter(n => n.namespaceURI === W && n.localName === name);

// Replaces a paragraph's text and keeps its formatting.
const setParagraph = (p, value) => {
    const pPr = children(p, 'pPr')[0];
    const format = children(p, 'r').map(r => children(r, 'rPr')[0]).find(Boolean) || (pPr && children(pPr, 'rPr')[0]);
    Array.from(p.childNodes).forEach(n => { if (n !== pPr) p.removeChild(n); });
    if (!value) return;
    const doc = p.ownerDocument;
    const run = doc.createElementNS(W, 'w:r');
    if (format) run.appendChild(format.cloneNode(true));
    const t = doc.createElementNS(W, 'w:t');
    t.setAttribute('xml:space', 'preserve');
    // eslint-disable-next-line no-control-regex
    t.textContent = value.replace(/[\u0000-\u001f]/g, ' ');
    run.appendChild(t);
    p.appendChild(run);
};

const setCell = (tc, value) => {
    const [first, ...rest] = children(tc, 'p');
    rest.forEach(p => tc.removeChild(p));
    setParagraph(first, value);
};

// Replaces the sample rows with one copy of the first sample row per record.
const fillRows = (sampleRows, records) => {
    const [sample] = sampleRows;
    records.forEach(cells => {
        const row = sample.cloneNode(true);
        children(row, 'tc').forEach((tc, i) => setCell(tc, cells[i] || ''));
        sample.parentNode.insertBefore(row, sample);
    });
    sampleRows.forEach(row => row.parentNode.removeChild(row));
};

const createWord = async (content) => {
    const response = await fetch(templateUrl);
    if (!response.ok) throw new Error('Could not load the Applicant Profile template.');
    const zip = await JSZip.loadAsync(await response.arrayBuffer());
    const xml = new DOMParser().parseFromString(await zip.file('word/document.xml').async('string'), 'application/xml');
    const body = xml.getElementsByTagNameNS(W, 'body')[0];
    const paragraphs = children(body, 'p').filter(p => p.textContent.trim());
    const tables = children(body, 'tbl').map(t => children(t, 'tr'));

    // Template order: title, "Position Applying For:", position, name, position/designation line.
    setParagraph(paragraphs[2], content.position);
    setParagraph(paragraphs[3], content.name);
    setParagraph(paragraphs[4], content.assignment);
    content.details.forEach((value, i) => setCell(children(tables[0][i], 'tc')[1], value));
    fillRows(tables[1].slice(2, 3), content.college);
    fillRows(tables[1].slice(4), content.graduate);
    fillRows(tables[2].slice(1), content.eligibility);
    fillRows(tables[3].slice(1), content.experience);
    fillRows(tables[4].slice(1), content.trainings);
    fillRows(tables[5].slice(1), content.ratings);

    zip.file('word/document.xml', new XMLSerializer().serializeToString(xml));
    return zip.generateAsync({ type: 'blob', mimeType: WORD_MIME, compression: 'DEFLATE' });
};

// The PDF's built-in fonts only cover Latin-1 (which includes ñ).
const pdfText = (value) => String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\u0020-\u00ff]/g, c => c.normalize('NFKD').replace(/[^\u0020-\u00ff]/g, '') || ' ');

// Page 1 is the slide. The full details follow on the same 8.5 x 13 inch pages as the Word template.
const createPdf = (content, slide, images) => {
    const pdf = new jsPDF({ unit: 'pt', format: SLIDE_PAGE, orientation: 'landscape' });
    drawSlidePage(pdf, slide, images, pdfText);
    pdf.addPage([612, 936], 'portrait');
    pdf.setTextColor(0);
    pdf.setDrawColor(0);
    pdf.setLineWidth(0.57);
    const left = 48;
    const width = 516;
    const bottom = 896;
    const line = 13;
    let y = 40;
    const font = (style, size = 10.5) => { pdf.setFont('times', style); pdf.setFontSize(size); };

    const drawRow = (cells, widths, { style = 'normal', center = [] } = {}) => {
        font(style);
        const lines = cells.map((cell, i) => pdf.splitTextToSize(pdfText(cell), widths[i] - 10));
        const height = Math.max(...lines.map(l => l.length), 1) * line + 6;
        if (y + height > bottom) { pdf.addPage([612, 936]); y = 40; font(style); }
        let x = left;
        cells.forEach((_cell, i) => {
            pdf.rect(x, y, widths[i], height);
            const centered = center.includes(i);
            pdf.text(lines[i], centered ? x + widths[i] / 2 : x + 5, y + line, { align: centered ? 'center' : 'left', lineHeightFactor: line / 10.5 });
            x += widths[i];
        });
        y += height;
    };
    const section = (title) => {
        y += 18;
        if (y + 60 > bottom) { pdf.addPage([612, 936]); y = 40; }
        font('bolditalic', 11.5);
        pdf.text(title, left, y);
        y += 6;
    };
    const table = (title, headings, shares, groups, center) => {
        const widths = shares.map(share => share * width);
        section(title);
        drawRow(headings, widths, { style: 'italic', center: headings.map((_h, i) => i) });
        groups.forEach(({ label, rows }) => {
            if (label) drawRow([label], [width], { style: 'bolditalic' });
            rows.forEach(row => drawRow(row, widths, { center }));
        });
    };

    font('normal', 9);
    pdf.text('Applicant Profile', left + width, y, { align: 'right' });
    font('italic', 11);
    pdf.text('Position Applying For:', left + width, y + 18, { align: 'right' });
    font('bold', 11);
    pdf.text(pdfText(content.position), left + width, y + 32, { align: 'right' });
    y += 58;
    font('bold', 13);
    const name = pdf.splitTextToSize(pdfText(content.name), width);
    pdf.text(name, left, y);
    y += name.length * 15;
    font('italic', 10.5);
    const assignment = pdf.splitTextToSize(pdfText(content.assignment), width);
    pdf.text(assignment, left, y);
    y += assignment.length * line + 2;
    ['Current Position and Assignment', 'Current Designation and Assignment', 'Email address:', 'Mobile Number:', 'Date of Birth and Age:']
        .forEach((label, i) => drawRow([label, content.details[i]], [width * 0.3, width * 0.7]));

    table('EDUCATIONAL ATTAINMENT', ['Course', 'School/University', 'Year Graduated', 'Honors Received'], [0.35, 0.35, 0.13, 0.17],
        [{ label: 'College Degree:', rows: content.college }, { label: 'Graduate Studies:', rows: content.graduate }], [2]);
    table('ELIGIBILITY', ['Eligibility', 'Date of Exam/Conferment (mm/dd/yyyy)', 'Rating'], [0.5, 0.3, 0.2], [{ rows: content.eligibility }], [1, 2]);
    table('MANAGERIAL EXPERIENCE', ['Position/Designation', 'Inclusive Dates (mm/dd/yyyy)', 'Years (No. years, months)', 'Office/Agency'], [0.34, 0.25, 0.18, 0.23],
        [{ rows: content.experience }], [1, 2]);
    table('RELEVANT TRAINING/WORKSHOPS/SEMINARS [Leadership/Managerial]', ['Training', 'Type of Activity (Managerial / Supervisory / Technical)', 'Inclusive Dates (mm/dd/yyyy to mm/dd/yyyy)'], [0.52, 0.23, 0.25],
        [{ rows: content.trainings }], [1, 2]);
    table('PERFORMANCE RATING/S (For the last two (2) years, OPCRF and CESPES)', ['Rating Period (YYYY)', 'Rating/Score'], [0.63, 0.37], [{ rows: content.ratings }], [1]);
    return pdf.output('blob');
};

export const createProfileFiles = async (profile, header, photoUrl = '') => {
    const content = toProfileDocument(profile, header);
    const baseName = `Applicant Profile - ${header.name}`.replace(/[\\/:*?"<>|]/g, '').slice(0, 120);
    const word = await createWord(content);
    const slide = await createSlide(toProfileSlide(profile, header), photoUrl);
    const pdf = createPdf(content, toProfilePdfSlide(profile, header), await loadSlideImages(photoUrl));
    return [
        new File([pdf], `${baseName}.pdf`, { type: 'application/pdf' }),
        new File([word], `${baseName}.docx`, { type: WORD_MIME }),
        new File([slide], `${baseName}.pptx`, { type: SLIDE_MIME })
    ];
};

// First page of the Applicant Profile PDF. Same layout, sizes and colors as the PowerPoint exported from the
// TIMON profile (generatePPT in OfficialProfiling.jsx). Measurements are in points on a 720 x 405 slide.
import logoUrl from '../../assets/DepED-Logo.png';
import { SLIDE_COLORS as C } from '../../theme/profileSlideColors.js';
import { loadPhoto } from './applicantProfileSlide.js';

export const SLIDE_PAGE = [720, 405];

const BOTTOM = 391;
const PAD = 7;

export const loadSlideImages = async (photoUrl) => {
    const response = await fetch(logoUrl);
    if (!response.ok) throw new Error('Could not load the DepEd logo.');
    return {
        logo: new Uint8Array(await response.arrayBuffer()),
        photo: photoUrl ? new Uint8Array(await loadPhoto(photoUrl, 1)) : null
    };
};

// `clean` replaces characters the PDF fonts do not have.
export const drawSlidePage = (pdf, slide, { logo, photo }, clean) => {
    const font = (size, style = 'normal', color = C.black) => {
        pdf.setFont('helvetica', style);
        pdf.setFontSize(size);
        pdf.setTextColor(color);
    };
    const wrap = (value, size, style, width) => {
        font(size, style);
        return pdf.splitTextToSize(clean(value), width);
    };

    // Row heights at a given reduction, so a table can be measured before it is drawn.
    const layout = (table, scale) => table.rows.map(row => {
        const cells = row.cells.map((cell, i) => {
            const size = cell.size * scale;
            const width = row.cells.length === 1 ? table.widths.reduce((a, b) => a + b, 0) : table.widths[i];
            return { ...cell, size, width, lines: wrap(cell.text, size, cell.style, width - PAD * 2) };
        });
        return { ...row, cells, height: Math.max(...cells.map(c => c.lines.length * c.size * 1.2)) + 7 * scale };
    });
    const heightOf = (rows) => rows.reduce((sum, row) => sum + row.height, 0);
    const drawTable = (table, rows, top) => {
        let y = top;
        pdf.setLineWidth(1);
        pdf.setDrawColor(table.border);
        rows.forEach(row => {
            let x = table.x;
            row.cells.forEach(cell => {
                pdf.setFillColor(row.fill || C.white);
                pdf.rect(x, y, cell.width, row.height, 'FD');
                font(cell.size, cell.style, cell.color);
                const textTop = cell.center ? y + (row.height - cell.lines.length * cell.size * 1.2) / 2 : y + 3.5;
                pdf.text(cell.lines, cell.center ? x + cell.width / 2 : x + PAD, textTop + cell.size * 0.95, {
                    align: cell.center ? 'center' : 'left', lineHeightFactor: 1.2
                });
                x += cell.width;
            });
            y += row.height;
        });
    };
    // Two tables share a column. Long answers shrink both, and push the second one down, instead of overlapping.
    const drawColumn = (first, second) => {
        let scale = 1;
        let rows;
        let secondTop;
        do {
            rows = [layout(first, scale), layout(second, scale)];
            secondTop = Math.max(Math.min(second.top, BOTTOM - heightOf(rows[1])), first.top + heightOf(rows[0]) + 10);
            scale -= 0.04;
        } while (scale > 0.4 && secondTop + heightOf(rows[1]) > BOTTOM);
        drawTable(first, rows[0], first.top);
        drawTable(second, rows[1], secondTop);
    };

    const title = (text, fill, size) => ({ fill, cells: [{ text, size, style: 'bold', color: C.white, center: true }] });
    const cell = (text, size, options = {}) => ({ text, size, style: 'normal', color: C.black, ...options });
    const orEmpty = (rows, message) => (rows.length ? rows : [{ cells: [cell(message, 10, { center: true })] }]);

    // Header: logo, name, position, designation and picture.
    pdf.addImage(logo, 'PNG', 22, 24, 96, 54, 'logo', 'FAST');
    const fitLines = (value, size, style, maxLines, smallest) => {
        let fitted = size;
        while (fitted > smallest && wrap(value, fitted, style, 480).length > maxLines) fitted -= 1;
        return { size: fitted, lines: wrap(value, fitted, style, 480) };
    };
    let y = 18;
    const heading = (value, size, style, maxLines, smallest, color) => {
        if (!value) return;
        const { size: fitted, lines } = fitLines(value, size, style, maxLines, smallest);
        font(fitted, style, color);
        pdf.text(lines, 124, y + fitted * 0.9, { lineHeightFactor: 1.15 });
        y += lines.length * fitted * 1.15 + 3;
    };
    heading(slide.name, 28, 'bold', 1, 16);
    heading(slide.currentPosition, 16, 'bold', 2, 9);
    heading(slide.designation, 13, 'bolditalic', 1, 8, C.navy);
    if (photo) {
        pdf.addImage(photo, 'PNG', 619, 14, 86, 86, 'photo', 'FAST');
    } else {
        pdf.setFillColor(C.photoBox);
        pdf.rect(619, 14, 86, 86, 'F');
        font(10, 'normal', C.gray);
        pdf.text('2x2 Photo', 662, 60, { align: 'center' });
    }

    drawColumn({
        x: 29, top: 115, widths: [130, 165, 101], border: C.gray,
        rows: [title('Managerial Experience', C.blue, 14), ...orEmpty(slide.experience.map(([position, office, duration]) => {
            // OIC positions are highlighted, as in the TIMON profile export.
            const oic = /^OIC\b/i.test(position);
            const color = oic ? C.slate : C.black;
            return {
                fill: oic ? C.amberTint : C.grayTint,
                cells: [cell(position, 10, oic ? { color: C.navy } : { style: 'bold' }), cell(office, 10, { color }), cell(duration, 10, { color })]
            };
        }), 'No experience listed')]
    }, {
        x: 29, top: 274, widths: [108, 216, 72], border: C.gray,
        rows: [title('Educational Attainment', C.blue, 14), ...slide.education.map(([level, course, year]) => ({
            cells: [cell(level, 10, { style: 'bold' }), cell(course, 10), cell(year, 10, { center: true })]
        }))]
    });

    pdf.setFillColor(C.amber);
    pdf.rect(446, 115, 72, 18, 'F');
    font(12, 'bold', C.white);
    pdf.text('Age', 482, 128, { align: 'center' });
    pdf.setDrawColor(C.gray);
    pdf.setLineWidth(1);
    pdf.rect(446, 133, 72, 29);
    font(14);
    pdf.text(clean(slide.age), 482, 152, { align: 'center' });

    const bold = { style: 'bold', center: true };
    const label = { style: 'bold', color: C.redDark };
    drawColumn({
        x: 446, top: 173, widths: [151, 50, 58], border: C.red,
        rows: [
            title('Performance Rating', C.red, 12),
            { fill: C.redTint, cells: [cell('Period / Type', 9, label), cell('Year', 9, { ...label, center: true }), cell('Rating', 9, { ...label, center: true })] },
            ...orEmpty(slide.ratings.map(([period, year, rating]) => ({ cells: [cell(period, 9), cell(year, 9, bold), cell(rating, 9, bold)] })), 'No ratings')
        ]
    }, {
        x: 446, top: 288, widths: [144, 115], border: C.red,
        rows: [title('Eligibility', C.red, 12), ...orEmpty(slide.eligibility.map(([name, details]) => ({
            cells: [cell(name, 10), cell(details, 10, { center: true })]
        })), 'No eligibility listed')]
    });
};

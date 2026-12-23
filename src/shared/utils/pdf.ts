import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export interface ExportElementToPdfOptions {
  fileName: string;
  backgroundColor?: string;
}

/**
 * Chụp phần tử DOM sang ảnh PNG độ phân giải cao và xuất thành file PDF khổ A4 (hỗ trợ nhiều trang).
 */
export async function exportElementToPdf(
  element: HTMLElement,
  { fileName, backgroundColor = '#FFFFFF' }: ExportElementToPdfOptions
): Promise<string> {
  if ('fonts' in document) {
    await document.fonts.ready;
  }

  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    width: element.offsetWidth,
    height: element.offsetHeight,
    backgroundColor,
    cacheBust: true,
    style: {
      margin: '0',
      boxShadow: 'none',
      border: 'none',
    },
  });

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgProps = pdf.getImageProperties(dataUrl);
  const imgWidth = pageWidth;
  const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(dataUrl, 'PNG', 0, position, imgWidth, imgHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 1) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(dataUrl, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
  }

  const normalizedName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
  pdf.save(normalizedName);
  return normalizedName;
}

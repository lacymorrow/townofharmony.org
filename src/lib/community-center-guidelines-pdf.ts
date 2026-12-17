import { jsPDF } from "jspdf";
import {
  COMMUNITY_CENTER_EQUIPMENT,
  COMMUNITY_CENTER_EQUIPMENT_NOTE,
  COMMUNITY_CENTER_RULES,
} from "@/data/town/community-center-guidelines";

const MARGIN = 54;
const LINE = 16;

/** Printable one-document copy of the page's Equipment and Rules text. */
export function buildGuidelinesPdf(contact: { phone: string; address: string }): ArrayBuffer {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const pageH = doc.internal.pageSize.getHeight();
  const width = doc.internal.pageSize.getWidth() - MARGIN * 2;
  let y = MARGIN;

  const ensure = (needed: number) => {
    if (y + needed > pageH - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  };
  const heading = (text: string, size: number) => {
    ensure(size + 12);
    doc.setFont("helvetica", "bold").setFontSize(size);
    doc.text(text, MARGIN, y);
    y += size + 8;
  };
  const paragraph = (text: string, indent = 0) => {
    doc.setFont("helvetica", "normal").setFontSize(11);
    const lines = doc.splitTextToSize(text, width - indent) as string[];
    ensure(lines.length * LINE);
    doc.text(lines, MARGIN + indent, y);
    y += lines.length * LINE;
  };
  const bullets = (items: readonly string[]) => {
    for (const item of items) {
      const lines = doc.splitTextToSize(item, width - 16) as string[];
      ensure(lines.length * LINE);
      doc.setFont("helvetica", "normal").setFontSize(11);
      doc.text("•", MARGIN, y);
      doc.text(lines, MARGIN + 16, y);
      y += lines.length * LINE + 2;
    }
  };

  heading("Harmony Community Center", 20);
  heading("Reservation Guidelines", 14);
  y += 4;
  heading("Equipment Included", 13);
  bullets(COMMUNITY_CENTER_EQUIPMENT);
  y += 2;
  paragraph(COMMUNITY_CENTER_EQUIPMENT_NOTE);
  y += 12;
  heading("Reservation Rules", 13);
  bullets(COMMUNITY_CENTER_RULES);
  y += 12;
  heading("Town of Harmony", 13);
  paragraph(`${contact.address}  |  ${contact.phone}`);

  return doc.output("arraybuffer");
}

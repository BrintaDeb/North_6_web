import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Printer, QrCode, X } from "lucide-react";
import { North6Logo } from "./North6Logo";

interface MenuQRModalProps {
  open: boolean;
  onClose: () => void;
  tables: string[];
  initialTable: string;
}

export const MenuQRModal: React.FC<MenuQRModalProps> = ({
  open,
  onClose,
  tables,
  initialTable,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedTable, setSelectedTable] = useState<string>(initialTable || "All Tables");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://north-6-web.vercel.app";

  const targetUrl =
    selectedTable === "All Tables"
      ? `${origin}/?view=menu`
      : `${origin}/?view=menu&table=${encodeURIComponent(selectedTable)}`;

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(targetUrl, {
      width: 520,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#1B3022",
        light: "#F8F4EA",
      },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [open, targetUrl]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="qr-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-1.25rem)] max-w-md overflow-hidden rounded-3xl border border-[#C5A059]/60 bg-[#F8F4EA] p-0 text-[#1B3022] shadow-2xl sm:w-full"
    >
      <div className="flex items-center justify-between bg-[#1B3022] px-5 py-4 text-[#F8F4EA]">
        <div className="flex items-center gap-2.5">
          <QrCode className="h-5 w-5 text-[#C5A059]" />
          <h2 id="qr-modal-title" className="font-royal text-2xl">
            Scan to Order Menu
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close QR Code"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C5A059]/40 text-[#F8F4EA] hover:bg-[#13808E]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4 p-5 text-center sm:p-6">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[#C5A059]/45 bg-white p-5 shadow-inner">
          <North6Logo variant="brand" size="sm" subtitle="SCAN TO VIEW & ORDER" />
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt={`QR Code for ${selectedTable}`}
              className="mt-4 h-52 w-52 rounded-2xl border border-[#1B3022]/10 sm:h-60 sm:w-60"
            />
          )}
          <div className="font-clean mt-3 rounded-full bg-[#EFE8D8] px-3 py-1 text-[11px] font-bold text-[#13808E]">
            {selectedTable === "All Tables" ? "Direct Menu Link" : selectedTable}
          </div>
        </div>

        <div className="text-left">
          <label
            htmlFor="qr-table-select"
            className="font-clean mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#1B3022]/75"
          >
            Table Tag (Optional)
          </label>
          <select
            id="qr-table-select"
            value={selectedTable}
            onChange={(e) => setSelectedTable(e.target.value)}
            className="font-clean min-h-[42px] w-full rounded-xl border border-[#1B3022]/20 bg-white px-3 py-2 text-sm font-medium text-[#1B3022]"
          >
            <option value="All Tables">All Tables (General Menu QR)</option>
            {tables.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="font-clean inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#1B3022]/25 bg-white px-2.5 text-xs font-semibold text-[#1B3022] hover:border-[#13808E]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#13808E]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Link"}
          </button>

          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download={`north6-menu-qr-${selectedTable.toLowerCase().replace(/\s+/g, "-")}.png`}
              className="font-clean inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#13808E] px-2.5 text-xs font-semibold text-white hover:bg-[#0f6873]"
            >
              <Download className="h-3.5 w-3.5" />
              PNG
            </a>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="font-clean inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#1B3022] px-2.5 text-xs font-semibold text-[#C5A059] hover:bg-[#264230]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>
    </dialog>
  );
};

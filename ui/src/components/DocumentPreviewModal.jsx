import React, { useEffect } from 'react';
import { X as FiX, DownloadSimple as FiDownload, FileText as FiFileText } from '@phosphor-icons/react';

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|bmp|svg)$/i;

/**
 * In-window document preview modal (renders images directly and PDFs/other files in an iframe).
 *
 * @param {object} props
 * @param {{ url: string, title?: string, fileName?: string, mimeType?: string, revoke?: () => void } | null} props.preview
 * @param {() => void} props.onClose
 */
export default function DocumentPreviewModal({ preview, onClose }) {
    useEffect(() => {
        if (!preview) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [preview, onClose]);

    useEffect(() => {
        return () => {
            if (preview?.revoke) preview.revoke();
        };
    }, [preview]);

    if (!preview?.url) return null;

    const label = preview.title || preview.fileName || 'Document Preview';
    const isImage = Boolean(
        preview.mimeType?.startsWith('image/') ||
        IMAGE_EXT_RE.test(preview.fileName || '')
    );

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6 bg-slate-900/75 backdrop-blur-sm"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label={label}
        >
            <div
                className="relative w-full max-w-6xl h-[88vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-brand-800 text-white shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <FiFileText size={18} className="text-gold shrink-0" />
                        <h3 className="text-sm font-black tracking-wide truncate" title={label}>
                            {label}
                        </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <a
                            href={preview.url}
                            download={preview.fileName || 'document'}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
                            title="Download document"
                        >
                            <FiDownload size={14} />
                            <span>Download</span>
                        </a>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-lg bg-white/15 hover:bg-rose-500 text-white transition-colors cursor-pointer"
                            title="Close preview"
                            aria-label="Close preview"
                        >
                            <FiX size={18} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 min-h-0 bg-slate-100 flex items-center justify-center overflow-auto">
                    {isImage ? (
                        <img
                            src={preview.url}
                            alt={label}
                            className="max-w-full max-h-full object-contain p-4"
                        />
                    ) : (
                        <iframe
                            src={preview.url}
                            title={label}
                            className="w-full h-full border-0 bg-white"
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

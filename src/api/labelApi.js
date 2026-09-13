import api from './axiosInstance';

const downloadBlob = async (params) => {
  const response = await api.post('/inventory/qr/sheet', params, {
    responseType: 'blob',
    // PDF generation can take longer than the default 10s for large sheets.
    timeout: 60000,
  });
  return response.data;
};

/**
 * Printable PDF label sheets (multiple QR labels per A4 page).
 * The server resolves each identifier (batch code, full QR string, or UUID),
 * renders the same immutable ORBIX-BATCH payloads as single labels, and
 * streams an application/pdf document.
 */
export const labelApi = {
  /** Fetch the PDF as a Blob for saving or printing. */
  sheet: downloadBlob,

  /** Generate and trigger a browser download of the label sheet. */
  download: async (identifiers, copies = 1) => {
    const blob = await downloadBlob({ identifiers, copies });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orbix-label-sheet-${new Date().toISOString().slice(0, 10)}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  },

  /** Open the sheet in a new tab and invoke the browser print dialog. */
  print: async (identifiers, copies = 1) => {
    const blob = await downloadBlob({ identifiers, copies });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (!win) {
      // Popup blocked — fall back to a download so the operator still gets
      // the sheet instead of a silent failure.
      const link = document.createElement('a');
      link.href = url;
      link.download = `orbix-label-sheet-${new Date().toISOString().slice(0, 10)}.pdf`;
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },

  /** One-page wall quick reference (scan codes + error recovery), printable. */
  wallReference: async () => {
    const response = await api.get('/inventory/wall-reference', {
      responseType: 'blob',
      timeout: 30000,
    });
    const url = URL.createObjectURL(response.data);
    const win = window.open(url, '_blank');
    if (!win) {
      const link = document.createElement('a');
      link.href = url;
      link.download = 'orbix-scan-quick-reference.pdf';
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },
};

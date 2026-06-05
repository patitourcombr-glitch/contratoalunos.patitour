
import React from 'react';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Trip, StudentRegistration } from '../types';
import { ContractPDFRenderer } from '../components/ContractPDFRenderer';

export const generateInfinitePDF = async (trip: Trip, reg: StudentRegistration) => {
  const container = document.getElementById('pdf-render-container');
  if (!container) return;

  // 1. Render the component to the hidden container
  const root = createRoot(container);
  root.render(React.createElement(ContractPDFRenderer, { trip, reg }));

  // Wait for images and React render
  await new Promise(resolve => setTimeout(resolve, 800));

  const element = document.getElementById('contract-pdf-content');
  if (!element) return;

  // 2. Capture as canvas
  const canvas = await html2canvas(element, {
    scale: 2, // Higher quality
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff'
  });

  const imgData = canvas.toDataURL('image/png');
  
  // 3. Create PDF with dynamic height (Single Page Infinite)
  const imgWidth = 210; // A4 Width in mm
  const pageHeight = (canvas.height * imgWidth) / canvas.width;
  
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [imgWidth, pageHeight]
  });

  pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, pageHeight);
  
  // 4. Download
  const filename = `CONTRATO_PATITOUR_${reg.student.name.replace(/\s+/g, '_').toUpperCase()}.pdf`;
  pdf.save(filename);

  // Cleanup
  root.unmount();
  container.innerHTML = '';
};

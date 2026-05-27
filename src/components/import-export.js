/**
 * Import/Export Data Backup & PDF Printing Handler
 */

import { openFormModal } from './modal.js';

export function exportBackup(appState) {
  const dataStr = JSON.stringify({
    version: '1.0.0',
    timestamp: Date.now(),
    classes: appState.classes,
    subjects: appState.subjects,
    teachers: appState.teachers,
    rooms: appState.rooms,
    lessons: appState.lessons,
    assignments: appState.assignments
  }, null, 2);

  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `aerotime_backup_${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function openImportExportModal(appState, onImportSuccess) {
  const customRender = (container) => {
    container.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 16px;">
        <p style="font-size: 13px; color: var(--text-muted); line-height: 1.4;">
          Backup your school database, constraints, and current timetable configurations into a JSON file, or restore a previous session.
        </p>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px;">
          <!-- Export Button -->
          <button type="button" id="btn-export-download" class="btn btn-secondary" style="flex-direction: column; height: 90px; gap: 8px;">
            <span style="font-size: 18px; font-weight: 700; color: var(--primary)">↓ Export</span>
            <span style="font-size: 10px; color: var(--text-muted)">Save database file</span>
          </button>
          
          <!-- Import Button Trigger -->
          <button type="button" id="btn-import-upload-trigger" class="btn btn-secondary" style="flex-direction: column; height: 90px; gap: 8px;">
            <span style="font-size: 18px; font-weight: 700; color: var(--success)">↑ Import</span>
            <span style="font-size: 10px; color: var(--text-muted)">Upload JSON file</span>
          </button>
        </div>
        
        <input type="file" id="import-file-input" accept=".json" style="display: none;" />
        <div id="import-error-msg" style="color: var(--danger); font-size: 12px; font-weight: 600; text-align: center; display: none;"></div>
      </div>
    `;

    const fileInput = container.querySelector('#import-file-input');
    const triggerBtn = container.querySelector('#btn-import-upload-trigger');
    const downloadBtn = container.querySelector('#btn-export-download');
    const errorMsg = container.querySelector('#import-error-msg');

    downloadBtn.onclick = () => {
      exportBackup(appState);
    };

    triggerBtn.onclick = () => {
      fileInput.click();
    };

    fileInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          
          // Basic structural validation
          if (!parsed.classes || !parsed.subjects || !parsed.teachers || !parsed.rooms || !parsed.lessons) {
            throw new Error('Invalid file structure. Required database nodes missing.');
          }

          // Merge loaded state
          appState.classes = parsed.classes;
          appState.subjects = parsed.subjects;
          appState.teachers = parsed.teachers;
          appState.rooms = parsed.rooms;
          appState.lessons = parsed.lessons;
          appState.assignments = parsed.assignments || [];
          
          onImportSuccess();
          
          // Trigger close click
          document.getElementById('btn-modal-close').click();
          alert('Database restored successfully!');
        } catch (err) {
          errorMsg.textContent = `Error: ${err.message}`;
          errorMsg.style.display = 'block';
        }
      };
      reader.readAsText(file);
    };
  };

  openFormModal({
    title: 'Database Backup Manager',
    fields: [],
    onSave: () => {},
    customRender
  });
}

export function printTimetable(currentView, selectedViewName) {
  // Set nice page title for PDF output filename
  const originalTitle = document.title;
  document.title = `AeroTime_Schedule_${currentView.toUpperCase()}_${selectedViewName.replace(/\s+/g, '_')}`;
  
  // Open printing prompt
  window.print();
  
  // Restore title
  document.title = originalTitle;
}

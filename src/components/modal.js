/**
 * Reusable Modern Modal Window System
 */

import { getIcon } from './icons.js';

let modalContainer = null;

export function initModalSystem() {
  modalContainer = document.getElementById('modal-container');
}

/**
 * Show a customized modal dialog.
 * 
 * @param {Object} options - Modal settings
 * @param {string} options.title - Header title
 * @param {Array} options.fields - Field descriptors [{name, label, type, options, placeholder, required}]
 * @param {Object} options.values - Initial values
 * @param {Function} options.onSave - Callback when saved: (formData) => {}
 * @param {Function} options.customRender - Optional function to inject custom elements
 */
export function openFormModal({ title, fields, values = {}, onSave, customRender = null }) {
  if (!modalContainer) initModalSystem();
  
  // Reset values if not provided
  const data = { ...values };

  let fieldsHtml = '';
  
  fields.forEach(f => {
    const val = data[f.name] !== undefined ? data[f.name] : (f.default !== undefined ? f.default : '');
    
    if (f.type === 'text' || f.type === 'number') {
      fieldsHtml += `
        <div class="form-group">
          <label class="form-label" for="form-${f.name}">${f.label}</label>
          <input 
            type="${f.type}" 
            id="form-${f.name}" 
            name="${f.name}" 
            class="form-input" 
            placeholder="${f.placeholder || ''}" 
            value="${val}" 
            ${f.required ? 'required' : ''} 
            ${f.min !== undefined ? `min="${f.min}"` : ''}
            ${f.max !== undefined ? `max="${f.max}"` : ''}
          />
        </div>
      `;
    } else if (f.type === 'select') {
      const optionsHtml = f.options.map(opt => {
        const isSelected = String(opt.value) === String(val) ? 'selected' : '';
        return `<option value="${opt.value}" ${isSelected}>${opt.label}</option>`;
      }).join('');
      
      fieldsHtml += `
        <div class="form-group">
          <label class="form-label" for="form-${f.name}">${f.label}</label>
          <div class="custom-select-wrapper">
            <select id="form-${f.name}" name="${f.name}" class="custom-select" ${f.required ? 'required' : ''}>
              ${optionsHtml}
            </select>
          </div>
        </div>
      `;
    } else if (f.type === 'color') {
      // Color-picker row
      const palette = ['#3b82f6', '#f97316', '#10b981', '#8b5cf6', '#06b6d4', '#ec4899', '#eab308', '#a855f7', '#6366f1', '#ef4444'];
      const activeColor = val || palette[0];
      
      const optionsHtml = palette.map(c => {
        const isActive = c.toLowerCase() === activeColor.toLowerCase() ? 'active' : '';
        return `<div class="color-option ${isActive}" style="background-color: ${c}; color: ${c}" data-color="${c}"></div>`;
      }).join('');

      fieldsHtml += `
        <div class="form-group">
          <label class="form-label">${f.label}</label>
          <input type="hidden" id="form-${f.name}" name="${f.name}" value="${activeColor}">
          <div class="color-picker-group">
            <div class="color-preview-bar">
              ${optionsHtml}
            </div>
          </div>
        </div>
      `;
    } else if (f.type === 'checkboxes') {
      // Multiple selection checkbox list
      const selectedSet = new Set(Array.isArray(val) ? val : []);
      const optionsHtml = f.options.map(opt => {
        const isChecked = selectedSet.has(opt.value) ? 'checked' : '';
        return `
          <label class="form-checkbox-label" style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; font-size: 13px; cursor: pointer;">
            <input type="checkbox" name="${f.name}" value="${opt.value}" ${isChecked} style="cursor: pointer; width: 16px; height: 16px;">
            ${opt.label}
          </label>
        `;
      }).join('');
      
      fieldsHtml += `
        <div class="form-group">
          <label class="form-label">${f.label}</label>
          <div style="background: var(--bg-card); border: 1px solid var(--border-color); padding: 12px; border-radius: var(--radius-sm); max-height: 150px; overflow-y: auto;">
            ${optionsHtml.length ? optionsHtml : '<span class="form-label" style="font-weight: normal; color: var(--text-muted)">No options available</span>'}
          </div>
        </div>
      `;
    } else if (f.type === 'availability') {
      // 5x6 teacher availability matrix
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
      const periods = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
      
      // Default to fully available (true) if empty
      const matrix = val || Array(5).fill(null).map(() => Array(6).fill(true));
      
      let gridHtml = '<div class="avail-grid">';
      
      // Top corner empty cell + Period headers
      gridHtml += '<div class="avail-grid-header">Day</div>';
      periods.forEach(p => {
        gridHtml += `<div class="avail-grid-header">${p}</div>`;
      });
      
      // Rows
      for (let d = 0; d < 5; d++) {
        gridHtml += `<div class="avail-grid-header row-label">${days[d]}</div>`;
        for (let p = 0; p < 6; p++) {
          const isAvail = matrix[d] && matrix[d][p] !== false;
          const availClass = isAvail ? 'available' : '';
          gridHtml += `
            <div 
              class="avail-cell ${availClass}" 
              data-day="${d}" 
              data-period="${p}" 
              title="Click to toggle availability"
            ></div>
          `;
        }
      }
      gridHtml += '</div>';
      
      fieldsHtml += `
        <div class="form-group">
          <label class="form-label">${f.label}</label>
          <span class="avail-grid-label">Click cells to toggle. Green = Available, Red = Busy.</span>
          ${gridHtml}
        </div>
      `;
    }
  });

  // Main Modal Shell
  modalContainer.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h3>${title}</h3>
        <button class="modal-close" id="btn-modal-close">${getIcon('delete')}</button>
      </div>
      <form id="modal-form">
        <div class="modal-body-fields">
          ${fieldsHtml}
        </div>
        
        <div class="custom-render-container" id="modal-custom-render"></div>
        
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" id="btn-modal-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary btn-glow">Save Changes</button>
        </div>
      </form>
    </div>
  `;

  modalContainer.classList.add('active');
  
  // Render custom contents (if any, like lesson managers)
  const customContainer = document.getElementById('modal-custom-render');
  if (customRender && customContainer) {
    customRender(customContainer, values);
  }

  // Interactivity for Color picker options
  const colorOptions = modalContainer.querySelectorAll('.color-option');
  colorOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      colorOptions.forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      const hiddenInput = modalContainer.querySelector('input[type="hidden"]');
      if (hiddenInput) {
        hiddenInput.value = opt.getAttribute('data-color');
      }
    });
  });

  // Interactivity for Availability cell clicks
  const availCells = modalContainer.querySelectorAll('.avail-cell');
  availCells.forEach(cell => {
    cell.addEventListener('click', () => {
      cell.classList.toggle('available');
    });
  });

  // Close actions
  const closeModal = () => {
    modalContainer.classList.remove('active');
    setTimeout(() => {
      modalContainer.innerHTML = '';
    }, 200);
  };
  
  document.getElementById('btn-modal-close').addEventListener('click', closeModal);
  document.getElementById('btn-modal-cancel').addEventListener('click', closeModal);

  // Submit form handler
  const form = document.getElementById('modal-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const formData = {};
    
    fields.forEach(f => {
      if (f.type === 'text') {
        formData[f.name] = document.getElementById(`form-${f.name}`).value.trim();
      } else if (f.type === 'number') {
        formData[f.name] = parseInt(document.getElementById(`form-${f.name}`).value);
      } else if (f.type === 'select') {
        formData[f.name] = document.getElementById(`form-${f.name}`).value;
      } else if (f.type === 'color') {
        formData[f.name] = document.getElementById(`form-${f.name}`).value;
      } else if (f.type === 'checkboxes') {
        const checked = [];
        const checkboxes = form.querySelectorAll(`input[name="${f.name}"]:checked`);
        checkboxes.forEach(cb => checked.push(cb.value));
        formData[f.name] = checked;
      } else if (f.type === 'availability') {
        const matrix = Array(5).fill(null).map(() => Array(6).fill(false));
        const cells = form.querySelectorAll('.avail-cell');
        cells.forEach(c => {
          const d = parseInt(c.getAttribute('data-day'));
          const p = parseInt(c.getAttribute('data-period'));
          const isAvail = c.classList.contains('available');
          matrix[d][p] = isAvail;
        });
        formData[f.name] = matrix;
      }
    });

    onSave(formData);
    closeModal();
  });
}

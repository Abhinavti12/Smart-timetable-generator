/**
 * AeroTime Timetable Generator - Main Application Controller
 */

import { injectIcons } from './components/icons.js';
import { renderSidebar } from './components/sidebar.js';
import { renderTimetableGrid } from './components/timetable-grid.js';
import { updateAnalytics } from './components/stats.js';
import { openImportExportModal, printTimetable } from './components/import-export.js';
import { generateTimetable } from './utils/scheduler.js';
import { getSampleData } from './utils/sample-data.js';

// Central Application Database (State)
const appState = {
  classes: [],
  subjects: [],
  teachers: [],
  rooms: [],
  lessons: [],
  assignments: [],
  currentView: 'class', // 'class' | 'teacher' | 'room'
  selectedViewId: ''
};

// ----------------------------------------------------
// STATE REFRESH / RENDERING PIPELINE
// ----------------------------------------------------

function refreshApp() {
  // Save to local storage for persistence
  saveStateToLocalStorage();

  // Re-render listings inside the sidebar
  renderSidebar(appState, { onStateChange: refreshApp });

  // Update view controller selectors
  updateViewSelectorDropdown();

  // Re-render schedule matrix
  renderTimetableGrid(appState, { onScheduleModified: refreshApp });

  // Compute and display stats
  updateAnalytics(
    appState.classes,
    appState.subjects,
    appState.teachers,
    appState.rooms,
    appState.lessons,
    appState.assignments
  );
}

// ----------------------------------------------------
// LOCAL STORAGE PERSISTENCE
// ----------------------------------------------------

function saveStateToLocalStorage() {
  localStorage.setItem('aerotime_db', JSON.stringify({
    classes: appState.classes,
    subjects: appState.subjects,
    teachers: appState.teachers,
    rooms: appState.rooms,
    lessons: appState.lessons,
    assignments: appState.assignments
  }));
}

function loadStateFromLocalStorage() {
  const stored = localStorage.getItem('aerotime_db');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      appState.classes = parsed.classes || [];
      appState.subjects = parsed.subjects || [];
      appState.teachers = parsed.teachers || [];
      appState.rooms = parsed.rooms || [];
      appState.lessons = parsed.lessons || [];
      appState.assignments = parsed.assignments || [];
      
      // Auto-select first class if database has classes
      if (appState.classes.length > 0) {
        appState.selectedViewId = appState.classes[0].id;
      }
    } catch (e) {
      console.error('Failed to parse stored localStorage database', e);
    }
  }
}

// ----------------------------------------------------
// VIEW CONTROLLER DROPDOWN BINDINGS
// ----------------------------------------------------

function updateViewSelectorDropdown() {
  const label = document.getElementById('view-selector-label');
  const dropdown = document.getElementById('view-selector');
  if (!label || !dropdown) return;

  // Set proper label text
  if (appState.currentView === 'class') {
    label.textContent = 'Select Class:';
  } else if (appState.currentView === 'teacher') {
    label.textContent = 'Select Teacher:';
  } else if (appState.currentView === 'room') {
    label.textContent = 'Select Room:';
  }

  // Preserve selected ID if possible, otherwise reset or select first
  let listSource = [];
  if (appState.currentView === 'class') listSource = appState.classes;
  else if (appState.currentView === 'teacher') listSource = appState.teachers;
  else if (appState.currentView === 'room') listSource = appState.rooms;

  // Re-populate dropdown options
  if (listSource.length === 0) {
    dropdown.innerHTML = `<option value="">-- No Items Configured --</option>`;
    dropdown.disabled = true;
    appState.selectedViewId = '';
  } else {
    dropdown.disabled = false;
    dropdown.innerHTML = listSource.map(item => {
      const isSelected = item.id === appState.selectedViewId ? 'selected' : '';
      return `<option value="${item.id}" ${isSelected}>${item.name}</option>`;
    }).join('');

    // If selected view ID is no longer in list, default to first item
    const exists = listSource.some(item => item.id === appState.selectedViewId);
    if (!exists || !appState.selectedViewId) {
      appState.selectedViewId = listSource[0].id;
      dropdown.value = appState.selectedViewId;
    }
  }
}

// ----------------------------------------------------
// EVENT BINDINGS
// ----------------------------------------------------

function setupAppEventListeners() {
  // 1. View Toggles (Class / Teacher / Room Schedule view)
  const viewButtons = document.querySelectorAll('.view-btn');
  viewButtons.forEach(btn => {
    btn.onclick = () => {
      viewButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      appState.currentView = btn.getAttribute('data-view');
      
      // Auto-focus selector
      let targetSource = [];
      if (appState.currentView === 'class') targetSource = appState.classes;
      else if (appState.currentView === 'teacher') targetSource = appState.teachers;
      else if (appState.currentView === 'room') targetSource = appState.rooms;
      
      appState.selectedViewId = targetSource.length > 0 ? targetSource[0].id : '';

      refreshApp();
    };
  });

  // 2. Dropdown selection change
  document.getElementById('view-selector').onchange = (e) => {
    appState.selectedViewId = e.target.value;
    renderTimetableGrid(appState, { onScheduleModified: refreshApp });
  };

  // 3. Load Demo Data
  document.getElementById('btn-load-demo').onclick = () => {
    if (appState.classes.length > 0) {
      if (!confirm('Loading demo data will overwrite your current configuration. Proceed?')) {
        return;
      }
    }
    
    const demo = getSampleData();
    appState.classes = demo.classes;
    appState.subjects = demo.subjects;
    appState.teachers = demo.teachers;
    appState.rooms = demo.rooms;
    appState.lessons = demo.lessons;
    appState.assignments = [];
    
    appState.currentView = 'class';
    if (appState.classes.length > 0) {
      appState.selectedViewId = appState.classes[0].id;
    }

    // Auto run generation
    runSchedulerGeneration();
  };

  // 4. Run Scheduling Engine
  document.getElementById('btn-generate').onclick = () => {
    runSchedulerGeneration();
  };

  // 5. Clear All
  document.getElementById('btn-clear').onclick = () => {
    if (confirm('Clear entire database and reset all schedules? This cannot be undone.')) {
      appState.classes = [];
      appState.subjects = [];
      appState.teachers = [];
      appState.rooms = [];
      appState.lessons = [];
      appState.assignments = [];
      appState.selectedViewId = '';
      refreshApp();
    }
  };

  // 6. Import/Export Backups
  document.getElementById('btn-import-export').onclick = () => {
    openImportExportModal(appState, refreshApp);
  };

  // 7. Print to PDF
  document.getElementById('btn-print').onclick = () => {
    if (!appState.selectedViewId) {
      alert('Select a schedule view first before printing.');
      return;
    }
    let listSource = [];
    if (appState.currentView === 'class') listSource = appState.classes;
    else if (appState.currentView === 'teacher') listSource = appState.teachers;
    else if (appState.currentView === 'room') listSource = appState.rooms;

    const itemName = listSource.find(item => item.id === appState.selectedViewId)?.name || 'schedule';
    printTimetable(appState.currentView, itemName);
  };

  // 8. Theme Toggle
  const themeToggle = document.getElementById('theme-toggle');
  themeToggle.onclick = () => {
    const htmlEl = document.documentElement;
    const currentTheme = htmlEl.getAttribute('data-theme') || 'dark';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    htmlEl.setAttribute('data-theme', nextTheme);
    localStorage.setItem('aerotime_theme', nextTheme);
    
    // Update theme button icon
    const themeIcon = document.getElementById('icon-theme-svg');
    // If you need any theme-specific adjustments in the DOM, do it here
  };
}

/**
 * Execute CSP scheduler engine
 */
function runSchedulerGeneration() {
  const result = generateTimetable(
    appState.classes,
    appState.subjects,
    appState.teachers,
    appState.rooms,
    appState.lessons,
    { days: 5, periods: 6 }
  );

  if (result.success) {
    appState.assignments = result.assignments;
    refreshApp();
    
    // Smooth micro-animation helper to scroll timetable into view if needed
    const targetElement = document.getElementById('timetable-grid');
    if (targetElement) {
      targetElement.style.animation = 'fadeIn 0.6s ease-out';
      setTimeout(() => {
        targetElement.style.animation = '';
      }, 600);
    }
  } else {
    alert(`Generation Failed: ${result.error}`);
  }
}

// ----------------------------------------------------
// INITIALIZATION
// ----------------------------------------------------

window.addEventListener('DOMContentLoaded', () => {
  // Load Saved Theme
  const savedTheme = localStorage.getItem('aerotime_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Load Saved State
  loadStateFromLocalStorage();

  // Hook up event handlers
  setupAppEventListeners();

  // Inject Vector Icons
  injectIcons();

  // Re-draw UI
  refreshApp();

  // Auto-load sample data if opening the app for the very first time with an empty database
  if (appState.classes.length === 0) {
    const demo = getSampleData();
    appState.classes = demo.classes;
    appState.subjects = demo.subjects;
    appState.teachers = demo.teachers;
    appState.rooms = demo.rooms;
    appState.lessons = demo.lessons;
    
    appState.currentView = 'class';
    if (appState.classes.length > 0) {
      appState.selectedViewId = appState.classes[0].id;
    }
    runSchedulerGeneration();
  }
});

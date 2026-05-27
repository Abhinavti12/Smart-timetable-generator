/**
 * Smart Timetable Grid Component
 * Renders the weekly matrix and manages HTML5 Drag & Drop interactions with real-time conflict detection.
 */

import { getIcon } from './icons.js';
import { validateTimetable } from '../utils/scheduler.js';

export function renderTimetableGrid(appState, updateCallbacks) {
  const { classes, subjects, teachers, rooms, assignments, currentView, selectedViewId } = appState;
  const { onScheduleModified } = updateCallbacks;

  const container = document.getElementById('timetable-grid');
  if (!container) return;

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = [
    { num: 1, label: '08:30 - 09:30' },
    { num: 2, label: '09:30 - 10:30' },
    { num: 3, label: '10:30 - 11:30' },
    { num: 4, label: '11:30 - 12:30' },
    { num: 5, label: '13:30 - 14:30' },
    { num: 6, label: '14:30 - 15:30' }
  ];

  // If no view ID is selected, display empty state
  if (!selectedViewId) {
    container.innerHTML = `
      <div style="grid-column: span 6; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 300px; color: var(--text-muted);">
        <div style="width: 48px; height: 48px; margin-bottom: 16px; opacity: 0.5;">
          ${getIcon('calendar')}
        </div>
        <p style="font-size: 15px; font-weight: 500;">Please select a ${currentView} to display its schedule</p>
      </div>
    `;
    return;
  }

  // Pre-validate all assignments to find global conflicts
  const globalConflicts = validateTimetable(assignments, [], teachers, rooms);

  // Generate HTML skeleton
  let gridHtml = '';

  // 1. Column Headers (Days)
  gridHtml += `<div class="grid-header-cell corner-cell"></div>`; // Top left empty corner
  days.forEach(day => {
    gridHtml += `<div class="grid-header-cell">${day}</div>`;
  });

  // 2. Rows (Periods)
  periods.forEach((p, periodIdx) => {
    // Leftmost time column cell
    gridHtml += `
      <div class="grid-time-cell">
        <span class="time-num">P${p.num}</span>
        <span class="time-label">${p.label}</span>
      </div>
    `;

    // 5 day slots for this period
    for (let dayIdx = 0; dayIdx < 5; dayIdx++) {
      // Find assignment matching this cell's view filters
      let matchingAssignment = null;
      let matchingAssignmentIndex = -1;

      assignments.forEach((as, idx) => {
        if (as.day === dayIdx && as.period === periodIdx) {
          if (currentView === 'class' && as.classId === selectedViewId) {
            matchingAssignment = as;
            matchingAssignmentIndex = idx;
          } else if (currentView === 'teacher' && as.teacherId === selectedViewId) {
            matchingAssignment = as;
            matchingAssignmentIndex = idx;
          } else if (currentView === 'room' && as.roomId === selectedViewId) {
            matchingAssignment = as;
            matchingAssignmentIndex = idx;
          }
        }
      });

      if (matchingAssignment) {
        const sub = subjects.find(s => s.id === matchingAssignment.subjectId);
        const tea = teachers.find(t => t.id === matchingAssignment.teacherId);
        const cls = classes.find(c => c.id === matchingAssignment.classId);
        const rom = rooms.find(r => r.id === matchingAssignment.roomId);

        // Check if this specific assignment has a conflict
        const isConflicted = globalConflicts.some(c => c.affected.includes(matchingAssignmentIndex));
        const conflictDetails = globalConflicts
          .filter(c => c.affected.includes(matchingAssignmentIndex))
          .map(c => c.message)
          .join('\n');

        const cardColor = sub ? sub.color : 'var(--primary)';

        // Display card inside slot
        gridHtml += `
          <div 
            class="grid-slot-cell" 
            data-day="${dayIdx}" 
            data-period="${periodIdx}"
          >
            <div 
              class="timetable-card ${isConflicted ? 'has-conflict' : ''}" 
              draggable="true" 
              data-assignment-index="${matchingAssignmentIndex}"
              style="--subject-color: ${cardColor};"
              title="${isConflicted ? 'CONFLICT:\n' + conflictDetails : 'Drag card to reschedule'}"
            >
              ${isConflicted ? `<div class="conflict-warning-badge" title="${conflictDetails}">!</div>` : ''}
              
              <div class="card-subject">${sub ? sub.name : 'Unknown'}</div>
              
              <div class="card-details">
                <span class="card-teacher">
                  ${currentView === 'teacher' ? (cls ? cls.name : 'No Class') : (tea ? tea.name : 'No Teacher')}
                </span>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 4px;">
                  <span class="card-room">${rom ? rom.name : 'No Room'}</span>
                  ${currentView !== 'class' && cls ? `<span style="font-size: 8px; font-weight: 700; color: var(--text-muted)">${cls.name}</span>` : ''}
                </div>
              </div>
            </div>
          </div>
        `;
      } else {
        // Render empty droppable slot cell
        gridHtml += `
          <div 
            class="grid-slot-cell" 
            data-day="${dayIdx}" 
            data-period="${periodIdx}"
            title="Empty slot"
          ></div>
        `;
      }
    }
  });

  container.innerHTML = gridHtml;

  // 3. Setup Drag and Drop Event Listeners
  const cards = container.querySelectorAll('.timetable-card');
  const slots = container.querySelectorAll('.grid-slot-cell');

  let draggedCardIndex = -1;

  cards.forEach(card => {
    card.addEventListener('dragstart', (e) => {
      draggedCardIndex = parseInt(card.getAttribute('data-assignment-index'));
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      
      // Store index in dataTransfer for safety
      e.dataTransfer.setData('text/plain', draggedCardIndex);
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      slots.forEach(s => s.classList.remove('drag-over-valid', 'drag-over-invalid'));
    });
  });

  slots.forEach(slot => {
    const slotDay = parseInt(slot.getAttribute('data-day'));
    const slotPeriod = parseInt(slot.getAttribute('data-period'));

    slot.addEventListener('dragenter', (e) => {
      e.preventDefault();
      if (draggedCardIndex === -1) return;

      const dragItem = assignments[draggedCardIndex];
      if (!dragItem) return;

      // 4. PREVIEW CONFLICTS ON DRAG OVER (Dynamic CSP Validation)
      // Create a temporary clone of assignments to test this move
      const testAssignments = JSON.parse(JSON.stringify(assignments));
      
      // Look if target slot already contains another assignment for THIS view
      let targetOccupantIndex = -1;
      testAssignments.forEach((as, idx) => {
        if (as.day === slotDay && as.period === slotPeriod) {
          if (currentView === 'class' && as.classId === selectedViewId) {
            targetOccupantIndex = idx;
          } else if (currentView === 'teacher' && as.teacherId === selectedViewId) {
            targetOccupantIndex = idx;
          } else if (currentView === 'room' && as.roomId === selectedViewId) {
            targetOccupantIndex = idx;
          }
        }
      });

      if (targetOccupantIndex !== -1 && targetOccupantIndex !== draggedCardIndex) {
        // Swap values in test matrix
        const tempDay = dragItem.day;
        const tempPeriod = dragItem.period;
        
        testAssignments[draggedCardIndex].day = slotDay;
        testAssignments[draggedCardIndex].period = slotPeriod;
        testAssignments[targetOccupantIndex].day = tempDay;
        testAssignments[targetOccupantIndex].period = tempPeriod;
      } else {
        // Just move dragged item in test matrix
        testAssignments[draggedCardIndex].day = slotDay;
        testAssignments[draggedCardIndex].period = slotPeriod;
      }

      // Validate the test configuration
      const testConflicts = validateTimetable(testAssignments, [], teachers, rooms);
      
      // Check if this specific moved assignment (or swapped assignment) causes conflicts
      const causesConflict = testConflicts.some(c => 
        c.affected.includes(draggedCardIndex) || 
        (targetOccupantIndex !== -1 && c.affected.includes(targetOccupantIndex))
      );

      if (causesConflict) {
        slot.classList.add('drag-over-invalid');
      } else {
        slot.classList.add('drag-over-valid');
      }
    });

    slot.addEventListener('dragover', (e) => {
      e.preventDefault(); // Required to allow drop
    });

    slot.addEventListener('dragleave', () => {
      slot.classList.remove('drag-over-valid', 'drag-over-invalid');
    });

    slot.addEventListener('drop', (e) => {
      e.preventDefault();
      slot.classList.remove('drag-over-valid', 'drag-over-invalid');
      
      if (draggedCardIndex === -1) return;

      const dragItem = assignments[draggedCardIndex];
      if (!dragItem) return;

      // Find if there is an occupant in this cell for swapping
      let targetOccupantIdx = -1;
      assignments.forEach((as, idx) => {
        if (as.day === slotDay && as.period === slotPeriod) {
          if (currentView === 'class' && as.classId === selectedViewId) {
            targetOccupantIdx = idx;
          } else if (currentView === 'teacher' && as.teacherId === selectedViewId) {
            targetOccupantIdx = idx;
          } else if (currentView === 'room' && as.roomId === selectedViewId) {
            targetOccupantIdx = idx;
          }
        }
      });

      // Update state
      if (targetOccupantIdx !== -1 && targetOccupantIdx !== draggedCardIndex) {
        // Swap slots
        const originalDay = dragItem.day;
        const originalPeriod = dragItem.period;

        assignments[draggedCardIndex].day = slotDay;
        assignments[draggedCardIndex].period = slotPeriod;
        
        assignments[targetOccupantIdx].day = originalDay;
        assignments[targetOccupantIdx].period = originalPeriod;
      } else {
        // Simply move to empty slot
        assignments[draggedCardIndex].day = slotDay;
        assignments[draggedCardIndex].period = slotPeriod;
      }

      draggedCardIndex = -1;
      
      // Trigger update callback
      onScheduleModified();
    });
  });
}

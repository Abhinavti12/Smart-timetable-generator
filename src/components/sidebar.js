/**
 * Sidebar Panel Logic & CRUD Operations
 */

import { getIcon } from './icons.js';
import { openFormModal } from './modal.js';

export function renderSidebar(appState, updateCallbacks) {
  const { classes, subjects, teachers, rooms, lessons } = appState;
  const { onStateChange } = updateCallbacks;

  // 1. Tab switching logic
  const tabButtons = document.querySelectorAll('.tab-trigger');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      
      tabButtons.forEach(b => b.classList.remove('active'));
      tabPanels.forEach(p => p.classList.remove('active'));
      
      btn.classList.add('active');
      const panel = document.getElementById(tabId);
      if (panel) panel.classList.add('active');
    });
  });

  // 2. Render Lists
  renderClassesList(classes, lessons, subjects, teachers, onStateChange);
  renderSubjectsList(subjects, onStateChange);
  renderTeachersList(teachers, subjects, onStateChange);
  renderRoomsList(rooms, onStateChange);

  // 3. Register Add Entity Button Click Handlers
  document.getElementById('btn-add-class').onclick = () => {
    openFormModal({
      title: 'Add Class Group',
      fields: [
        { name: 'name', label: 'Class Name', type: 'text', placeholder: 'e.g. Grade 10-A', required: true }
      ],
      onSave: (data) => {
        const newClass = {
          id: 'c-' + Date.now(),
          name: data.name
        };
        classes.push(newClass);
        onStateChange();
      }
    });
  };

  document.getElementById('btn-add-subject').onclick = () => {
    openFormModal({
      title: 'Add Subject',
      fields: [
        { name: 'name', label: 'Subject Name', type: 'text', placeholder: 'e.g. Mathematics', required: true },
        { name: 'code', label: 'Short Code', type: 'text', placeholder: 'e.g. MATH', required: true },
        { 
          name: 'roomType', 
          label: 'Room Type Requirement', 
          type: 'select', 
          options: [
            { value: 'classroom', label: 'General Classroom' },
            { value: 'lab', label: 'Science Lab' },
            { value: 'computer_lab', label: 'Computer Lab' },
            { value: 'sports', label: 'Gymnasium/Sports Field' }
          ],
          default: 'classroom',
          required: true
        },
        { name: 'color', label: 'Color Code', type: 'color', default: '#3b82f6' }
      ],
      onSave: (data) => {
        const newSub = {
          id: 's-' + Date.now(),
          name: data.name,
          code: data.code.toUpperCase(),
          roomType: data.roomType,
          color: data.color
        };
        subjects.push(newSub);
        onStateChange();
      }
    });
  };

  document.getElementById('btn-add-teacher').onclick = () => {
    const subjectOpts = subjects.map(s => ({ value: s.id, label: `${s.name} (${s.code})` }));
    
    openFormModal({
      title: 'Add Teacher',
      fields: [
        { name: 'name', label: 'Teacher Name', type: 'text', placeholder: 'e.g. Mr. Richard Feynman', required: true },
        { name: 'subjects', label: 'Qualified Subjects', type: 'checkboxes', options: subjectOpts },
        { name: 'availability', label: 'Weekly Schedule Availability', type: 'availability' }
      ],
      onSave: (data) => {
        const newTeacher = {
          id: 't-' + Date.now(),
          name: data.name,
          subjects: data.subjects || [],
          availability: data.availability
        };
        teachers.push(newTeacher);
        onStateChange();
      }
    });
  };

  document.getElementById('btn-add-room').onclick = () => {
    openFormModal({
      title: 'Add Room',
      fields: [
        { name: 'name', label: 'Room Name/Number', type: 'text', placeholder: 'e.g. Lab B or Room 302', required: true },
        { 
          name: 'type', 
          label: 'Room Type', 
          type: 'select', 
          options: [
            { value: 'classroom', label: 'General Classroom' },
            { value: 'lab', label: 'Science Lab' },
            { value: 'computer_lab', label: 'Computer Lab' },
            { value: 'sports', label: 'Gymnasium/Sports Field' }
          ],
          default: 'classroom',
          required: true
        }
      ],
      onSave: (data) => {
        const newRoom = {
          id: 'r-' + Date.now(),
          name: data.name,
          type: data.type
        };
        rooms.push(newRoom);
        onStateChange();
      }
    });
  };
}

// ----------------------------------------------------
// ENTITY RENDERING FUNCTIONS
// ----------------------------------------------------

function renderClassesList(classes, lessons, subjects, teachers, onStateChange) {
  const container = document.getElementById('list-classes');
  if (!container) return;

  container.innerHTML = classes.map(c => {
    // Count total weekly hours assigned to this class
    const classLessons = lessons.filter(l => l.classId === c.id);
    const totalHours = classLessons.reduce((sum, l) => sum + parseInt(l.weeklyHours || 0), 0);
    
    return `
      <li class="entity-item" data-id="${c.id}">
        <div class="entity-details">
          <div class="entity-color-indicator" style="background-color: var(--primary)"></div>
          <div class="entity-info">
            <span class="entity-title">${c.name}</span>
            <span class="entity-subtitle">${totalHours} teaching hours assigned</span>
          </div>
        </div>
        <div class="entity-actions">
          <button class="action-btn btn-lessons-class" title="Manage Lesson Plan" data-id="${c.id}">
            ${getIcon('book')}
          </button>
          <button class="action-btn btn-edit-class" title="Edit Class Name" data-id="${c.id}">
            ${getIcon('edit')}
          </button>
          <button class="action-btn btn-delete-item" title="Delete Class" data-id="${c.id}" data-type="class">
            ${getIcon('trash')}
          </button>
        </div>
      </li>
    `;
  }).join('');

  // Attach event handlers
  container.querySelectorAll('.btn-edit-class').forEach(btn => {
    const id = btn.getAttribute('data-id');
    const item = classes.find(c => c.id === id);
    btn.onclick = () => {
      openFormModal({
        title: 'Edit Class Group',
        fields: [
          { name: 'name', label: 'Class Name', type: 'text', required: true }
        ],
        values: item,
        onSave: (data) => {
          item.name = data.name;
          onStateChange();
        }
      });
    };
  });

  container.querySelectorAll('.btn-lessons-class').forEach(btn => {
    const id = btn.getAttribute('data-id');
    const item = classes.find(c => c.id === id);
    btn.onclick = () => {
      openLessonPlanModal(item, lessons, subjects, teachers, onStateChange);
    };
  });

  attachDeleteHandlers(container, 'class', classes, onStateChange, lessons);
}

function renderSubjectsList(subjects, onStateChange) {
  const container = document.getElementById('list-subjects');
  if (!container) return;

  container.innerHTML = subjects.map(s => {
    const roomLabels = {
      classroom: 'General Classroom',
      lab: 'Science Lab',
      computer_lab: 'Computer Lab',
      sports: 'Sports/Gym'
    };
    return `
      <li class="entity-item" data-id="${s.id}">
        <div class="entity-details">
          <div class="entity-color-indicator" style="background-color: ${s.color || 'var(--primary)'}"></div>
          <div class="entity-info">
            <span class="entity-title">${s.name} (${s.code})</span>
            <span class="entity-subtitle">${roomLabels[s.roomType] || s.roomType}</span>
          </div>
        </div>
        <div class="entity-actions">
          <button class="action-btn btn-edit-subject" title="Edit Subject" data-id="${s.id}">
            ${getIcon('edit')}
          </button>
          <button class="action-btn btn-delete-item" title="Delete Subject" data-id="${s.id}" data-type="subject">
            ${getIcon('trash')}
          </button>
        </div>
      </li>
    `;
  }).join('');

  // Attach edit handlers
  container.querySelectorAll('.btn-edit-subject').forEach(btn => {
    const id = btn.getAttribute('data-id');
    const item = subjects.find(s => s.id === id);
    btn.onclick = () => {
      openFormModal({
        title: 'Edit Subject',
        fields: [
          { name: 'name', label: 'Subject Name', type: 'text', required: true },
          { name: 'code', label: 'Short Code', type: 'text', required: true },
          { 
            name: 'roomType', 
            label: 'Room Type Requirement', 
            type: 'select', 
            options: [
              { value: 'classroom', label: 'General Classroom' },
              { value: 'lab', label: 'Science Lab' },
              { value: 'computer_lab', label: 'Computer Lab' },
              { value: 'sports', label: 'Gymnasium/Sports Field' }
            ],
            required: true
          },
          { name: 'color', label: 'Color Code', type: 'color' }
        ],
        values: item,
        onSave: (data) => {
          item.name = data.name;
          item.code = data.code.toUpperCase();
          item.roomType = data.roomType;
          item.color = data.color;
          onStateChange();
        }
      });
    };
  });

  attachDeleteHandlers(container, 'subject', subjects, onStateChange);
}

function renderTeachersList(teachers, subjects, onStateChange) {
  const container = document.getElementById('list-teachers');
  if (!container) return;

  container.innerHTML = teachers.map(t => {
    // Map list of qualified subject codes
    const qSubjects = (t.subjects || [])
      .map(sid => subjects.find(s => s.id === sid)?.code)
      .filter(Boolean)
      .join(', ');
      
    return `
      <li class="entity-item" data-id="${t.id}">
        <div class="entity-details">
          <div class="entity-color-indicator" style="background-color: var(--primary); filter: hue-rotate(180deg);"></div>
          <div class="entity-info">
            <span class="entity-title">${t.name}</span>
            <span class="entity-subtitle">${qSubjects || 'No subjects registered'}</span>
          </div>
        </div>
        <div class="entity-actions">
          <button class="action-btn btn-edit-teacher" title="Edit Teacher" data-id="${t.id}">
            ${getIcon('edit')}
          </button>
          <button class="action-btn btn-delete-item" title="Delete Teacher" data-id="${t.id}" data-type="teacher">
            ${getIcon('trash')}
          </button>
        </div>
      </li>
    `;
  }).join('');

  // Attach edit handlers
  container.querySelectorAll('.btn-edit-teacher').forEach(btn => {
    const id = btn.getAttribute('data-id');
    const item = teachers.find(t => t.id === id);
    const subjectOpts = subjects.map(s => ({ value: s.id, label: `${s.name} (${s.code})` }));

    btn.onclick = () => {
      openFormModal({
        title: 'Edit Teacher Details',
        fields: [
          { name: 'name', label: 'Teacher Name', type: 'text', required: true },
          { name: 'subjects', label: 'Qualified Subjects', type: 'checkboxes', options: subjectOpts },
          { name: 'availability', label: 'Weekly Schedule Availability', type: 'availability' }
        ],
        values: item,
        onSave: (data) => {
          item.name = data.name;
          item.subjects = data.subjects || [];
          item.availability = data.availability;
          onStateChange();
        }
      });
    };
  });

  attachDeleteHandlers(container, 'teacher', teachers, onStateChange);
}

function renderRoomsList(rooms, onStateChange) {
  const container = document.getElementById('list-rooms');
  if (!container) return;

  container.innerHTML = rooms.map(r => {
    const roomLabels = {
      classroom: 'Classroom',
      lab: 'Science Lab',
      computer_lab: 'Comp Lab',
      sports: 'Sports/Gym'
    };
    return `
      <li class="entity-item" data-id="${r.id}">
        <div class="entity-details">
          <div class="entity-color-indicator" style="background-color: var(--primary); filter: hue-rotate(90deg)"></div>
          <div class="entity-info">
            <span class="entity-title">${r.name}</span>
            <span class="entity-subtitle">${roomLabels[r.type] || r.type}</span>
          </div>
        </div>
        <div class="entity-actions">
          <button class="action-btn btn-edit-room" title="Edit Room" data-id="${r.id}">
            ${getIcon('edit')}
          </button>
          <button class="action-btn btn-delete-item" title="Delete Room" data-id="${r.id}" data-type="room">
            ${getIcon('trash')}
          </button>
        </div>
      </li>
    `;
  }).join('');

  // Attach edit handlers
  container.querySelectorAll('.btn-edit-room').forEach(btn => {
    const id = btn.getAttribute('data-id');
    const item = rooms.find(r => r.id === id);
    btn.onclick = () => {
      openFormModal({
        title: 'Edit Room details',
        fields: [
          { name: 'name', label: 'Room Name/Number', type: 'text', required: true },
          { 
            name: 'type', 
            label: 'Room Type', 
            type: 'select', 
            options: [
              { value: 'classroom', label: 'General Classroom' },
              { value: 'lab', label: 'Science Lab' },
              { value: 'computer_lab', label: 'Computer Lab' },
              { value: 'sports', label: 'Gymnasium/Sports Field' }
            ],
            required: true
          }
        ],
        values: item,
        onSave: (data) => {
          item.name = data.name;
          item.type = data.type;
          onStateChange();
        }
      });
    };
  });

  attachDeleteHandlers(container, 'room', rooms, onStateChange);
}

// ----------------------------------------------------
// HELPERS
// ----------------------------------------------------

function attachDeleteHandlers(container, type, list, onStateChange, lessonsList = null) {
  container.querySelectorAll('.btn-delete-item').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      const index = list.findIndex(item => item.id === id);
      const name = list[index]?.name || 'this item';
      
      if (confirm(`Are you sure you want to delete ${name}? This will also delete any linked schedules and constraints.`)) {
        list.splice(index, 1);
        
        // Cascade delete linked lessons / courses
        if (lessonsList) {
          const lIndices = [];
          for (let i = lessonsList.length - 1; i >= 0; i--) {
            if (lessonsList[i].classId === id || lessonsList[i].teacherId === id || lessonsList[i].subjectId === id) {
              lessonsList.splice(i, 1);
            }
          }
        }
        
        onStateChange();
      }
    };
  });
}

// ----------------------------------------------------
// DYNAMIC LESSON PLAN MANAGER MODAL
// ----------------------------------------------------

function openLessonPlanModal(classItem, lessons, subjects, teachers, onStateChange) {
  // We'll open a modal shell and then render a customized details dashboard inside the custom render container.
  
  const customRender = (container) => {
    renderLessonManagerPanel(container, classItem, lessons, subjects, teachers, onStateChange);
  };

  openFormModal({
    title: `Lesson Plan - ${classItem.name}`,
    fields: [], // No standard fields; we'll draw everything in customRender
    values: {},
    onSave: () => {
      // Nothing needed on main form save; actions happen instantly via click events inside
      onStateChange();
    },
    customRender
  });
}

function renderLessonManagerPanel(container, classItem, lessons, subjects, teachers, onStateChange) {
  // Styles for the Lesson Manager
  container.innerHTML = `
    <div class="lesson-manager-panel" style="margin-top: -10px;">
      
      <!-- Existing Lessons List -->
      <h4 style="font-size: 13px; color: var(--text-muted); text-transform: uppercase; margin-bottom: 8px;">Assigned Lessons</h4>
      <div class="assigned-lessons-list" style="background: HSLA(0, 0%, 0%, 0.1); border: 1px solid var(--border-color); border-radius: var(--radius-sm); max-height: 180px; overflow-y: auto; padding: 8px; margin-bottom: 20px; display: flex; flex-direction: column; gap: 6px;">
        <!-- Filled dynamically -->
      </div>
      
      <!-- Add New Lesson Form -->
      <div style="border-top: 1px solid var(--border-color); padding-top: 16px;">
        <h4 style="font-size: 13px; color: var(--text-muted); text-transform: uppercase; margin-bottom: 12px;">Add New Lesson Hour</h4>
        
        <div class="form-row" style="margin-bottom: 12px;">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 11px;">Subject</label>
            <div class="custom-select-wrapper">
              <select id="lesson-subject-select" class="custom-select">
                <option value="">-- Choose Subject --</option>
                ${subjects.map(s => `<option value="${s.id}">${s.name} (${s.code})</option>`).join('')}
              </select>
            </div>
          </div>
          
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 11px;">Qualified Teacher</label>
            <div class="custom-select-wrapper">
              <select id="lesson-teacher-select" class="custom-select" disabled>
                <option value="">-- Select Subject First --</option>
              </select>
            </div>
          </div>
        </div>
        
        <div style="display: flex; align-items: flex-end; gap: 12px;">
          <div class="form-group" style="margin-bottom: 0; width: 120px;">
            <label class="form-label" style="font-size: 11px;">Weekly Hours</label>
            <input type="number" id="lesson-hours-input" class="form-input" min="1" max="10" value="3" style="padding: 8px 10px; font-size: 13px;">
          </div>
          
          <button type="button" id="btn-assign-lesson-action" class="btn btn-primary" style="flex: 1; padding: 9px 16px;">
            Assign Lesson
          </button>
        </div>
      </div>
    </div>
  `;

  const listContainer = container.querySelector('.assigned-lessons-list');
  const subjectSelect = container.querySelector('#lesson-subject-select');
  const teacherSelect = container.querySelector('#lesson-teacher-select');
  const hoursInput = container.querySelector('#lesson-hours-input');
  const assignBtn = container.querySelector('#btn-assign-lesson-action');

  // Function to render the assigned lessons list
  const refreshAssignedList = () => {
    const classLessons = lessons.filter(l => l.classId === classItem.id);
    
    if (classLessons.length === 0) {
      listContainer.innerHTML = '<span style="font-size: 12px; color: var(--text-muted); text-align: center; display: block; padding: 12px;">No lessons assigned to this class yet.</span>';
      return;
    }
    
    listContainer.innerHTML = classLessons.map(l => {
      const subject = subjects.find(s => s.id === l.subjectId);
      const teacher = teachers.find(t => t.id === l.teacherId);
      const subjectColor = subject ? subject.color : 'var(--primary)';
      return `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px;">
          <div style="display: flex; align-items: center; gap: 8px; overflow: hidden; margin-right: 10px;">
            <div style="width: 10px; height: 10px; border-radius: 2px; background-color: ${subjectColor}"></div>
            <span style="font-size: 12px; font-weight: 600; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${subject ? subject.name : 'Unknown'}
            </span>
            <span style="font-size: 11px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              by ${teacher ? teacher.name : 'Unknown'}
            </span>
          </div>
          <div style="display: flex; align-items: center; gap: 12px; min-width: fit-content;">
            <span style="font-size: 11px; font-weight: 700; color: var(--primary); background: HSLA(var(--primary-hue), var(--primary-sat), var(--primary-lightness), 0.1); padding: 2px 6px; border-radius: 4px;">
              ${l.weeklyHours}h/wk
            </span>
            <button type="button" class="btn-delete-lesson" data-lesson-id="${l.id}" style="background: none; border: none; cursor: pointer; color: var(--text-muted); transition: color 0.2s;" title="Remove assignment">
              ${getIcon('delete')}
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Wire up delete buttons
    listContainer.querySelectorAll('.btn-delete-lesson').forEach(btn => {
      btn.onclick = () => {
        const lessonId = btn.getAttribute('data-lesson-id');
        const index = lessons.findIndex(l => l.id === lessonId);
        if (index > -1) {
          lessons.splice(index, 1);
          refreshAssignedList();
          onStateChange();
        }
      };
    });
  };

  // Run list render initially
  refreshAssignedList();

  // Dynamic filter: When subject changes, populate teachers who can teach this subject
  subjectSelect.onchange = () => {
    const subjectId = subjectSelect.value;
    if (!subjectId) {
      teacherSelect.innerHTML = '<option value="">-- Select Subject First --</option>';
      teacherSelect.disabled = true;
      return;
    }

    const qualifiedTeachers = teachers.filter(t => t.subjects && t.subjects.includes(subjectId));
    
    if (qualifiedTeachers.length === 0) {
      teacherSelect.innerHTML = '<option value="">No qualified teachers found</option>';
      teacherSelect.disabled = true;
      return;
    }

    teacherSelect.innerHTML = `
      <option value="">-- Choose Teacher --</option>
      ${qualifiedTeachers.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
    `;
    teacherSelect.disabled = false;
  };

  // Add lesson action
  assignBtn.onclick = () => {
    const subjectId = subjectSelect.value;
    const teacherId = teacherSelect.value;
    const hours = parseInt(hoursInput.value);

    if (!subjectId || !teacherId || !hours) {
      alert('Please fill out all fields to assign a lesson.');
      return;
    }

    // Check if class already has a lesson with this subject (we can either combine hours or forbid duplicate entries. Let's combine hours or update them)
    const existing = lessons.find(l => l.classId === classItem.id && l.subjectId === subjectId);
    if (existing) {
      if (confirm(`This class already has ${existing.weeklyHours} hours of this subject assigned. Do you want to increase the hours by ${hours}?`)) {
        existing.weeklyHours = parseInt(existing.weeklyHours) + hours;
        refreshAssignedList();
        onStateChange();
      }
      return;
    }

    // Add new lesson object
    lessons.push({
      id: 'l-' + Date.now(),
      classId: classItem.id,
      subjectId,
      teacherId,
      weeklyHours: hours
    });

    // Reset inputs
    subjectSelect.value = '';
    teacherSelect.innerHTML = '<option value="">-- Select Subject First --</option>';
    teacherSelect.disabled = true;
    hoursInput.value = 3;

    refreshAssignedList();
    onStateChange();
  };
}

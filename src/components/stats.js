/**
 * Smart Timetable Generator - Analytics Calculation
 */

import { validateTimetable } from '../utils/scheduler.js';
import { getIcon } from './icons.js';

export function updateAnalytics(classes, subjects, teachers, rooms, lessons, assignments) {
  const container = document.getElementById('analytics-widgets');
  if (!container) return;

  const totalRequiredHours = lessons.reduce((sum, l) => sum + parseInt(l.weeklyHours || 0), 0);
  const totalScheduledHours = assignments.length;
  
  // 1. Conflict Validation & Health Score
  const conflicts = validateTimetable(assignments, lessons, teachers, rooms);
  
  let healthScore = 0;
  if (totalRequiredHours > 0) {
    if (totalScheduledHours === 0) {
      healthScore = 0;
    } else {
      healthScore = Math.max(0, 100 - (conflicts.length * 20));
      // Slight penalty for scheduled vs required mismatch
      const schedulingRatio = totalScheduledHours / totalRequiredHours;
      if (schedulingRatio < 1) {
        healthScore = Math.round(healthScore * schedulingRatio);
      }
    }
  }

  // 2. Teacher Load calculation
  let avgTeacherLoad = 0;
  let busiestTeacherName = 'N/A';
  let maxTeacherLoad = 0;

  if (teachers.length > 0 && totalScheduledHours > 0) {
    let totalTeacherLoadPercentSum = 0;
    
    teachers.forEach(t => {
      const scheduledCount = assignments.filter(as => as.teacherId === t.id).length;
      
      // Calculate available periods
      let availableCount = 0;
      if (t.availability) {
        for (let d = 0; d < 5; d++) {
          for (let p = 0; p < 6; p++) {
            if (t.availability[d] && t.availability[d][p]) availableCount++;
          }
        }
      } else {
        availableCount = 30;
      }
      
      const load = availableCount > 0 ? (scheduledCount / availableCount) * 100 : 0;
      totalTeacherLoadPercentSum += load;

      if (load > maxTeacherLoad) {
        maxTeacherLoad = load;
        busiestTeacherName = `${t.name} (${Math.round(load)}%)`;
      }
    });
    
    avgTeacherLoad = totalTeacherLoadPercentSum / teachers.length;
  }

  // 3. Room Utilization
  let avgRoomUtil = 0;
  let busiestRoomName = 'N/A';
  let maxRoomUtil = 0;

  if (rooms.length > 0 && totalScheduledHours > 0) {
    const totalRoomSlots = rooms.length * 30; // 5 days * 6 periods = 30 slots per room
    avgRoomUtil = (totalScheduledHours / totalRoomSlots) * 100;
    
    rooms.forEach(r => {
      const scheduledCount = assignments.filter(as => as.roomId === r.id).length;
      const util = (scheduledCount / 30) * 100;
      
      if (util > maxRoomUtil) {
        maxRoomUtil = util;
        busiestRoomName = `${r.name} (${Math.round(util)}%)`;
      }
    });
  }

  // Determine colors based on scores
  const getHealthClass = (score) => {
    if (score >= 90) return 'card-success';
    if (score >= 50) return 'card-warning';
    return 'card-danger';
  };

  const getLoadClass = (load) => {
    if (load > 85) return 'card-warning'; // Burnout risk
    if (load > 0) return 'card-primary';
    return 'card-danger';
  };

  const getRoomClass = (util) => {
    if (util > 90) return 'card-warning'; // Crowded
    if (util > 0) return 'card-success';
    return 'card-danger';
  };

  const getPlacementClass = (percent) => {
    if (percent === 100) return 'card-success';
    if (percent > 0) return 'card-primary';
    return 'card-danger';
  };

  const placementPercent = totalRequiredHours > 0 ? Math.round((totalScheduledHours / totalRequiredHours) * 100) : 0;

  container.innerHTML = `
    <!-- Card 1: Health Score -->
    <div class="analytics-card ${getHealthClass(healthScore)}">
      <div class="card-top">
        <span class="card-title">Schedule Health</span>
        <span class="card-icon">${getIcon('alert')}</span>
      </div>
      <div class="card-value">${healthScore}%</div>
      <div class="card-progress-bar">
        <div class="card-progress-fill" style="width: ${healthScore}%"></div>
      </div>
      <div class="card-desc">
        ${conflicts.length === 0 ? '✔ Conflict-free' : `✘ ${conflicts.length} conflict(s) detected`}
      </div>
    </div>

    <!-- Card 2: Teacher Load -->
    <div class="analytics-card ${getLoadClass(avgTeacherLoad)}">
      <div class="card-top">
        <span class="card-title">Avg Teacher Load</span>
        <span class="card-icon">${getIcon('users')}</span>
      </div>
      <div class="card-value">${Math.round(avgTeacherLoad)}%</div>
      <div class="card-progress-bar">
        <div class="card-progress-fill" style="width: ${avgTeacherLoad}%"></div>
      </div>
      <div class="card-desc" title="Busiest Teacher: ${busiestTeacherName}">
        Max: ${busiestTeacherName}
      </div>
    </div>

    <!-- Card 3: Room Utilization -->
    <div class="analytics-card ${getRoomClass(avgRoomUtil)}">
      <div class="card-top">
        <span class="card-title">Room Utilization</span>
        <span class="card-icon">${getIcon('home')}</span>
      </div>
      <div class="card-value">${Math.round(avgRoomUtil)}%</div>
      <div class="card-progress-bar">
        <div class="card-progress-fill" style="width: ${avgRoomUtil}%"></div>
      </div>
      <div class="card-desc" title="Busiest Room: ${busiestRoomName}">
        Max: ${busiestRoomName}
      </div>
    </div>

    <!-- Card 4: Hours Placement -->
    <div class="analytics-card ${getPlacementClass(placementPercent)}">
      <div class="card-top">
        <span class="card-title">Class Placement</span>
        <span class="card-icon">${getIcon('calendar')}</span>
      </div>
      <div class="card-value">${placementPercent}%</div>
      <div class="card-progress-bar">
        <div class="card-progress-fill" style="width: ${placementPercent}%"></div>
      </div>
      <div class="card-desc">
        ${totalScheduledHours} of ${totalRequiredHours} required hours placed
      </div>
    </div>
  `;
}

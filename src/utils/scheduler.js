/**
 * Smart Timetable Generator - Scheduling Engine
 * Uses a Heuristic Greedy Search with randomized restarts and constraint propagation.
 */

// Helper to shuffle an array in-place
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Generates a conflict-free timetable.
 * 
 * @param {Array} classes - List of class groups (e.g., Grade 10-A)
 * @param {Array} subjects - List of subjects
 * @param {Array} teachers - List of teachers
 * @param {Array} rooms - List of rooms
 * @param {Array} lessons - List of lesson requirements (class + subject + teacher + weeklyHours)
 * @param {Object} config - Timetable structure configuration
 * @returns {Object} { success: boolean, assignments: Array, error: string, iterations: number }
 */
export function generateTimetable(classes, subjects, teachers, rooms, lessons, config = { days: 5, periods: 6 }) {
  const { days, periods } = config;
  
  // Total slots available per class
  const TOTAL_SLOTS = days * periods;
  
  // Validate basic inputs
  if (!classes.length || !lessons.length || !teachers.length || !rooms.length) {
    return { success: false, assignments: [], error: 'Please configure classes, teachers, rooms, and lessons first.' };
  }

  // Check if any class has more lesson hours requested than total available slots
  for (const cls of classes) {
    const classLessons = lessons.filter(l => l.classId === cls.id);
    const totalHours = classLessons.reduce((sum, l) => sum + parseInt(l.weeklyHours || 0), 0);
    if (totalHours > TOTAL_SLOTS) {
      return { 
        success: false, 
        assignments: [], 
        error: `Class "${cls.name}" requires ${totalHours} hours, but only ${TOTAL_SLOTS} slots are available in the weekly schedule.` 
      };
    }
  }

  // Pre-calculate teacher availability map for fast lookup
  const teacherAvailMap = {};
  teachers.forEach(t => {
    // Expected format: t.availability[day][period] = true/false
    teacherAvailMap[t.id] = t.availability || Array(days).fill(null).map(() => Array(periods).fill(true));
  });

  // Check if any teacher has more lesson hours requested than their available slots
  for (const teacher of teachers) {
    const teacherLessons = lessons.filter(l => l.teacherId === teacher.id);
    const totalHours = teacherLessons.reduce((sum, l) => sum + parseInt(l.weeklyHours || 0), 0);
    
    // Count available slots for this teacher
    let availableSlotsCount = 0;
    const avail = teacherAvailMap[teacher.id];
    for (let d = 0; d < days; d++) {
      for (let p = 0; p < periods; p++) {
        if (avail[d] && avail[d][p]) availableSlotsCount++;
      }
    }
    
    if (totalHours > availableSlotsCount) {
      return {
        success: false,
        assignments: [],
        error: `Teacher "${teacher.name}" is scheduled for ${totalHours} hours, but only has ${availableSlotsCount} available slots in their schedule.`
      };
    }
  }

  // Check if any room type has more lesson hours requested than total available slots in those rooms
  const roomTypes = [...new Set(rooms.map(r => r.type))];
  for (const type of roomTypes) {
    const typeRooms = rooms.filter(r => r.type === type);
    const totalRoomSlots = typeRooms.length * TOTAL_SLOTS;
    
    // Calculate total hours required for this room type
    const typeLessons = lessons.filter(l => {
      const subject = subjects.find(s => s.id === l.subjectId);
      const roomType = subject ? subject.roomType : 'classroom';
      return roomType === type;
    });
    const totalHours = typeLessons.reduce((sum, l) => sum + parseInt(l.weeklyHours || 0), 0);
    
    if (totalHours > totalRoomSlots) {
      return {
        success: false,
        assignments: [],
        error: `Room type "${type}" has only ${totalRoomSlots} weekly slots available, but the scheduled lessons require ${totalHours} hours.`
      };
    }
  }

  // Expand weekly lesson requirements into 1-hour lesson units
  // E.g., math (5 hours) -> 5 units of Math
  const lessonUnits = [];
  lessons.forEach(l => {
    const subject = subjects.find(s => s.id === l.subjectId);
    const hours = parseInt(l.weeklyHours || 0);
    for (let h = 0; h < hours; h++) {
      lessonUnits.push({
        id: `${l.id}-u${h}`,
        lessonId: l.id,
        classId: l.classId,
        subjectId: l.subjectId,
        teacherId: l.teacherId,
        roomType: subject ? subject.roomType : 'classroom',
        // Random weight to help diversify restarts
        randomWeight: Math.random()
      });
    }
  });

  // Difficulty metrics for sorting (MRV - Most Constrained Variable first)
  // Calculate teacher workloads (total hours assigned vs total availability slots)
  const teacherConstraintScore = {};
  teachers.forEach(t => {
    const teacherLessons = lessons.filter(l => l.teacherId === t.id);
    const totalHours = teacherLessons.reduce((sum, l) => sum + parseInt(l.weeklyHours || 0), 0);
    
    // Count available slots
    let availableSlotsCount = 0;
    const avail = teacherAvailMap[t.id];
    for (let d = 0; d < days; d++) {
      for (let p = 0; p < periods; p++) {
        if (avail[d] && avail[d][p]) availableSlotsCount++;
      }
    }
    
    // Ratio of workload to availability (higher means more constrained)
    teacherConstraintScore[t.id] = availableSlotsCount > 0 ? (totalHours / availableSlotsCount) : 100;
  });

  // Helper function to sort lesson units
  // We want to schedule the hardest lessons first. Hardest = highly constrained teachers, 
  // and subjects with more hours (longer to fit).
  function sortLessonUnits(units, randomNoise = 0) {
    return [...units].sort((a, b) => {
      // Teacher difficulty score
      const scoreA = teacherConstraintScore[a.teacherId] + (a.randomWeight * randomNoise);
      const scoreB = teacherConstraintScore[b.teacherId] + (b.randomWeight * randomNoise);
      
      if (Math.abs(scoreA - scoreB) > 0.01) {
        return scoreB - scoreA; // Descending
      }
      
      // If teachers have same constraint, sort by class load
      return b.classId.localeCompare(a.classId);
    });
  }

  // Max retries (restarts with random shuffling noise)
  const MAX_RESTARTS = 30;
  let attempt = 0;

  while (attempt < MAX_RESTARTS) {
    attempt++;
    
    // 1. Initialize empty schedules
    // classSchedules[classId][day][period] = unit
    const classSchedules = {};
    classes.forEach(c => {
      classSchedules[c.id] = Array(days).fill(null).map(() => Array(periods).fill(null));
    });
    
    // teacherSchedules[teacherId][day][period] = unit
    const teacherSchedules = {};
    teachers.forEach(t => {
      teacherSchedules[t.id] = Array(days).fill(null).map(() => Array(periods).fill(null));
    });

    // roomSchedules[roomId][day][period] = unit
    const roomSchedules = {};
    rooms.forEach(r => {
      roomSchedules[r.id] = Array(days).fill(null).map(() => Array(periods).fill(null));
    });

    // Sort lesson units with some randomness that increases with each restart
    const noise = attempt === 1 ? 0 : (attempt * 0.1);
    const sortedUnits = sortLessonUnits(lessonUnits, noise);
    
    let success = true;
    const currentAssignments = [];

    // 2. Schedule each lesson unit
    for (const unit of sortedUnits) {
      const { classId, teacherId, subjectId, roomType } = unit;
      
      // Find all valid candidate slots (day, period, room)
      const candidates = [];
      
      for (let day = 0; day < days; day++) {
        for (let period = 0; period < periods; period++) {
          // Hard Constraint 1: Class must be free
          if (classSchedules[classId][day][period] !== null) continue;
          
          // Hard Constraint 2: Teacher must be free
          if (teacherSchedules[teacherId][day][period] !== null) continue;
          
          // Hard Constraint 3: Teacher must be available at this slot
          const teacherAvail = teacherAvailMap[teacherId];
          if (!teacherAvail[day] || !teacherAvail[day][period]) continue;
          
          // Hard Constraint 4: Find an available room that matches the required room type
          const availableRooms = rooms.filter(r => {
            return r.type === roomType && roomSchedules[r.id][day][period] === null;
          });
          
          if (availableRooms.length === 0) continue; // No free rooms of this type
          
          // If we reach here, this slot (day, period) is valid.
          // Save it and list all available rooms
          availableRooms.forEach(room => {
            candidates.push({ day, period, room });
          });
        }
      }
      
      // If no valid candidates, this restart failed
      if (candidates.length === 0) {
        success = false;
        break; 
      }
      
      // 3. Score candidates using Soft Constraints (higher score is better)
      candidates.forEach(c => {
        let score = 0;
        const { day, period, room } = c;
        
        // Soft Constraint A: Distribute subjects evenly across the week
        // Penalize if the same subject has already been scheduled for this class on the same day.
        let subjectSameDayCount = 0;
        for (let p = 0; p < periods; p++) {
          if (classSchedules[classId][day][p] && classSchedules[classId][day][p].subjectId === subjectId) {
            subjectSameDayCount++;
          }
        }
        score -= subjectSameDayCount * 50; // Heavy penalty for duplicate subjects in one day
        
        // Soft Constraint B: Teacher schedule compactness (avoid isolated gaps)
        // If this slot is adjacent to a slot where this teacher is already teaching, boost score.
        let teacherAdjacentCount = 0;
        if (period > 0 && teacherSchedules[teacherId][day][period - 1] !== null) teacherAdjacentCount++;
        if (period < periods - 1 && teacherSchedules[teacherId][day][period + 1] !== null) teacherAdjacentCount++;
        score += teacherAdjacentCount * 15;
        
        // Conversely, penalize if scheduling this creates a lone gap. But adjacency is a simple positive helper.
        
        // Soft Constraint C: Class load balancing
        // Count how many lessons are already scheduled for this class on this day.
        let classDayLoad = 0;
        for (let p = 0; p < periods; p++) {
          if (classSchedules[classId][day][p] !== null) classDayLoad++;
        }
        score -= classDayLoad * 5; // Prefer days with lower load
        
        // Soft Constraint D: Consecutive double lessons
        // For subjects with higher weekly hours, double periods are often preferred.
        // If same subject is scheduled right before/after, give a small boost (but only if it's <= 2 per day)
        if (subjectSameDayCount === 1) {
          let hasConsecutive = false;
          if (period > 0 && classSchedules[classId][day][period - 1] && classSchedules[classId][day][period - 1].subjectId === subjectId) {
            hasConsecutive = true;
          }
          if (period < periods - 1 && classSchedules[classId][day][period + 1] && classSchedules[classId][day][period + 1].subjectId === subjectId) {
            hasConsecutive = true;
          }
          if (hasConsecutive) {
            score += 25; // Nice boost for consecutive double periods over split lessons on the same day
          }
        }
        
        c.score = score + (Math.random() * 2); // Add tiny noise to break ties randomly
      });
      
      // Sort candidates by score descending
      candidates.sort((a, b) => b.score - a.score);
      
      // Choose the best slot
      const chosen = candidates[0];
      const { day, period, room } = chosen;
      
      // Assign!
      classSchedules[classId][day][period] = unit;
      teacherSchedules[teacherId][day][period] = unit;
      roomSchedules[room.id][day][period] = unit;
      
      currentAssignments.push({
        classId,
        subjectId,
        teacherId,
        roomId: room.id,
        day,
        period,
        lessonUnitId: unit.id,
        lessonId: unit.lessonId
      });
    }

    if (success) {
      return {
        success: true,
        assignments: currentAssignments,
        iterations: attempt,
        error: null
      };
    }
  }

  return {
    success: false,
    assignments: [],
    iterations: attempt,
    error: `Could not generate a conflict-free schedule after ${MAX_RESTARTS} attempts. Please relax constraints (e.g., check teacher availability or room counts).`
  };
}

/**
 * Validates a list of assignments against constraints.
 * Used for live drag-and-drop feedback.
 * 
 * @param {Array} assignments - Current scheduled assignments
 * @param {Array} lessons - Configuration lessons
 * @param {Array} teachers - Configuration teachers
 * @param {Array} rooms - Configuration rooms
 * @returns {Array} List of conflict objects: { type: 'teacher'|'class'|'room'|'availability', message: string, affected: Array }
 */
export function validateTimetable(assignments, lessons, teachers, rooms) {
  const conflicts = [];
  
  // Track reservations
  // Key: day-period-entityId
  const classOccupancy = {};
  const teacherOccupancy = {};
  const roomOccupancy = {};
  
  // Pre-build teacher availability
  const teacherAvailMap = {};
  teachers.forEach(t => {
    teacherAvailMap[t.id] = t.availability;
  });

  assignments.forEach((as, idx) => {
    const { classId, teacherId, roomId, day, period } = as;
    const slotKey = `${day}-${period}`;
    
    // 1. Class conflict
    const classKey = `${slotKey}-${classId}`;
    if (classOccupancy[classKey]) {
      conflicts.push({
        type: 'class',
        message: `Class conflict: Multiple subjects scheduled for class at the same time.`,
        affected: [classOccupancy[classKey].assignmentIdx, idx],
        day,
        period
      });
    } else {
      classOccupancy[classKey] = { assignmentIdx: idx, ...as };
    }
    
    // 2. Teacher conflict
    const teacherKey = `${slotKey}-${teacherId}`;
    if (teacherOccupancy[teacherKey]) {
      const otherTeacherName = teachers.find(t => t.id === teacherId)?.name || 'Teacher';
      conflicts.push({
        type: 'teacher',
        message: `${otherTeacherName} is scheduled to teach multiple classes at once.`,
        affected: [teacherOccupancy[teacherKey].assignmentIdx, idx],
        day,
        period
      });
    } else {
      teacherOccupancy[teacherKey] = { assignmentIdx: idx, ...as };
    }
    
    // 3. Room conflict
    const roomKey = `${slotKey}-${roomId}`;
    if (roomOccupancy[roomKey]) {
      const roomName = rooms.find(r => r.id === roomId)?.name || 'Room';
      conflicts.push({
        type: 'room',
        message: `Room conflict: Room ${roomName} is double-booked.`,
        affected: [roomOccupancy[roomKey].assignmentIdx, idx],
        day,
        period
      });
    } else {
      roomOccupancy[roomKey] = { assignmentIdx: idx, ...as };
    }
    
    // 4. Teacher availability constraint
    const teacherAvail = teacherAvailMap[teacherId];
    if (teacherAvail && teacherAvail[day] && !teacherAvail[day][period]) {
      const teacherName = teachers.find(t => t.id === teacherId)?.name || 'Teacher';
      conflicts.push({
        type: 'availability',
        message: `${teacherName} is not available during Day ${day + 1}, Period ${period + 1}.`,
        affected: [idx],
        day,
        period
      });
    }
  });
  
  return conflicts;
}

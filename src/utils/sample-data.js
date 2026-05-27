/**
 * Smart Timetable Generator - Sample Demo Data
 * Creates a realistic school structure with classes, rooms, teachers, subjects, and lesson distributions.
 */

export function getSampleData() {
  const classes = [
    { id: 'c-10a', name: 'Grade 10-A' },
    { id: 'c-10b', name: 'Grade 10-B' },
    { id: 'c-11a', name: 'Grade 11-A' },
    { id: 'c-11b', name: 'Grade 11-B' },
    { id: 'c-12a', name: 'Grade 12-A' }
  ];

  const subjects = [
    { id: 's-math', name: 'Mathematics', code: 'MATH', roomType: 'classroom', color: '#3b82f6' }, // Blue
    { id: 's-phys', name: 'Physics', code: 'PHYS', roomType: 'lab', color: '#f97316' }, // Orange
    { id: 's-chem', name: 'Chemistry', code: 'CHEM', roomType: 'lab', color: '#10b981' }, // Green
    { id: 's-engl', name: 'English Lit.', code: 'ENGL', roomType: 'classroom', color: '#8b5cf6' }, // Purple
    { id: 's-comp', name: 'Computer Sci.', code: 'COMP', roomType: 'computer_lab', color: '#06b6d4' }, // Cyan
    { id: 's-phed', name: 'Physical Ed.', code: 'PHED', roomType: 'sports', color: '#ec4899' }, // Pink
    { id: 's-hist', name: 'History', code: 'HIST', roomType: 'classroom', color: '#eab308' } // Yellow
  ];

  const rooms = [
    { id: 'r-101', name: 'Room 101', type: 'classroom' },
    { id: 'r-102', name: 'Room 102', type: 'classroom' },
    { id: 'r-103', name: 'Room 103', type: 'classroom' },
    { id: 'r-104', name: 'Room 104', type: 'classroom' },
    { id: 'r-plab', name: 'Physics Lab', type: 'lab' },
    { id: 'r-clab', name: 'Chemistry Lab', type: 'lab' },
    { id: 'r-comp', name: 'Computer Lab', type: 'computer_lab' },
    { id: 'r-gym', name: 'Gymnasium', type: 'sports' }
  ];

  // Helper to generate full availability (5 days, 6 periods)
  const fullAvailability = () => Array(5).fill(null).map(() => Array(6).fill(true));
  
  // Custom helper to make a teacher busy on specific days/periods
  // days: array of day indices (0-4)
  // periods: array of period indices (0-5)
  const restrictedAvailability = (busyDays = [], busyPeriods = []) => {
    const grid = fullAvailability();
    busyDays.forEach(d => {
      busyPeriods.forEach(p => {
        grid[d][p] = false;
      });
    });
    return grid;
  };

  const teachers = [
    { 
      id: 't-turing', 
      name: 'Alan Turing', 
      subjects: ['s-comp'], 
      availability: restrictedAvailability([4], [4, 5]) // Busy Friday afternoons
    },
    { 
      id: 't-newton', 
      name: 'Dr. Isaac Newton', 
      subjects: ['s-phys', 's-math'], 
      availability: restrictedAvailability([1, 3], [3, 4, 5]) // Busy Tue/Thu afternoons
    },
    { 
      id: 't-curie', 
      name: 'Marie Curie', 
      subjects: ['s-chem'], 
      availability: restrictedAvailability([0], [0, 1]) // Busy Monday morning
    },
    { 
      id: 't-shakespeare', 
      name: 'W. Shakespeare', 
      subjects: ['s-engl'], 
      availability: fullAvailability() 
    },
    { 
      id: 't-lovelace', 
      name: 'Ada Lovelace', 
      subjects: ['s-math', 's-comp'], 
      availability: fullAvailability() 
    },
    { 
      id: 't-carter', 
      name: 'Coach Carter', 
      subjects: ['s-phed'], 
      availability: restrictedAvailability([0, 2, 4], [0, 1, 2, 3, 4, 5]) // Only available Tue / Thu
    },
    { 
      id: 't-herodotus', 
      name: 'Herodotus', 
      subjects: ['s-hist'], 
      availability: restrictedAvailability([0, 1], [0, 1, 2, 3, 4, 5]) // Only available Wed / Thu / Fri
    }
  ];

  // Lessons allocation (Class, Subject, Teacher, Weekly Hours)
  const lessons = [
    // Grade 10-A (Total Hours: 23)
    { id: 'l-1', classId: 'c-10a', subjectId: 's-math', teacherId: 't-lovelace', weeklyHours: 5 },
    { id: 'l-2', classId: 'c-10a', subjectId: 's-comp', teacherId: 't-turing', weeklyHours: 4 },
    { id: 'l-3', classId: 'c-10a', subjectId: 's-engl', teacherId: 't-shakespeare', weeklyHours: 4 },
    { id: 'l-4', classId: 'c-10a', subjectId: 's-phys', teacherId: 't-newton', weeklyHours: 3 },
    { id: 'l-5', classId: 'c-10a', subjectId: 's-chem', teacherId: 't-curie', weeklyHours: 3 },
    { id: 'l-6', classId: 'c-10a', subjectId: 's-phed', teacherId: 't-carter', weeklyHours: 2 },
    { id: 'l-7', classId: 'c-10a', subjectId: 's-hist', teacherId: 't-herodotus', weeklyHours: 2 },

    // Grade 10-B (Total Hours: 23)
    { id: 'l-8', classId: 'c-10b', subjectId: 's-math', teacherId: 't-lovelace', weeklyHours: 5 },
    { id: 'l-9', classId: 'c-10b', subjectId: 's-comp', teacherId: 't-turing', weeklyHours: 3 },
    { id: 'l-10', classId: 'c-10b', subjectId: 's-engl', teacherId: 't-shakespeare', weeklyHours: 4 },
    { id: 'l-11', classId: 'c-10b', subjectId: 's-phys', teacherId: 't-newton', weeklyHours: 4 },
    { id: 'l-12', classId: 'c-10b', subjectId: 's-chem', teacherId: 't-curie', weeklyHours: 3 },
    { id: 'l-13', classId: 'c-10b', subjectId: 's-phed', teacherId: 't-carter', weeklyHours: 2 },
    { id: 'l-14', classId: 'c-10b', subjectId: 's-hist', teacherId: 't-herodotus', weeklyHours: 2 },

    // Grade 11-A (Total Hours: 24)
    { id: 'l-15', classId: 'c-11a', subjectId: 's-math', teacherId: 't-lovelace', weeklyHours: 5 },
    { id: 'l-16', classId: 'c-11a', subjectId: 's-comp', teacherId: 't-turing', weeklyHours: 5 },
    { id: 'l-17', classId: 'c-11a', subjectId: 's-engl', teacherId: 't-shakespeare', weeklyHours: 4 },
    { id: 'l-18', classId: 'c-11a', subjectId: 's-phys', teacherId: 't-newton', weeklyHours: 4 },
    { id: 'l-19', classId: 'c-11a', subjectId: 's-chem', teacherId: 't-curie', weeklyHours: 4 },
    { id: 'l-20', classId: 'c-11a', subjectId: 's-phed', teacherId: 't-carter', weeklyHours: 2 },

    // Grade 11-B (Total Hours: 24)
    { id: 'l-21', classId: 'c-11b', subjectId: 's-math', teacherId: 't-lovelace', weeklyHours: 5 },
    { id: 'l-22', classId: 'c-11b', subjectId: 's-comp', teacherId: 't-turing', weeklyHours: 4 },
    { id: 'l-23', classId: 'c-11b', subjectId: 's-engl', teacherId: 't-shakespeare', weeklyHours: 4 },
    { id: 'l-24', classId: 'c-11b', subjectId: 's-phys', teacherId: 't-newton', weeklyHours: 4 },
    { id: 'l-25', classId: 'c-11b', subjectId: 's-chem', teacherId: 't-curie', weeklyHours: 4 },
    { id: 'l-26', classId: 'c-11b', subjectId: 's-hist', teacherId: 't-herodotus', weeklyHours: 3 },

    // Grade 12-A (Total Hours: 24)
    { id: 'l-27', classId: 'c-12a', subjectId: 's-math', teacherId: 't-lovelace', weeklyHours: 6 },
    { id: 'l-28', classId: 'c-12a', subjectId: 's-comp', teacherId: 't-turing', weeklyHours: 5 },
    { id: 'l-29', classId: 'c-12a', subjectId: 's-engl', teacherId: 't-shakespeare', weeklyHours: 3 },
    { id: 'l-30', classId: 'c-12a', subjectId: 's-phys', teacherId: 't-newton', weeklyHours: 5 },
    { id: 'l-31', classId: 'c-12a', subjectId: 's-chem', teacherId: 't-curie', weeklyHours: 5 }
  ];

  return { classes, subjects, teachers, rooms, lessons };
}
